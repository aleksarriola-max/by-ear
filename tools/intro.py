"""The opening of the film: what By Ear is, who it is for and why, before Nora comes in.
python3 tools/intro.py FOLDER_WITH_KOKORO_FILES OUT.mp4 [seconds to try, comma separated: writes stills instead]"""
import subprocess, os, sys, time, json, base64, tempfile, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); D, OUT = sys.argv[1], sys.argv[2]; TRY = [float(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 else None; FPS, SR, T = 30, 24000, tempfile.mkdtemp()
K = Kokoro(D + "/kokoro-v1.0.int8.onnx", D + "/voices-v1.0.bin")
def speak(text, voice="bm_george", speed=.98):
    a, sr = K.create(text, voice=voice, speed=speed, lang="en-gb"); nz = np.flatnonzero(np.abs(a) > .01); return a[max(0, nz[0] - 600):nz[-1] + 1800].astype(np.float32)
LINES = dict(a1="Machines used to have buttons you could feel.", a2="Then, one by one, they turned into flat glass.", a4="Forty three million people are blind.", a5="For them, the buttons are gone.",
    title="This is By Ear. A free app for glasses with a camera. It gives the buttons back, by voice.", b1="It watches your finger.", b2="It tells you which way to go.", b3="And after every press, it checks the display.",
    c1="Why glasses, and not a phone? Because your hands stay free.", c2="Why check every time? Because flat glass never tells you that you pressed the wrong one.", c3="And nothing starts until you say yes.", a9="By Ear is still a prototype, so this is a kitchen in three D. Now, meet Nora.")
A = {k: speak(v) for k, v in LINES.items()}; voice = json.load(open(ROOT + "/web/voice.json"))
def clip(k): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "-", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], input=base64.b64decode(voice[k][1]), capture_output=True, check=True).stdout, np.float32)
G = {"moveleft": clip("left"), "moveup": clip("up"), "press2": np.concatenate([clip("2"), clip("press")])}; L = {k: len(a) / SR for k, a in {**A, **G}.items()}
c = {}; at = {}
def line(k, t): at[k] = t; return t + L[k]
e = line("a1", .9); beat = .36; c["taps"] = [[.62 + i * beat, k] for i, k in enumerate("753680") if .62 + i * beat < e + .1]; while_ = None
while c["taps"][-1][0] + beat < e + .15: c["taps"].append([c["taps"][-1][0] + beat, "2469"[len(c["taps"]) % 4]])
c["a2"] = e + .55; e = line("a2", c["a2"]); c["flat"] = [c["a2"] + .12] + [c["a2"] + 1.75 + i * .42 for i in range(4)]; c["dark"] = max(e + .5, c["flat"][-1] + 1.3); c["crowd"] = c["dark"] + .5; e = line("a4", c["dark"] + .85); c["near"] = e + 1.5; e = line("a5", c["near"] + .35); c["toks"] = [[c["near"] + .75 + i * .62, i] for i in range(4)]
c["title"] = max(e + .7, c["toks"][-1][0] + .75); e = line("title", c["title"] + .5); c["b1"] = e + .5; c["scan"] = c["b1"] + .4; e = line("b1", c["b1"] + .15); c["b2"] = e + .55; e = line("b2", c["b2"]); c["left"] = e + .25; at["moveleft"] = c["left"]; c["up"] = c["left"] + 1.0; at["moveup"] = c["up"]; at["press2"] = c["up"] + .95; c["b3"] = at["press2"] + L["press2"] + .45; c["hit"] = c["b3"] - .1; e = line("b3", c["b3"] + .1)
c["c1"] = e + .7; e = line("c1", c["c1"]); c["phoneOut"] = c["c1"] + L["c1"] * .56; c["c2"] = e + .6; e = line("c2", c["c2"]); c["wrong"] = c["c2"] + L["c2"] * .42; c["c3"] = e + .55; e = line("c3", c["c3"]); c["a9"] = e + .6; e = line("a9", c["a9"] + .15); c["out"] = e + .15; END = c["out"] + .75
c["rings"] = [at["title"], at["title"] + 1.5, at["title"] + 3, at["moveleft"], at["moveup"], at["press2"], c["hit"] + .25, c["wrong"] + .2, c["c3"] + .3]
c["says"] = [[at["moveleft"], "Left.", .6], [at["moveup"], "Up.", .6], [at["press2"], "Press.", L["press2"]]]
c["text"] = [[.75, "", "Buttons you|could feel", "", c["a2"] - .1], [c["a2"] + .1, "", "Then:|flat glass", "", c["dark"]], [at["a4"], "wide", "43 million people are blind", "Each light is 100,000 people. IAPB Vision Atlas, 2020", c["near"] - .05], [at["a5"] + .1, "", "For them, the|buttons are gone", "", c["title"] - .15], [at["title"] + .1, "huge mid", "By Ear", "A free app for glasses with a camera", c["b1"] - .6],
    [at["b1"], "", "It watches|your finger", "", c["b2"] - .1], [c["b2"], "", "It tells you|where to go", "", c["b3"] - .15], [c["b3"], "", "It checks after|every press", "", c["c1"] - .15], [c["c1"], "", "Why glasses?", "Your hands stay free.", c["c2"] - .15], [c["c2"], "", "Why check?", "On glass, a wrong press feels the same.", c["c3"] - .15], [c["c3"], "", "Nothing starts|without your yes", "", c["a9"] - .1], [c["a9"] + .2, "", "Now,|meet Nora", "A prototype, shown in a 3D kitchen.", c["out"]]]
