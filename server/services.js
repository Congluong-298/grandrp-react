const crypto = require("crypto");

const SESSION_COOKIE = "grandrp_sid";

function getAuthSecret() {
  return process.env.AUTH_SECRET || process.env.MASTER_KEY || "grandrp-dev-auth-secret-change-me";
}

function signSessionToken(userId, ttlSeconds = 7 * 86400) {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + ttlSeconds * 1000 })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getAuthSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", getAuthSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || data.exp < Date.now()) return null;
    return data.uid || null;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  const out = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function makeSessionCookieHeader(userId) {
  const token = signSessionToken(userId);
  const secure = process.env.NODE_ENV === "production" || process.env.VERCEL ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 86400}${secure}`;
}

function makeClearCookieHeader() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

// --- Email Sending (Resend API) ---
async function sendEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY || "";
  const from = process.env.EMAIL_FROM || "GRANDRP <no-reply@grandrp-vn.vercel.app>";
  if (!apiKey) {
    console.log(`[Email Dev] To: ${to} | Subject: ${subject}`);
    return { ok: true, mode: "console" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });
    return { ok: res.ok, mode: "resend", status: res.status };
  } catch (err) {
    console.error("[Email Error]", err.message);
    return { ok: false, mode: "resend" };
  }
}

// --- Cloudflare R2 Storage (S3 SigV4 PUT) ---
function hmacSha256(key, data, encoding) {
  const h = crypto.createHmac("sha256", key).update(data);
  return encoding ? h.digest(encoding) : h.digest();
}

function sha256Hex(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function isR2Configured() {
  return Boolean(
    process.env.R2_ENDPOINT &&
      process.env.R2_BUCKET &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY
  );
}

async function uploadToR2({ key, body, contentType = "application/octet-stream" }) {
  if (!isR2Configured()) return { uploaded: false, mode: "local" };

  const endpoint = process.env.R2_ENDPOINT.replace(/\/+$/, "");
  const bucket = process.env.R2_BUCKET;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  const url = new URL(`${endpoint}/${bucket}/${key.replace(/^\/+/, "")}`);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body);
  const region = "auto";
  const service = "s3";

  const canonicalHeaders =
    `content-type:${contentType}\n` +
    `host:${url.host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = [
    "PUT",
    url.pathname,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = hmacSha256(kSigning, stringToSign, "hex");

  const authHeader = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(url.toString(), {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authHeader,
    },
    body,
  });

  return { uploaded: res.ok, mode: "r2", status: res.status, key };
}

// --- SePay VietQR ---
function getSepayConfig() {
  return {
    bank: process.env.SEPAY_BANK || "MBBank",
    account: process.env.SEPAY_ACCOUNT || "090123456789",
    accountName: process.env.SEPAY_ACCOUNT_NAME || "GRANDRP VIETNAM",
    apiKey: process.env.SEPAY_API_KEY || "",
  };
}

function buildSepayQrUrl({ amount, code }) {
  const cfg = getSepayConfig();
  const params = new URLSearchParams({
    acc: cfg.account,
    bank: cfg.bank,
    amount: String(amount),
    des: code,
  });
  return {
    qrUrl: `https://qr.sepay.vn/img?${params.toString()}`,
    ...cfg,
  };
}

module.exports = {
  SESSION_COOKIE,
  parseCookies,
  verifySessionToken,
  makeSessionCookieHeader,
  makeClearCookieHeader,
  sendEmail,
  isR2Configured,
  uploadToR2,
  getSepayConfig,
  buildSepayQrUrl,
};
