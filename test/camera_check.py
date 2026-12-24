"""The whole loop through pixels. A pretend camera shows a tilted panel and a hand; By Ear only gets the picture.
Finger: MediaPipe. Display: our seven-segment reader (the model is not used here). python test/camera_check.py HAND.png TIP_X TIP_Y SCALE
HAND.png is a cut-out photo of a real hand (drawn hands are not recognised). None is included here: use your own."""
import base64, os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parent.parent; (R/"out").mkdir(exist_ok=True); PORT = "8123"; M = os.environ.get("PANEL", "classic"); SLIP = os.environ.get("SLIP"); TALK = os.environ.get("TALK"); TX, TY, SC = map(float, sys.argv[2:5])
hand = "data:image/png;base64,"+base64.b64encode(open(sys.argv[1], "rb").read()).decode()
env = {k: v for k, v in os.environ.items() if k != "NEBIUS_API_KEY"}
srv = subprocess.Popen(["node", "server/server.js"], cwd=R, env={**env, "PORT": PORT}); time.sleep(1); U = "http://127.0.0.1:"+PORT
FAKE = """(h) => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'), im = new Image(); im.src = h; window.fake = { bg: null, x: 640, y: 260, show: true };
 setInterval(() => { if (fake.bg) g.drawImage(fake.bg, 0, 0); if (fake.show) g.drawImage(im, fake.x - TX * SC, fake.y - TY * SC, im.width * SC, im.height * SC); }, 40);
 navigator.mediaDevices.getUserMedia = async () => c.captureStream(20); }""".replace("TX", str(TX)).replace("TY", str(TY)).replace("SC", str(SC))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
        pan = b.new_page(viewport={"width": 1280, "height": 720}); pan.goto(U+"/panel?m="+M); pan.add_style_tag(content="body{background:#4a4238!important;perspective:1500px}#p{height:430px!important;margin-bottom:250px;transform:rotateY(-14deg) rotateX(7deg)}")
        pan.wait_for_timeout(400)
        corners = pan.evaluate("""() => [[0,0],[1,0],[1,1],[0,1]].map(([x,y]) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;left:${x*100}%;top:${y*100}%;width:0;height:0`; document.getElementById('p').append(i); const r = i.getBoundingClientRect(); i.remove(); return [r.x, r.y]; })""")
        def press(x, y): return pan.evaluate("([x,y]) => { const k = mw.at(x,y); mw.press(k); return k; }", [x, y])
        cam = b.new_context(permissions=["camera"], viewport={"width": 1300, "height": 950}).new_page(); errs = []; cam.on("pageerror", lambda e: errs.append(str(e)))
        cam.add_init_script(f"({FAKE})({hand!r})"); cam.goto(U+"/camera?cpu")
        shown = [None]
        def scene():
            d = pan.evaluate("mw.display")
            if d != shown[0]:
                shown[0] = d; pan.wait_for_timeout(130); s = "data:image/jpeg;base64,"+base64.b64encode(pan.screenshot(type="jpeg", quality=80)).decode()
                cam.evaluate("s => { const i = new Image(); i.onload = () => fake.bg = i; i.src = s; }", s)
        cam.select_option("select", M); scene(); cam.wait_for_timeout(300); cam.click("#cam"); cam.wait_for_timeout(9000)
        tip = cam.evaluate("st.tip"); print("frames", cam.evaluate("st.frames"), "finger found at", tip, "really at", cam.evaluate("[fake.x, fake.y]")); cam.screenshot(path=R/"out/cam1.png")
        if not tip: raise SystemExit("no hand found")
        hw = lambda t: (cam.evaluate("t => obey(t)", t), cam.wait_for_timeout(120), cam.inner_text("#w"))[2]
        if TALK: print("talk:", [(t, hw(t)) for t in ("what does it say", "yes", "hmm soup", "forty five minutes", "cook for one minute")], cam.input_value("#goal"))
        cam.click("#find"); bx = cam.locator("#c").bounding_box()
        for x, y in corners: cam.mouse.click(bx["x"]+x*bx["width"]/1280, bx["y"]+y*bx["height"]/720)
        H = cam.evaluate("st.H"); w = lambda x, y: [(H[0]*x+H[1]*y+H[2])/(H[6]*x+H[7]*y+1), (H[3]*x+H[4]*y+H[5])/(H[6]*x+H[7]*y+1)]
        x, y = .5, .6; t = time.time(); heard, last, pressed, off = [], "", 0, []
        while time.time()-t < float(os.environ.get("LIMIT", 120)):
            scene(); fx, fy = w(x, y); cam.evaluate("([x,y]) => { fake.x = x; fake.y = y; }", [fx, fy])
            q = cam.evaluate("({ w: document.getElementById('w').textContent.toLowerCase(), done: st.guide.state, f: st.f, yes: !document.getElementById('yes').disabled })")
            if q["f"]: off.append(((q["f"]["x"]-x)**2+(q["f"]["y"]-y)**2)**.5)
            if q["w"] != last: heard.append(q["w"]); last = q["w"]
            if q["done"] == "done": break
            if TALK and len(pan.evaluate("mw.digits")) == 1 and TALK != "2": TALK = "2"; print("talk:", [(t, hw(t)) for t in ("what does it say", "read me the keys", "make it two thirty")]); cam.wait_for_timeout(1500)
            if q["yes"]: (heard.append("(yes, by voice) " + hw("yes")) if TALK else cam.click("#yes"))
            elif "press." in q["w"]:
                if time.time()-pressed > 1.6: 
                    pressed = time.time(); k = press(x, y)
                    if SLIP and k == "3": pan.evaluate("mw.press('3')"); SLIP = None; k = "3 twice, a slip"   # the finger bounces once
                    heard.append(f"[{k}]")
            else:
                v = .008 if "little" in q["w"] else .022
                for d, (a, c) in {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}.items():
                    if d in q["w"].split(" ")[0]+q["w"].split(" ")[-1]: x = min(1, max(0, x+a*v)); y = min(1, max(0, y+c*v/1.5))
            cam.wait_for_timeout(90)
        cam.screenshot(path=R/"out/cam2.png"); reads = cam.evaluate("st.reads"); off.sort()
        print("done" if q["done"] == "done" else "NOT DONE", round(time.time()-t), "s | display", pan.evaluate("mw.display"), "| finger error, middle", round(off[len(off)//2], 3), "of the panel's width | unread", sum(r is None for r in reads), "of", len(reads)); print(" / ".join(heard)); print("errors", errs)
        b.close()
finally: srv.kill()
