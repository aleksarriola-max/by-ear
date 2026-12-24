"""Films what Nora's glasses see in the 3D kitchen, for the simulated glasses in android/. Needs playwright and ffmpeg.
python3 tools/glasses_video.py   writes glasses.mp4 and glasses.json into the Android test."""
import subprocess, os, time, json, base64
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); OUT = ROOT + "/android/app/src/androidTest/assets"; FPS = 15; os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen(["node", "server/server.js"], cwd=ROOT, env={**os.environ, "PORT": "8153"}); time.sleep(1)
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", "scale=504:896", "-c:v", "libx265", "-crf", "20", "-g", "15", "-x265-params", "log-level=error", "-pix_fmt", "yuv420p", "-tag:v", "hvc1", "-an", OUT + "/glasses.mp4"], stdin=subprocess.PIPE)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); g = b.new_page(viewport={"width": 320, "height": 240}); g.on("pageerror", lambda e: print("ERR", e))
        g.goto("http://127.0.0.1:8153/web/world.html?still&mute&cpu"); g.wait_for_function("document.title.includes('ready')", timeout=90000)
        # a clock that only moves when a picture is taken
        g.evaluate("""() => { const b = performance.now(); let t = 0; performance.now = () => b + t * 1000; window.tick = (dt, calm) => { t += dt; st.W.calm = calm; st.step(b / 1000 + t, dt); return st.W.shot.toDataURL("image/jpeg", .93).split(",")[1]; }; }""")
        first = g.evaluate("""() => { st.W.calm = 0; st.W.look(0); return st.W.corners(); }"""); g.evaluate("document.getElementById('go').click()"); g.wait_for_timeout(200); g.evaluate("() => { st.close = 1; st.wait = true; }")
        t = 0; still = 5; slipped = False; end = None; log = []
        while end is None or t < end:
            jpg = g.evaluate("([d, c]) => tick(d, c)", [1 / FPS, min(1, max(0, (t - still) / 3))]); ff.stdin.write(base64.b64decode(jpg)); t += 1 / FPS
            s = g.evaluate("[st.said.length, !!st.over, !document.getElementById('yes').hidden, st.said.at(-1), st.sim.display]")
            if t > still and g.evaluate("st.wait"): g.evaluate("st.wait = false")
            if not slipped and s[3] == "pressTime Cook": slipped = True; g.evaluate("document.getElementById('slip').click()")
            if s[2] and not log or s[2] and t - log[-1] > 4: log.append(t)
            if s[2] and t - log[-1] > 2: g.evaluate("document.getElementById('yes').click()")
            if s[1] and end is None: end = t + 8
            if t > 150: raise SystemExit("too long: " + str(s))
        said = g.evaluate("st.said"); json.dump({**g.evaluate("""async () => { const { PANELS } = await import("/src/microwave.js"); const { name, ratio, cook, clear, start, keys } = PANELS.classic; return { panel: { name, ratio, cook, clear, start, keys }, ratio, display: [.5, .1025, .76, .125] }; }"""), "corners": [[x * .7, y * .7] for x, y in first]}, open(OUT + "/glasses.json", "w")); print(round(t, 1), "s", said); b.close()
finally:
    ff.stdin.close(); ff.wait(); srv.kill()
