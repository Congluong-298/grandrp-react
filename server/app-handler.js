const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");
const db = require("./db");
const services = require("./services");
const { obfuscateLua } = require("./lua-obfuscator");

const PUBLIC_DOMAIN = process.env.SHIELD_DOMAIN || "grandrp-vn.vercel.app";
const MONTHLY_PRICE = 299000;
const SERVER_LIMIT = 10;
const CACHE_DIR = process.env.VERCEL ? "/tmp/shield-cache" : path.join(__dirname, "cache");

const rateWindows = new Map();
const playerAllowlists = new Map();
const memCache = new Map();

const BLOCKED_UA_PATTERNS = [
  /mozilla/i,
  /chrome/i,
  /safari/i,
  /firefox/i,
  /edge/i,
  /curl/i,
  /wget/i,
  /python/i,
  /aiohttp/i,
  /requests/i,
  /postman/i,
  /insomnia/i,
  /go-http-client/i,
  /node-fetch/i,
  /undici/i,
  /axios/i,
  /powershell/i,
];

const SENSITIVE_PATH_PATTERNS = [
  /\.\./,
  /\0/,
  /server\.cfg/i,
  /\.env/i,
  /\.git/i,
  /\.sql/i,
  /fxmanifest\.lua$/i,
];

function generateKey(len = 24) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += chars[bytes[i] % chars.length];
  return out;
}

function generateHexKey(bytes = 32) {
  return crypto.randomBytes(bytes).toString("hex");
}

function normalizeCode(raw, fallbackName) {
  const base = String(raw || fallbackName || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return base.length >= 3 ? base : generateKey(8).toLowerCase();
}

function deriveResourceKey(masterKey, resourceName) {
  return crypto.createHmac("sha256", masterKey).update(String(resourceName)).digest("hex");
}

function signUnlockToken(tenant, username, ip, ttlSeconds = 3600) {
  const payload = Buffer.from(
    JSON.stringify({
      u: username,
      ip,
      c: tenant.code,
      exp: Date.now() + ttlSeconds * 1000,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", tenant.master_key)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyUnlockToken(tenant, token, clientIp) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return { valid: false, reason: "Missing or malformed X-Citizen-Token" };
  }
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return { valid: false, reason: "Invalid X-Citizen-Token structure" };

  const expected = crypto
    .createHmac("sha256", tenant.master_key)
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: "Invalid X-Citizen-Token signature" };
  }
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.c !== tenant.code) return { valid: false, reason: "X-Citizen-Token tenant mismatch" };
    if (!data.exp || data.exp < Date.now()) return { valid: false, reason: "X-Citizen-Token expired" };
    if (data.ip && clientIp && data.ip !== clientIp) {
      return { valid: false, reason: "X-Citizen-Token IP mismatch" };
    }
    return { valid: true, username: data.u, exp: data.exp };
  } catch {
    return { valid: false, reason: "Corrupt X-Citizen-Token payload" };
  }
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,x-shield-secret,x-citizen-token,Authorization",
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function readBody(req, maxBytes = 1024 * 1024) {
  if (req.body && typeof req.body === "object") {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on("error", reject);
  });
}

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) return fwd.split(",")[0].trim();
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return (req.socket?.remoteAddress || "127.0.0.1").replace(/^::ffff:/, "");
}

async function getCurrentUser(req) {
  const cookies = services.parseCookies(req);
  const token = cookies[services.SESSION_COOKIE];
  const uid = services.verifySessionToken(token);
  if (!uid) return null;
  return db.queryOne(
    "SELECT id, username, name, email, balance, role, created_at FROM users WHERE id = ?",
    [uid]
  );
}

function mapShieldRow(row, blocks = []) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    code: row.code,
    cdnHost: row.cdn_host,
    cdnUrl: row.cdn_url,
    cdnKey: row.cdn_key,
    masterKey: row.master_key,
    syncSecret: row.sync_secret,
    originHost: row.origin_host,
    originPort: row.origin_port,
    originProto: row.origin_proto,
    status: row.status,
    strictMode: Boolean(row.strict_mode),
    allowlistMode: Boolean(row.allowlist_mode),
    requireCitizenToken: Boolean(row.require_citizen_token),
    rateLimitPerSec: Number(row.rate_limit_per_sec),
    monthlyFee: Number(row.monthly_fee),
    validRequests: Number(row.valid_requests),
    cacheHits: Number(row.cache_hits),
    blockedRequests: Number(row.blocked_requests),
    cacheHitRate: Number(row.cache_hit_rate),
    createdAt: row.created_at,
    nextBillingAt: row.next_billing_at,
    recentBlocks: blocks.map((b) => ({
      id: b.id,
      ip: b.ip,
      path: b.path,
      reason: b.reason,
      createdAt: b.created_at,
    })),
  };
}

function checkRateLimit(tenant, ip) {
  const limit = Number(tenant.rate_limit_per_sec || 60);
  const key = `${tenant.code}:${ip}`;
  const now = Date.now();
  let bucket = rateWindows.get(key);
  if (!bucket || now - bucket.start > 1000) {
    bucket = { start: now, count: 0 };
  }
  bucket.count += 1;
  rateWindows.set(key, bucket);
  return bucket.count <= limit;
}

function isPlayerAllowed(tenant, ip) {
  if (!tenant.allowlist_mode) return true;
  const map = playerAllowlists.get(tenant.code);
  if (!map) return false;
  const entry = map.get(ip);
  if (!entry) return false;
  if (entry.expiresAt < Date.now()) {
    map.delete(ip);
    return false;
  }
  return true;
}

