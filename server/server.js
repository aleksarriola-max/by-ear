// node --env-file-if-exists=.env server/server.js   then open http://localhost:8080
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { extname, normalize, join } from "node:path"; import { fileURLToPath } from "node:url";
import { ready, readPanel, readDisplay, readLabels, readScreen, readLines, spent } from "./nemotron.js";
const ROOT = fileURLToPath(new URL("..", import.meta.url)), PORT = +(process.env.PORT || 8080), OPEN = ["web", "src", "dist", "vendor"];
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".wasm": "application/wasm", ".woff2": "font/woff2", ".webp": "image/webp", ".glb": "model/gltf-binary", ".mp4": "video/mp4", ".jpg": "image/jpeg", ".png": "image/png" };
const PAGES = { "/camera": "web/camera.html", "/panel": "web/panel.html" }, hits = new Map();
const limited = ip => { const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 60000); h.push(now); hits.set(ip, h); if (hits.size > 5000) hits.clear(); return h.length > 180; };
const body = req => new Promise((ok, no) => { let n = 0; const b = []; req.on("data", d => { if ((n += d.length) > 6e6) { no(Object.assign(new Error("picture too large"), { code: 413 })); req.destroy(); } else b.push(d); }); req.on("end", () => { try { ok(JSON.parse(Buffer.concat(b))); } catch { no(Object.assign(new Error("not JSON"), { code: 400 })); } }); });
export const server = createServer(async (req, res) => {
  const send = (code, data, type = "application/json") => { res.writeHead(code, { "content-type": type, "x-content-type-options": "nosniff", "cache-control": "no-store", ...(type.startsWith("text/html") ? { "content-security-policy": "connect-src 'self' data: blob:" } : {}) }); res.end(typeof data == "string" || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
  try {
    const path = new URL(req.url, "http://x").pathname;
    if (path == "/") { res.writeHead(302, { location: "/web/world.html" }); return res.end(); }
    if (path == "/api/health") return send(200, { nemotron: ready(), usd: +spent.usd.toFixed(4), calls: spent.calls });
    if (path.startsWith("/api/")) {
      if (req.method != "POST") return send(405, { error: "POST only" });
      if (limited(req.socket.remoteAddress)) return send(429, { error: "Too many requests. Wait a minute." });
      const b = await body(req);
      if (typeof b.image != "string" || !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(b.image)) return send(400, { error: "send a JPEG or PNG picture" });
      if (path == "/api/panel") { if (!(b.width > 0 && b.height > 0)) return send(400, { error: "width and height are needed" }); return send(200, await readPanel(b.image, b.width, b.height)); }
      if (path == "/api/display") return send(200, await readDisplay(b.image, b.words === true, b.lights === true));
      if (path == "/api/screen") return send(200, await readScreen(b.image, b.want));
      if (path == "/api/lines") return send(200, await readLines(b.image));
      if (path == "/api/labels") return send(200, await readLabels(b.image));
      return send(404, { error: "not found" });
    }
    const p = PAGES[path] || normalize(path).replace(/^[/\\]+/, "");
    if (!OPEN.includes(p.split(/[/\\]/)[0]) || p.includes("..")) return send(404, "Not found", "text/plain");
    send(200, await readFile(join(ROOT, p)), TYPE[extname(p)] || "application/octet-stream");
  } catch (e) { send(e.code > 99 && e.code < 600 ? e.code : e.code == "ENOENT" ? 404 : 500, { error: e.code == "ENOENT" ? "not found" : e.message }); }
});
if (process.argv[1] == fileURLToPath(import.meta.url)) server.listen(PORT, process.env.HOST || "127.0.0.1", () => console.log(`http://localhost:${PORT}   Nemotron: ${ready() ? "key found" : "no key yet, rehearsal only"}`));
