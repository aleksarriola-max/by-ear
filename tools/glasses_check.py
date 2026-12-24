"""Plays the glasses video into web/glasses.html in real time, the way the Android app does. python3 tools/glasses_check.py"""
import subprocess,os,time,json,base64,glob
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),".."); A=R+"/android/app/src/androidTest/assets"; os.system("rm -rf /tmp/gf; mkdir -p /tmp/gf; ffmpeg -v error -i %s/glasses.mp4 -q:v 4 /tmp/gf/%%05d.jpg"%A)
F=[base64.b64encode(open(f,'rb').read()).decode() for f in sorted(glob.glob('/tmp/gf/*.jpg'))]; print(len(F),"frames")
srv=subprocess.Popen(["node","server/server.js"],cwd=R,env={**os.environ,"PORT":"8155"}); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required"]); g=b.new_page(viewport={"width":412,"height":892}); g.on("pageerror",lambda e:print("ERR",e))
    g.goto("http://127.0.0.1:8155/web/glasses.html?cpu"); g.wait_for_function("window.st&&st.ready",timeout=60000)
    g.evaluate("s=>st.rehearse(s,504)",json.load(open(A+"/glasses.json"))); g.evaluate("setInterval(()=>{const b=document.getElementById('yes');if(!b.hidden)b.click()},300)")
    g.evaluate("fs=>{window.F=fs}",F)
    g.evaluate("""()=>{const t0=performance.now();(async()=>{while(true){const i=Math.floor((performance.now()-t0)/1000*15);if(i>=F.length)break;await frame(F[i]);window.at=i;await new Promise(r=>setTimeout(r,5))}window.fin=true})()}""")
    n=0; shot=False
    while not g.evaluate("!!window.fin"):
      s=g.evaluate("[st.said.slice(%d),st.said.length,window.at]"%n); n=s[1]
      if s[0]: print(round(s[2]/15,1),s[0],flush=True)
      if not shot and 'wrong' in s[0]: shot=True; g.screenshot(path="/tmp/glasses.png")
      time.sleep(.5)
    print(g.evaluate("[st.frames,st.found,st.reads]")); b.close()
finally: srv.kill()
