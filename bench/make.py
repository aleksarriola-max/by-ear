"""Draws the exam: pictures of our own practice panels with the right answers. python bench/make.py
Everything is drawn, so these scores say nothing about real kitchens until real photos are added."""
import json, random, subprocess, time, os
from pathlib import Path
import cv2, numpy as np
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parent.parent; O = R/"bench/img"; O.mkdir(exist_ok=True); rnd = random.Random(7); PORT = "8127"
VIEW = {"front": "none", "angled": "rotateY(-28deg) rotateX(10deg)", "dim": "rotateY(-10deg)", "glare": "rotateY(8deg)", "hidden": "none"}
TIMES = ["0:30", "1:15", "2:30", "2:33", "8:06", "12:05", "3:49", "7:51"]
def spoil(im, how, d, hide):
    x, y, w, h = d
    if how == "dim": im = cv2.GaussianBlur(im, (0, 0), 1.6); im = np.clip(im*.38+np.random.default_rng(1).normal(0, 7, im.shape), 0, 255).astype(np.uint8)
    if how == "glare":
        m = np.zeros(im.shape[:2], np.float32); cv2.ellipse(m, (int(x+w*.5), int(y+h*.2)), (int(w*.7), int(h*.22)), -12, 0, 360, .62, -1); m = cv2.GaussianBlur(m, (0, 0), 9)[..., None]; im = (im*(1-m)+255*m).astype(np.uint8)
    if how == "hidden":  # one digit fully covered: the only right answer is "not sure"
        cx = int(hide); m = np.zeros(im.shape[:2], np.float32); cv2.circle(m, (cx, int(y+h/2)), int(h*.42), 1, -1); m = np.minimum(1, cv2.GaussianBlur(m, (0, 0), 4)*1.15)[..., None]; im = (im*(1-m)+255*m).astype(np.uint8)
    return im
srv = subprocess.Popen(["node", "server/server.js"], cwd=R, env={**os.environ, "PORT": PORT}, stdout=subprocess.DEVNULL); time.sleep(1); shows, panels = [], []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport={"width": 1100, "height": 1000})
        for m in ("classic", "wide", "tower"):
            for how, tf in VIEW.items():
                g.goto(f"http://127.0.0.1:{PORT}/panel?m={m}"); g.add_style_tag(content="body{background:#6b6258!important;perspective:1600px}#p{height:820px!important;transform:"+tf+"}"); g.wait_for_timeout(250)
                for i, t in enumerate(TIMES):
                    r = g.evaluate("""async t => { const { seven } = await import('/web/seven.js'); const e = document.querySelector('.fd'); e.innerHTML = seven(t); const q = v => { const r = v.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }; const P = document.getElementById('p'); return { d: q(e), s: q(e.querySelector('svg')), keys: Object.entries(mw.p.keys).map(([k, [x, y, w, h]]) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;left:${(x-w/2)*100}%;top:${(y-h/2)*100}%;width:${w*100}%;height:${h*100}%`; P.append(i); const v = q(i); i.remove(); return [k, ...v]; }) }; }""", t)
                    im = cv2.imdecode(np.frombuffer(g.screenshot(), np.uint8), 1); x, y, w, h = r["d"]; sx, _, sw, _ = r["s"]; digits = [c for c in t if c != ":"]
                    im = spoil(im, how, r["d"], sx+sw*(.12 if i % 2 else .9)); H, W = im.shape[:2]
                    a, c = int(max(0, x-w*.12)), int(max(0, y-h*.2)); crop = im[c:int(y+h*1.2), a:int(x+w*1.12)]; n = f"{m}-{how}-{t.replace(':', '')}.jpg"
                    cv2.imwrite(str(O/n), crop, [cv2.IMWRITE_JPEG_QUALITY, 88]); shows.append({"file": n, "panel": m, "how": how, "text": None if how == "hidden" else t})
                    if i == 0 and how != "hidden":
                        n = f"panel-{m}-{how}.jpg"; cv2.imwrite(str(O/n), im, [cv2.IMWRITE_JPEG_QUALITY, 88]); cook = g.evaluate("[mw.p.cook, mw.p.clear, mw.p.start]")
                        panels.append({"file": n, "panel": m, "how": how, "w": W, "h": H, "cook": cook[0], "clear": cook[1], "start": cook[2], "keys": {k: [round(v, 4) for v in ((X+w_/2)/W, (Y+h_/2)/H, w_/W, h_/H)] for k, X, Y, w_, h_ in r["keys"]}})
        # A short clip for the video call: 2 is pressed, then 3 by mistake, then the finger bounces on 3.
        g.goto(f"http://127.0.0.1:{PORT}/panel?m=classic"); g.wait_for_timeout(200); ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", "4", "-i", "-", "-vf", "scale=640:-2,format=yuv420p", "-c:v", "libx264", "-crf", "24", "-movflags", "+faststart", str(O/"presses.mp4")], stdin=subprocess.PIPE)
        for i in range(32):
            if i in (4, 10, 16, 22): g.evaluate("k => mw.press(k)", {4: "Time Cook", 10: "2", 16: "3", 22: "3"}[i]); g.wait_for_timeout(140)
            ff.stdin.write(g.screenshot(type="jpeg", quality=88))
        ff.stdin.close(); ff.wait(); last = g.evaluate("mw.display"); b.close()
finally: srv.kill()
json.dump({"displays": shows, "panels": panels, "clip": {"file": "presses.mp4", "presses": ["Time Cook", "2", "3", "3"], "display": last}}, open(R/"bench/truth.json", "w"), indent=1); print(len(shows), "displays", len(panels), "panels", last)
