# The 3D test page: builds the real world and castle, never touches the saved game, and its speed test gives a result.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));srv=subprocess.Popen([sys.executable,'-m','http.server','8813'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n);ok or bad.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport={'width':200,'height':300});errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));pg.set_default_timeout(120000)
    U='http://localhost:8813/game/';pg.goto(U+'index.html');pg.wait_for_function('()=>window.slice');pg.evaluate("()=>{slice.K.res.gold=4321;slice.K.cities[0].tiles[60].building='Tavern';slice.K.cities[0].tiles[60].level=1;slice.saveGame('t');window.__noSave=true}");g=lambda:pg.evaluate("()=>localStorage.getItem('ascension-redesign-save')");s0=g()
    pg.goto(U+'lab3d/');pg.wait_for_function('()=>window.Lab');check('the saved game is not touched',g()==s0);check('the hidden game is gone',pg.locator('iframe').count()==0)
    pg.click('[data-v=test]');pg.wait_for_function('()=>window.LAB',timeout=120000);r=pg.evaluate('()=>LAB');print(r,'(drawn without a graphics chip here, so these speeds mean nothing)');check('the speed test gives three results',len(r)==3 and all(x[0]>0 for x in r));check('no errors %s'%errs,not errs)
finally:srv.kill()
sys.exit(1 if bad else 0)
