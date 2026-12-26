"""The public demo, from a plain folder with no server of ours, as GitHub Pages serves it. Nobody touches the mouse.
python3 test/ear_check.py [folder for pictures or -] [keys,voice,nomic]
keys: only the keyboard, by a scripted person who only does what the voice says, and presses one wrong key on purpose. voice: only sentences, through a stand-in for the browser's speech recognition."""
import subprocess, os, sys, time, json
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != "-" else None; RUNS = (sys.argv[2] if len(sys.argv) > 2 else "keys,voice,nomic").split(","); PORT = os.environ.get("CHECK_PORT", "8181")
srv = subprocess.Popen(["python3", "-m", "http.server", PORT], cwd=ROOT, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); bad = []
REC = "window.SpeechRecognition = class { start() { window.rec = this; if (%s) setTimeout(() => { this.onerror({ error: 'not-allowed' }); this.onend(); }, 5); } abort() { setTimeout(() => this.onend?.(), 1); } }; window.hearing = t => rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: true })] });"
STEP = "() => { const b = performance.now(); let t = 0; performance.now = () => b + t * 1000; window.tick = (n, d) => { for (let i = 0; i < n; i++) { t += d; st.step(b / 1000 + t, d); } }; }"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for run in RUNS:
            g = b.new_page(viewport={"width": 1000, "height": 640}); g.on("pageerror", lambda e: bad.append(str(e))); g.add_init_script(REC % ("true" if run == "nomic" else "false")); pic = lambda n: OUT and g.screenshot(path=f"{OUT}/ear_{run}_{n}.png", animations="disabled")
            if run == "keys": g.goto(f"http://127.0.0.1:{PORT}/index.html?still"); g.wait_for_selector("a.go"); pic("front"); href = g.get_attribute("a.go", "href"); assert href == "teach.html?ear", href
            g.goto(f"http://127.0.0.1:{PORT}/web/teach.html?ear&still&mute&cpu"); g.wait_for_selector("#gate:not([hidden])"); pic("gate"); t0 = time.time(); assert g.evaluate("document.activeElement.id") == "byvoice"
            g.keyboard.press("Enter" if run != "keys" else "s"); g.wait_for_function("window.st?.earReady", timeout=90000); g.wait_for_function("document.title.includes('ready')", timeout=90000); g.evaluate(STEP); g.evaluate("tick(1, .05)"); pic("want")
            spin = lambda n=5: g.evaluate("async n => { for (let i = 0; i < n; i++) { tick(1, 1 / 12); await new Promise(k => setTimeout(k, 3)); } }", n)
            said = lambda: g.evaluate("st.said"); spin(90)
            if run == "voice":
                g.evaluate("hearing('airport please')"); spin(60); assert g.evaluate("st.ear.asking") == "want"; g.evaluate("hearing('Nora')")
            else: g.keyboard.press("Enter")
            for _ in range(80):
                spin(5)
                if g.evaluate("!!st.guide"): break
            seen = 0; dir = None; wrong = False; how = "nora" if run == "voice" else "me"; asked = checked = False
            while time.time() - t0 < 500 and g.evaluate("!!st.guide"):
                spin(2); l = said()
                for w in l[seen:]:
                    if w.startswith("move"): dir = w[4:]
                    elif w != "ok": dir = None
                    if w.startswith("press") and how == "me":
                        # a wrong key that does something here: one that does nothing leaves nothing to notice
                        if not wrong and w not in ("pressStart",):
                            wrong = True; k = g.evaluate("w => { const o = Object.entries(st.M.p.keys).filter(([k]) => k != w && !st.M.twin.commit.includes(k) && k != 'Stop' && st.M.twin.screens[st.M.m.s].keys[k]?.length), a = st.M.p.keys[w]; return o.sort((x, y) => Math.hypot(x[1][0] - a[0], x[1][1] - a[1]) - Math.hypot(y[1][0] - a[0], y[1][1] - a[1]))[0]; }", w[5:])
                            for _ in range(60):
                                dx = k[1][0] - g.evaluate("st.ear && document.querySelector('#pad') && st.hand.u"); dy = k[1][1] - g.evaluate("st.hand.v")
                                if abs(dx) < .03 and abs(dy) < .02: break
                                g.keyboard.press("ArrowRight" if dx > .02 else "ArrowLeft" if dx < -.02 else "ArrowDown" if dy > 0 else "ArrowUp")
                            spin(6)
                        else: spin(3)
                        g.keyboard.press("Space"); spin(3)
                seen = len(l)
                if dir and how == "me": g.keyboard.press("Arrow" + dir.capitalize())
                if g.evaluate("st.ear.asking") == "start" and not g.evaluate("st.voice.busy") and not asked:
                    if run == "voice" and not checked: checked = True; g.evaluate("hearing('what does it say')"); spin(40); g.evaluate("hearing('maybe')"); spin(40); assert not g.evaluate("st.guide.confirmed"); continue
                    asked = True; pic("start"); g.evaluate("hearing('yes')") if run == "voice" else g.keyboard.press("Enter")
                elif g.evaluate("st.ear.asking") != "start": asked = False
            spin(30); pic("end"); r = g.evaluate("({ r: st.result, wanted: st.asked, asking: st.ear.asking, mic: st.micWhy ?? null, focus: document.activeElement.id })"); L = [w for w in said() if not w.startswith("move")]; print(run, json.dumps(r), L, f"{time.time() - t0:.0f}s of testing", flush=True)
            if not (r["r"] and r["r"]["right"] and r["r"]["state"] == "done" and r["asking"] == "after"): bad.append(run + " didn't finish")
            if run != "voice" and not any("slip" in w for w in L): bad.append(run + ": no slip was noticed")
            if run == "nomic" and r["mic"] != "not-allowed": bad.append("nomic not told")
            g.keyboard.press("Enter") if run != "voice" else g.evaluate("hearing('another one')"); spin(4)
            if g.evaluate("st.ear.asking") != "want": bad.append(run + " couldn't go again")
            g.close()
        b.close()
finally: srv.kill()
print("PROBLEMS " + str(bad) if bad else "all fine"); sys.exit(bool(bad))
