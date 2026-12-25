# A newer version on the site is offered; an update shows once what it brought; fishing is always one tap away; the campaign stands still while nobody plays
import os,re,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8883';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    E=pg.evaluate;w=pg.wait_for_timeout;U='http://localhost:'+PORT+'/game/?fresh=test';new=[False]
    def serve(route):
      r=route.fetch();t=r.text();route.fulfill(response=r,body=re.sub(r'\?r=[0-9a-z]+','?r=29991231z',t) if new[0] else t)
    pg.route(re.compile(r'index\.html\?fresh=\d+'),serve)
    pg.goto(U)
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q);w(200)
    pg.wait_for_function('()=>window.slice&&window.Fresh&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(500)
    w(5000);check('the newest version says nothing',pg.locator('#fresh').count()==0)
    check('a new player gets no list of updates',pg.locator('#letter').count()==0)
    # an older save, with the army inside the castle, comes back after two days
    E("()=>{const G=slice,K=G.K,a=G.myArmies()[0];K.story.step='x';K.newsSeen=WhatsNew.latest-2;delete K.newsTold;Wilds.state(K).next=1e9;a.in=G.S.places[0].id;G.S.coolUntil=1e9;G.saveGame('t');const d=JSON.parse(localStorage.getItem(G.SAVE_KEY));d.savedAt=Date.now()-2*864e5;const h=d.S.places[0],q=d.S.armies.find(x=>x.owner==='you');q.in=null;q.path=[{x:q.x,y:q.y},{x:q.x+1,y:q.y}];d.K.res.wood=123;d.K.researching=[{tech:Object.keys(slice.K.tech||{})[0]||'Masonry',level:1,remaining:3000}];window.__noSave=true;localStorage.setItem(G.SAVE_KEY,JSON.stringify(d))}");t0=E("()=>JSON.parse(localStorage.getItem(slice.SAVE_KEY)).S.time")
    pg.goto(U);pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.Fresh&&!document.querySelector("#hall")');v=E("()=>[slice.S.time,slice.K.res.wood,slice.K.researching[0].remaining,!!document.querySelector('#away')]");print(t0,v)
    check('two days away: the clock, the stores and the work stand where they stood',v[0]-t0<40 and 122<v[1]<140 and v[2]>2950 and not v[3])
    pg.wait_for_selector('#letter');t=pg.inner_text('#letter');check('the update tells what is new','Into the wild' in t or E('()=>WhatsNew.NEWS[0].title') in t);OUT and pg.screenshot(path=os.path.join(OUT,'fresh1.png'))
    pg.locator('#letter button').last.tap();w(4000);check('only once',pg.locator('#letter').count()==0)
    # one tap to fishing, also from inside a town
    E("()=>{const a=slice.myArmies()[0];a.path=null;a.in=slice.S.places[0].id}");w(800);c=pg.locator('#wildchips button',has_text='Fish and hunt');check('the button is on the map',c.count()==1);OUT and pg.screenshot(path=os.path.join(OUT,'fresh2.png'));c.tap();w(400);OUT and pg.screenshot(path=os.path.join(OUT,'fresh3.png'))
    pg.locator('#wild button',has_text='Go fishing').tap();w(600);check('the army leaves the town and marches',E("()=>{const a=slice.myArmies()[0];return !a.in&&!!a.path&&a.path.length>1}"))
    e=E("()=>{const a=slice.myArmies()[0],e=a.path[a.path.length-1];a.x=e.x;a.y=e.y;a.path=null;return[e.x,e.y]}");w(900);check('it can fish where it was sent',pg.locator('#wildchips button',has_text='Throw the net').count()==1)
    # a new version
    new[0]=True;pg.wait_for_selector('#fresh');OUT and pg.screenshot(path=os.path.join(OUT,'fresh4.png'));check('a new version is offered','new version' in pg.inner_text('#fresh'));E('()=>{window.__old=1}');pg.locator('#fresh button',has_text='Update').tap();pg.wait_for_function('()=>!window.__old');check('Update loads the page again',True)
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED %s'%fails);sys.exit(bool(fails))
