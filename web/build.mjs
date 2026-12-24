// node web/build.mjs   makes dist/game.html, one file with everything inside
import { readFileSync as r, writeFileSync as w, mkdirSync } from "node:fs";
const root = new URL("..", import.meta.url), f = p => r(new URL(p, root));
const js = ["src/microwave.js", "src/finger.js", "src/guide.js", "src/machines.js", "src/steps.js", "src/kiosk.js", "src/order.js", "src/face.js", "src/voice.js", "src/read.js", "src/guards.js", "src/script.js", "web/tour.js"].map(p => { const t = f(p).toString().replace(/^import .*$/gm, ""), names = [...t.matchAll(/^export (?:const|class|function|async function) (\w+)/gm)].map(m => m[1]); return `const { ${names.join(", ")} } = (() => {\n${t.replace(/^export /gm, "")}\nreturn { ${names.join(", ")} };\n})();`; }).join("\n");
const font = [400, 700].map(n => `@font-face{font-family:"Atkinson Hyperlegible";font-weight:${n};src:url(data:font/woff2;base64,${f(`web/fonts/${n}.woff2`).toString("base64")})}`).join("");
const h = f("web/game.html").toString().replace("/*FONT*/", () => font).replace(/\/\*IMPORTS\*\/[\s\S]*?\/\*END\*\//, () => js + "\nconst CLIPS = " + f("web/voice.json") + ", TELL = " + f("web/tour.json") + ", CLIPS_ES = " + f("web/voice-es.json") + ", SERVED = false;");
mkdirSync(new URL("dist", root), { recursive: true }); w(new URL("dist/game.html", root), h); console.log(Math.round(h.length / 1024) + " KB");
