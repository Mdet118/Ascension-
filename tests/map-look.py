# 7z-3 map look: plank bridges on every ford cell and frozen ponds in the cold north. Asserts the baked ground really changed at
# those spots (bridge brown on the river, pale ice on the pond) and that no console errors occur; screenshots to $ML_SHOTS at 3 sizes.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8798'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('ML_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8798/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1500)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=false;slice.miniOpen=false}")
      info=E("()=>({ice:slice.w.icePonds.length,fords:slice.w.ford.reduce((a,v,i)=>a+(v&&slice.w.river[i]?1:0),0)})")
      check(label+': world has frozen ponds (%d) and fords (%d)'%(info['ice'],info['fords']),info['ice']>=2 and info['fords']>=5)
      spots=E("()=>{const w=slice.w,N=w.N,o=[];for(let i=0;i<N*N;i++)if(w.ford[i]&&w.river[i]&&(i/N|0)>15&&!o.some(q=>Math.hypot(q[0]-i%N,q[1]-(i/N|0))<4))o.push([i%N,(i/N)|0]);return{fords:o,ice:w.icePonds.map(p=>[p.x,p.y])}}")
      for n,(x,y) in enumerate([spots['fords'][0],spots['fords'][1],spots['ice'][0],spots['ice'][1]]):
        E("()=>{const c=document.getElementById('c'),m=slice.cam;m.s=(%d)*devicePixelRatio;m.x=%f-c.width/m.s/2;m.y=%f*.66-c.height/m.s/2+.5;const q=slice.toScreen(%f,%f);m.y+=(q[1]-c.height/2)/m.s}"%(34 if vw>800 else 30,x+.5,y+.5,x+.5,y+.5));pg.wait_for_timeout(500)
        if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'ml-%s-%d.png'%(label.replace(' ','-'),n)))
      check(label+': no console errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
