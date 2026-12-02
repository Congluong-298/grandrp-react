const USERS_KEY = "grandrp_mock_users_v1";
const SESSION_KEY = "grandrp_mock_session_v1";
const HISTORY_KEY = "grandrp_mock_history_v1";
const SHIELD_KEY = "grandrp_mock_shield_v1";
const SHIELD_PRICE = 299000;
const SHIELD_LIMIT = 10;

const DEFAULT_USERS = [
  {
    id: "u-demo",
    username: "grand_player",
    name: "Nguyễn Minh Khôi",
    email: "demo@grandrp-vn.vercel.app",
    password: "123456",
    balance: 300000000,
    role: "user",
  },
  {
    id: "u-admin",
    username: "admin",
    name: "Quản trị viên",
    email: "admin@grandrp-vn.vercel.app",
    password: "123456",
    balance: 9999999,
    role: "admin",
  },
];

const DEFAULT_HISTORY = [
  {
    id: "h-1",
    status: "success",
    login_source: "launcher",
    user_agent: "GrandRP Launcher/2.4.1 (Windows NT 10.0; Win64)",
    ip_address: "113.161.72.104",
    created_at: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
  },
  {
    id: "h-2",
    status: "success",
    login_source: "web",
    user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0",
    ip_address: "113.161.72.104",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: "h-3",
    status: "failed",
    login_source: "web",
    user_agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/131.0.0.0",
    ip_address: "171.244.18.92",
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

const LEADERBOARD_DATA = {
  updatedAt: new Date().toISOString(),
  sample: true,
  boards: [
    {
      id: "rich",
      unit: "money",
      rows: [
        { rank: 1, name: "Khoi_Nguyen", sub: "Apex Syndicate", value: 1845000000 },
        { rank: 2, name: "Thanh_Do", sub: "Saigon Drift", value: 1420000000 },
        { rank: 3, name: "Huy_Hoang", sub: "Vanguard", value: 985000000 },
        { rank: 4, name: "Linh_Tran", sub: "Midnight Club", value: 740000000 },
        { rank: 5, name: "Duc_Anh", sub: "Apex Syndicate", value: 615000000 },
        { rank: 6, name: "Minh_Vu", sub: "BlackLotus", value: 492000000 },
        { rank: 7, name: "Quoc_Bao", sub: "Vanguard", value: 380000000 },
        { rank: 8, name: "Tuan_Kiet", sub: "Saigon Drift", value: 310000000 },
        { rank: 9, name: "Gia_Hung", sub: "Tự do", value: 245000000 },
        { rank: 10, name: "Hai_Dang", sub: "Midnight Club", value: 198000000 },
      ],
    },
    {
      id: "online",
      unit: "hours",
      rows: [
        { rank: 1, name: "Nam_Phong", sub: "LSPD · Thượng tá", value: 1840 },
        { rank: 2, name: "Huy_Hoang", sub: "Vanguard", value: 1625 },
        { rank: 3, name: "Bao_Ngoc", sub: "EMS · Bác sĩ trưởng", value: 1490 },
        { rank: 4, name: "Khoi_Nguyen", sub: "Apex Syndicate", value: 1310 },
        { rank: 5, name: "Trung_Hieu", sub: "Thợ máy Los Santos", value: 1185 },
        { rank: 6, name: "Phuong_Thao", sub: "Weazel News", value: 1040 },
        { rank: 7, name: "Duc_Anh", sub: "Apex Syndicate", value: 960 },
        { rank: 8, name: "Quang_Huy", sub: "LSPD", value: 890 },
        { rank: 9, name: "Tuan_Kiet", sub: "Saigon Drift", value: 815 },
        { rank: 10, name: "Minh_Tri", sub: "Tự do", value: 760 },
      ],
    },
    {
      id: "crew",
      unit: "points",
      rows: [
        { rank: 1, name: "Apex Syndicate", sub: "42 thành viên", value: 94800 },
        { rank: 2, name: "Saigon Drift", sub: "38 thành viên", value: 86200 },
        { rank: 3, name: "Vanguard", sub: "35 thành viên", value: 79450 },
        { rank: 4, name: "Midnight Club", sub: "29 thành viên", value: 68100 },
        { rank: 5, name: "BlackLotus", sub: "24 thành viên", value: 57900 },
        { rank: 6, name: "RedDragon VN", sub: "22 thành viên", value: 49300 },
        { rank: 7, name: "Phantom Crew", sub: "19 thành viên", value: 41200 },
        { rank: 8, name: "NightWalkers", sub: "18 thành viên", value: 36800 },
        { rank: 9, name: "Brotherhood", sub: "15 thành viên", value: 29500 },
        { rank: 10, name: "Outlaws", sub: "14 thành viên", value: 24100 },
      ],
    },
    {
      id: "race",
      unit: "time_ms",
      rows: [
        { rank: 1, name: "Thanh_Do", sub: "Vinewood Touge", value: 82415 },
        { rank: 2, name: "Tuan_Kiet", sub: "Vinewood Touge", value: 83190 },
        { rank: 3, name: "Linh_Tran", sub: "Vinewood Touge", value: 84052 },
        { rank: 4, name: "Hai_Dang", sub: "Vinewood Touge", value: 85310 },
        { rank: 5, name: "Khoi_Nguyen", sub: "Vinewood Touge", value: 86128 },
        { rank: 6, name: "Quoc_Bao", sub: "Vinewood Touge", value: 87440 },
        { rank: 7, name: "Gia_Hung", sub: "Vinewood Touge", value: 88205 },
        { rank: 8, name: "Minh_Vu", sub: "Vinewood Touge", value: 89012 },
        { rank: 9, name: "Duc_Anh", sub: "Vinewood Touge", value: 90155 },
        { rank: 10, name: "Nam_Phong", sub: "Vinewood Touge", value: 91480 },
      ],
    },
    {
      id: "level",
      unit: "level",
      rows: [
        { rank: 1, name: "Huy_Hoang", sub: "Vanguard", value: 68 },
        { rank: 2, name: "Nam_Phong", sub: "LSPD", value: 64 },
        { rank: 3, name: "Khoi_Nguyen", sub: "Apex Syndicate", value: 61 },
        { rank: 4, name: "Bao_Ngoc", sub: "EMS", value: 57 },
        { rank: 5, name: "Thanh_Do", sub: "Saigon Drift", value: 54 },
        { rank: 6, name: "Linh_Tran", sub: "Midnight Club", value: 51 },
        { rank: 7, name: "Duc_Anh", sub: "Apex Syndicate", value: 48 },
        { rank: 8, name: "Trung_Hieu", sub: "Thợ máy", value: 45 },
        { rank: 9, name: "Minh_Vu", sub: "BlackLotus", value: 42 },
        { rank: 10, name: "Phuong_Thao", sub: "Weazel News", value: 39 },
      ],
    },
  ],
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage errors
  }
}

function getUsers() {
  const users = readJSON(USERS_KEY, null);
  if (Array.isArray(users) && users.length > 0) return users;
  writeJSON(USERS_KEY, DEFAULT_USERS);
  return DEFAULT_USERS;
}

function getSessionUser() {
  const sessionId = readJSON(SESSION_KEY, null);
  if (!sessionId) return null;
  return getUsers().find((u) => u.id === sessionId) || null;
}

function appendHistory(entry) {
  const history = readJSON(HISTORY_KEY, DEFAULT_HISTORY);
  const next = [
    {
      id: "h-" + Date.now(),
      login_source: "web",
      user_agent: navigator.userAgent,
      ip_address: "127.0.0.1",
      created_at: new Date().toISOString(),
      ...entry,
    },
    ...history,
  ].slice(0, 30);
  writeJSON(HISTORY_KEY, next);
}

const DEFAULT_SHIELD_SERVERS = [
  {
    id: "sh-stakerp",
    name: "stakerp",
    code: "stakerp",
    cdnHost: "grandrp-vn.vercel.app",
    cdnUrl: "https://grandrp-vn.vercel.app/t/stakerp/files",
    cdnKey: "k9f2Qv7pXn3wLtB8sZ1aRcYd",
    originHost: "103.45.233.227",
    originPort: "30120",
    originProto: "http",
    status: "ACTIVE",
    monthlyFee: SHIELD_PRICE,
    validRequests: 148920,
    blockedRequests: 412,
    cacheHitRate: 98.4,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
    nextBillingAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 18).toISOString(),
    recentBlocks: [
      {
        id: "blk-1",
        ip: "14.231.88.19",
        path: "/files/es_extended/client/main.lua",
        reason: "Invalid CitizenFX token (Dump attempt)",
        createdAt: new Date(Date.now() - 1000 * 60 * 11).toISOString(),
      },
      {
        id: "blk-2",
        ip: "118.69.104.52",
        path: "/files/ox_inventory/web/build/index.html",
        reason: "Missing adhesive header / Non-game UA",
        createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
      },
      {
        id: "blk-3",
        ip: "42.115.203.77",
        path: "/files/grand_vehicles/stream/gtr.yft",
        reason: "Rate limit exceeded (Scraper)",
        createdAt: new Date(Date.now() - 1000 * 60 * 125).toISOString(),
      },
    ],
  },
];

