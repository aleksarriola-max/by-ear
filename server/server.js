// node --env-file-if-exists=.env server/server.js   then open http://localhost:8080
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { extname, normalize, join } from "node:path"; import { fileURLToPath } from "node:url";
import { trouble, send as mail, status, headline, story, paper, notice } from "./partners.js"; import { checkLesson } from "../src/teach.js"; import { ideas, asking, answered, complain, checkVisit } from "./alone.js"; import { mode, ready, readPanel, readDisplay, readLabels, readScreen, readLines, teach, spent } from "./nemotron.js";
const ROOT = fileURLToPath(new URL("..", import.meta.url)), PORT = +(process.env.PORT || 8080), OPEN = ["web", "src", "shelf", "dist", "vendor"];
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".wasm": "application/wasm", ".woff2": "font/woff2", ".webp": "image/webp", ".glb": "model/gltf-binary", ".mp4": "video/mp4", ".jpg": "image/jpeg", ".png": "image/png" };
const PAGES = { "/camera": "web/camera.html", "/panel": "web/panel.html" }, hits = new Map(), today = new Map(), APP = "https://appassets.androidplatform.net";   // the page inside the phone app
const limited = ip => { const now = Date.now(), h = (hits.get(ip) || []).filter(t => now - t < 60000); h.push(now); hits.set(ip, h); if (hits.size > 5000) hits.clear(); return h.length > 180; };
// A public demo runs on one purse, so nobody gets to empty it alone.
const enough = ip => { const k = ip + new Date().toISOString().slice(0, 10), n = (today.get(k) || 0) + 1; if (today.size > 20000) today.clear(); today.set(k, n); return mode() == "live" && n > +(process.env.VISITOR_CALLS || 120); };
const who = req => process.env.BEHIND_PROXY == "yes" ? String(req.headers["x-forwarded-for"] || "").split(",").at(-1).trim() || "?" : req.socket.remoteAddress;
const body = req => new Promise((ok, no) => { let n = 0; const b = []; req.on("data", d => { if ((n += d.length) > 6e6) { no(Object.assign(new Error("picture too large"), { code: 413 })); req.destroy(); } else b.push(d); }); req.on("end", () => { try { ok(JSON.parse(Buffer.concat(b))); } catch { no(Object.assign(new Error("not JSON"), { code: 400 })); } }); });
export const server = createServer(async (req, res) => {
  const send = (code, data, type = "application/json") => { res.writeHead(code, { "content-type": type, "x-content-type-options": "nosniff", "cache-control": "no-store", ...(req.headers.origin == APP ? { "access-control-allow-origin": APP } : {}), ...(type.startsWith("text/html") ? { "content-security-policy": "connect-src 'self' data: blob:" } : {}) }); res.end(typeof data == "string" || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
  try {
    const path = new URL(req.url, "http://x").pathname;
    if (path == "/") { res.writeHead(302, { location: "/web/world.html" }); return res.end(); }
    if (path == "/api/health") return send(200, { nemotron: ready(), mode: mode(), ...status(), usd: +spent.usd.toFixed(4), calls: spent.calls });
    if (path.startsWith("/api/")) {
      if (req.method != "POST") return send(405, { error: "POST only" });
      const from = req.headers.origin; if (from && from != APP && new URL(from).host != req.headers.host) return send(403, { error: "This only answers its own pages." });
      if (enough(who(req))) return send(429, { error: "That's all for today from this address." });
      if (limited(who(req))) return send(429, { error: "Too many requests. Wait a minute." });
      const b = await body(req);
      if (path == "/api/pretend") return mode() == "pretend" ? send(200, await (await fetch(process.env.NEBIUS_URL + "/truth", { method: "POST", body: JSON.stringify(b) })).json()) : send(404, { error: "not found" });
      const isPic = v => typeof v == "string" && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v);
      if (path == "/api/trouble") return isPic(b.display) && isPic(b.plate) ? send(200, await trouble(b)) : send(400, { error: "send two JPEG or PNG pictures" });
      if (path == "/api/send") return b.yes === true && typeof b.id == "string" ? send(200, await mail(b.id)) : send(400, { error: "a letter goes out only after a yes" });
      if (path == "/api/story") return typeof b.headline == "string" && b.headline.length > 9 && b.headline.length < 220 ? send(200, await story(b.headline.replace(/[<>{}\[\]\\\n]/g, " "))) : send(400, { error: "send one headline" });
      if (path == "/api/paper") return typeof b.outlet == "string" && /^[\p{L}\p{N} .&'-]{3,40}$/u.test(b.outlet) ? send(200, await paper(b.outlet)) : send(400, { error: "send the name of a newspaper" });
      if (path == "/api/teach") return checkLesson(b) && (!b.pictures || Array.isArray(b.pictures) && b.pictures.length <= 12 && b.pictures.every(isPic)) ? send(200, await teach({ keys: b.keys, first: b.first, seen: b.seen, old: b.old, pictures: b.pictures })) : send(400, { error: "send the keys, the first display and what each press did" });
      if (path == "/api/ideas") return checkVisit(b) && (!b.plate || isPic(b.plate)) ? send(200, await ideas(b)) : send(400, { error: "send the machine and its keys" });
      if (path == "/api/ask") return send(200, asking(b.question));
      if (path == "/api/answer") return typeof b.id == "string" ? send(200, await answered(b.id)) : send(400, { error: "send the number of the question" });
      if (path == "/api/receipt") return send(200, complain(b));
      if (path == "/api/notice") return send(200, notice(b.kind));
      if (typeof b.image != "string" || !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(b.image)) return send(400, { error: "send a JPEG or PNG picture" });
      if (path == "/api/panel") { if (!(b.width > 0 && b.height > 0)) return send(400, { error: "width and height are needed" }); return send(200, await readPanel(b.image, b.width, b.height)); }
      if (path == "/api/read") return send(200, await headline(b.image));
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
if (process.argv[1] == fileURLToPath(import.meta.url)) server.listen(PORT, process.env.HOST || "127.0.0.1", () => console.log(`http://localhost:${PORT}   Nemotron: ${{ off: "off, nothing is spent", pretend: "a free stand-in on this computer", live: "LIVE, using credits" }[mode()]}`));