print("length", round(END, 2), json.dumps({k: round(v, 2) for k, v in c.items() if isinstance(v, float)}))
# sound: every button is a note. Glass has only one.
mix = np.zeros(int((END + 1) * SR), np.float32)
def put(a, t, g=1.0): i = int(t * SR); a = a[:len(mix) - i]; mix[i:i + len(a)] += a * g
def note(f, d=1.4, bright=1.0): x = np.arange(int(d * SR)) / SR; return ((np.sin(2 * np.pi * f * x) * np.exp(-x * 4.2) + .35 * bright * np.sin(2 * np.pi * f * 3.93 * x) * np.exp(-x * 16) + .12 * bright * np.sin(2 * np.pi * f * 9.2 * x) * np.exp(-x * 45)) * np.minimum(1, x / .002)).astype(np.float32)
rng = np.random.default_rng(7)
def click(d=.03): x = np.arange(int(d * SR)) / SR; return (rng.standard_normal(len(x)) * np.exp(-x * 220)).astype(np.float32)
def tok(): x = np.arange(int(.12 * SR)) / SR; return (np.sin(2 * np.pi * (118 + 60 * np.exp(-x * 60)) * x) * np.exp(-x * 38)).astype(np.float32)
def low(f0, f1, d): x = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * np.cumsum(np.geomspace(f0, f1, len(x))) / SR) * np.sin(np.pi * np.minimum(1, x / d)) ** .6).astype(np.float32)
SC = {k: 261.63 * 2 ** (s / 12) for k, s in zip("1234567890", [0, 2, 4, 7, 9, 12, 14, 16, 19, 21])}
for t, k in c["taps"]: put(note(SC[k]), t, .16); put(click(), t, .12)
for i, t in enumerate(c["flat"]): put(note(523.25 * 2 ** (-[0, 3, 5, 8, 12][i] / 12), .5, .4), t, .10); put(low(420 - i * 50, 70, .5), t + .15, .11); put(tok(), t + .62, .55)
for t, _ in c["toks"]: put(tok(), t, .7)
for i, k in enumerate("13568"): put(note(SC[k], 2.4), at["title"] - .45 + i * .09, .12)
put(note(SC["4"], .7), at["moveleft"] - .12, .07); put(note(SC["5"], .7), at["moveup"] - .12, .07); put(note(SC["2"]), c["hit"], .2); put(click(), c["hit"], .1); put(note(SC["6"], .9), c["hit"] + .22, .13)
put(tok(), c["wrong"], .6); put(note(185, .5, .3), c["wrong"] + .1, .16); put(note(174.6, .7, .3), c["wrong"] + .26, .16); put(note(SC["5"], 1.2), c["c3"] + L["c3"] - .35, .14); put(note(SC["8"], 1.4), c["c3"] + L["c3"] - .2, .1)
# a quiet bed under it, silent in the dark
x = np.arange(len(mix)) / SR; bed = np.zeros(len(mix), np.float32); CH = [[130.8, 196, 329.6], [110, 164.8, 261.6], [87.3, 174.6, 261.6], [98, 146.8, 246.9]]
for i in range(int(END / 4) + 1):
    for f in CH[i % 4]:
        y = np.arange(int(5 * SR)) / SR; w = (np.sin(2 * np.pi * f * y) + .3 * np.sin(2 * np.pi * f * 2.003 * y)) * np.minimum(1, y / 1.2) * np.minimum(1, (5 - y) / 1.2); j = i * 4 * SR; w = w[:len(bed) - j]; bed[j:j + len(w)] += w.astype(np.float32)
gate = np.interp(x, [0, 1, c["dark"] - .2, c["dark"] + .5, c["title"] - .2, c["title"] + 1, c["out"] - .4, END - .05], [0, 1, 1, 0, 0, 1, 1, 0]); mix += bed * gate.astype(np.float32) * .013
for k, a in {**A, **G}.items(): put(a, at[k], .92)
mix = mix[:int(END * FPS) * SR // FPS]; mix /= max(1, np.abs(mix).max() / .95)
json.dump(dict(end=END, at=at, len=L, lines=LINES), open("/tmp/intro.json", "w"))
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); g = b.new_page(viewport={"width": 1920, "height": 1080}); g.on("pageerror", lambda e: print("ERR", e)); g.on("console", lambda m: m.type == "error" and print("CON", m.text[:300]))
    g.goto(f"http://127.0.0.1:{srv.server_port}/tools/intro.html"); g.wait_for_function("document.title == 'ready'", timeout=90000); g.evaluate("c => setup(c)", c)
    if TRY:
        for t in TRY: s0 = time.time(); g.evaluate("t => frame(t)", t); g.screenshot(path=f"{OUT}{t:05.1f}.jpg", type="jpeg", quality=88); print(t, round(time.time() - s0, 2), "s")
        sys.exit()
    tmp = OUT + ".part.mp4"; wav = T + "/a.wav"; sf.write(wav, mix, SR); ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-", "-i", wav, "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-video_track_timescale", "15360", "-c:a", "aac", "-b:a", "160k", tmp], stdin=subprocess.PIPE)
    for f in range(int(END * FPS)):
        g.evaluate("t => frame(t)", f / FPS); ff.stdin.write(g.screenshot(type="jpeg", quality=92))
        if f % 150 == 0: print(f, int(END * FPS), flush=True)
    ff.stdin.close(); assert ff.wait() == 0; os.replace(tmp, OUT); b.close(); print(OUT, END)
