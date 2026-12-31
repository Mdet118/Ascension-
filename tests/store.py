# The Store (game/store/): trying on, buying, wearing, and that My Lord and Endless Waves know what was bought
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8894';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));lost=[];pg.on('response',lambda r:lost.append(r.url.split('/game/')[-1]) if r.status==404 and '/game/' in r.url else 0);E=pg.evaluate
    U='http://localhost:'+PORT+'/game/';ready='()=>window.ST&&ST.me&&!ST.left'
    pg.goto(U);pg.tap('#guest');pg.wait_for_selector('.hb-tabs');pg.tap('#hubStore');pg.wait_for_url('**/store/');pg.wait_for_function(ready);check('five sets, priced in crowns',pg.locator('.it').count()==5 and 'crowns' in pg.inner_text('#goods') and '$' not in pg.inner_text('body'))
    fit="()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#stage button,#row button,#end button')].filter(x=>x.offsetParent).every(x=>{const r=x.getBoundingClientRect();return r.width>=43&&r.height>=43&&r.left>=-1&&r.bottom<=innerHeight+1})&&[...document.querySelectorAll('.it')].every(x=>x.scrollHeight<=x.clientHeight+1)"
    pg.tap('#g-north')
    for vw,vh in [(320,568),(844,390),(1280,800),(390,760)]:pg.set_viewport_size({'width':vw,'height':vh});pg.wait_for_timeout(200);check('%dx%d fits'%(vw,vh),E(fit))
    check('he tries it on, nothing is saved',E('()=>ST.shown().hat')=='horns' and E('()=>MyLord.load()') is None);pg.tap('#buy');check('without crowns nothing is sold',not pg.is_visible('#yes'));pg.tap('#no');pg.tap('#g-north');check('a second tap takes it off again',E('()=>ST.shown().hat')!='horns')
    E("()=>Purse.change(p=>{p.crowns=700})");pg.reload();pg.wait_for_function(ready);pg.tap('#t-hat');pg.tap('#g-wizard');pg.tap('#buy');check('it asks first, with the price','150' in pg.inner_text('#ask') and '700' in pg.inner_text('#ask'));pg.tap('#no');check('no is no',E('()=>Purse.load().crowns')==700);pg.tap('#buy');pg.tap('#yes')
    check('paid once, worn and saved',E('()=>[Purse.load().crowns,MyLord.load().hat]')==[550,'wizard'] and len(E('()=>MyLord.face()'))>1000);pg.tap('#wear');check('taken off again, still his',E('()=>[MyLord.load().hat,Purse.load().wear.wizard]')==['none',1]);pg.tap('#g-wizard');pg.tap('#wear');check('and on',E('()=>MyLord.load().hat')=='wizard')
    pg.tap('#t-weapon');pg.tap('#g-staff');pg.tap('#buy');pg.tap('#yes');check('a staff',E('()=>[Purse.load().crowns,MyLord.load().weapon]')==[400,'staff'])
    pg.goto(U+'lord/');pg.wait_for_function('()=>window.LM&&document.querySelector("#wait").hidden');pg.tap('[data-tab=Hair]');check('My Lord offers the hat he bought, and no other',pg.locator('[data-k=hat][data-v=wizard]').count()==1 and pg.locator('[data-k=hat][data-v=horns]').count()==0);pg.tap('#toStore');pg.wait_for_url('**/store/')
    pg.goto(U+'waves/');pg.wait_for_function('()=>window.Waves');check('he leads in Endless Waves, as strong as before',E('()=>[Waves.W.noble,Waves.W.arm]')==['mine','sword']);pg.wait_for_function("()=>WavesCrew.lord('mine')");check('light enough for a phone',E("()=>WavesCrew.lord('mine').tris")<60000)
    pg.goto(U+'store/');pg.wait_for_function(ready);pg.tap('#t-more');pg.tap('#toChamps');pg.wait_for_url('**/champions/')
    check('no mistakes on the pages %s'%errs[:2],not errs);check('no picture is missing %s'%lost[:3],not lost);b.close()
finally:srv.kill()
print('\n%d failed'%len(fails));sys.exit(bool(fails))
