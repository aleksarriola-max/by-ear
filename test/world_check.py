"""Plays all three ways through the 3D kitchen, against the free stand-in for Nemotron. python3 test/world_check.py [folder for pictures]"""
import subprocess, os, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); OUT = sys.argv[1] if len(sys.argv) > 1 else None; ONLY = sys.argv[2].split(",") if len(sys.argv) > 2 else ["alone", "me", "nora", "broken", "read", "lens"]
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
        spin = "(async () => { for (let i = 0; i < 400 && !(%s); i++) { tick(1, .08); await new Promise(k => setTimeout(k, 15)); } return !!(%s); })()"
        if "read" in ONLY:
            g.evaluate("st.story = null; document.getElementById('paper').click()"); ok = g.evaluate(spin % (("st.story && document.querySelector('#acts button')?.textContent.startsWith('What else')",) * 2)); pic("read"); print("read:", ok, "\n   ".join([""] + g.evaluate("st.story?.lines ?? []"))); g.evaluate("document.querySelector('#acts button').click()"); ok2 = g.evaluate(spin % (("st.front",) * 2)); g.wait_for_timeout(300); g.evaluate("tick(1, .1)"); pic("front"); print("front:", ok2, g.inner_text("#acts").replace("\n", " | "))
            if not (ok and ok2): bad.append("reading")
        if "lens" in ONLY:
            g.evaluate("st.warned = null; document.getElementById('dirt').click()"); ok = g.evaluate(spin % (("st.warned == 'smudge'",) * 2)); g.evaluate("tick(1, .05)"); pic("lens"); print("lens:", ok, g.evaluate("st.lens.where"), g.inner_text("#say"))
            click = lambda t: g.evaluate("t => [...document.querySelectorAll('#acts button')].find(b => b.textContent.startsWith(t)).click()", t)
            click("Wipe"); again = g.evaluate("(async () => { st.warned = null; for (let i = 0; i < 120; i++) { tick(1, .08); await new Promise(k => setTimeout(k, 5)); } return st.warned; })()"); print("after wiping:", again); click("Now unplug"); gone = g.evaluate(spin % (("st.warned == 'gone'",) * 2)); g.evaluate("tick(1, .05)"); pic("gone"); print("gone:", gone, g.inner_text("#say")); click("Ask"); g.wait_for_function("!document.getElementById('mail').hidden", timeout=5000); g.evaluate("st.sent = null"); g.click("#mail"); g.wait_for_function("st.sent == 'sent'", timeout=9000); click("Plug") if g.evaluate("!!document.querySelector('#acts button')") else g.evaluate("st.unplugged = false"); back = g.evaluate(spin % (("st.warned == 'back'",) * 2)); print("back:", back)
            if not (ok and again is None and gone and back): bad.append("lens")
        if "broken" in ONLY:
            g.evaluate("document.getElementById('break').click()"); g.evaluate("tick(16, .15)"); g.wait_for_function("!document.getElementById('mail').hidden", timeout=20000); g.evaluate("tick(1, .1)"); pic("broken"); print("broken:", g.evaluate("st.trouble.say")); g.click("#mail"); g.wait_for_function("st.sent == 'sent'", timeout=9000); print(g.inner_text("#say"))
        b.close()
finally: srv.kill()
print("PROBLEMS " + str(bad) if bad else "all fine"); sys.exit(bool(bad))
