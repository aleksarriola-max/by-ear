"""A made-up machine is taught in the 3D kitchen and then used by ear. python3 test/teach_check.py [folder for pictures] [seeds]"""
import subprocess, os, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != "-" else None; SEEDS = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else [3, 5]
srv = subprocess.Popen(["node", "server/rehearse.js"], cwd=ROOT, env={**os.environ, "PORT": "8157", "PRETEND_MS": "60"}, stdin=subprocess.DEVNULL); time.sleep(1.5); bad = []
TICK = "(async () => { for (let i = 0; i < 90 && !(%s); i++) { tick(1, .08); await new Promise(k => setTimeout(k, 12)); } return !!(%s); })()"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for seed in SEEDS:
            g = b.new_page(viewport={"width": 1100, "height": 660}); g.on("pageerror", lambda e: bad.append(str(e))); g.goto(f"http://127.0.0.1:8157/web/teach.html?still&mute&cpu&seed={seed}"); g.wait_for_function("document.title.includes('ready')", timeout=90000)
            g.evaluate("() => { const b = performance.now(); let t = 0; performance.now = () => b + t * 1000; window.tick = (n, d) => { for (let i = 0; i < n; i++) { t += d; st.step(b / 1000 + t, d); } }; tick(1, .05); }"); pic = lambda n: OUT and g.screenshot(path=f"{OUT}/{n}_{seed}.png", animations="disabled"); pic("pick"); until = lambda c: g.evaluate(TICK % (c, c)); t0 = time.time()
            g.evaluate("st.teach()"); assert until("st.lesson?.first"), "never read the first display"
            press = lambda k: (g.evaluate("k => { const [x, y] = st.M.p.keys[k]; Object.assign(st.hand, { u: x, v: y, off: .012 }); tick(2, .08); st.n = st.shown || 0; st.tap(); }", k), until("(st.shown || 0) > st.n"))
            for i in range(4): press(g.evaluate("(() => { const m = st.M, k = Object.keys(m.twin.screens[m.m.s].keys).filter(k => !m.twin.commit.includes(k)); return k[(%d * 7 + 3) %% k.length]; })()" % i))
            press(g.evaluate("Object.keys(st.M.twin.screens[st.M.m.s].keys).find(k => st.M.twin.commit.includes(k)) ?? Object.keys(st.M.p.keys)[0]")); 
            if g.evaluate("st.M.running"): press("Stop")
            pic("lesson"); g.evaluate("document.querySelector('#acts button').click()"); ok = until("st.known || st.mode == 'teach' && st.tries"); pic("ask"); n = 0
            while g.evaluate("st.mode == 'teach' && !!st.point") and n < 60: press(g.evaluate("st.point")); until("st.mode != 'study'"); n += 1
            print(seed, "taught:", g.evaluate("[st.mode, st.tries, st.lesson.seen.length, st.right + '/' + st.shown, st.reader.asked, Object.keys(st.M.p.keys).length]")); pic("ready")
            if g.evaluate("st.mode") != "ready": bad.append(f"{seed} not learned"); print(g.inner_text("#log")); continue
            g.evaluate("st.use('nora')"); shot = False
            while time.time() - t0 < 540 and g.evaluate("st.mode == 'nora' && performance.now() / 1000 - st.t0 < 200"):
                g.evaluate("(async () => { for (let i = 0; i < 5; i++) { tick(1, 1 / 12); await new Promise(k => setTimeout(k, 4)); } })()")
                if not shot and g.evaluate("st.presses > 1"): shot = True; pic("nora")
                g.evaluate("[...document.querySelectorAll('#ask button')].find(b => b.textContent.startsWith('Yes'))?.click()")
            pic("end"); r = g.evaluate("[st.result, st.goal, st.said.filter(s => !/^(move|finger|ok)/.test(s)).slice(-14)]"); print("   used:", r, f"{time.time() - t0:.0f} s of testing")
            if not (r[0] and r[0]["right"]): bad.append(f"{seed} ended wrong")
            g.close()
        b.close()
finally: srv.kill()
print("PROBLEMS " + str(bad) if bad else "all fine"); sys.exit(bool(bad))
