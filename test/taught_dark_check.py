"""In the dark, with a machine from the shelf: a person who only does what the voice says, using taps. python3 test/taught_dark_check.py [machine]"""
import subprocess, os, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); NAME = sys.argv[1] if len(sys.argv) > 1 else "ticket"; HOW = "{practice: true}" if "practice" in sys.argv else "{}"
srv = subprocess.Popen(["node", "server/rehearse.js"], cwd=ROOT, env={**os.environ, "PORT": "8159", "PRETEND_MS": "60"}, stdin=subprocess.DEVNULL); time.sleep(1.5); bad = []; r = None
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); g = b.new_page(viewport={"width": 700, "height": 500}); g.on("pageerror", lambda e: bad.append(str(e))); g.goto(f"http://127.0.0.1:8159/web/teach.html?still&mute&cpu&machine={NAME}"); g.wait_for_function("document.title.includes('ready')", timeout=90000)
        g.evaluate("""() => { const b = performance.now(); let t = 0; performance.now = () => b + t * 1000; let i = 0, dir = null, hold = 0; window.tick = d => { for (; i < st.said.length; i++) { const w = st.said[i], m = /^move(\\w+)/.exec(w); if (m) dir = m[1]; else if (w != "ok") dir = null; if (/^press/.test(w)) hold = .4; } const h = st.hand; h.off = .006; if (dir == "left") h.u -= .2 * d; if (dir == "right") h.u += .2 * d; if (dir == "up") h.v -= .13 * d; if (dir == "down") h.v += .13 * d; if (hold > 0 && (hold -= d) <= 0) st.tap(); t += d; st.step(b / 1000 + t, d); }; }""")
        t0 = time.time(); g.evaluate(f"st.use('me', {HOW})"); g.wait_for_timeout(200)
        while time.time() - t0 < 500 and g.evaluate("st.mode == 'me'"): g.evaluate("(async () => { for (let i = 0; i < 5; i++) { tick(1 / 12); await new Promise(k => setTimeout(k, 4)); } })()"); g.evaluate("[...document.querySelectorAll('#ask button')].find(b => b.textContent.startsWith('Yes'))?.click()")
        r = g.evaluate("[st.result, st.level ?? null, document.querySelector('#say').textContent, st.goal, st.said.filter(s => /^(press|slip|set|confirm|running|t-)/.test(s))]"); b.close()
finally: srv.kill()
ok = r and r[0] and r[0]["right"] and not bad; print(r, bad); print("all fine" if ok else "PROBLEMS"); sys.exit(not ok)
