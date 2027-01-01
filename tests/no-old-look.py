# The old painted map and town never show on a device with 3D: a slow connection sees paper and a short line until the 3D picture stands.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT','');fails=[]
def check(n,ok):
  print('PASS' if ok else 'FAIL',n,flush=True)
  if not ok:fails.append(n)
srv=subprocess.Popen([sys.executable,'-m','http.server','8771'],stdout=-3,stderr=-3);time.sleep(1)
PAPER="()=>{const c=document.getElementById('c'),d=c.getContext('2d').getImageData(c.width/2|0,c.height*.7|0,1,1).data;return d[0]===246&&d[1]===240&&d[2]===221}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);cx=b.new_context(viewport={'width':390,'height':700},device_scale_factor=3);pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate
    held=[];pg.route('**/storymap-land.js*',lambda r:held.append(r));kit=[];pg.route('**/look/kit.json*',lambda r:kit.append(r))
    pg.goto('http://localhost:8771/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id="house-merrow"]','#enterGame']:pg.click(q)
    pg.wait_for_function("()=>window.slice&&window.World3D&&World3D.state()==='loading'");pg.wait_for_timeout(2500);check('while the map loads there is paper, not the old map',E(PAPER) and not E('()=>slice.W3()'))
    check('the loading picture stays in front',E("()=>!!document.querySelector('#realmArrival')"))
    pg.wait_for_timeout(300)
    if OUT:E("()=>document.querySelector('#realmArrival').style.display='none'");pg.screenshot(path=OUT+'/paper-map.png')
    for r in held:r.continue_()
    pg.unroute('**/storymap-land.js*');pg.wait_for_function("()=>slice.W3()");pg.wait_for_function("()=>!document.querySelector('#realmArrival')");check('then the 3D map',E("()=>document.getElementById('town3d').style.display!=='none'"))
    check('names are drawn on two dots a point at most',E("()=>document.getElementById('c').width===innerWidth*2"))
    pg.wait_for_function("()=>Town3D.state()==='loading'");check('the town is fetched before you go in',True)
    E("()=>slice.enterPlace(slice.S.places[0])");pg.wait_for_timeout(1500);check('on the way into a town there is paper, not the old town',E(PAPER) and not E('()=>slice.D3()'))
    if OUT:pg.screenshot(path=OUT+'/paper-town.png')
    for r in kit:r.continue_()
    pg.unroute('**/look/kit.json*');pg.wait_for_function("()=>slice.D3()&&Town3D.stats().tris>5000");pg.wait_for_timeout(1500);check('then the 3D town',not E(PAPER))
    check('nothing broke %s'%errs[:2],not errs)
finally:srv.kill()
print('FAILED %s'%fails if fails else 'ALL PASS');sys.exit(1 if fails else 0)
