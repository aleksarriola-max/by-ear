"""Plays the built game with the keyboard and by touch, following only what the guide says. Pictures go to out/."""
import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parent.parent; (R/"out").mkdir(exist_ok=True)
DIR = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}
def follow(pg, touch):
    box = pg.locator("#glass").bounding_box(); x, y = .5, .93; cdp = pg.context.new_cdp_session(pg) if touch else None; heard = []; last = ""
    P = lambda: (box["x"]+x*box["width"], box["y"]+y*box["height"])
    def finger(kind):
        if touch: cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if kind == "touchEnd" else [{"x": P()[0], "y": P()[1]}]})
    finger("touchStart"); t = time.time(); pressed = 0
    while time.time()-t < 80:
        w = pg.evaluate("document.getElementById('words')?.textContent ?? null")
        if w is None: return heard, time.time()-t
        w = w.lower()
        if w != last: heard.append(w); last = w
        if pg.evaluate("!!document.getElementById('yes') && !document.getElementById('yes').hidden"):
            if touch: finger("touchEnd"); pg.locator("#yes").tap(); finger("touchStart")
            else: pg.keyboard.press("y")
        if not touch and "finger" in w: pg.keyboard.press("ArrowUp")
        if "press." in w and "wait" not in w:
            if time.time()-pressed > 1:
                pressed = time.time()
                if touch: finger("touchEnd"); pg.wait_for_timeout(120); finger("touchStart")
                else: pg.keyboard.press("Enter")
        else:
            for d, (a, b) in DIR.items():
                if d in w.split(" ")[0]+w.split(" ")[-1]:
                    v = .012 if "little" in w else .03
                    if touch: x, y = min(1, max(0, x+a*v)), min(1, max(0, y+b*v/1.5)); finger("touchMove")
                    elif "little" in w and pg.evaluate("Math.random()") > .5: pass
                    else: pg.keyboard.press("Arrow"+d.capitalize())
        pg.wait_for_timeout(60)
    return heard, None
with sync_playwright() as p:
    b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    for tag, w, h, touch in (("d", 1440, 900, False), ("m", 390, 844, True)):
        pg = b.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch).new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("file://"+str(R/"dist/game.html")); pg.wait_for_timeout(700); pg.screenshot(path=R/f"out/{tag}1.png"); pg.click("#a"); pg.wait_for_timeout(1500)
        bx = pg.locator("#glass").bounding_box()
        for u, v in ((.4, .45), (.7, .6), (.3, .85)):
            (pg.touchscreen.tap if touch else pg.mouse.click)(bx["x"]+u*bx["width"], bx["y"]+v*bx["height"]); pg.wait_for_timeout(250)
        pg.screenshot(path=R/f"out/{tag}2.png"); pg.click("#q"); pg.wait_for_timeout(200); pg.screenshot(path=R/f"out/{tag}3.png")
        for n in range(3):
            pg.click("#b" if n == 0 else "#n"); pg.wait_for_timeout(2500)
            if n == 0: pg.screenshot(path=R/f"out/{tag}4.png")
            heard, s = follow(pg, touch); pg.wait_for_timeout(1000)
            if n in (0, 2): pg.screenshot(path=R/f"out/{tag}{5+n//2}.png")
            print(tag, "microwave", n+1, "done in", s and round(s), "| wrong said:", sum("wait" in x for x in heard), "|", " / ".join(heard[:7]))
            assert s, heard[-12:]
        print(tag, "errors", errs, "overflow", pg.evaluate("document.documentElement.scrollWidth>innerWidth"))
    b.close()
