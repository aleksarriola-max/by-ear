"""Plays the thermostat, the washing machine and the dishwasher in the built game, by keyboard and by touch. Pictures go to out/."""
import re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parent.parent; (R/"out").mkdir(exist_ok=True); N = {"two": 2, "three": 3, "four": 4, "five": 5}; bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    for tag, W, H, touch in (("d", 1440, 900, False), ("m", 390, 844, True)):
        g = b.new_context(viewport={"width": W, "height": H}, has_touch=touch, is_mobile=touch).new_page(); errs = []; g.on("pageerror", lambda e: errs.append(str(e))); g.goto("file://"+str(R/"dist/game.html")); g.wait_for_selector(".pick")
        for m in (sys.argv[1:] or ["kiosk", "thermostat", "washer", "dryer", "dishwasher", "printer", "coffee", "japan"]):
            g.click(f"[data-id={m}]"); g.wait_for_timeout(200); g.screenshot(path=R/f"out/{tag}_{m}_1.png"); g.click("#a"); g.wait_for_timeout(500); bx = g.locator("#glass").bounding_box(); x, y = .5, .95; cdp = g.context.new_cdp_session(g) if touch else None; heard, last, t, at, mid = [], "", time.time(), 0, 0
            def fin(k): cdp.send("Input.dispatchTouchEvent", {"type": k, "touchPoints": [] if k == "touchEnd" else [{"x": bx["x"]+x*bx["width"], "y": bx["y"]+y*bx["height"]}]})
            if touch: fin("touchStart")
            else: g.keyboard.press("ArrowUp")
            while time.time()-t < 120:
                w = g.evaluate("document.getElementById('words')?.textContent ?? null")
                if w is None: break
                if w != last: heard.append(w); last = w; at = 0
                if not mid and len(heard) > 4: mid = 1; g.screenshot(path=R/f"out/{tag}_{m}_2.png")
                if g.evaluate("!!document.getElementById('yes') && !document.getElementById('yes').hidden"):
                    if touch: fin("touchEnd"); g.locator("#yes").tap(); fin("touchStart")
                    else: g.keyboard.press("y")
                n = g.evaluate("window.pressed ?? 0"); q = re.search(r"Press\.(?: (\w+) times\.)?$", w)
                if q:
                    if time.time()-at > 7:
                        at = time.time()
                        for _ in range(N.get((q[1] or "").lower(), 1)):
                            if touch: fin("touchEnd"); g.wait_for_timeout(120); fin("touchStart"); g.wait_for_timeout(130)
                            else: g.keyboard.press("Enter"); g.wait_for_timeout(250)
                else:
                    d = {"Up.": (0, -1), "Down.": (0, 1), "Left.": (-1, 0), "Right.": (1, 0), "Up a little.": (0, -.4), "Down a little.": (0, .4), "A little left.": (-.4, 0), "A little right.": (.4, 0)}.get(w)
                    if d:
                        if touch: x = min(1, max(0, x+d[0]*.03)); y = min(1, max(0, y+d[1]*.03)); fin("touchMove")
                        elif abs(d[0]+d[1]) == 1 or time.time() % 1 > .5: g.keyboard.press("Arrow"+w.strip(".").split(" ")[0 if w[0] != "A" else -1].capitalize())
                g.wait_for_timeout(60)
            end = g.inner_text("h2") if w is None else "NOT DONE"; bad += w is not None; g.wait_for_timeout(500); g.screenshot(path=R/f"out/{tag}_{m}_3.png"); print(tag, m, round(time.time()-t), "s |", end, "|", " / ".join(heard)[:420])
            if touch and w is not None: fin("touchEnd")
            g.click("#h") if w is None else g.click("#q"); g.wait_for_selector(".pick")
        wide = g.evaluate("document.documentElement.scrollWidth > innerWidth"); print(tag, "errors", errs, "| wide", wide); bad += len(errs)+wide
    b.close()
sys.exit(bool(bad))
