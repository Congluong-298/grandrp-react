const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

let pgPool = null;
let mysqlPool = null;
let sqliteDb = null;
let initPromise = null;

function getDatabaseUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    ""
  );
}

function getDbType() {
  const url = getDatabaseUrl();
  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) return "postgres";
  if (url.startsWith("mysql://")) return "mysql";
  return "sqlite";
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, hash] = storedHash.split(":");
  const derived = crypto.scryptSync(String(password), salt, 64);
  const hashBuf = Buffer.from(hash, "hex");
  if (derived.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(derived, hashBuf);
}

function toPgPlaceholders(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

async function getConnection() {
  const type = getDbType();
  const dbUrl = getDatabaseUrl();
  if (type === "postgres") {
    if (!pgPool) {
      const { Pool } = require("pg");
      pgPool = new Pool({
        connectionString: dbUrl,
        ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
      });
    }
    return { type, client: pgPool };
  }

  if (type === "mysql") {
    if (!mysqlPool) {
      const mysql = require("mysql2/promise");
      mysqlPool = mysql.createPool(dbUrl);
    }
    return { type, client: mysqlPool };
  }

  if (!sqliteDb) {
    const { DatabaseSync } = require("node:sqlite");
    const dataDir = process.env.VERCEL
      ? "/tmp"
      : path.join(__dirname, "data");
    fs.mkdirSync(dataDir, { recursive: true });
    const dbPath = path.join(dataDir, "grandrp.db");
    sqliteDb = new DatabaseSync(dbPath);
  }
  return { type: "sqlite", client: sqliteDb };
}

async function query(sql, params = []) {
  const { type, client } = await getConnection();
  if (type === "postgres") {
    const res = await client.query(toPgPlaceholders(sql), params);
    return res.rows;
  }
  if (type === "mysql") {
    const [rows] = await client.execute(sql, params);
    return Array.isArray(rows) ? rows : [];
  }
  const stmt = client.prepare(sql);
  const trimmed = sql.trim().toUpperCase();
  if (trimmed.startsWith("SELECT") || trimmed.startsWith("PRAGMA")) {
    return stmt.all(...params);
  }
  stmt.run(...params);
  return [];
}

async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

async function execStatements(sqlText) {
  const cleaned = sqlText.replace(/^\s*--.*$/gm, "");
  const statements = cleaned
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    await query(stmt);
  }
}

