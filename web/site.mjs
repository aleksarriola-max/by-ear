// node web/site.mjs   makes dist/site, a folder any static host can serve: the 3D kitchen first, the game beside it
import { cpSync, mkdirSync, rmSync, readFileSync as r, writeFileSync as w, existsSync } from "node:fs"; import "./build.mjs";
const D = "dist/site/"; process.chdir(new URL("..", import.meta.url).pathname); rmSync(D, { recursive: true, force: true }); mkdirSync(D + "web", { recursive: true });
for (const p of ["web/world.js", "web/eyes.js", "web/seven.js", "web/find.js", "web/voice.json", "web/fonts", "web/world", "vendor/three", "vendor/hand", "vendor/vision", "src/microwave.js", "src/finger.js", "src/guide.js", "src/voice.js", "src/track.js", "src/read.js", "src/plane.js", "src/lens.js"]) cpSync(p, D + p, { recursive: true });
cpSync("dist/game.html", D + "web/game.html"); w(D + "index.html", r("web/world.html").toString().replace("<head>", '<head><base href="web/">').replace(/<a href="camera.html">.*?<\/a>/, "")); console.log("dist/site ready");