function inspectAntiDump(tenant, req, filesPath) {
  const ip = getClientIp(req);
  const ua = String(req.headers["user-agent"] || "");

  if (!filesPath.startsWith("/files/") || filesPath === "/files/") {
    return { allowed: false, status: 403, reason: "Directory listing / invalid /files path" };
  }
  for (const pat of SENSITIVE_PATH_PATTERNS) {
    if (pat.test(filesPath)) {
      return { allowed: false, status: 403, reason: "Sensitive path / traversal blocked" };
    }
  }
  if (tenant.strict_mode) {
    const isCitizenFX = /CitizenFX/i.test(ua);
    const isKnownScraper = BLOCKED_UA_PATTERNS.some((p) => p.test(ua));
    if (!isCitizenFX || isKnownScraper) {
      return {
        allowed: false,
        status: 403,
        reason: ua
          ? `Non-CitizenFX User-Agent blocked (${ua.slice(0, 32)})`
          : "Missing CitizenFX User-Agent",
      };
    }
  }
  if (!isPlayerAllowed(tenant, ip)) {
    return {
      allowed: false,
      status: 403,
      reason: "IP not in active FXServer player session allowlist",
    };
  }
  if (tenant.require_citizen_token) {
    const token = String(req.headers["x-citizen-token"] || "");
    const check = verifyUnlockToken(tenant, token, ip);
    if (!check.valid) return { allowed: false, status: 403, reason: check.reason };
  }
  if (!checkRateLimit(tenant, ip)) {
    return { allowed: false, status: 429, reason: "Rate limit exceeded (Anti-Scraper)" };
  }
  return { allowed: true };
}

async function recordBlock(tenant, ip, reqPath, reason) {
  const nextBlocked = Number(tenant.blocked_requests || 0) + 1;
  await db.query("UPDATE shield_servers SET blocked_requests = ? WHERE id = ?", [
    nextBlocked,
    tenant.id,
  ]);
  await db.query(
    "INSERT INTO shield_blocks (id, server_id, ip, path, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [
      `blk-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
      tenant.id,
      ip,
      reqPath,
      reason,
      new Date().toISOString(),
    ]
  );
}

async function updateStats(tenant, isCacheHit) {
  const valid = Number(tenant.valid_requests || 0) + 1;
  const hits = Number(tenant.cache_hits || 0) + (isCacheHit ? 1 : 0);
  const rate = Number(Math.min(100, (hits / valid) * 100).toFixed(1));
  await db.query(
    "UPDATE shield_servers SET valid_requests = ?, cache_hits = ?, cache_hit_rate = ? WHERE id = ?",
    [valid, hits, rate, tenant.id]
  );
}

function cacheFilePath(tenantCode, filesPath) {
  const hash = crypto.createHash("sha256").update(`${tenantCode}:${filesPath}`).digest("hex");
  return path.join(CACHE_DIR, tenantCode, hash);
}

function isBlockedOriginHost(host) {
  const h = String(host || "").trim().toLowerCase();
  if (!h) return true;
  if (h === "169.254.169.254" || h === "metadata.google.internal") return true;
  if (process.env.VERCEL) {
    if (
      h === "localhost" ||
      h === "127.0.0.1" ||
      h === "::1" ||
      h.startsWith("10.") ||
      h.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    ) {
      return true;
    }
  }
  return false;
}

function proxyAndCache(tenant, filesPath, res) {
  return new Promise((resolve) => {
    const cacheKey = `${tenant.code}:${tenant.cdn_key}:${filesPath}`;
    const mem = memCache.get(cacheKey);
    if (mem) {
      updateStats(tenant, true).catch(() => {});
      res.writeHead(200, {
        "Content-Type": mem.contentType || "application/octet-stream",
        "Content-Length": mem.body.length,
        "X-GrandRP-Shield": "HIT",
        "Cache-Control": "public, max-age=300",
      });
      res.end(mem.body);
      return resolve();
    }

    const diskPath = cacheFilePath(tenant.code, filesPath);
    const metaPath = `${diskPath}.json`;
    if (fs.existsSync(diskPath) && fs.existsSync(metaPath)) {
      try {
        const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
        if (meta.cdnKey === tenant.cdn_key) {
          const body = fs.readFileSync(diskPath);
          memCache.set(cacheKey, { body, contentType: meta.contentType });
          updateStats(tenant, true).catch(() => {});
          res.writeHead(200, {
            "Content-Type": meta.contentType || "application/octet-stream",
            "Content-Length": body.length,
            "X-GrandRP-Shield": "HIT",
            "Cache-Control": "public, max-age=300",
          });
          res.end(body);
          return resolve();
        }
      } catch {
        // fall through
      }
    }

    const client = tenant.origin_proto === "https" ? https : http;
    const targetUrl = `${tenant.origin_proto}://${tenant.origin_host}:${tenant.origin_port}${filesPath}`;
    const upstream = client.get(
      targetUrl,
      {
        timeout: 10000,
        headers: {
          "User-Agent": "CitizenFX/1",
          "X-GrandRP-Origin-Check": tenant.sync_secret,
        },
      },
      (upRes) => {
        if (upRes.statusCode !== 200) {
          res.writeHead(upRes.statusCode || 502, {
            "Content-Type": "text/plain; charset=utf-8",
            "X-GrandRP-Shield": "ORIGIN-ERROR",
          });
          upRes.on("end", resolve);
          upRes.on("error", resolve);
          upRes.pipe(res);
          return;
        }
        const chunks = [];
        upRes.on("data", (c) => chunks.push(c));
        upRes.on("end", () => {
          const body = Buffer.concat(chunks);
          const contentType = upRes.headers["content-type"] || "application/octet-stream";
          fs.mkdirSync(path.dirname(diskPath), { recursive: true });
          fs.writeFileSync(diskPath, body);
          fs.writeFileSync(metaPath, JSON.stringify({ cdnKey: tenant.cdn_key, contentType, filesPath }));
          memCache.set(cacheKey, { body, contentType });
          updateStats(tenant, false).catch(() => {});
          res.writeHead(200, {
            "Content-Type": contentType,
            "Content-Length": body.length,
            "X-GrandRP-Shield": "MISS-CACHED",
            "Cache-Control": "public, max-age=300",
          });
          res.end(body);
          resolve();
        });
        upRes.on("error", resolve);
      }
    );

    upstream.on("timeout", () => {
      upstream.destroy();
      if (!res.headersSent) sendJson(res, 504, { error: "Origin FXServer timeout" });
      resolve();
    });
    upstream.on("error", () => {
      if (!res.headersSent) {
        sendJson(res, 502, {
          error: "Cannot reach Origin FXServer",
          origin: `${tenant.origin_proto}://${tenant.origin_host}:${tenant.origin_port}`,
        });
      }
      resolve();
    });
  });
}

