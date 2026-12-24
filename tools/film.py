"""Films the 3D kitchen with the real guide running in it. python3 tools/film.py FOLDER_WITH_KOKORO_FILES OUT.mp4 [seconds to try, comma separated: writes stills instead]
Every frame steps the page's own clock, so what is said and where the finger goes is what the program decided."""
import subprocess, os, sys, time, json, base64, math, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); D, OUT = sys.argv[1], sys.argv[2]; TRY = [float(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 else None; FPS, SR, W, H = 30, 24000, 1920, 1080; T = tempfile.mkdtemp()
K = Kokoro(D + "/kokoro-v1.0.int8.onnx", D + "/voices-v1.0.bin")
def speak(text, voice="bm_george", speed=.98):
    a, sr = K.create(text, voice=voice, speed=speed, lang="en-gb" if voice[0] == "b" else "en-us"); nz = np.flatnonzero(np.abs(a) > .01); return a[max(0, nz[0] - 600):nz[-1] + 1800].astype(np.float32)
clips = {}
for k, (_, b) in json.load(open(ROOT + "/web/voice.json")).items():
    clips[k] = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "-", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], input=base64.b64decode(b), capture_output=True, check=True).stdout, np.float32)
N = {"n1": speak("Nora can't see. And her microwave is one flat sheet of glass."), "n2": speak("Every button feels the same. Like nothing."), "n3": speak("So her glasses look for her. And they talk."), "yes": speak("Yes.", "af_nicole", 1.0), "n4": speak("The kitchen is three D. The program is real. It found her finger, and read the display, from what the glasses see.")}
L = {k: len(a) / SR for k, a in N.items()}; A1 = .8 + L["n1"] + .5; A2 = A1 + L["n2"] + .7; A3 = A2 + L["n3"] + 1.3
mix = np.zeros(SR * 150, np.float32); spans = []
def put(a, t, gain=1.0, cut=False):
    i = int(t * SR); mix[i:i + len(a)] += a * gain
ease = lambda x: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, x)))
lerp = lambda a, b, k: [x + (y - x) * k for x, y in zip(a, b)]
def camera(t):
    if t < A1: k = ease(t / A1); return dict(p=lerp([-1.75, 1.98, 2.9], [-1.0, 1.74, 2.2], k), l=lerp([.0, 1.25, .5], [.1, 1.2, .6], k), f=34)
    if t < A2: k = (t - A1) / (A2 - A1); return dict(p=lerp([-.08, 1.3, 1.08], [.06, 1.24, .98], k), l=[.345, 1.07, .48], f=30)
    if t < A3: k = (t - A2) / (A3 - A2); return dict(p=lerp([-.6, 1.56, 1.72], [-.5, 1.54, 1.6], k), l=[-.04, 1.4, 1.02], f=30)
    return None
