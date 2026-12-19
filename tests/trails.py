# 7z-4 trails: peaceful places are joined by curved dirt trails; the bake stays quick. Screenshots to $TR_SHOTS at 3 sizes.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8797'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('TR_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      t0=time.time();pg.goto('http://localhost:8797/game/index.html');pg.wait_for_function('()=>window.slice');dt=time.time()-t0;pg.wait_for_timeout(1200)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=false;slice.miniOpen=false}")
      n=E("()=>slice.w.trailCount");check(label+': trails drawn (%d) and start-up %.1fs'%(n,dt),n>=12 and dt<20)
      c=E("()=>{const p=slice.S.places[0];return[p.x,p.y]}")
      E("()=>{const c=document.getElementById('c'),m=slice.cam,p=slice.S.places[0];m.s=%d*devicePixelRatio;m.x=p.x+.5-c.width/m.s/2;m.y=p.y*.66-c.height/m.s/2;const q=slice.toScreen(p.x+.5,p.y+.5);m.y+=(q[1]-c.height/2)/m.s}"%(16 if vw>800 else 14))
      pg.wait_for_timeout(500)
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'tr-%s.png'%label.replace(' ','-')))
      check(label+': no console errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
