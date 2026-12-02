const { spawn } = require("child_process");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const isWin = process.platform === "win32";

const backend = spawn(process.execPath, [path.join(__dirname, "shield-proxy.js")], {
  cwd: rootDir,
  stdio: "inherit",
});

const vite = spawn(isWin ? "npx.cmd" : "npx", ["vite"], {
  cwd: rootDir,
  stdio: "inherit",
  shell: isWin,
});

function shutdown(code = 0) {
  backend.kill();
  vite.kill();
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
backend.on("exit", (code) => {
  if (code && code !== 0) shutdown(code);
});
vite.on("exit", (code) => {
  shutdown(code || 0);
});
