// node web/build.mjs   makes dist/game.html, one file with everything inside
import { readFileSync as r, writeFileSync as w, mkdirSync } from "node:fs";
const root = new URL("..", import.meta.url), f = p => r(new URL(p, root));
const js = ["src/microwave.js", "src/guide.js", "src/voice.js", "src/read.js", "src/guards.js", "src/script.js", "web/tour.js"].map(p => f(p).toString().replace(/^import .*$/gm, "").replace(/^export /gm, "")).join("\n");
const font = [400, 700].map(n => `@font-face{font-family:"Atkinson Hyperlegible";font-weight:${n};src:url(data:font/woff2;base64,${f(`web/fonts/${n}.woff2`).toString("base64")})}`).join("");
const h = f("web/game.html").toString().replace("/*FONT*/", () => font).replace(/\/\*IMPORTS\*\/[\s\S]*?\/\*END\*\//, () => js + "\nconst CLIPS = " + f("web/voice.json") + ", TELL = " + f("web/tour.json") + ", SERVED = false;");
mkdirSync(new URL("dist", root), { recursive: true }); w(new URL("dist/game.html", root), h); console.log(Math.round(h.length / 1024) + " KB");