CSS = """*{transition:none!important}.top,.row,.intro,.shade{display:none!important}.mark{font-size:30px;left:60px;top:48px}.play{left:60px;bottom:64px}#say{font-size:112px;max-width:9.5em}.eye{right:60px;top:60px;width:540px;border-radius:36px}.eye b{font-size:24px}.eye span{font-size:22px}.eye div{padding:50px 26px 22px}
#t{position:fixed;left:60px;bottom:64px;font-weight:700;letter-spacing:-.025em;line-height:.98;font-size:128px;max-width:9.6em;text-shadow:0 2px 40px #06101c,0 0 6px #06101c;z-index:9;text-wrap:balance}#t small{display:block;font-size:34px;font-weight:400;letter-spacing:0;line-height:1.35;margin-top:26px;max-width:32em}#dim{position:fixed;inset:0;background:#0a1626;opacity:0;z-index:8}"""
srv = subprocess.Popen(["node", "server/server.js"], cwd=ROOT, env={**os.environ, "PORT": "8154"}); time.sleep(1); ff = None
if not TRY: ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", T + "/v.mp4"], stdin=subprocess.PIPE)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); g = b.new_page(viewport={"width": W, "height": H}); g.on("pageerror", lambda e: print("ERR", e))
        g.goto("http://127.0.0.1:8154/web/world.html?still&mute&cpu"); g.wait_for_function("document.title.includes('ready')", timeout=90000); g.add_style_tag(content=CSS)
        g.evaluate("""l => { st.lengths = l; const b = performance.now(); let t = 0; performance.now = () => b + t * 1000; st.heard = []; const say = st.voice.say.bind(st.voice), tone = st.voice.tone; st.voice.say = (k, cut, w) => { st.heard.push([t, k, cut]); say(k, cut, w); }; st.voice.tone = hz => st.heard.push([t, hz]);
          for (const [i, h] of [["dim", ""], ["t", ""]]) { const d = document.createElement("div"); d.id = i; d.innerHTML = h; document.body.append(d); }
          window.tick = (dt, cut, text, dim, off) => { t += dt; st.W.cut = cut; document.getElementById("t").innerHTML = text; document.getElementById("dim").style.opacity = dim; document.body.classList.toggle("on", off); st.step(b / 1000 + t, dt); }; }""", {k: len(a) / SR for k, a in clips.items()})
        put(N["n1"], .8); put(N["n2"], A1 + .2); put(N["n3"], A2 + .3); t = 0; begun = slipped = False; yes = over = end = None; f = 0; last = None
        while end is None or t < end:
            t = f / FPS; f += 1; text, dim, on = "", max(0, 1 - t / .7), begun
            if t < A3:
                g.evaluate("([u, v, o]) => { Object.assign(st.hand, { u, v, off: o }); }", [.5 + .28 * math.sin(t * 1.5), .55 + .25 * math.sin(t * .93 + 1), .005])
                if A2 + .9 < t: text = "By Ear"
                if t > A2 + .3 and (last is None or t - last > .85): last = t; g.evaluate("st.W.speak(performance.now() / 1000)")
            elif not begun: begun = on = True; g.evaluate("() => { document.getElementById('go').click(); }"); g.wait_for_timeout(300); g.evaluate("() => { st.close = 1; }")
            if over and t > over + 1.6:
                on = False; dim = .62 * ease((t - over - 1.6) / .8); text = "The kitchen is 3D.<br>The program is real.<small>The finger and the display are read from the glasses' picture by the same code that runs on a phone. Where the keys are comes from the scene here; on a real panel, Nemotron finds them.</small>"
                if end is None: put(N["n4"], t + .4); end = t + .4 + L["n4"] + 1.8
            if end and t > end - .6: dim = min(1, .62 + (t - end + .6) / .6)
            look = camera(t) if not over or t < over + 1.6 else dict(p=lerp([-.8, 1.74, 1.72], [-1.3, 1.9, 2.4], ease((t - over - 1.6) / 6)), l=lerp([.47, 1.17, .6], [.1, 1.2, .6], ease((t - over - 1.6) / 6)), f=30)
            shoot = not TRY or any(abs(t - x) < .5 / FPS for x in TRY)
            if TRY and not begun and not shoot: continue
            g.evaluate("a => tick(...a)", [1 / FPS, look, text, dim, on])
            if shoot:
                if TRY: g.screenshot(path=f"{OUT}{t:05.1f}.jpg", type="jpeg", quality=88)
                else: ff.stdin.write(g.screenshot(type="jpeg", quality=93))
            if begun:
                s = g.evaluate("[!!st.over, !document.getElementById('yes').hidden, st.said.at(-1), st.voice.busy]")
                if not slipped and s[2] == "pressTime Cook": slipped = True; g.evaluate("document.getElementById('slip').click()")
                if s[1] and yes is None and not s[3]: yes = t; put(N["yes"], t + .25)
                if yes and s[1] and t > yes + .25 + L["yes"]: g.evaluate("document.getElementById('yes').click()")
                if s[0] and over is None: over = t; print("dinner at", round(t, 1), g.evaluate("st.said"), flush=True)
            if TRY and t > max(TRY): break
            if t > 110: raise SystemExit("too long")
        heard = g.evaluate("st.heard"); b.close()
finally:
    srv.kill()
    if ff: ff.stdin.close(); ff.wait()
if TRY: sys.exit()
# the voice as it was cut off by the next thing it said
says = [h for h in heard if isinstance(h[1], list)]
for i, (at, keys, cut) in enumerate(says):
    a = np.concatenate([clips.get(k, np.zeros(1, np.float32)) for k in keys]); stop = says[i + 1][0] - at if i + 1 < len(says) and says[i + 1][2] else 99; a = a[:int(stop * SR)].copy(); n = min(len(a), 360)
    if n: a[-n:] *= np.linspace(1, 0, n); put(a, at)
for at, hz in [h for h in heard if not isinstance(h[1], list)]: x = np.arange(int(.12 * SR)) / SR; put((np.sin(2 * np.pi * hz * x) * np.exp(-x * 40)).astype(np.float32), at, .12)
# the room: a low hum, louder once the microwave runs
x = np.arange(int(t * SR)) / SR; hum = (np.sin(2 * np.pi * 60 * x) + .5 * np.sin(2 * np.pi * 120 * x) + .2 * np.sin(2 * np.pi * 180 * x)) * (.004 + .022 * np.clip((x - over) / .4, 0, 1)) * np.clip((t - x) / 1.2, 0, 1); out = mix[:len(x)] * .9 + hum.astype(np.float32); out /= max(1, np.abs(out).max() / .95); sf.write(T + "/a.wav", out, SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", T + "/v.mp4", "-i", T + "/a.wav", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", OUT], check=True); print(OUT, round(t, 1), "s")
