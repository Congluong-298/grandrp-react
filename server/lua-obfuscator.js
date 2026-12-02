const crypto = require("crypto");

function randIdent(prefix = "_0x") {
  return prefix + crypto.randomBytes(4).toString("hex");
}

function unescapeLuaString(raw, quote) {
  let out = [];
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== "\\") {
      out.push(...Buffer.from(ch, "utf8"));
      continue;
    }
    const next = raw[++i];
    if (next === undefined) break;
    if (next === "n") out.push(10);
    else if (next === "r") out.push(13);
    else if (next === "t") out.push(9);
    else if (next === "\\") out.push(92);
    else if (next === quote) out.push(quote.charCodeAt(0));
    else if (next === "0") out.push(0);
    else if (next === "x" && /^[0-9a-fA-F]{2}$/.test(raw.slice(i + 1, i + 3))) {
      out.push(parseInt(raw.slice(i + 1, i + 3), 16));
      i += 2;
    } else if (/[0-9]/.test(next)) {
      let digits = next;
      if (/[0-9]/.test(raw[i + 1] || "")) digits += raw[++i];
      if (/[0-9]/.test(raw[i + 1] || "")) digits += raw[++i];
      out.push(Number(digits) & 255);
    } else {
      out.push(...Buffer.from(next, "utf8"));
    }
  }
  return Buffer.from(out);
}

// RC4 stream cipher so each string is encrypted with key + per-string salt
function rc4Bytes(keyBytes, plainBuf) {
  const s = new Uint8Array(256);
  for (let i = 0; i < 256; i++) s[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + keyBytes[i % keyBytes.length]) & 255;
    const tmp = s[i];
    s[i] = s[j];
    s[j] = tmp;
  }
  const out = new Array(plainBuf.length);
  let i = 0;
  j = 0;
  for (let k = 0; k < plainBuf.length; k++) {
    i = (i + 1) & 255;
    j = (j + s[i]) & 255;
    const tmp = s[i];
    s[i] = s[j];
    s[j] = tmp;
    out[k] = plainBuf[k] ^ s[(s[i] + s[j]) & 255];
  }
  return out;
}

function encodeIntExpr(n) {
  const r1 = crypto.randomInt(17, 999);
  const r2 = crypto.randomInt(5, 400);
  return `(${n + r1 - r2}-${r1}+${r2})`;
}

/**
 * Strip comments and encrypt string literals in FiveM Lua 5.4 source.
 * @param {string} source
 * @param {{ level?: 'low'|'medium'|'high' }} options
 */
