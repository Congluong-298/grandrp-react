const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const { handleApiRequest } = require("./app-handler");
const db = require("./db");

const PORT = Number(process.env.SHIELD_PORT || process.env.PORT || 3099);
const DIST_DIR = path.resolve(__dirname, "../dist");
const DIST_INDEX = path.join(DIST_DIR, "index.html");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".json": "application/json",
};

const server = http.createServer(async (req, res) => {
  try {
    const handled = await handleApiRequest(req, res);
    if (handled) return;

    const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const pathname = parsedUrl.pathname;

    if (req.method === "GET" && fs.existsSync(DIST_INDEX)) {
      const safeRel = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
      const candidate = path.join(DIST_DIR, safeRel === "/" ? "index.html" : safeRel);
      const fileToServe =
        candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
          ? candidate
          : DIST_INDEX;
      const ext = path.extname(fileToServe).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(fileToServe).pipe(res);
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  } catch (err) {
    console.error("[Server Error]", err);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Internal server error" }));
    }
  }
});

db.initDb()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`[GrandRP Backend] Listening on http://localhost:${PORT} (DB: ${db.getDbType()})`);
    });
  })
  .catch((err) => {
    console.error("[GrandRP DB Init Failed]", err);
    process.exit(1);
  });
