#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { obfuscateLua } = require("./lua-obfuscator");

const MAGIC_AES = Buffer.from("GRPE"); // AES-256-GCM
const MAGIC_CHACHA = Buffer.from("GRPC"); // ChaCha20-Poly1305
const ENCRYPT_EXTS = new Set([".lua", ".js", ".html", ".css", ".json", ".txt", ".xml"]);
const SKIP_FILES = new Set(["fxmanifest.lua", "__resource.lua"]);

function deriveKey(masterKey, resourceName) {
  return crypto.createHmac("sha256", masterKey).update(resourceName).digest();
}

function encryptBuffer(plainBuf, key32, algo = "aes-256-gcm") {
  const iv = crypto.randomBytes(12);
  const isChaCha = algo === "chacha20-poly1305";
  const cipherName = isChaCha ? "chacha20-poly1305" : "aes-256-gcm";
  const magic = isChaCha ? MAGIC_CHACHA : MAGIC_AES;

  const cipher = crypto.createCipheriv(cipherName, key32, iv, { authTagLength: 16 });
  const enc = Buffer.concat([cipher.update(plainBuf), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([magic, iv, tag, enc]);
}

function decryptBuffer(encBuf, key32) {
  if (encBuf.length < 32) {
    throw new Error("Invalid encrypted payload");
  }
  const magic = encBuf.subarray(0, 4);
  let cipherName = null;
  if (magic.equals(MAGIC_AES)) cipherName = "aes-256-gcm";
  else if (magic.equals(MAGIC_CHACHA)) cipherName = "chacha20-poly1305";
  else throw new Error("Unknown payload magic header");

  const iv = encBuf.subarray(4, 16);
  const tag = encBuf.subarray(16, 32);
  const ciphertext = encBuf.subarray(32);
  const decipher = crypto.createDecipheriv(cipherName, key32, iv, { authTagLength: 16 });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function parseArgs(argv) {
  const [cmd, srcDir, outDir, ...rest] = argv;
  let key = process.env.SHIELD_MASTER_KEY || "";
  let resource = "";
  let algo = "aes-256-gcm";
  let level = "high";
  let all = false;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--key" && rest[i + 1]) key = rest[++i];
    else if (rest[i] === "--resource" && rest[i + 1]) resource = rest[++i];
    else if (rest[i] === "--algo" && rest[i + 1]) algo = rest[++i];
    else if (rest[i] === "--level" && rest[i + 1]) level = rest[++i];
    else if (rest[i] === "--all") all = true;
  }
  return { cmd, srcDir, outDir, key, resource, algo, level, all };
}

function main() {
  const { cmd, srcDir, outDir, key, resource, algo, level, all } = parseArgs(
    process.argv.slice(2)
  );
  if (
    !["encrypt", "decrypt", "obfuscate"].includes(cmd) ||
    !srcDir ||
    !outDir ||
    (cmd !== "obfuscate" && !key)
  ) {
    console.error(
      "Usage:\n" +
        "  node server/resource-crypt.js encrypt <srcDir> <outDir> --key <masterKey> [--resource <name>] [--algo aes-256-gcm|chacha20-poly1305] [--all]\n" +
        "  node server/resource-crypt.js decrypt <srcDir> <outDir> --key <masterKey> [--resource <name>]\n" +
        "  node server/resource-crypt.js obfuscate <srcDir> <outDir> [--level low|high]"
    );
    process.exit(1);
  }

  const absSrc = path.resolve(srcDir);
  const absOut = path.resolve(outDir);
  const resourceName = resource || path.basename(absSrc);
  const files = walkFiles(absSrc);

  let processed = 0;
  let copied = 0;

  if (cmd === "obfuscate") {
    for (const file of files) {
      const rel = path.relative(absSrc, file);
      const dest = path.join(absOut, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const base = path.basename(file).toLowerCase();
      const ext = path.extname(file).toLowerCase();
      if (!SKIP_FILES.has(base) && ext === ".lua") {
        const src = fs.readFileSync(file, "utf8");
        fs.writeFileSync(dest, obfuscateLua(src, { level }), "utf8");
        processed++;
      } else {
        fs.copyFileSync(file, dest);
        copied++;
      }
    }
    console.log(
      JSON.stringify(
        {
          ok: true,
          mode: "obfuscate",
          engine: "RC4 String Pool + FiveM Lua 5.4",
          level,
          obfuscatedLuaFiles: processed,
          copiedFiles: copied,
          outputDir: absOut,
        },
        null,
        2
      )
    );
    return;
  }

  const key32 = deriveKey(key, resourceName);
  for (const file of files) {
    const rel = path.relative(absSrc, file);
    const dest = path.join(absOut, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });

    const base = path.basename(file).toLowerCase();
    const ext = path.extname(file).toLowerCase();
    const raw = fs.readFileSync(file);
    const isEncrypted = raw.subarray(0, 4).equals(MAGIC_AES) || raw.subarray(0, 4).equals(MAGIC_CHACHA);

    const shouldProcess =
      !SKIP_FILES.has(base) && (all || ENCRYPT_EXTS.has(ext) || (cmd === "decrypt" && isEncrypted));

    if (!shouldProcess) {
      fs.writeFileSync(dest, raw);
      copied++;
      continue;
    }

    if (cmd === "encrypt") {
      fs.writeFileSync(dest, encryptBuffer(raw, key32, algo));
    } else {
      fs.writeFileSync(dest, decryptBuffer(raw, key32));
    }
    processed++;
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        mode: cmd,
        resource: resourceName,
        algorithm: algo,
        keyFingerprint: key32.toString("hex").slice(0, 12) + "...",
        encryptedOrDecryptedFiles: processed,
        copiedFiles: copied,
        outputDir: absOut,
      },
      null,
      2
    )
  );
}

main();
