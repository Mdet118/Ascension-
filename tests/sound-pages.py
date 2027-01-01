# One sound desk for every page: Endless Waves plays its music through it at the volume you chose, mute works, and a desk that died (an iPhone after a call) is replaced at the next touch.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));fails=[]
def check(n,ok):
  print('PASS' if ok else 'FAIL',n,flush=True)
  if not ok:fails.append(n)
srv=subprocess.Popen([sys.executable,'-m','http.server','8774'],stdout=-3,stderr=-3);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page(viewport={'width':390,'height':700});pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate
    pg.add_init_script("window.__plain=0;const A=window.Audio;window.Audio=function(s){window.__plain++;return new A(s)};const d=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'currentTime');Object.defineProperty(BaseAudioContext.prototype,'currentTime',{configurable:true,get(){return this.__dead!==undefined?this.__dead:d.get.call(this)}})")
    pg.goto('http://localhost:8774/game/waves/');pg.wait_for_function('()=>window.Waves');pg.click('#begin');pg.wait_for_function("()=>SFX.settings().playing==='battle'||SFX.settings().playing==='city'")
    check('Endless Waves plays through the shared desk',E('()=>SFX.running()&&window.__plain===0'));check('the music keeps behind the many small sounds',E('()=>SFX.under<1'))
    E('()=>SFX.mute(true)');check('mute is kept for every page',E("()=>JSON.parse(localStorage.getItem('ascension-sound')).muted===true"));E('()=>SFX.mute(false)')
    E("()=>{window.__old=SFX.desk().ctx;__old.__dead=__old.currentTime;return SFX.start()}");pg.wait_for_timeout(1000);check('a desk whose clock stands still counts as dead',not E('()=>SFX.running()'))
    pg.mouse.click(190,380);pg.wait_for_timeout(1500);check('the next touch builds a new one',E('()=>SFX.desk().ctx!==__old&&SFX.running()'));pg.wait_for_function("()=>!!SFX.settings().playing");check('and the music comes back',True);check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('FAILED %s'%fails if fails else 'ALL PASS');sys.exit(1 if fails else 0)
