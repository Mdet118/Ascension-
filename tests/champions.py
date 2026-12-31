# The Champions page (game/champions/): earning, calling one with crowns, and that the chosen one leads in Endless Waves
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8895';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));lost=[];pg.on('response',lambda r:lost.append(r.url.split('/game/')[-1]) if r.status==404 and '/game/' in r.url else 0);E=pg.evaluate
    U='http://localhost:'+PORT+'/game/';ready='()=>window.CP&&CP.me'
    pg.goto(U);pg.tap('#guest');pg.wait_for_selector('.hb-tabs');check('the hub counts one champion','1 of 6' in pg.inner_text('#hubChamps'));pg.tap('#hubChamps');pg.wait_for_url('**/champions/');pg.wait_for_function(ready)
    check('six champions, five to earn',pg.locator('#row button').count()==6 and pg.locator('#row .no').count()==5)
    fit="()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('button')].filter(x=>x.offsetParent).every(x=>{const r=x.getBoundingClientRect();return r.width>=43&&r.height>=43&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})"
    for i in ['elin','orm','leyla','bjarki','wynn']:pg.tap('[data-id=%s]'%i);check(i+' tells how to earn '+('him' if i in('orm','bjarki') else 'her'),'joins you' in pg.inner_text('#about') and pg.locator('#about .bar').count()==1)
    for vw,vh in [(320,568),(844,390),(1280,800),(390,760)]:pg.set_viewport_size({'width':vw,'height':vh});pg.wait_for_timeout(150);check('%dx%d fits'%(vw,vh),E(fit))
    pg.tap('#buy');check('without crowns nobody is called',not pg.is_visible('#yes') and 'for free' in pg.inner_text('#ask'));pg.tap('#no')
    E("()=>Purse.change(p=>{p.crowns=620})");pg.reload();pg.wait_for_function(ready);check('the page opens where it was',E('()=>CP.C.id')=='wynn');pg.tap('#buy');check('it asks first, with the price','500' in pg.inner_text('#ask') and '620' in pg.inner_text('#ask'));pg.tap('#no');check('no is no',E('()=>Purse.load().crowns')==620);pg.tap('#buy');pg.tap('#yes');check('called, and paid once',E('()=>[Purse.load().crowns,CP.has(CP.C)]')==[120,True])
    pg.tap('#play');pg.wait_for_url('**/waves/');pg.wait_for_function('()=>window.Waves');check('she leads in Endless Waves',E('()=>[Waves.W.noble,Waves.W.arm,Waves.W.ult]')==['wynn','hammer','rally'] and pg.get_attribute('#n-wynn','aria-pressed')=='true')
    pg.wait_for_function("()=>WavesCrew.lord('wynn')");check('with her own look, light enough for a phone',E("()=>WavesCrew.lord('wynn').tris")<60000);check('the others wait on their page',pg.locator('#n-elin').count()==0 and pg.locator('#toChamps').count()==1)
    E("()=>{localStorage.setItem('ascension-waves-sum',JSON.stringify({games:9,far:12,own:7,kills:4000,giant:1,bones:1,witch:1}));localStorage.setItem('ascension-waves-set',JSON.stringify({champ:'dragon'}))}");pg.goto(U+'waves/');pg.wait_for_function('()=>window.Waves');check('who played enough has them all; an unknown choice becomes Ulric',pg.locator('.who button img').count()>=7 and pg.locator('#toChamps').count()==0 and E('()=>Waves.W.noble')=='ulric')
    pg.tap('#n-orm');check('a tap chooses another',E('()=>Waves.W.noble')=='orm');s=E('()=>{window.WavesHold=1;Waves.begin();Waves.step(.03);return Waves.W.snap()}');check('a game that goes on keeps its champion',s['noble']=='orm' and s['look']['champ']==1)
    check('no mistakes on the pages %s'%errs[:2],not errs);check('no picture is missing %s'%lost[:3],not lost);b.close()
finally:srv.kill()
print('\n%d failed'%len(fails));sys.exit(bool(fails))
