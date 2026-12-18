# Redesign slice in a real browser: select, order, refused orders, drawn path, contact options, battle.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
srv=subprocess.Popen([sys.executable,'-m','http.server','8768'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(name,ok):
  print(('PASS ' if ok else 'FAIL ')+name)
  if not ok:fails.append(name)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME);pg=b.new_page(viewport={'width':844,'height':390},device_scale_factor=2)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8768/slice/index.html');pg.wait_for_timeout(400)
    pos=pg.evaluate("()=>{const a=slice.S.armies[0];return [(a.x-slice.cam.x)*slice.cam.s/devicePixelRatio,(a.y-slice.cam.y)*slice.cam.s/devicePixelRatio]}")
    pg.mouse.click(pos[0],pos[1]);check('tap selects the army',pg.evaluate("()=>slice.S.selected")=='army-1')
    sea=pg.evaluate("()=>{const w=slice.w;for(let i=0;i<w.N*w.N;i++)if(slice.T.NAMES[w.biome[i]]==='ocean')return [i%w.N,(i/w.N|0)]}")
    pg.evaluate("([x,y])=>slice.order(slice.army(),{x,y})",sea);check('order into the sea is refused at once','refused' in pg.inner_text('#info'))
    v=pg.evaluate("()=>{const p=slice.S.places[1];return [p.x,p.y]}")
    pg.evaluate("([x,y])=>slice.order(slice.army(),{x,y})",v);check('order to the village shows travel time and terrain','terrain' in pg.inner_text('#info'))
    pg.wait_for_timeout(3000);a=pg.evaluate("()=>{const a=slice.S.armies[0];return [a.x,a.y]}")
    check('the army moves',abs(a[0]-pg.evaluate("()=>slice.S.places[0].x"))+abs(a[1]-pg.evaluate("()=>slice.S.places[0].y"))>1.5)
    pg.evaluate("()=>{const [m,f]=slice.S.armies;f.x=m.x+1;f.y=m.y;f.path=null;slice.S.time=5}");pg.wait_for_timeout(500)
    check('contact options appear',pg.evaluate("()=>document.getElementById('contact').style.display")=='block')
    pg.click('#contact button[data-c=attack]');pg.click('#contact button[data-c=enter]');pg.wait_for_timeout(400)
    check('the battle opens with the 12-second setup',pg.evaluate("()=>slice.battle.setup>10"))
    q=pg.evaluate("()=>{const b=slice.battle,s=b.squads[0];return [s.x/b.size.w*innerWidth,100+s.y/b.size.h*(innerHeight-190)]}")
    pg.mouse.move(q[0],q[1]);pg.mouse.down()
    for i in range(1,8):pg.mouse.move(q[0]+i*20,q[1]-i*5)
    pg.mouse.up();check('a squad can be given a finger-drawn path',pg.evaluate("()=>!!slice.battle.squads[0].path"))
    for _ in range(80):
      if pg.evaluate("()=>!slice.battle"):break
      pg.wait_for_timeout(1000)
    check('the battle ends and returns to the map','Victory' in pg.inner_text('#info') or 'Defeat' in pg.inner_text('#info'))
    check('no page errors',not errs)
    if errs:print(errs)
finally: srv.terminate()
sys.exit(1 if fails else 0)