async function resolveTenantFromRequest(req, pathname) {
  const pathMatch = pathname.match(/^\/t\/([a-z0-9-]+)(\/files.*)$/i);
  if (pathMatch) {
    const code = pathMatch[1].toLowerCase();
    const tenant = await db.queryOne("SELECT * FROM shield_servers WHERE code = ?", [code]);
    return { tenant, filesPath: pathMatch[2] };
  }
  const host = String(req.headers.host || "").split(":")[0].toLowerCase();
  const subMatch = host.match(/^cdn-([a-z0-9-]+)\./);
  if (subMatch && pathname.startsWith("/files")) {
    const tenant = await db.queryOne("SELECT * FROM shield_servers WHERE code = ?", [subMatch[1]]);
    return { tenant, filesPath: pathname };
  }
  return { tenant: null, filesPath: pathname };
}

async function handleApiRequest(req, res) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type,x-shield-secret,x-citizen-token,Authorization",
    });
    res.end();
    return true;
  }

  await db.initDb();
  const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = parsedUrl.pathname;

  // --- Health ---
  if (pathname === "/health" || pathname === "/api/health") {
    return (
      sendJson(res, 200, {
        ok: true,
        mode: "live-proxy",
        db: db.getDbType(),
        r2: services.isR2Configured(),
        email: Boolean(process.env.RESEND_API_KEY),
        sepay: Boolean(process.env.SEPAY_ACCOUNT),
      }),
      true
    );
  }

  // --- Public: Leaderboard ---
  if (pathname === "/api/leaderboard" && req.method === "GET") {
    const rows = await db.query(
      "SELECT board_id, rank_pos, name, sub, value FROM leaderboard_entries ORDER BY board_id, rank_pos ASC"
    );
    const units = { rich: "money", online: "hours", crew: "points", race: "time_ms", level: "level" };
    const grouped = {};
    for (const r of rows) {
      if (!grouped[r.board_id]) grouped[r.board_id] = [];
      grouped[r.board_id].push({
        rank: Number(r.rank_pos),
        name: r.name,
        sub: r.sub,
        value: Number(r.value),
      });
    }
    const boards = Object.keys(units).map((id) => ({
      id,
      unit: units[id],
      rows: grouped[id] || [],
    }));
    return sendJson(res, 200, { updatedAt: new Date().toISOString(), sample: false, boards }), true;
  }

  // --- Public: Site Settings ---
  if (pathname === "/api/admin/settings" && req.method === "GET") {
    const rows = await db.query("SELECT setting_key, setting_value FROM site_settings");
    const out = {};
    for (const r of rows) out[r.setting_key] = r.setting_value;
    return sendJson(res, 200, out), true;
  }

  // --- Auth: Register ---
  if (pathname === "/api/auth/register" && req.method === "POST") {
    const body = await readBody(req);
    const username = String(body.username || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!/^[a-z0-9_]{3,30}$/i.test(username)) {
      return sendJson(res, 400, { error: "Tên đăng nhập 3-30 ký tự, chỉ chữ/số/dấu gạch dưới" }), true;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: "Email không hợp lệ" }), true;
    }
    if (password.length < 6) {
      return sendJson(res, 400, { error: "Mật khẩu phải có ít nhất 6 ký tự" }), true;
    }

    const exists = await db.queryOne("SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)", [
      username,
      email,
    ]);
    if (exists) {
      return sendJson(res, 400, { error: "Tên đăng nhập hoặc email đã tồn tại" }), true;
    }

    const id = `u-${Date.now()}`;
    await db.query(
      "INSERT INTO users (id, username, name, email, password_hash, balance, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [id, username, username, email, db.hashPassword(password), 25000, "user", new Date().toISOString()]
    );

    await services.sendEmail({
      to: email,
      subject: "Chào mừng đến với GRANDRP Việt Nam",
      html: `<p>Xin chào <b>${username}</b>, tài khoản GRANDRP của bạn đã được tạo thành công!</p>`,
    });

    return (
      sendJson(res, 200, {
        message: "Đăng ký thành công! Bạn có thể đăng nhập ngay với tài khoản vừa tạo.",
      }),
      true
    );
  }

  // --- Auth: Login ---
  if (pathname === "/api/auth/login" && req.method === "POST") {
    const body = await readBody(req);
    const identifier = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const ip = getClientIp(req);
    const ua = String(req.headers["user-agent"] || "");

    const user = await db.queryOne(
      "SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)",
      [identifier, identifier]
    );

    if (!user || !db.verifyPassword(password, user.password_hash)) {
      await db.query(
        "INSERT INTO login_history (id, user_id, identifier, status, login_source, user_agent, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
          `h-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
          user?.id || null,
          identifier,
          "failed",
          "web",
          ua,
          ip,
          new Date().toISOString(),
        ]
      );
      return sendJson(res, 401, { error: "Invalid credentials" }), true;
    }

    await db.query(
      "INSERT INTO login_history (id, user_id, identifier, status, login_source, user_agent, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        `h-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
        user.id,
        identifier,
        "success",
        "web",
        ua,
        ip,
        new Date().toISOString(),
      ]
    );

    return (
      sendJson(
        res,
        200,
        {
          user: {
            id: user.id,
            name: user.name,
            username: user.username,
            email: user.email,
            balance: Number(user.balance),
            role: user.role,
          },
        },
        { "Set-Cookie": services.makeSessionCookieHeader(user.id) }
      ),
      true
    );
  }

  // --- Auth: Logout ---
  if (pathname === "/api/auth/logout" && req.method === "POST") {
    return (
      sendJson(res, 200, { ok: true }, { "Set-Cookie": services.makeClearCookieHeader() }),
      true
    );
  }

  // --- Auth: Forgot Password ---
  if (pathname === "/api/launcher/auth/forgetpassword" && req.method === "POST") {
    const body = await readBody(req);
    const identifier = String(body.email || "").trim().toLowerCase();
    const user = await db.queryOne(
      "SELECT email, username FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)",
      [identifier, identifier]
    );
    if (user) {
      await services.sendEmail({
        to: user.email,
        subject: "Khôi phục mật khẩu GRANDRP",
        html: `<p>Xin chào <b>${user.username}</b>, yêu cầu đặt lại mật khẩu của bạn đã được ghi nhận.</p>`,
      });
    }
    return (
      sendJson(res, 200, {
        ok: true,
        message: "Nếu tài khoản tồn tại, liên kết đặt lại mật khẩu đã được gửi tới email.",
      }),
      true
    );
  }

  // --- Auth: Login History ---
  if (pathname === "/api/auth/login-history" && req.method === "GET") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const rawLimit = Number(parsedUrl.searchParams.get("limit"));
    const limit = Math.min(50, Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 30));
    const rows = await db.query(
      `SELECT id, status, login_source, user_agent, ip_address, created_at FROM login_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ${limit}`,
      [user.id]
    );
    return sendJson(res, 200, { history: rows }), true;
  }

  // --- Auth: Change Email ---
  if (pathname === "/api/auth/change-email" && req.method === "PUT") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const fullUser = await db.queryOne("SELECT * FROM users WHERE id = ?", [user.id]);
    const body = await readBody(req);
    const currentEmail = String(body.currentEmail || "").trim().toLowerCase();
    const newEmail = String(body.newEmail || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (fullUser.email.toLowerCase() !== currentEmail) {
      return sendJson(res, 400, { error: "Email hiện tại không đúng" }), true;
    }
    if (!db.verifyPassword(password, fullUser.password_hash)) {
      return sendJson(res, 400, { error: "Mật khẩu xác nhận không đúng" }), true;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      return sendJson(res, 400, { error: "Email mới không hợp lệ" }), true;
    }
    await db.query("UPDATE users SET email = ? WHERE id = ?", [newEmail, user.id]);
    return sendJson(res, 200, { message: "Đã cập nhật email thành công" }), true;
  }

  // --- Auth: Change Password ---
  if (pathname === "/api/auth/change-password" && req.method === "PUT") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const fullUser = await db.queryOne("SELECT * FROM users WHERE id = ?", [user.id]);
    const body = await readBody(req);
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!db.verifyPassword(currentPassword, fullUser.password_hash)) {
      return sendJson(res, 400, { error: "Mật khẩu hiện tại không đúng" }), true;
    }
    if (newPassword.length < 6) {
      return sendJson(res, 400, { error: "Mật khẩu mới phải có ít nhất 6 ký tự" }), true;
    }
    await db.query("UPDATE users SET password_hash = ? WHERE id = ?", [
      db.hashPassword(newPassword),
      user.id,
    ]);
    return sendJson(res, 200, { message: "Đã đổi mật khẩu thành công" }), true;
  }

  // --- Profile + Topup Orders ---
  if (pathname === "/api/topup" && req.method === "GET") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const orders = await db.query(
      "SELECT id, code, amount, status, provider, qr_url, created_at, paid_at FROM topup_orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 10",
      [user.id]
    );
    return (
      sendJson(res, 200, {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        balance: Number(user.balance),
        role: user.role,
        orders: orders.map((o) => ({ ...o, amount: Number(o.amount) })),
      }),
      true
    );
  }

  // --- Create SePay VietQR Order ---
  if (pathname === "/api/topup/sepay" && req.method === "POST") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const body = await readBody(req);
    const amount = Math.round(Number(body.amount || 0));
    if (!Number.isFinite(amount) || amount < 10000) {
      return sendJson(res, 400, { error: "Số tiền nạp tối thiểu 10.000đ" }), true;
    }
    const code = `GRP${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const sepay = services.buildSepayQrUrl({ amount, code });
    const id = `ord-${Date.now()}`;
    await db.query(
      "INSERT INTO topup_orders (id, user_id, code, amount, status, provider, qr_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [id, user.id, code, amount, "PENDING", "sepay", sepay.qrUrl, new Date().toISOString()]
    );
    return (
      sendJson(res, 200, {
        order: {
          id,
          code,
          amount,
          status: "PENDING",
          qrUrl: sepay.qrUrl,
          bank: sepay.bank,
          account: sepay.account,
          accountName: sepay.accountName,
        },
      }),
      true
    );
  }

  // --- SePay Webhook ---
  if (pathname === "/api/webhooks/sepay" && req.method === "POST") {
    const cfg = services.getSepayConfig();
    if (!cfg.apiKey && (process.env.VERCEL || process.env.NODE_ENV === "production")) {
      return sendJson(res, 503, { error: "SEPAY_API_KEY chưa được cấu hình" }), true;
    }
    const auth = String(req.headers.authorization || "");
    if (cfg.apiKey && auth !== `Apikey ${cfg.apiKey}`) {
      return sendJson(res, 401, { error: "Invalid SePay API key" }), true;
    }
    const body = await readBody(req);
    const content = String(body.content || "").toUpperCase();
    const transferAmount = Number(body.transferAmount || 0);
    const match = content.match(/GRP[A-F0-9]{6}/);
    if (!match) return sendJson(res, 200, { ignored: true }), true;

    const order = await db.queryOne("SELECT * FROM topup_orders WHERE code = ? AND status = 'PENDING'", [
      match[0],
    ]);
    if (!order || transferAmount < Number(order.amount)) {
      return sendJson(res, 200, { ignored: true }), true;
    }

    await db.query("UPDATE topup_orders SET status = 'PAID', paid_at = ? WHERE id = ?", [
      new Date().toISOString(),
      order.id,
    ]);
    await db.query("UPDATE users SET balance = balance + ? WHERE id = ?", [
      Number(order.amount),
      order.user_id,
    ]);
    return sendJson(res, 200, { success: true, credited: Number(order.amount) }), true;
  }

  // --- Admin Panel APIs (Strictly role === 'admin') ---
  if (pathname.startsWith("/api/admin/")) {
    const user = await getCurrentUser(req);
    if (!user || user.role !== "admin") {
      return sendJson(res, 403, { error: "Chỉ tài khoản Admin mới có quyền truy cập" }), true;
    }

    if (pathname === "/api/admin/overview" && req.method === "GET") {
      const users = await db.query(
        "SELECT id, username, name, email, balance, role, created_at FROM users ORDER BY created_at DESC"
      );
      const orders = await db.query(
        "SELECT o.*, u.username FROM topup_orders o LEFT JOIN users u ON o.user_id = u.id ORDER BY o.created_at DESC LIMIT 30"
      );
      const settings = await db.query("SELECT setting_key, setting_value FROM site_settings");
      const shields = await db.query("SELECT id, name, code, status, valid_requests, blocked_requests FROM shield_servers");
      return (
        sendJson(res, 200, {
          users: users.map((u) => ({ ...u, balance: Number(u.balance) })),
          orders: orders.map((o) => ({ ...o, amount: Number(o.amount) })),
          settings,
          shields,
          dbType: db.getDbType(),
        }),
        true
      );
    }

    if (pathname.startsWith("/api/admin/users/") && req.method === "PATCH") {
      const uid = pathname.replace("/api/admin/users/", "");
      const body = await readBody(req);
      if (body.balance !== undefined) {
        await db.query("UPDATE users SET balance = ? WHERE id = ?", [
          Math.max(0, Math.round(Number(body.balance))),
          uid,
        ]);
      }
      if (body.role === "admin" || body.role === "user") {
        await db.query("UPDATE users SET role = ? WHERE id = ?", [body.role, uid]);
      }
      return sendJson(res, 200, { ok: true }), true;
    }

    if (pathname.startsWith("/api/admin/topups/") && pathname.endsWith("/approve") && req.method === "POST") {
      const oid = pathname.slice("/api/admin/topups/".length, -"/approve".length);
      const order = await db.queryOne("SELECT * FROM topup_orders WHERE id = ?", [oid]);
      if (!order) return sendJson(res, 404, { error: "Không tìm thấy đơn nạp" }), true;
      if (order.status === "PAID") return sendJson(res, 400, { error: "Đơn đã được duyệt" }), true;
      await db.query("UPDATE topup_orders SET status = 'PAID', paid_at = ? WHERE id = ?", [
        new Date().toISOString(),
        oid,
      ]);
      await db.query("UPDATE users SET balance = balance + ? WHERE id = ?", [
        Number(order.amount),
        order.user_id,
      ]);
      return sendJson(res, 200, { ok: true }), true;
    }

    if (pathname === "/api/admin/settings" && req.method === "PUT") {
      const body = await readBody(req);
      for (const [k, v] of Object.entries(body)) {
        const exists = await db.queryOne("SELECT setting_key FROM site_settings WHERE setting_key = ?", [k]);
        if (exists) {
          await db.query("UPDATE site_settings SET setting_value = ? WHERE setting_key = ?", [String(v), k]);
        } else {
          await db.query("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)", [k, String(v)]);
        }
      }
      return sendJson(res, 200, { ok: true }), true;
    }
  }

  // --- Launcher Session & Verify ---
  if (pathname === "/api/launcher/session" && req.method === "POST") {
    const body = await readBody(req);
    const code = String(body.code || "").trim().toLowerCase();
    const username = String(body.username || "").trim();
    const ttlSeconds = Math.min(86400, Math.max(60, Number(body.ttlSeconds || 3600)));

    if (!code) return sendJson(res, 400, { error: "Thiếu code server" }), true;
    if (!username) return sendJson(res, 400, { error: "Thiếu tên tài khoản" }), true;

    const tenant = await db.queryOne("SELECT * FROM shield_servers WHERE code = ?", [code]);
    if (!tenant) return sendJson(res, 404, { error: "Không tìm thấy Shield server" }), true;
    if (tenant.status !== "ACTIVE") return sendJson(res, 503, { error: "Shield server đang tạm ngưng" }), true;

    const clientIp = String(body.ip || getClientIp(req)).split(":")[0].replace(/^::ffff:/, "").trim();
    const unlockToken = signUnlockToken(tenant, username, clientIp, ttlSeconds);
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();

    const map = playerAllowlists.get(tenant.code) || new Map();
    map.set(clientIp, { expiresAt: Date.now() + ttlSeconds * 1000, name: username });
    playerAllowlists.set(tenant.code, map);

    return (
      sendJson(res, 200, {
        ok: true,
        code: tenant.code,
        username,
        ip: clientIp,
        unlockToken,
        expiresAt,
        cdnUrl: tenant.cdn_url,
        headerName: "X-Citizen-Token",
      }),
      true
    );
  }

  if (pathname === "/api/launcher/verify" && req.method === "POST") {
    const body = await readBody(req);
    const code = String(body.code || "").trim().toLowerCase();
    const token = String(body.unlockToken || req.headers["x-citizen-token"] || "");
    const ip = body.ip ? String(body.ip).trim() : null;
    const tenant = await db.queryOne("SELECT * FROM shield_servers WHERE code = ?", [code]);
    if (!tenant) return sendJson(res, 404, { error: "Không tìm thấy Shield server" }), true;
    const verdict = verifyUnlockToken(tenant, token, ip);
    if (!verdict.valid) return sendJson(res, 403, { valid: false, reason: verdict.reason }), true;
    return sendJson(res, 200, { valid: true, username: verdict.username, exp: verdict.exp }), true;
  }

  // --- FXServer Lua Heartbeat ---
  if (pathname === "/api/shield/heartbeat" && req.method === "POST") {
    const secret = String(req.headers["x-shield-secret"] || "");
    const tenant = await db.queryOne("SELECT * FROM shield_servers WHERE sync_secret = ?", [secret]);
    if (!tenant) return sendJson(res, 401, { error: "Invalid x-shield-secret" }), true;

    const body = await readBody(req);
    const ips = Array.isArray(body.ips) ? body.ips : [];
    const map = playerAllowlists.get(tenant.code) || new Map();
    const ttl = Date.now() + 90 * 1000;
    for (const rawIp of ips) {
      const cleanIp = String(rawIp || "").split(":")[0].replace(/^::ffff:/, "").trim();
      if (cleanIp) map.set(cleanIp, { expiresAt: ttl });
    }
    if (body.removeIp) {
      map.delete(String(body.removeIp).split(":")[0].replace(/^::ffff:/, "").trim());
    }
    playerAllowlists.set(tenant.code, map);
    return sendJson(res, 200, { ok: true, activeIps: map.size }), true;
  }

  // --- Shield CRUD & Tools ---
  if (pathname === "/api/shield" && req.method === "GET") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;

    const rows =
      user.role === "admin"
        ? await db.query("SELECT * FROM shield_servers ORDER BY created_at DESC")
        : await db.query("SELECT * FROM shield_servers WHERE owner_id = ? ORDER BY created_at DESC", [
            user.id,
          ]);

    const servers = [];
    for (const r of rows) {
      const blocks = await db.query(
        "SELECT id, ip, path, reason, created_at FROM shield_blocks WHERE server_id = ? ORDER BY created_at DESC LIMIT 20",
        [r.id]
      );
      servers.push(mapShieldRow(r, blocks));
    }
    return (
      sendJson(res, 200, {
        liveProxy: true,
        dbType: db.getDbType(),
        r2Enabled: services.isR2Configured(),
        balance: Number(user.balance),
        monthlyPrice: MONTHLY_PRICE,
        limit: SERVER_LIMIT,
        servers,
      }),
      true
    );
  }

  if (pathname === "/api/shield" && req.method === "POST") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;

    const body = await readBody(req);
    const name = String(body.name || "").trim();
    const originHost = String(body.originHost || "").trim();
    const originPort = String(body.originPort || "30120").trim() || "30120";
    const originProto = body.originProto === "https" ? "https" : "http";

    if (!name) return sendJson(res, 400, { error: "Vui lòng nhập tên server" }), true;
    if (!originHost) return sendJson(res, 400, { error: "Vui lòng nhập Origin Host" }), true;
    if (isBlockedOriginHost(originHost)) {
      return (
        sendJson(res, 400, {
          error: "Origin Host không hợp lệ (hãy dùng IP Public hoặc domain thật, không dùng IP nội bộ/LAN)",
        }),
        true
      );
    }
    if (!/^\d{1,5}$/.test(originPort) || Number(originPort) < 1 || Number(originPort) > 65535) {
      return sendJson(res, 400, { error: "Port không hợp lệ (1–65535)" }), true;
    }

    const cntRow = await db.queryOne("SELECT COUNT(*) as cnt FROM shield_servers");
    if (Number(cntRow?.cnt || 0) >= SERVER_LIMIT) {
      return sendJson(res, 400, { error: `Đã đạt giới hạn ${SERVER_LIMIT} server` }), true;
    }
    if (Number(user.balance) < MONTHLY_PRICE) {
      return sendJson(res, 400, { error: "Số dư không đủ để tạo Shield CDN mới" }), true;
    }

    let code = normalizeCode(body.code, name);
    const dup = await db.queryOne("SELECT id FROM shield_servers WHERE code = ?", [code]);
    if (dup) code = `${code}-${generateKey(4).toLowerCase()}`;

    const cdnHost = PUBLIC_DOMAIN;
    const cdnUrl = `https://${PUBLIC_DOMAIN}/t/${code}/files`;
    const cdnKey = generateKey(24);
    const masterKey = generateHexKey(32);
    const syncSecret = generateKey(32);
    const id = `sh-${Date.now()}`;
    const now = new Date();
    const nextBilling = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 30);

    await db.query(
      `INSERT INTO shield_servers (
        id, owner_id, name, code, cdn_host, cdn_url, cdn_key, master_key, sync_secret,
        origin_host, origin_port, origin_proto, status, strict_mode, allowlist_mode,
        require_citizen_token, rate_limit_per_sec, monthly_fee, valid_requests,
        cache_hits, blocked_requests, cache_hit_rate, created_at, next_billing_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        user.id,
        name,
        code,
        cdnHost,
        cdnUrl,
        cdnKey,
        masterKey,
        syncSecret,
        originHost,
        originPort,
        originProto,
        "ACTIVE",
        1,
        0,
        1,
        60,
        MONTHLY_PRICE,
        0,
        0,
        0,
        100,
        now.toISOString(),
        nextBilling.toISOString(),
      ]
    );

    const nextBalance = Number(user.balance) - MONTHLY_PRICE;
    await db.query("UPDATE users SET balance = ? WHERE id = ?", [nextBalance, user.id]);
    const row = await db.queryOne("SELECT * FROM shield_servers WHERE id = ?", [id]);
    return sendJson(res, 200, { server: mapShieldRow(row, []), balance: nextBalance }), true;
  }

  if (pathname.startsWith("/api/shield/") && pathname.endsWith("/resource-key") && req.method === "POST") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const id = pathname.slice("/api/shield/".length, -"/resource-key".length);
    const target = await db.queryOne("SELECT * FROM shield_servers WHERE id = ?", [id]);
    if (!target) return sendJson(res, 404, { error: "Không tìm thấy server" }), true;
    if (user.role !== "admin" && target.owner_id !== user.id) {
      return sendJson(res, 403, { error: "Forbidden" }), true;
    }
    const body = await readBody(req);
    const resourceName = String(body.resourceName || "").trim();
    const algo = body.algo === "chacha20-poly1305" ? "chacha20-poly1305" : "aes-256-gcm";
    if (!resourceName) return sendJson(res, 400, { error: "Vui lòng nhập tên resource" }), true;

    const resourceKey = deriveResourceKey(target.master_key, resourceName);
    return (
      sendJson(res, 200, {
        resourceName,
        algorithm: algo,
        resourceKey,
        cliCommand: `node server/resource-crypt.js encrypt ./resources/${resourceName} ./dist/${resourceName} --key ${target.master_key} --resource ${resourceName} --algo ${algo} --all`,
      }),
      true
    );
  }

  if (pathname.startsWith("/api/shield/") && pathname.endsWith("/encrypt-file") && req.method === "POST") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const id = pathname.slice("/api/shield/".length, -"/encrypt-file".length);
    const target = await db.queryOne("SELECT * FROM shield_servers WHERE id = ?", [id]);
    if (!target) return sendJson(res, 404, { error: "Không tìm thấy server" }), true;
    if (user.role !== "admin" && target.owner_id !== user.id) {
      return sendJson(res, 403, { error: "Forbidden" }), true;
    }

    const body = await readBody(req, 25 * 1024 * 1024);
    const fileName = path.basename(String(body.fileName || ""));
    const base64 = String(body.base64 || "");
    const resourceName = String(body.resourceName || "").trim();
    const algo = body.algo === "chacha20-poly1305" ? "chacha20-poly1305" : "aes-256-gcm";
    const encryptAll = Boolean(body.encryptAll);

    if (!fileName || !base64 || !resourceName) {
      return sendJson(res, 400, { error: "Thiếu fileName, base64 hoặc resourceName" }), true;
    }
    if (fileName.toLowerCase() === "fxmanifest.lua" || fileName.toLowerCase() === "__resource.lua") {
      return sendJson(res, 200, { skipped: true, reason: "Không mã hóa file manifest" }), true;
    }

    const allowedExts = [".lua", ".js", ".html", ".css", ".json", ".txt", ".xml"];
    const binaryExts = [".rpf", ".yft", ".ytd", ".ydr", ".ymap", ".ytyp"];
    const ext = path.extname(fileName).toLowerCase();
    if (!allowedExts.includes(ext) && (!encryptAll || !binaryExts.includes(ext))) {
      return (
        sendJson(res, 200, {
          skipped: true,
          reason: encryptAll
            ? "Định dạng file không được hỗ trợ"
            : "File nhị phân cần bật tùy chọn --all để mã hóa",
        }),
        true
      );
    }

    const plainBuf = Buffer.from(base64, "base64");
    const resourceKeyHex = deriveResourceKey(target.master_key, resourceName);
    const key32 = Buffer.from(resourceKeyHex, "hex");
    const iv = crypto.randomBytes(12);
    const isChaCha = algo === "chacha20-poly1305";
    const cipher = crypto.createCipheriv(algo, key32, iv, { authTagLength: 16 });
    const enc = Buffer.concat([cipher.update(plainBuf), cipher.final()]);
    const tag = cipher.getAuthTag();
    const header = Buffer.from(isChaCha ? "GRPC" : "GRPE");
    const finalBuf = Buffer.concat([header, iv, tag, enc]);

    const r2Result = await services.uploadToR2({
      key: `shield/${target.code}/${resourceName}/encrypted_${fileName}`,
      body: finalBuf,
    });

    return (
      sendJson(res, 200, {
        success: true,
        fileName,
        algorithm: algo,
        header: header.toString("ascii"),
        originalSize: plainBuf.length,
        encryptedSize: finalBuf.length,
        resourceKey: resourceKeyHex,
        storage: r2Result.mode,
        encryptedData: finalBuf.toString("base64"),
      }),
      true
    );
  }

  if (pathname.startsWith("/api/shield/") && pathname.endsWith("/obfuscate-lua") && req.method === "POST") {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const id = pathname.slice("/api/shield/".length, -"/obfuscate-lua".length);
    const target = await db.queryOne("SELECT * FROM shield_servers WHERE id = ?", [id]);
    if (!target) return sendJson(res, 404, { error: "Không tìm thấy server" }), true;
    if (user.role !== "admin" && target.owner_id !== user.id) {
      return sendJson(res, 403, { error: "Forbidden" }), true;
    }
    const body = await readBody(req);
    const code = String(body.code || "");
    const level = body.level === "low" ? "low" : "high";
    if (!code.trim()) return sendJson(res, 400, { error: "Vui lòng nhập code Lua cần bảo vệ" }), true;
    return (
      sendJson(res, 200, {
        ok: true,
        engine: "RC4 String Pool + FiveM Lua 5.4",
        level,
        obfuscated: obfuscateLua(code, { level }),
      }),
      true
    );
  }

  if (pathname.startsWith("/api/shield/")) {
    const user = await getCurrentUser(req);
    if (!user) return sendJson(res, 401, { error: "Unauthorized" }), true;
    const id = pathname.replace("/api/shield/", "");
    const target = await db.queryOne("SELECT * FROM shield_servers WHERE id = ?", [id]);
    if (!target) return sendJson(res, 404, { error: "Không tìm thấy server" }), true;
    if (user.role !== "admin" && target.owner_id !== user.id) {
      return sendJson(res, 403, { error: "Forbidden" }), true;
    }
    if (req.method === "PATCH") {
      const body = await readBody(req);
      const cdnKey = body.rotateKey ? generateKey(24) : target.cdn_key;
      const masterKey = body.rotateMasterKey ? generateHexKey(32) : target.master_key;
      const status = body.status === "ACTIVE" || body.status === "PAUSED" ? body.status : target.status;
      const strictMode = typeof body.strictMode === "boolean" ? (body.strictMode ? 1 : 0) : target.strict_mode;
      const allowlistMode = typeof body.allowlistMode === "boolean" ? (body.allowlistMode ? 1 : 0) : target.allowlist_mode;
      const requireCitizenToken =
        typeof body.requireCitizenToken === "boolean"
          ? body.requireCitizenToken
            ? 1
            : 0
          : target.require_citizen_token;
      const originHost =
        typeof body.originHost === "string" && body.originHost.trim()
          ? body.originHost.trim()
          : target.origin_host;
      const originPort =
        typeof body.originPort === "string" && /^\d{1,5}$/.test(body.originPort.trim())
          ? body.originPort.trim()
          : target.origin_port;
      const originProto =
        body.originProto === "http" || body.originProto === "https"
          ? body.originProto
          : target.origin_proto;

      if (body.clearCache) {
        for (const k of memCache.keys()) {
          if (k.startsWith(`${target.code}:`)) memCache.delete(k);
        }
        fs.rmSync(path.join(CACHE_DIR, target.code), { recursive: true, force: true });
      }

      await db.query(
        `UPDATE shield_servers SET cdn_key = ?, master_key = ?, status = ?, strict_mode = ?,
         allowlist_mode = ?, require_citizen_token = ?, origin_host = ?, origin_port = ?, origin_proto = ?
         WHERE id = ?`,
        [
          cdnKey,
          masterKey,
          status,
          strictMode,
          allowlistMode,
          requireCitizenToken,
          originHost,
          originPort,
          originProto,
          id,
        ]
      );
      const updated = await db.queryOne("SELECT * FROM shield_servers WHERE id = ?", [id]);
      const blocks = await db.query(
        "SELECT id, ip, path, reason, created_at FROM shield_blocks WHERE server_id = ? ORDER BY created_at DESC LIMIT 20",
        [id]
      );
      return sendJson(res, 200, { server: mapShieldRow(updated, blocks) }), true;
    }
    if (req.method === "DELETE") {
      await db.query("DELETE FROM shield_blocks WHERE server_id = ?", [id]);
      await db.query("DELETE FROM shield_servers WHERE id = ?", [id]);
      if (target) fs.rmSync(path.join(CACHE_DIR, target.code), { recursive: true, force: true });
      return sendJson(res, 200, { ok: true }), true;
    }
  }

  // --- FiveM CDN Reverse Proxy & Anti-Dump ---
  const { tenant, filesPath } = await resolveTenantFromRequest(req, pathname);
  if (tenant) {
    if (tenant.status !== "ACTIVE") {
      return sendJson(res, 503, { error: "Shield CDN is paused" }), true;
    }
    const verdict = inspectAntiDump(tenant, req, filesPath);
    if (!verdict.allowed) {
      await recordBlock(tenant, getClientIp(req), filesPath, verdict.reason);
      return (
        sendJson(res, verdict.status, {
          blocked: true,
          shield: "GrandRP Anti-Dump",
          reason: verdict.reason,
        }),
        true
      );
    }
    await proxyAndCache(tenant, filesPath, res);
    return true;
  }

  return false;
}

module.exports = { handleApiRequest };
