"""Nora alone in the 3D kitchen. python3 test/alone_check.py [folder or -] [kind:seed,kind:seed]   kinds: part, all, begin, harm-dead, harm-swapped, harm-double"""
import subprocess, os, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); A = sys.argv; OUT = A[1] if len(A) > 1 and A[1] != "-" else None; RUNS = [x.split(":") for x in (A[2] if len(A) > 2 else "part:12,begin:20").split(",")]; PORT = os.environ.get("CHECK_PORT", "8161"); STATIC = os.environ.get("STATIC")
srv = subprocess.Popen(["python3", "-m", "http.server", PORT, "-d", "dist/site"] if STATIC else ["node", "server/rehearse.js"], cwd=ROOT, env={**os.environ, "PORT": PORT, "PRETEND_MS": "30"}, stdin=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5); bad = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for kind, seed in RUNS:
            g = b.new_page(viewport={"width": 1100, "height": 660}); g.on("pageerror", lambda e: bad.append(str(e))); g.goto(f"http://127.0.0.1:{PORT}/web/teach.html?still&mute&cpu&seed={seed}"); g.wait_for_function("document.title.includes('ready')", timeout=90000); t0 = time.time()
            g.evaluate("() => { const b = performance.now(); let t = 0; performance.now = () => b + t * 1000; window.tick = (n, d) => { for (let i = 0; i < n; i++) { t += d; st.step(b / 1000 + t, d); } }; tick(1, .05); }"); pic = lambda n: OUT and g.screenshot(path=f"{OUT}/{kind}_{n}.png", animations="disabled")
            if kind.startswith("harm"): g.evaluate("k => { st.known = { twin: st.M.twin, proven: new Set() }; st.harm(k); }", kind[5:])
            else: g.evaluate("k => { st.visit(k); }", kind); g.wait_for_function("st.mode == 'nora'", timeout=20000)
            shot = 0
            while time.time() - t0 < 500 and g.evaluate("st.mode == 'nora' && performance.now() / 1000 - st.t0 < 200"):
                g.evaluate("(async () => { for (let i = 0; i < 5; i++) { tick(1, 1 / 12); await new Promise(k => setTimeout(k, 8)); } })()")
                if os.environ.get("MOODY") and g.evaluate("st.presses == 2 && !st.moody"): g.evaluate("k => { st.moody = 1; st.M.rest(k); st.W.face(st.M.p, st.M); }", os.environ["MOODY"])
                if shot < 1 and g.evaluate("st.presses > 1"): shot = 1; pic("mid")
                if g.evaluate("st.guide?.state == 'asking'"):
                    if g.evaluate("!!document.querySelector('#ask button')"): pic("ask")
                    g.evaluate("""() => { const l = [...document.querySelectorAll('#ask button')], y = l.find(b => b.textContent.startsWith('Yes, ask')); if (y) return y.click(); const q = st.guide.q, i = q.ideas.findIndex(x => x.some(t => { const c = Object.keys(st.M.twin.screens.home.keys).find(k => st.M.twin.commit.includes(k)); return t.commit.includes(c) && t.screens.home.keys[c]?.some(o => o[0] == 'go'); })); l[i]?.click(); }""")
                g.evaluate("[...document.querySelectorAll('#ask button')].find(b => b.textContent.startsWith('Yes, start'))?.click()")
            pic("end"); r = g.evaluate("[st.result, st.asked, st.hurt?.say ?? null, st.said.filter(s => !/^(move|finger|ok)/.test(s)).slice(-16)]"); print(kind, seed, r, f"{time.time() - t0:.0f}s")
            if not r[0] or r[0]["state"] == "done" and not r[0]["right"] or r[0]["state"] not in ("done", "halt"): bad.append(f"{kind} {seed}")
            if r[0] and r[0]["state"] == "halt": g.evaluate("[...document.querySelectorAll('#acts button')].find(b => b.textContent.startsWith('Write'))?.click()"); g.wait_for_timeout(600); pic("letter"); print(g.inner_text("#log")[:900])
            g.close()
        b.close()
finally: srv.kill()
print("PROBLEMS " + str(bad) if bad else "all fine"); sys.exit(bool(bad))