async function seedDefaults() {
  // 1) Private Admin Account (configured via .env or default owner@grandrp-vn.vercel.app)
  const adminUsername = (process.env.ADMIN_USERNAME || "admin_owner").trim();
  const adminEmail = (process.env.ADMIN_EMAIL || "owner@grandrp-vn.vercel.app").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "GrandRP@Admin2026!";

  const existingAdmin = await queryOne(
    "SELECT id FROM users WHERE email = ? OR username = ?",
    [adminEmail, adminUsername]
  );
  if (!existingAdmin) {
    await query(
      "INSERT INTO users (id, username, name, email, password_hash, balance, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        "u-owner",
        adminUsername,
        "Admin Owner",
        adminEmail,
        hashPassword(adminPassword),
        500000000,
        "admin",
        new Date().toISOString(),
      ]
    );
  }

  // 2) Default site_settings
  const defaultSettings = {
    landing_enjoy: JSON.stringify({
      title: "Chọn xe của bạn sau khi đăng ký",
      subtitle: "ở cấp độ 3",
      image: "/landing/img/car.png",
      btnText: "chọn xe",
    }),
    landing_promo: JSON.stringify({
      play: "CHƠI NGAY",
      use: "DÙNG MÃ KHUYẾN MÃI",
      code: "GRANDNOW",
      amount: "NHẬN $25 000",
      image: "/landing/img/promocode.png",
      btnText: "BẮT ĐẦU CHƠI",
    }),
    social_discord: "https://discord.gg/grandrpvn",
    social_youtube: "https://www.youtube.com/@GrandRPVN",
    social_tiktok: "https://www.tiktok.com/@grandrpvn",
    social_facebook: "https://www.facebook.com/grandrpvn",
  };

  for (const [k, v] of Object.entries(defaultSettings)) {
    const row = await queryOne("SELECT setting_key FROM site_settings WHERE setting_key = ?", [k]);
    if (!row) {
      await query("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)", [k, v]);
    }
  }

  // 3) Default leaderboard rows if empty
  const lbCount = await queryOne("SELECT COUNT(*) as cnt FROM leaderboard_entries");
  if (!lbCount || Number(lbCount.cnt) === 0) {
    const seedRows = [
      ["rich", 1, "Khoi_Nguyen", "Apex Syndicate", 1845000000],
      ["rich", 2, "Thanh_Do", "Saigon Drift", 1420000000],
      ["rich", 3, "Huy_Hoang", "Vanguard", 985000000],
      ["rich", 4, "Linh_Tran", "Midnight Club", 740000000],
      ["rich", 5, "Duc_Anh", "Apex Syndicate", 615000000],
      ["online", 1, "Nam_Phong", "LSPD · Thượng tá", 1840],
      ["online", 2, "Huy_Hoang", "Vanguard", 1625],
      ["online", 3, "Bao_Ngoc", "EMS · Bác sĩ trưởng", 1490],
      ["crew", 1, "Apex Syndicate", "42 thành viên", 94800],
      ["crew", 2, "Saigon Drift", "38 thành viên", 86200],
      ["crew", 3, "Vanguard", "35 thành viên", 79450],
      ["race", 1, "Thanh_Do", "Vinewood Touge", 82415],
      ["race", 2, "Tuan_Kiet", "Vinewood Touge", 83190],
      ["race", 3, "Linh_Tran", "Vinewood Touge", 84052],
      ["level", 1, "Huy_Hoang", "Vanguard", 68],
      ["level", 2, "Nam_Phong", "LSPD", 64],
      ["level", 3, "Khoi_Nguyen", "Apex Syndicate", 61],
      ["level", 10, "Bii_long", "Bii Long", 61],
    ];
    for (let i = 0; i < seedRows.length; i++) {
      const [boardId, rankPos, name, sub, value] = seedRows[i];
      await query(
        "INSERT INTO leaderboard_entries (id, board_id, rank_pos, name, sub, value) VALUES (?, ?, ?, ?, ?, ?)",
        [`lb-${i + 1}`, boardId, rankPos, name, sub, value]
      );
    }
  }

  // 4) Seed default Shield server if empty & migrate legacy grandrp.vn URLs
  const domain = process.env.SHIELD_DOMAIN || "grandrp-vn.vercel.app";
  const legacyRows = await query(
    "SELECT id, code, cdn_url FROM shield_servers WHERE cdn_url LIKE '%grandrp.vn%'"
  );
  for (const row of legacyRows) {
    await query("UPDATE shield_servers SET cdn_host = ?, cdn_url = ? WHERE id = ?", [
      domain,
      `https://${domain}/t/${row.code}/files`,
      row.id,
    ]);
  }

  const shCount = await queryOne("SELECT COUNT(*) as cnt FROM shield_servers");
  if (!shCount || Number(shCount.cnt) === 0) {
    const now = new Date();
    const nextBilling = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 18);
    await query(
      `INSERT INTO shield_servers (
        id, owner_id, name, code, cdn_host, cdn_url, cdn_key, master_key, sync_secret,
        origin_host, origin_port, origin_proto, status, strict_mode, allowlist_mode,
        require_citizen_token, rate_limit_per_sec, monthly_fee, valid_requests,
        cache_hits, blocked_requests, cache_hit_rate, created_at, next_billing_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        "sh-stakerp",
        "u-owner",
        "stakerp",
        "stakerp",
        domain,
        `https://${domain}/t/stakerp/files`,
        "k9f2Qv7pXn3wLtB8sZ1aRcYd",
        crypto.randomBytes(32).toString("hex"),
        crypto.randomBytes(24).toString("hex"),
        "103.45.233.227",
        "30120",
        "http",
        "ACTIVE",
        1,
        0,
        1,
        60,
        299000,
        148920,
        146537,
        412,
        98.4,
        now.toISOString(),
        nextBilling.toISOString(),
      ]
    );
    await query(
      "INSERT INTO shield_blocks (id, server_id, ip, path, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [
        "blk-seed-1",
        "sh-stakerp",
        "14.231.88.19",
        "/files/es_extended/client/main.lua",
        "Missing CitizenFX User-Agent (Dump attempt)",
        now.toISOString(),
      ]
    );
  }
}

async function initDb() {
  if (!initPromise) {
    initPromise = (async () => {
      const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
      await execStatements(schema);
      await seedDefaults();
    })();
  }
  return initPromise;
}

module.exports = {
  getDbType,
  initDb,
  query,
  queryOne,
  hashPassword,
  verifyPassword,
};
