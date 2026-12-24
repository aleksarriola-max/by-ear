"""Plays all three ways through the 3D kitchen, against the free stand-in for Nemotron. python3 test/world_check.py [folder for pictures]"""
import subprocess, os, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); OUT = sys.argv[1] if len(sys.argv) > 1 else None; ONLY = sys.argv[2].split(",") if len(sys.argv) > 2 else ["alone", "me", "nora", "broken"]
srv = subprocess.Popen(["node", "server/rehearse.js"], cwd=ROOT, env={**os.environ, "PORT": "8156", "PRETEND_MS": "300"}); time.sleep(1.5); bad = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); g = b.new_page(viewport={"width": 960, "height": 600}); g.on("pageerror", lambda e: bad.append(str(e)))
        g.goto("http://127.0.0.1:8156/web/world.html?still&mute&cpu"); g.wait_for_function("document.title.includes('ready')", timeout=90000)
        g.evaluate("() => { const b = performance.now(); let t = 0; performance.now = () => b + t * 1000; window.tick = (n, d) => { for (let i = 0; i < n; i++) { t += d; st.step(b / 1000 + t, d); } return t; }; }")
        pic = lambda n: OUT and g.screenshot(path=f"{OUT}/{n}.png", animations="disabled")
        pic("intro")
        if "alone" in ONLY:
            g.click("#try"); g.evaluate("tick(16, .15)"); box = g.evaluate("""() => { const q = (u, v) => { const p = st.W.at(u, v).project(st.W.cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }; return [q(.2, .58), q(.5, .69), q(.75, .84), q(.5, .47)]; }""")
            for x, y in box: g.mouse.move(x, y, steps=3); g.evaluate("tick(1, .1)"); g.mouse.click(x, y); g.evaluate("tick(1, .1)")
            pic("alone"); g.click("#lights"); g.evaluate("tick(6, .1)"); pic("alone_end"); print("alone:", g.inner_text("#eh").replace("\n", " "), "|", g.inner_text("#ep"))
        for play in [x for x in ("me", "nora") if x in ONLY]:
            if play == "me": g.evaluate("document.getElementById('with').click()")
            else: g.evaluate("document.getElementById('watch').click()")
            t0 = time.time(); g.wait_for_timeout(300); n = 0
            # somebody in the dark who only does what the voice says
            if play == "me": g.evaluate("""() => { let i = 0, dir = null, hold = 0; window.person = dt => { for (; i < st.said.length; i++) { const w = st.said[i], m = /^move(\\w+)/.exec(w); if (m) dir = m[1]; else if (w != "ok") dir = null; if (/^press/.test(w)) hold = .45; } const h = st.hand; h.mine = performance.now() / 1000; h.off = .006; if (dir == "left") h.u -= .2 * dt; if (dir == "right") h.u += .2 * dt; if (dir == "up") h.v -= .13 * dt; if (dir == "down") h.v += .13 * dt; if (hold > 0 && (hold -= dt) <= 0) { h.off = .0006; dispatchEvent(new KeyboardEvent("keydown", { key: " " })); } }; }""")
            shot = False
            while time.time() - t0 < 520 and g.evaluate("performance.now() / 1000 - st.t0") < 120:
                g.evaluate("p => { for (let i = 0; i < 3; i++) { if (p) person(1 / 12); tick(1, 1 / 12); } }", play == "me"); g.wait_for_timeout(5)
                if not shot and g.evaluate("st.said.length > 4"): shot = True; pic(play)
                if g.evaluate("!document.getElementById('yes').hidden"): g.evaluate("document.getElementById('yes').click()")
                if g.evaluate("!!st.over") or g.evaluate("!!st.found && !st.found.ok"): break
            g.evaluate("tick(8, .1)"); pic(play + "_end"); r = g.evaluate("[!!st.over, Math.round(performance.now() / 1000 - st.t0), st.found?.ok, st.found?.why, st.took, st.said, document.getElementById('s').textContent, st.sim.display]"); print(play, r); ok = r[0] and r[2]
            if not ok: bad.append(play + " did not finish")
        if "broken" in ONLY:
            g.evaluate("document.getElementById('break').click()"); g.evaluate("tick(16, .15)"); g.wait_for_function("!document.getElementById('mail').hidden", timeout=20000); g.evaluate("tick(1, .1)"); pic("broken"); print("broken:", g.evaluate("st.trouble.say")); g.click("#mail"); g.wait_for_function("st.sent == 'sent'", timeout=9000); print(g.inner_text("#say"))
        b.close()
finally: srv.kill()
print("PROBLEMS " + str(bad) if bad else "all fine"); sys.exit(bool(bad))