function obfuscateLua(source, options = {}) {
  const level = options.level || "high";
  const masterKey = crypto.randomBytes(16);
  const fnDecrypt = randIdent("_0x");
  const fnCache = randIdent("_0x");
  const tblPool = randIdent("_0x");
  const varKey = randIdent("_0x");
  const varStr = randIdent("_0x");
  const varOut = randIdent("_0x");

  const stringEntries = [];
  let transformed = "";
  let i = 0;
  const len = source.length;

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    // Block comment --[[ ... ]]
    if (ch === "-" && next === "-" && source[i + 2] === "[" && source[i + 3] === "[") {
      const end = source.indexOf("]]", i + 4);
      i = end === -1 ? len : end + 2;
      transformed += " ";
      continue;
    }

    // Line comment -- ...
    if (ch === "-" && next === "-") {
      const end = source.indexOf("\n", i + 2);
      i = end === -1 ? len : end;
      continue;
    }

    // Long string [[ ... ]] (preserve untouched)
    if (ch === "[" && next === "[") {
      const end = source.indexOf("]]", i + 2);
      if (end === -1) {
        transformed += source.slice(i);
        break;
      }
      transformed += source.slice(i, end + 2);
      i = end + 2;
      continue;
    }

    // Quoted string "..." or '...'
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      let esc = false;
      while (j < len) {
        const c = source[j];
        if (esc) {
          esc = false;
        } else if (c === "\\") {
          esc = true;
        } else if (c === quote) {
          break;
        }
        j++;
      }
      const rawContent = source.slice(i + 1, j);
      const plainBuf = unescapeLuaString(rawContent, quote);
      const idx = stringEntries.length + 1; // 1-based Lua table index
      const salt = crypto.randomBytes(4);
      const fullKey = Buffer.concat([masterKey, salt]);
      const encBytes = rc4Bytes(fullKey, plainBuf);
      stringEntries.push({
        salt: Array.from(salt),
        bytes: encBytes,
      });
      transformed += `${fnDecrypt}(${idx})`;
      i = j + 1;
      continue;
    }

    // Number literal obfuscation on high level (outside identifiers/decimals)
    if (
      level === "high" &&
      /[0-9]/.test(ch) &&
      (i === 0 || !/[a-zA-Z0-9_.]/.test(source[i - 1]))
    ) {
      let j = i;
      while (j < len && /[0-9]/.test(source[j])) j++;
      const after = source[j] || "";
      if (after !== "." && after !== "x" && after !== "X" && !/[a-zA-Z_]/.test(after)) {
        const num = Number(source.slice(i, j));
        if (Number.isSafeInteger(num) && num >= 10 && num <= 1000000) {
          transformed += encodeIntExpr(num);
          i = j;
          continue;
        }
      }
    }

    transformed += ch;
    i++;
  }

  // Collapse excess blank lines while preserving valid Lua newlines
  const bodyCode = transformed
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0)
    .join("\n");

  const keyArr = Array.from(masterKey).join(",");
  const poolItems = stringEntries
    .map((e) => `{s={${e.salt.join(",")}},d={${e.bytes.join(",")}}}`)
    .join(",");

  const antiTamperVar = randIdent("_0x");
  const dummyVal = crypto.randomInt(10000, 99999);

  // Runtime RC4 decoder in pure Lua 5.4 (compatible with FiveM without bit32/loadstring)
  const runtimeHeader = [
    `-- Protected by GrandRP Shield Lua Obfuscator (RC4 + String Pool)`,
    `do`,
    `local ${antiTamperVar}=${encodeIntExpr(dummyVal)}`,
    `if ${antiTamperVar}~=${dummyVal} then return end`,
    `local ${varKey}={${keyArr}}`,
    `local ${tblPool}={${poolItems}}`,
    `local ${fnCache}={}`,
    `local function ${fnDecrypt}(idx)`,
    `  if ${fnCache}[idx]~=nil then return ${fnCache}[idx] end`,
    `  local e=${tblPool}[idx]`,
    `  if not e then return "" end`,
    `  local k={}`,
    `  for i=1,#${varKey} do k[i]=${varKey}[i] end`,
    `  for i=1,#e.s do k[#k+1]=e.s[i] end`,
    `  local s={}`,
    `  for i=0,255 do s[i]=i end`,
    `  local j=0`,
    `  for i=0,255 do`,
    `    j=(j+s[i]+k[(i%#k)+1])%256`,
    `    s[i],s[j]=s[j],s[i]`,
    `  end`,
    `  local i,a,b=0,0,{}`,
    `  for n=1,#e.d do`,
    `    i=(i+1)%256`,
    `    a=(a+s[i])%256`,
    `    s[i],s[a]=s[a],s[i]`,
    `    local kv=s[(s[i]+s[a])%256]`,
    `    local ${varStr}=e.d[n]~kv`,
    `    b[n]=string.char(${varStr})`,
    `  end`,
    `  local ${varOut}=table.concat(b)`,
    `  ${fnCache}[idx]=${varOut}`,
    `  return ${varOut}`,
    `end`,
  ].join("\n");

  return `${runtimeHeader}\n${bodyCode}\nend\n`;
}

module.exports = { obfuscateLua };
