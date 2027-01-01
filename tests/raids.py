# A raid from a far crown: the letter, the alarm line, paying, what he shouts at the gate, and the spoils for holding out. And the two picture settings.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));fails=[]
def check(n,ok):
  print('PASS' if ok else 'FAIL',n,flush=True)
  if not ok:fails.append(n)
srv=subprocess.Popen([sys.executable,'-m','http.server','8773'],stdout=-3,stderr=-3);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':390,'height':760});cx.add_init_script("localStorage.setItem('ascension-map','flat');localStorage.setItem('ascension-town','flat');window.__noSave=true");pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    pg.goto('http://localhost:8773/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id="house-merrow"]','#enterGame']:pg.click(q)
    pg.wait_for_function("()=>window.slice&&window.Raids&&Raids.plan&&window.CourtUI&&!document.querySelector('#hall')");w(1500)
    def clear():
      for _ in range(8):
        if not pg.locator('#letter button').count():break
        pg.locator('#letter button').last.click();w(250)
    clear();E("()=>{const S=slice.S,K=slice.K;K.court.next=1e9;S.time=3000;S.speed=0;K.story.step='done';K.story.rival=null;K.story.untold=null;K.res.gold=900;Raids.box().next=0}");w(300);clear()
    E("()=>{window.__q=Raids.tick();return 1}");pg.wait_for_selector('#letter');t=pg.inner_text('#letter');check('a letter says who, how many, where and when',all(x in t for x in('Raiders on the road','soldiers of','march on','three minutes')))
    pg.locator('#letter button',has_text='Pay').click();w(400);check('paid, they turn back',E("()=>slice.K.res.gold<900&&!Raids.coming().length&&!Raids.box().party"))
    clear();E("()=>{Raids.box().next=0;window.__q=Raids.tick();return 1}");pg.wait_for_selector('#letter');pg.locator('#letter button').first.click();w(900);a=pg.inner_text('#alarm');check('the alarm line: '+a.replace(chr(10),' / '),'men' in a and 'in ' in a)
    r=E("()=>{const r=document.querySelector('#alarm').getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth}");check('thumb sized and on the screen',r)
    E("()=>{const c=Raids.coming()[0];c.a.x=c.p.x+1;c.a.y=c.p.y;c.a.path=[{x:c.a.x,y:c.a.y},{x:c.p.x,y:c.p.y}];c.a.prog={seg:0,f:0,done:true};slice.S.speed=1}");pg.wait_for_selector('#contact #versus',state='visible');check('he shouts a line at the gate',len(pg.inner_text('#hesays'))>8)
    g=E("()=>{const S=slice.S,g=slice.K.res.iron;S.armies=S.armies.filter(a=>a.id!==Raids.box().party);slice.endOffer(false);return g}");w(2500);E("()=>Raids.tick()");check('raiders who never went home leave iron behind',E("()=>slice.K.res.iron")>g and E("()=>Raids.box().held")==1)
    clear();E("()=>slice.gameMenu()");pg.locator('[data-life=light]').click();pg.locator('[data-life=calm]').click();check('light picture and calm motion stay',E("()=>Ease.light&&Ease.calm&&localStorage.getItem('ascension-picture')==='light'&&matchMedia('(prefers-reduced-motion: reduce)').matches"))
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('FAILED %s'%fails if fails else 'ALL PASS');sys.exit(1 if fails else 0)
