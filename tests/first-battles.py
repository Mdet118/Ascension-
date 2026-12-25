# The first three battles teach one thing each, the odds before and the reason after; realms as short cards; the world button (2026-12-23)
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8848';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);c.add_init_script('window.__lessons=1');pg=c.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    src=open('game/siege/view.js').read();k=src.rindex('})');c.route('**/siege/view.js*',lambda r:r.fulfill(body=src[:k]+';window.__v={tick:n=>{for(let i=0;i<n&&!state.winner;i++)Siege.tick(state,1/15);refresh()}};'+src[k:],content_type='text/javascript'))
    pg.goto('http://localhost:'+PORT+'/game/');pg.tap('#guest');pg.tap('#playNow');pg.wait_for_selector('#letter button');pg.locator('#letter button').tap();pg.wait_for_function('()=>window.slice&&window.KeepSafe&&!document.querySelector("#hall")')
    E("()=>{window.__noSave=true;slice.K.court.next=1e9;slice.S.coolUntil=1e9;slice.K.story.rival=null}")
    # realms
    E("()=>{for(const k of slice.S.kingdoms.kingdoms.slice(0,3))k.met=true;slice.K.res.gold=500;slice.realmPanel()}");w(200)
    check('a realm is one short card with a face',pg.locator('.realmtop').count()>=3 and pg.locator('.realmtop .rf svg,.realmtop .rf img').count()>=3 and E("()=>[...document.querySelectorAll('.realmmore')].every(m=>m.hidden)"))
    E("()=>document.querySelector('.rgo[data-write]').click()");w(300);check('one tap opens a letter to that lord',pg.locator('.wr input').count()==1);E("()=>{TownScreens.close();slice.realmPanel()}");w(200)
    E("()=>document.querySelector('[data-more]').click()");w(100);check('the rest is behind More, for one realm at a time',E("()=>[...document.querySelectorAll('.realmmore')].filter(m=>!m.hidden).length")==1)
    E("()=>{slice.panel.style.display='none'}");w(1200);pg.wait_for_selector('#worldbtn');r=E("()=>{const r=document.querySelector('#worldbtn').getBoundingClientRect();return [r.width,r.height,r.right<=innerWidth]}");check('the world button is thumb sized',r[0]>=44 and r[1]>=44 and r[2])
    pg.tap('#worldbtn');w(500);check('and it opens the world map',bool(E("()=>!!slice.atlas")));E("()=>{const a=slice.S.places[0];slice.leaveAtlas(a.x,a.y)}");w(400)
    # every order to march says how long it takes
    for _ in range(4):
      if pg.locator('#letter button').count():E("()=>document.querySelector('#letter button').click()");w(300)
    got=E("()=>{const s=slice,a=s.myArmies()[0],g=s.S.goal&&s.S.places.find(p=>p.id===s.S.goal)||s.S.places.filter(p=>p.owner!=='you'&&'garrison'in p&&p.kind!=='den').sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y))[0];s.S.selected=a.id;s.tapForeign(g);const t=document.getElementById('info').textContent;a.path=null;a.prog=null;return t}");print(got);check('an order on a town says when they arrive','Arrives in about' in got)
    # battles
    for led,men in((0,70),(1,160),(2,320)):
      E("([led,men])=>{slice.K.led=led;const s=slice,m=s.myArmies()[0];m.count=200;m.troops={infantry:84,archers:66,cavalry:50};const f=window.FF=window.FF||s.S.armies.find(a=>a.owner!=='you'&&!a.lord);if(!s.S.armies.includes(f))s.S.armies.push(f);f.count=men;f.troops=null;f.x=m.x+1.5;f.y=m.y;s.offerBattle(m,f)}",[led,men]);pg.wait_for_selector('#contact #versus');t=pg.inner_text('#contact')
      if led==0:check('a strong army is told so','stronger' in t and 'Lead them' in t and 'Let them fight' in t)
      if led==2:check('and a weak one is warned','risky' in t)
      E("()=>document.querySelector('#contact [data-c=enter]').click()");f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_selector('#cards button');f.wait_for_function("()=>{const t=document.querySelector('#allGo');return t&&t.offsetParent!==null}");w(400)
      see=f.evaluate("()=>{const on=s=>[...document.querySelectorAll(s)].some(e=>e.offsetParent!==null&&e.getBoundingClientRect().height>0);return {hold:on('#allHold'),skills:on('#skills button'),cards:document.querySelectorAll('#cards button').length}}");print(led,see)
      n=E("()=>new Promise(r=>{let n=0;const P=CanvasRenderingContext2D.prototype,o=P.drawImage;P.drawImage=function(){n++;return o.apply(this,arguments)};setTimeout(()=>{P.drawImage=o;r(n)},1200)})");check('the game draws nothing under the battle ('+str(n)+')',n==0)
      if led==0:check('first battle: squads and one big button',not see['skills'] and not see['hold'])
      if led==1:check('second battle: the skills come in',see['skills'])
      f.evaluate("()=>{document.querySelector('#allGo').click();__v.tick(6000)}");f.wait_for_function("()=>{const w=document.querySelector('#why');return w&&w.textContent.length>10}");print(led,f.inner_text('#why'))
      if led==0:check('the end says why',len(f.inner_text('#why'))>10)
      f.evaluate("()=>{setTimeout(()=>document.querySelector('#again').click(),50)}");w(2000)
      for _ in range(4):
        if pg.locator('#letter button').count():E("()=>document.querySelector('#letter button').click()");w(300)
    check('battles you led are counted',E("()=>slice.K.led")==3)
    check('nothing broke',not errs or print(errs[:3]))
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
