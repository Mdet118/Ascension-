# send a spy from an enemy town's panel with real taps: the gate is sawn, the moat runs dry, the panel and the siege know it, and it is kept over a reload
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
SHOTS=os.getenv('SHOTS');CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8845';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);src=open('game/siege/view.js').read();k=src.rindex('})');cx.route('**/siege/view.js*',lambda r:r.fulfill(body=src[:k]+';window.__v={state:()=>state};'+src[k:],content_type='text/javascript'));pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    shot=lambda n:SHOTS and pg.screenshot(path=os.path.join(SHOTS,'sb_%s.png'%n))
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q);w(200)
    pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(500)
    calm="const s=slice;s.S.coolUntil=1e9;s.K.story.rival=null;s.K.court.next=1e9;StoryUI.POST.gap=1e9;s.K.wroteAt=s.S.time;window.P=s.S.places.find(p=>p.capitalOf&&p.empire!=='aldmere'&&s.cityOf(p).plan==='star');"
    E("()=>{"+calm+"if(s.inside)s.leavePlace();s.K.res.gold=2000;Math.random=()=>.99;s.visitPanel(P)}");w(400);shot('place');pg.tap('[data-spy]');w(300);shot('jobs')
    n=pg.locator('#townspy [data-job]');check('three jobs at a star fort with a moat',n.count()==3 or print(n.count()))
    check('jobs fit a thumb',all((lambda r:r['height']>=40 and r['x']>=0 and r['x']+r['width']<=390)(n.nth(i).bounding_box()) for i in range(n.count())))
    pg.tap('[data-job=saw]');pg.wait_for_selector('#letter button');check('the spy tells what he did','sawn half through' in pg.inner_text('#letter'));shot('letter');pg.locator('#letter button').first.tap();w(400)
    E("()=>slice.visitPanel(P)");w(200);check('the panel shows it','half through' in pg.inner_text('#visitpanel'));pg.tap('[data-spy]');w(200);check('then he rests',pg.locator('#townspy [data-job=drain] button').is_disabled())
    E("()=>{slice.K.spy.free=0;RealmLife.townSpy(P)}");w(200);pg.tap('[data-job=drain]');pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(300)
    E("()=>slice.enterPlace(P)");E("()=>slice.skipIntro()");w(2500);shot('dry');E("()=>slice.leavePlace()")
    E("slice.saveGame('t')");pg.reload();pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")');w(1200);check('kept over a reload',E("()=>{"+calm+"return /dry/.test(Deeds.broken(s.cityOf(P),s.S.time))}"))
    E("()=>{const s=slice,a=s.S.armies.find(a=>a.owner==='you');window.__noSave=true;a.count=500;a.troops={infantry:250,archers:150,cavalry:100};a.x=P.x+1.5;a.y=P.y+1.5;s.S.selected=a.id;s.centerOn(P);s.S.coolUntil=0;s.order(a,{x:P.x,y:P.y})}")
    pg.wait_for_selector('#contact [data-c=enter]:visible',timeout=90000);t=pg.inner_text('#contact');check('the card before the attack says it','half through' in t and 'dry' in t);shot('card');pg.click('#contact [data-c=enter]');f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_function("()=>window.__v&&__v.state()&&__v.state().units.length");w(2500)
    r=f.evaluate("()=>{const s=__v.state();return [s.gates[0]/s.gateMax[0],s.moat]}");check('the siege starts with a broken gate and no water',abs(r[0]-.5)<.06 and not r[1] or print(r));shot('siege');check('no errors',not errs or print(errs))
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
