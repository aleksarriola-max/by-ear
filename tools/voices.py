"""Records the voices with Kokoro. python tools/voices.py FOLDER_WITH_KOKORO_FILES   Existing clips are kept."""
import base64, json, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
R = Path(__file__).resolve().parent.parent; D = Path(sys.argv[1]); K = Kokoro(str(D/"kokoro-v1.0.int8.onnx"), str(D/"voices-v1.0.bin"))
def clip(text, voice, speed, lang):
    a, sr = K.create(text, voice=voice, speed=speed, lang=lang); nz = np.flatnonzero(np.abs(a) > .01); a = a[max(0, nz[0]-600):nz[-1]+1800]; sf.write("/tmp/clip.wav", a, sr)
    return base64.b64encode(subprocess.run(["ffmpeg", "-v", "error", "-i", "/tmp/clip.wav", "-c:a", "libmp3lame", "-b:a", "40k", "-f", "mp3", "-"], capture_output=True, check=True).stdout).decode()
ones = "Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen".split(); tens = "Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split(); small = "one two three four five six seven eight nine".split()
new = {f"n{i}": (ones[i-10] if i < 20 else tens[i//10-2]+(" "+small[i % 10-1] if i % 10 else ""))+"." for i in range(10, 100)}
new |= {"oh": "Oh.", "minute": "Minute.", "minutes": "Minutes.", "seconds": "Seconds.",
 "lost": "I lost the connection. Don't press anything.", "g-refuse": "I can't read this panel well enough to guide you.", "g-label": "That's only a label.", "g-once": "I wait for two equal readings.", "g-through": "This one gets through.",
 "door": "It started with the wrong time. Open the door, and it stops.", "remap": "This doesn't match. Don't press anything. I need to look at the keys again.", "still": "I lost sight of the panel. Hold still.", "checking": "Checking the keys.",
 "seen": "I see the panel. It says", "put": "Put a finger on the glass.", "set": "It's set.", "soon": "It started too soon. Let's pause it.", "nothere": "I went through every choice, and that one isn't here.", "g-oven": "That looks like an oven or a stove. I don't guide those. They can burn you.", "howmuch": "What should I set it to?", "needsnebius": "I can only read this one with Nebius.",
 **{f"x{i}": f"{w} times." for i, w in ((2, "Two"), (3, "Three"), (4, "Four"), (5, "Five"))}, **{f"k-{d}": f"The {d} key." for d in ("up", "down", "left", "right")}, **{w: w+"." for w in "Warmer Cooler Mode Fan Hold Cycle Temp Spin Pause Normal Towels Delicate Quick Bedding Rinse Heavy Light Eco".split()},
 "what?": "I didn't catch that.", "long": "That's more than thirty minutes. Tell me a shorter time.", "howlong": "How long should it cook?", "help": "You can say a time, read the keys, what does it say, again, or stop.",
 "look": "Point the camera at the microwave, and leave room below it for your hand.", "reading": "Reading the panel.", "stopped": "I stopped guiding you. The microwave may still be on.", "top": "From the top.", "nocam": "The camera didn't open. Allow it in the browser and try again.",
 "Power": "Power.", "Defrost": "Defrost.", "Popcorn": "Popcorn.", "gotit": "Got it.", "notyet": "There's nothing to start yet.", "no-start": "Okay. I won't start it.", "nomic": "I can't use the microphone here. Type the time instead.", "nopanel": "I haven't found the keys yet."}
f = R/"web/voice.json"; v = json.loads(f.read_text())
for k, t in new.items():
    if k not in v or v[k][0] != t: v[k] = [t, clip(t, "am_michael", 1.08, "en-us")]
f.write_text(json.dumps(v))
T = json.loads(subprocess.run(["node", "--input-type=module", "-e", "import{TOUR}from'./src/script.js';console.log(JSON.stringify(TOUR.flatMap(c=>[...c.lines,...(c.after||[])])))"], cwd=R, capture_output=True, check=True, text=True).stdout)
f = R/"web/tour.json"; old = json.loads(f.read_text()) if f.exists() else {}
f.write_text(json.dumps({t: old.get(t) or [t, clip(t, "bf_emma", 1.0, "en-gb")] for t in T})); print(len(v), "guide clips,", len(T), "tour lines,", (R/"web/voice.json").stat().st_size//1024, "+", f.stat().st_size//1024, "KB")
