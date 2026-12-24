"""Plays the whole tour in a browser and tries every attack. python test/tour_check.py [file]"""
import subprocess, sys, time, os
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parent.parent; (R/"out").mkdir(exist_ok=True); srv = subprocess.Popen(["node", "server/server.js"], cwd=R, env={**os.environ, "PORT": "8141"}, stdout=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); bad = 0
        for name, vp, url in [("d", (1440, 900), "http://127.0.0.1:8141/dist/game.html"), ("m", (390, 844), "http://127.0.0.1:8141/")]:
            g = b.new_page(viewport={"width": vp[0], "height": vp[1]}); errs = []; g.on("pageerror", lambda e: errs.append(str(e))); g.goto(url); g.wait_for_selector("#how"); g.screenshot(path=R/f"out/t{name}_home.png"); g.click("#how"); t0 = time.time(); seen, words, last, wide = [], [], "", 0
            while time.time()-t0 < 170:
                q = g.evaluate("({t:document.getElementById('tt')?.textContent, w:document.getElementById('tl')?.textContent, s:document.getElementById('ts')?.textContent, o:document.documentElement.scrollWidth>innerWidth})"); wide += q["o"]
                if q["t"] and q["t"] not in seen: seen.append(q["t"]); print(name, round(time.time()-t0), q["t"]); shot = len(seen); g.wait_for_timeout(5200 if shot < 4 else 6000); g.screenshot(path=R/f"out/t{name}_{shot}.png")
                if q["w"] and q["w"] != last: words.append(q["w"]); last = q["w"]
                if q["s"] == "Play again": break
                g.wait_for_timeout(100)
            for a in g.query_selector_all("[data-a]"):
                a.click(); print("   ", a.inner_text(), "->", g.inner_text("#tr").replace("\n", " ")); g.wait_for_timeout(150)
                if a.get_attribute("data-a") in ("note", "bounce", "lie"): g.screenshot(path=R/f"out/t{name}_{a.get_attribute('data-a')}.png")
            g.click("#tn"); g.wait_for_timeout(1500); g.click("#ts"); f0 = g.inner_text("#ts"); g.screenshot(path=R/f"out/t{name}_8.png"); g.click("#tz"); g.wait_for_selector("#a"); print(name, len(seen), "parts | paused button says", f0, "| words", " / ".join(words)[:900], "| errors", errs, "| wide", wide); bad += len(errs)+wide
        b.close(); sys.exit(bool(bad))
finally: srv.kill()
