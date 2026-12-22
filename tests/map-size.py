# The 384 x 384 world (map expansion 2026-12-21; it was 192 x 192 from 2026-12-19): size, how much it holds (counts scale with area from the 128 map),
# start-up time, a far march takes longer, saves record the size. Screenshots of the whole map to $MS_SHOTS at 3 sizes.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8787'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('MS_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      t0=time.time();pg.goto('http://localhost:8787/game/index.html');pg.wait_for_function('()=>window.slice');dt=time.time()-t0;pg.wait_for_timeout(800)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=false;slice.miniOpen=false}")
      c=E("()=>{const S=slice.S;return{N:slice.w.N,places:S.places.filter(p=>p.kind!=='den').length,dens:S.places.filter(p=>p.kind==='den').length,ruins:(S.sites||[]).length,iron:S.nodes.filter(n=>n.kind==='iron').length,harbor:S.nodes.filter(n=>n.kind==='harbor').length,kingdoms:S.kingdoms.kingdoms.length,trails:slice.w.trailCount}}")
      check(label+': the world is 384 x 384 (start-up %.1f s)'%dt,c['N']==384 and dt<20)
      check(label+': it holds more: %d places, %d dens, %d ruins, %d iron, %d harbors, %d kingdoms, %d trails'%(c['places'],c['dens'],c['ruins'],c['iron'],c['harbor'],c['kingdoms'],c['trails']),c['places']>=170 and c['dens']>=40 and c['ruins']>=50 and c['iron']>=25 and c['harbor']>=8 and c['kingdoms']==8)
      far=E("()=>{const T=Terrain,w=slice.w,c=slice.S.places[0];let best=0;for(const p of slice.S.places){const pth=T.findPath(w,{x:c.x,y:c.y},{x:p.x,y:p.y},false,{snapTo:true});if(pth)best=Math.max(best,T.travelTime(w,pth,.9).seconds)}return best}")
      check(label+': the farthest place takes %.0f s to reach at speed 1 (was about 110 s on the 128 map)'%far,far>250)
      check(label+': saves record the map size',E("()=>slice.saveData().N===384&&slice.saveData().v===2"))
      E("()=>{const c=document.getElementById('c'),m=slice.cam;m.s=0.01;m.x=0;m.y=0}");pg.wait_for_timeout(500)
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'ms-%s.png'%label.replace(' ','-')))
      check(label+': no page errors',not errs)
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