function generateCdnKey(len = 24) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let out = "";
  const arr = new Uint32Array(len);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
    for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
  } else {
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function normalizeCode(raw, fallbackName) {
  const base = (raw || fallbackName || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  if (base.length >= 3) return base;
  return generateCdnKey(8).toLowerCase();
}

function getShieldServers() {
  const list = readJSON(SHIELD_KEY, null);
  if (Array.isArray(list)) return list;
  writeJSON(SHIELD_KEY, DEFAULT_SHIELD_SERVERS);
  return DEFAULT_SHIELD_SERVERS;
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

let installed = false;

export function installMockApi() {
  if (installed || typeof window === "undefined") return;
  installed = true;

  const nativeFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const urlStr = typeof input === "string" ? input : input?.url || "";
    const url = new URL(urlStr, window.location.origin);

    if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) {
      return nativeFetch(input, init);
    }

    try {
      const liveRes = await nativeFetch(input, init);
      if (liveRes.status !== 502 && liveRes.status !== 504) {
        return liveRes;
      }
    } catch {
      // fallback to localStorage mock if backend server is offline
    }

    const method = (init.method || "GET").toUpperCase();
    let body = {};
    if (init.body && typeof init.body === "string") {
      try {
        body = JSON.parse(init.body);
      } catch {
        body = {};
      }
    }

    // Small realistic delay
    await new Promise((r) => setTimeout(r, 140));

    if (url.pathname === "/api/leaderboard" && method === "GET") {
      return jsonResponse({ ...LEADERBOARD_DATA, updatedAt: new Date().toISOString() });
    }

    if (url.pathname === "/api/admin/settings" && method === "GET") {
      return jsonResponse({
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
      });
    }

    if (url.pathname === "/api/auth/register" && method === "POST") {
      const username = String(body.username || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const users = getUsers();

      if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        return jsonResponse({ error: "Tên đăng nhập đã tồn tại" }, 400);
      }
      if (users.some((u) => u.email.toLowerCase() === email)) {
        return jsonResponse({ error: "Email đã được sử dụng" }, 400);
      }

      const newUser = {
        id: "u-" + Date.now(),
        username,
        name: username,
        email,
        password,
        balance: 25000,
        role: "user",
      };
      writeJSON(USERS_KEY, [...users, newUser]);
      return jsonResponse({
        message: "Đăng ký thành công! Bạn có thể đăng nhập ngay với tài khoản vừa tạo.",
      });
    }

    if (url.pathname === "/api/auth/login" && method === "POST") {
      const identifier = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const users = getUsers();
      const user = users.find(
        (u) =>
          (u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier) &&
          u.password === password
      );
      if (!user) {
        appendHistory({ status: "failed" });
        return jsonResponse({ error: "Invalid credentials" }, 401);
      }
      writeJSON(SESSION_KEY, user.id);
      appendHistory({ status: "success" });
      return jsonResponse({
        user: {
          name: user.name,
          username: user.username,
          email: user.email,
          balance: user.balance,
          role: user.role,
        },
      });
    }

    if (url.pathname === "/api/launcher/auth/forgetpassword" && method === "POST") {
      return jsonResponse({
        ok: true,
        message: "Liên kết đặt lại mật khẩu đã được gửi tới email của bạn.",
      });
    }

    if (url.pathname === "/api/auth/logout" && method === "POST") {
      writeJSON(SESSION_KEY, null);
      return jsonResponse({ ok: true });
    }

    if (url.pathname === "/api/topup" && method === "GET") {
      const user = getSessionUser();
      if (!user) {
        return jsonResponse({ error: "Unauthorized" }, 401);
      }
      return jsonResponse({
        name: user.name,
        username: user.username,
        email: user.email,
        balance: user.balance,
        role: user.role,
      });
    }

    if (url.pathname === "/api/auth/login-history" && method === "GET") {
      const user = getSessionUser();
      if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
      const limit = Number(url.searchParams.get("limit") || 30);
      const history = readJSON(HISTORY_KEY, DEFAULT_HISTORY);
      return jsonResponse({ history: history.slice(0, limit) });
    }

    if (url.pathname === "/api/auth/change-email" && method === "PUT") {
      const user = getSessionUser();
      if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
      const currentEmail = String(body.currentEmail || "").trim().toLowerCase();
      const newEmail = String(body.newEmail || "").trim().toLowerCase();
      const password = String(body.password || "");

      if (user.email.toLowerCase() !== currentEmail) {
        return jsonResponse({ error: "Email hiện tại không đúng" }, 400);
      }
      if (user.password !== password) {
        return jsonResponse({ error: "Mật khẩu xác nhận không đúng" }, 400);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        return jsonResponse({ error: "Email mới không hợp lệ" }, 400);
      }

      const users = getUsers();
      if (users.some((u) => u.id !== user.id && u.email.toLowerCase() === newEmail)) {
        return jsonResponse({ error: "Email mới đã được sử dụng" }, 400);
      }
      writeJSON(
        USERS_KEY,
        users.map((u) => (u.id === user.id ? { ...u, email: newEmail } : u))
      );
      return jsonResponse({ message: "Đã cập nhật email thành công" });
    }

    if (url.pathname === "/api/auth/change-password" && method === "PUT") {
      const user = getSessionUser();
      if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");

      if (user.password !== currentPassword) {
        return jsonResponse({ error: "Mật khẩu hiện tại không đúng" }, 400);
      }
      if (newPassword.length < 6) {
        return jsonResponse({ error: "Mật khẩu mới phải có ít nhất 6 ký tự" }, 400);
      }

      const users = getUsers();
      writeJSON(
        USERS_KEY,
        users.map((u) => (u.id === user.id ? { ...u, password: newPassword } : u))
      );
      return jsonResponse({ message: "Đã đổi mật khẩu thành công" });
    }

    if (url.pathname === "/api/shield" && method === "GET") {
      const user = getSessionUser();
      if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
      const servers = getShieldServers();
      return jsonResponse({
        balance: user.balance,
        monthlyPrice: SHIELD_PRICE,
        limit: SHIELD_LIMIT,
        servers,
      });
    }

    if (url.pathname === "/api/shield" && method === "POST") {
      const user = getSessionUser();
      if (!user) return jsonResponse({ error: "Unauthorized" }, 401);

      const name = String(body.name || "").trim();
      const originHost = String(body.originHost || "").trim();
      const originPort = String(body.originPort || "30120").trim() || "30120";
      const originProto = body.originProto === "https" ? "https" : "http";

      if (!name) return jsonResponse({ error: "Vui lòng nhập tên server" }, 400);
      if (!originHost) return jsonResponse({ error: "Vui lòng nhập Origin Host (IP hoặc domain)" }, 400);
      if (!/^\d{1,5}$/.test(originPort) || Number(originPort) < 1 || Number(originPort) > 65535) {
        return jsonResponse({ error: "Port không hợp lệ (1–65535)" }, 400);
      }

      const servers = getShieldServers();
      if (servers.length >= SHIELD_LIMIT) {
        return jsonResponse({ error: `Đã đạt giới hạn ${SHIELD_LIMIT} server` }, 400);
      }
      if (user.balance < SHIELD_PRICE) {
        return jsonResponse({ error: "Số dư không đủ để tạo Shield CDN mới" }, 400);
      }

      let code = normalizeCode(String(body.code || "").trim(), name);
      if (servers.some((s) => s.code === code)) {
        code = `${code}-${generateCdnKey(4).toLowerCase()}`;
      }

      const cdnHost = "grandrp-vn.vercel.app";
      const newServer = {
        id: "sh-" + Date.now(),
        name,
        code,
        cdnHost,
        cdnUrl: `https://${cdnHost}/t/${code}/files`,
        cdnKey: generateCdnKey(24),
        originHost,
        originPort,
        originProto,
        status: "ACTIVE",
        monthlyFee: SHIELD_PRICE,
        validRequests: 0,
        blockedRequests: 0,
        cacheHitRate: 100,
        createdAt: new Date().toISOString(),
        nextBillingAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(),
        recentBlocks: [],
      };

      const users = getUsers();
      const nextBalance = user.balance - SHIELD_PRICE;
      writeJSON(
        USERS_KEY,
        users.map((u) => (u.id === user.id ? { ...u, balance: nextBalance } : u))
      );
      const nextServers = [newServer, ...servers];
      writeJSON(SHIELD_KEY, nextServers);

      return jsonResponse({ server: newServer, balance: nextBalance });
    }

    if (url.pathname.startsWith("/api/shield/") && method === "PATCH") {
      const user = getSessionUser();
      if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
      const id = url.pathname.replace("/api/shield/", "");
      const servers = getShieldServers();
      const target = servers.find((s) => s.id === id);
      if (!target) return jsonResponse({ error: "Không tìm thấy server" }, 404);

      const updated = { ...target };
      if (body.rotateKey) {
        updated.cdnKey = generateCdnKey(24);
      }
      if (body.status === "ACTIVE" || body.status === "PAUSED") {
        updated.status = body.status;
      }
      if (typeof body.originHost === "string" && body.originHost.trim()) {
        updated.originHost = body.originHost.trim();
      }
      if (typeof body.originPort === "string" && /^\d{1,5}$/.test(body.originPort.trim())) {
        updated.originPort = body.originPort.trim();
      }
      if (body.originProto === "http" || body.originProto === "https") {
        updated.originProto = body.originProto;
      }

      const nextServers = servers.map((s) => (s.id === id ? updated : s));
      writeJSON(SHIELD_KEY, nextServers);
      return jsonResponse({ server: updated });
    }

    if (url.pathname.startsWith("/api/shield/") && method === "DELETE") {
      const user = getSessionUser();
      if (!user) return jsonResponse({ error: "Unauthorized" }, 401);
      const id = url.pathname.replace("/api/shield/", "");
      const servers = getShieldServers();
      const nextServers = servers.filter((s) => s.id !== id);
      writeJSON(SHIELD_KEY, nextServers);
      return jsonResponse({ ok: true });
    }

    return nativeFetch(input, init);
  };
}
