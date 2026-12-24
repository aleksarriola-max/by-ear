"""The whole loop through pixels. A pretend camera shows a tilted panel and a hand; By Ear only gets the picture.
Finger: MediaPipe. Display: our seven-segment reader (the model is not used here). python test/camera_check.py HAND.png TIP_X TIP_Y SCALE
HAND.png is a cut-out photo of a real hand (drawn hands are not recognised). None is included here: use your own."""
import base64, json, os, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parent.parent; (R/"out").mkdir(exist_ok=True); PORT = "8123"; M = os.environ.get("PANEL", "classic"); SLIP = os.environ.get("SLIP"); TALK = os.environ.get("TALK"); MOVE = os.environ.get("MOVE"); SLOW = os.environ.get("SLOW"); SWAP = os.environ.get("SWAP"); TX, TY, SC = map(float, sys.argv[2:5])
hand = "data:image/png;base64,"+base64.b64encode(open(sys.argv[1], "rb").read()).decode()
env = {k: v for k, v in os.environ.items() if k != "NEBIUS_API_KEY"}
# SLOW=2: a stand-in for Nebius that knows the truth and takes 2 seconds, like the real one is said to. SWAP=1: it mixes up two keys.
truth = {"display": "", "panel": None, "order": None, "calls": 0}
class Fake(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        b = json.loads(self.rfile.read(int(self.headers["content-length"]))); sys_ = b["messages"][0]["content"]; truth["calls"] += 1; d = truth["display"]; time.sleep(float(SLOW))
        if "self-service screen" in sys_: o = d
        elif "grid of small" in sys_: o = {"labels": [truth["panel"]["printed"][k] for k in truth["order"]]}
        elif "photo of an appliance control panel" in sys_: o = truth["panel"]["answer"]
        else: o = {"text": d, "sure": True, **({"means": truth["means"][d]} if d in truth.get("means", {}) else {})}
        a = json.dumps({"choices": [{"message": {"content": json.dumps(o)}}], "usage": {"prompt_tokens": 700, "completion_tokens": 40}}).encode(); self.send_response(200); self.end_headers(); self.wfile.write(a)
if SLOW: fk = ThreadingHTTPServer(("127.0.0.1", 0), Fake); threading.Thread(target=fk.serve_forever, daemon=True).start(); env |= {"NEBIUS_API_KEY": "stand-in", "NEBIUS_URL": f"http://127.0.0.1:{fk.server_port}"}
srv = subprocess.Popen(["node", "server/server.js"], cwd=R, env={**env, "PORT": PORT}); time.sleep(1); U = "http://127.0.0.1:"+PORT
FAKE = """(h) => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'), im = new Image(); im.src = h; window.fake = { bg: null, x: 640, y: 260, show: true };
 setInterval(() => { const m = fake.t0 ? (performance.now() - fake.t0) / 1000 : 0, e = Math.min(1, m / 3) * MOV, q = e * .06 * Math.sin(m * .7), z = 1 + e * .07 * Math.sin(m * .5); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#4a4238"; g.fillRect(0, 0, 1280, 720); g.setTransform(z * Math.cos(q), z * Math.sin(q), -z * Math.sin(q), z * Math.cos(q), 640 - 640 * z + e * 110 * Math.sin(m * .6), 360 - 360 * z + e * 45 * Math.sin(m * .9)); if (fake.bg) g.drawImage(fake.bg, 0, 0); if (fake.show) g.drawImage(im, fake.x - TX * SC, fake.y - TY * SC, im.width * SC, im.height * SC); }, 40);
 navigator.mediaDevices.getUserMedia = async () => c.captureStream(20); }""".replace("TX", str(TX)).replace("TY", str(TY)).replace("SC", str(SC)).replace("MOV", str(float(MOVE or 1)))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
        pan = b.new_page(viewport={"width": 1280, "height": 720}); pan.goto(U+"/panel?m="+M); pan.add_style_tag(content="body{background:#4a4238!important;perspective:1500px}#p{height:430px!important;margin-bottom:250px;transform:rotateY(-14deg) rotateX(7deg)}")
        pan.wait_for_timeout(400)
        corners = pan.evaluate("""() => [[0,0],[1,0],[1,1],[0,1]].map(([x,y]) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;left:${x*100}%;top:${y*100}%;width:0;height:0`; document.getElementById('p').append(i); const r = i.getBoundingClientRect(); i.remove(); return [r.x, r.y]; })""")
        ITEM = os.environ.get("ITEM", "coffee"); Hk = pan.evaluate("""q => { const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = q, a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3,z=a*e-b*d,G=(c*e-b*f)/z,h=(a*f-c*d)/z; return [x1-x0+G*x1,x3-x0+h*x3,x0,y1-y0+G*y1,y3-y0+h*y3,y0,G,h,1]; }""", corners)
        km = lambda x, y: ((Hk[0]*x+Hk[1]*y+Hk[2])/(Hk[6]*x+Hk[7]*y+1)/1280, (Hk[3]*x+Hk[4]*y+Hk[5])/(Hk[6]*x+Hk[7]*y+1)/720)
        kbox = lambda b_: [*km(b_[0], b_[1]), abs(km(b_[0]+b_[2]/2, b_[1])[0]-km(b_[0]-b_[2]/2, b_[1])[0]), abs(km(b_[0], b_[1]+b_[3]/2)[1]-km(b_[0], b_[1]-b_[3]/2)[1])]
        def press(x, y): return pan.evaluate("([x,y]) => { const k = mw.at(x,y); mw.press(k); return k; }", [x, y])
        cam = b.new_context(permissions=["camera"], viewport={"width": 1300, "height": 950}).new_page(); errs = []; cam.on("pageerror", lambda e: errs.append(str(e)))
        cam.add_init_script(f"({FAKE})({hand!r})"); cam.goto(U+"/camera?cpu")
        shown = [None]
        def scene():
            d = pan.evaluate("mw.display"); d0 = d; d = json.dumps(d) if isinstance(d, dict) else d
            if d != shown[0]:
                shown[0] = d; truth["display"] = d if not isinstance(d0, dict) else {**d0, "toward": pan.evaluate("mw.toward(%s)" % json.dumps(ITEM)), "buttons": [{**b_, "box": kbox(b_["box"])} for b_ in d0["buttons"]]}; pan.wait_for_timeout(130); s = "data:image/jpeg;base64,"+base64.b64encode(pan.screenshot(type="jpeg", quality=80)).decode()
                cam.evaluate("s => { const i = new Image(); i.onload = () => fake.bg = i; i.src = s; }", s)
        None if SLOW else cam.select_option("select", M); scene(); cam.wait_for_timeout(300); GOAL = os.environ.get("GOAL", "2:30"); cam.fill("#goal", GOAL); cam.click("#cam"); cam.wait_for_timeout(9000)
        tip = cam.evaluate("st.tip"); print("frames", cam.evaluate("st.frames"), "finger found at", tip, "really at", cam.evaluate("[fake.x, fake.y]")); cam.screenshot(path=R/"out/cam1.png")
        if not tip: raise SystemExit("no hand found")
        hw = lambda t: (cam.evaluate("t => obey(t)", t), cam.wait_for_timeout(120), cam.inner_text("#w"))[2]
        if TALK: print("talk:", [(t, hw(t)) for t in ("what does it say", "yes", "hmm soup", "forty five minutes", "cook for one minute")], cam.input_value("#goal"))
        if M == "kiosk": cam.click("#scr"); cam.wait_for_timeout(300); Hq = Hk
        elif SLOW:
            Hq = pan.evaluate("""q => { const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = q, a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3,z=a*e-b*d,G=(c*e-b*f)/z,h=(a*f-c*d)/z; return [x1-x0+G*x1,x3-x0+h*x3,x0,y1-y0+G*y1,y3-y0+h*y3,y0,G,h,1]; }""", corners)
            m_ = lambda x, y: ((Hq[0]*x+Hq[1]*y+Hq[2])/(Hq[6]*x+Hq[7]*y+1)/1280, (Hq[3]*x+Hq[4]*y+Hq[5])/(Hq[6]*x+Hq[7]*y+1)/720)
            def bx_(b): x, y, w_, h_ = b; c = m_(x, y); return [*c, abs(m_(x+w_/2, y)[0]-m_(x-w_/2, y)[0]), abs(m_(x, y+h_/2)[1]-m_(x, y-h_/2)[1])]
            P_ = pan.evaluate("mw.p"); keys = {k: bx_(b) for k, b in P_["keys"].items()}; pr = {k: k for k in keys}
            if SWAP: a, c = P_["clear"], P_["start"]; keys[a], keys[c] = keys[c], keys[a]; pr[a], pr[c] = c, a
            truth["means"] = P_.get("means") or {}; truth["panel"] = {"printed": pr, "answer": {"means": P_.get("means"), "lights": P_.get("lights", False), "display": bx_(P_.get("display") or [.5, .1025, .76, .125]), "keys": [{"name": k, "box": b} for k, b in keys.items()], "machine": P_.get("id", "microwave"), "cook": P_.get("cook"), "clear": P_["clear"], "start": P_["start"], "up": P_.get("up"), "down": P_.get("down"), "next": P_.get("next"), **({"options": P_["options"]} if P_.get("kind") == "pick" else {})}}
            cam.click("#find")
            for _ in range(140):
                truth["order"] = truth["order"] or cam.evaluate("st.order ?? null"); cam.wait_for_timeout(100)
                if cam.evaluate("!!st.guide") or SWAP and "guide you" in cam.inner_text("#w"): break
            print("after the second look:", cam.inner_text("#w"), "|", cam.inner_text("#s"), "| guide on:", cam.evaluate("!!st.guide"))
            if SWAP: raise SystemExit(0)
        else:
            cam.click("#find"); bx = cam.locator("#c").bounding_box()
            for x, y in corners: cam.mouse.click(bx["x"]+x*bx["width"]/1280, bx["y"]+y*bx["height"]/720)
        if MOVE: cam.evaluate("fake.t0 = performance.now()")
        H = cam.evaluate("st.B") if not SLOW else Hq; H = [v/H[8] for v in H]; w = lambda x, y: [(H[0]*x+H[1]*y+H[2])/(H[6]*x+H[7]*y+1), (H[3]*x+H[4]*y+H[5])/(H[6]*x+H[7]*y+1)]
        x, y = .5, .6; t = time.time(); heard, last, pressed, off, told = [], "", 0, [], 0
        while time.time()-t < float(os.environ.get("LIMIT", 120)):
            scene(); fx, fy = w(x, y); cam.evaluate("([x,y]) => { fake.x = x; fake.y = y; }", [fx, fy])
            q = cam.evaluate("({ w: document.getElementById('w').textContent.toLowerCase(), done: st.guide.state, f: st.f, n: st.said.filter(v => /^press/.test(v)).length, yes: !document.getElementById('yes').disabled })")
            if q["f"] and not SLOW: off.append(((q["f"]["x"]-x)**2+(q["f"]["y"]-y)**2)**.5)
            if q["w"] != last: heard.append(q["w"]); last = q["w"]
            if q["done"] == "done": break
            if TALK and len(pan.evaluate("mw.digits")) == 1 and TALK != "2": TALK = "2"; print("talk:", [(t, hw(t)) for t in ("what does it say", "read me the keys", "make it two thirty")]); cam.wait_for_timeout(1500)
            if q["yes"]: (heard.append("(yes, by voice) " + hw("yes")) if TALK else cam.click("#yes"))
            elif "press." in q["w"]:
                if q["n"] != told and time.time()-pressed > .5:
                    told = q["n"] 
                    pressed = time.time(); k = press(x, y)
                    for word, n in (("two times", 2), ("three times", 3), ("four times", 4), ("five times", 5)):
                        if word in q["w"]: [(cam.wait_for_timeout(300), press(x, y)) for _ in range(n-1)]
                    if SLIP and k == "3": pan.evaluate("mw.press('3')"); SLIP = None; k = "3 twice, a slip"   # the finger bounces once
                    heard.append(f"[{k}]")
            else:
                v = .008 if "little" in q["w"] else .022
                for d, (a, c) in {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}.items():
                    if d in q["w"].split(" ")[0]+q["w"].split(" ")[-1]: x = min(1, max(0, x+a*v)); y = min(1, max(0, y+c*v/1.5))
            cam.wait_for_timeout(90)
        cam.screenshot(path=R/"out/cam2.png"); reads = cam.evaluate("st.reads"); print("patches", cam.evaluate("[st.track?.p.length, st.track?.used, st.away||0, st.frames]")); off.sort(); off = off or [0]
        print("done" if q["done"] == "done" else "NOT DONE", round(time.time()-t), "s | display", pan.evaluate("mw.display"), "| finger error, middle", round(off[len(off)//2], 3), "of the panel's width | unread", sum(r is None for r in reads), "of", len(reads)); print(" / ".join(heard)); print("errors", errs, "| moved" if MOVE else "", "| lost the panel now:", cam.evaluate("st.track?.lost"), "| calls", truth["calls"])
        b.close()
finally: srv.kill()
