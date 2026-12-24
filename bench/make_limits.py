"""Makes the ladders: the same clear pictures, made harder one step at a time. python3 bench/make_limits.py
Every step has the same 8 displays, so what changes between steps is only the difficulty."""
import json, cv2, numpy as np
from pathlib import Path
R = Path(__file__).resolve().parent; O = R / "limits"; O.mkdir(exist_ok=True); T = json.load(open(R / "truth.json")); D = [d for d in T["displays"] if d["how"] == "front"][:24:3]; P = [p for p in T["panels"] if "front" in p["file"]]; out = {"display": [], "panel": []}
def small(im, h): k = h / im.shape[0]; return cv2.resize(im, (max(4, round(im.shape[1] * k)), h), interpolation=cv2.INTER_AREA)
def tilt(im, deg):
    h, w = im.shape[:2]; a = np.radians(deg); f = 2.2 * w; c = np.float32([[-w/2, -h/2], [w/2, -h/2], [w/2, h/2], [-w/2, h/2]]); q = np.float32([[x * np.cos(a) * f / (f + x * np.sin(a)) + w/2, y * f / (f + x * np.sin(a)) + h/2] for x, y in c]); return cv2.warpPerspective(im, cv2.getPerspectiveTransform(np.float32(c + np.float32([w/2, h/2])), q), (w, h), borderValue=(60, 70, 80))
def turn(im, deg): h, w = im.shape[:2]; s = int(np.hypot(w, h)) + 4; M = cv2.getRotationMatrix2D((w/2, h/2), deg, 1); M[:, 2] += [(s - w)/2, (s - h)/2]; return cv2.warpAffine(im, M, (s, s), borderValue=(60, 70, 80))
blur = lambda im, s: cv2.GaussianBlur(im, (0, 0), s * im.shape[0] / 100) if s else im
dark = lambda im, k: np.clip(im * k + np.random.default_rng(3).normal(0, 5, im.shape), 0, 255).astype(np.uint8)
L = {"smaller": ("digits' height in pixels", [64, 32, 20, 14, 10, 7], lambda im, v: small(im, round(v * 1.6))), "tilted": ("degrees to the side", [0, 30, 45, 60, 70, 78], tilt), "turned": ("degrees round", [0, 15, 45, 90, 135, 180], turn), "blurred": ("blur, percent of the picture", [0, 2, 4, 6, 9, 13], blur), "darker": ("light left, percent", [100, 40, 20, 10, 5, 2], lambda im, v: dark(im, v / 100))}
for name, (unit, steps, f) in L.items():
    for n, v in enumerate(steps):
        for i, d in enumerate(D): im = cv2.imread(str(R / "img" / d["file"])); file = f"{name}-{n}-{i}.jpg"; cv2.imwrite(str(O / file), f(im, v), [1, 88]); out["display"].append(dict(ladder=name, unit=unit, step=n, at=v, file=file, text=d["text"]))
for n, w in enumerate([900, 600, 400, 280, 200, 140]):
    for i, p in enumerate(P): im = cv2.imread(str(R / "img" / p["file"])); k = w / im.shape[1]; file = f"panel-{n}-{i}.jpg"; cv2.imwrite(str(O / file), cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), [1, 88]); out["panel"].append(dict(ladder="panel", unit="picture width in pixels", step=n, at=w, file=file, w=w, h=round(im.shape[0] * k), keys=p["keys"], cook=p.get("cook"), clear=p["clear"], start=p["start"]))
json.dump(out, open(R / "limits.json", "w")); print(len(out["display"]), "displays,", len(out["panel"]), "panels")
