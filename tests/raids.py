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
    k=E("()=>{const S=slice.S,k=S.kingdoms.kingdoms.filter(k=>!k.kin).sort((a,b)=>Math.hypot(a.capital.x-S.places[0].x,a.capital.y-S.places[0].y)-Math.hypot(b.capital.x-S.places[0].x,b.capital.y-S.places[0].y))[0];slice.K.alSeen=1;Object.assign(Alliance.al(k),{on:true,at:S.time,trust:35,fav:1,nextAsk:1e9});k.relation=75;return k.name}")
    clear();E("()=>{Raids.box().next=0;window.__q=Raids.tick();return 1}");pg.wait_for_selector('#letter');pg.locator('#letter button',has_text='Ask '+k).click();w(400);check('an ally sends men to the place they march on',E("()=>{const S=slice.S,k=S.kingdoms.kingdoms.find(k=>Alliance.on(k));return k.al.fav===0&&k.al.out.job==='guard'&&k.al.out.to===Raids.box().aim&&k.al.out.at<S.time+180}"));w(500);w(900);a=pg.inner_text('#alarm');check('the alarm line: '+a.replace(chr(10),' / '),'men' in a and 'in ' in a)
    r=E("()=>{const r=document.querySelector('#alarm').getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth}");check('thumb sized and on the screen',r)
    E("()=>{const c=Raids.coming()[0];c.a.x=c.p.x+1;c.a.y=c.p.y;c.a.path=[{x:c.a.x,y:c.a.y},{x:c.p.x,y:c.p.y}];c.a.prog={seg:0,f:0,done:true};slice.S.speed=1}");pg.wait_for_selector('#contact #versus',state='visible');check('he shouts a line at the gate',len(pg.inner_text('#hesays'))>8)
    g=E("()=>{const S=slice.S,g=slice.K.res.iron;S.armies=S.armies.filter(a=>a.id!==Raids.box().party);slice.endOffer(false);return g}");w(2500);E("()=>Raids.tick()");check('raiders who never went home leave iron behind',E("()=>slice.K.res.iron")>g and E("()=>Raids.box().held")==1)
    clear();w(700);check('a blue line offers the answer',pg.locator('#alarm.back').is_visible() and 'Strike back' in pg.inner_text('#alarm'));v=E("()=>{const b=Raids.box(),g=slice.K.res.gold,pay=b.back.pay;b.next=1e9;slice.S.places.find(p=>p.id===b.back.at).owner='you';return Raids.tick().then(()=>[Math.round(slice.K.res.gold-g),pay,b.paid])}");check('and it pays %s'%v,abs(v[0]-v[1])<3 and v[2]==1)
    E("()=>{slice.S.places[0].kingdom=null;Raids.box().next=0;for(const k of slice.S.kingdoms.kingdoms)k.met=true;slice.realmPanel()}");t=pg.inner_text('#tilepanel');check('the list of kingdoms says who may come','Most likely to raid you next' in t);E("()=>{Raids.box().next=1e9;slice.panel.style.display='none'}")
    clear();E("()=>slice.gameMenu()");pg.locator('[data-life=light]').click();pg.locator('[data-life=calm]').click();check('light picture and calm motion stay',E("()=>Ease.light&&Ease.calm&&localStorage.getItem('ascension-picture')==='light'&&matchMedia('(prefers-reduced-motion: reduce)').matches"))
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('FAILED %s'%fails if fails else 'ALL PASS');sys.exit(1 if fails else 0)
