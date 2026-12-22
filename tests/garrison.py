# An army inside a town: sent in by touch, safe, defending, saved, called to other towns and marched out, on a phone through the title screen.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8790';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(30000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'garrison_%s.png'%n))
    title=lambda:pg.inner_text('#letter h2') if pg.locator('#letter').count() else ''
    def wait(t):pg.wait_for_function("t=>document.querySelector('#letter h2')?.textContent.includes(t)",arg=t);pg.wait_for_timeout(150)
    def press(t=None):(pg.locator('#letter button',has_text=t) if t else pg.locator('#letter button')).first.click();pg.wait_for_timeout(300)
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');press()
    E("()=>{const K=slice.K;K.court.next=1e9;K.story.rival=null;for(const r in K.res)K.res[r]=3000;for(const a of slice.S.armies)if(a.owner==='foe')a.wait=1e9}")
    E("()=>{Deeds.tales(slice.K).next=1e9;Lands.favours(slice.K).next=1e9;slice.S.coolUntil=1e9}")
    # tap the army, tap the town, send it inside: all by touch
    at=lambda js:E("()=>{const o=%s,p=slice.toScreen(o.x+.5,o.y+.5);return[p[0]/devicePixelRatio,p[1]/devicePixelRatio]}"%js)
    A="slice.S.armies.find(a=>a.owner==='you')";H="slice.S.places[0]"
    E("()=>{slice.S.selected=null;slice.centerOn(%s)}"%H);pg.wait_for_timeout(300);pg.touchscreen.tap(*at(A));pg.wait_for_timeout(200);check('the army is selected',E("()=>slice.S.selected===%s.id"%A));pg.touchscreen.tap(*at(H));pg.wait_for_timeout(300);check('the town asks what you want',pg.locator('#askpanel').count()==1);shot('ask')
    g=E("()=>slice.defenceTroops(%s)"%H);pg.locator('#askpanel button',has_text='Send the army inside').click();pg.wait_for_timeout(400);check('it is inside',E("()=>%s.in===%s.id&&slice.armiesIn(%s).length===1"%(A,H,H)));t=E("()=>slice.defenceTroops(%s)"%H);check('and defends the walls',sum(t.values())>=200);shot('inside')
    # nobody can catch it there
    E("()=>{const h=%s;slice.S.coolUntil=0;slice.S.armies.push({id:'t-foe',owner:'foe',role:'patrol',x:h.x+.5,y:h.y+.5,count:60,troops:{infantry:60,archers:0,cavalry:0},path:null,prog:null,wait:1e9})}"%H);pg.wait_for_timeout(700);check('patrols cannot pick a fight with it',E("()=>!slice.contact"));E("()=>{slice.S.armies=slice.S.armies.filter(a=>a.id!=='t-foe');slice.S.coolUntil=1e9}")
    # with nothing selected the town opens, and its Army tab lets the army out
    pg.touchscreen.tap(*at(H));pg.wait_for_function('()=>!!slice.inside');E("()=>{slice.skipIntro();slice.ctSync();slice.cityTab('army')}");pg.wait_for_timeout(300);t=pg.inner_text('#tabpanel');check('the Army tab shows who is inside','Inside' in t and '200 soldiers' in t);shot('tab')
    E("()=>slice.saveGame('t')");pg.reload();pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")');pg.wait_for_timeout(1200);check('it is still inside after a reload',E("()=>%s.in===%s.id"%(A,H)))
    E("()=>{slice.K.court.next=1e9;slice.K.story.rival=null;slice.S.coolUntil=1e9;slice.enterPlace(slice.S.places[0]);slice.skipIntro();slice.ctSync();slice.cityTab('army')}");pg.locator('#tabpanel button',has_text='March out').click();pg.wait_for_timeout(400);check('it marches out, selected, beside the town',E("()=>{const a=%s,h=%s;return !a.in&&slice.S.selected===a.id&&Math.hypot(a.x-h.x,a.y-h.y)>1.5&&!slice.inside}"%(A,H)))
    # called to another town: it marches there and goes in by itself; a new order takes it out
    E("()=>{const h=%s,v=slice.S.places.filter(p=>p.kind==='village').sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y))[0];slice.Places.capture(v,'you');window.__v=v;slice.garrisonIn(%s,v)}"%(H,A));check('it marches to a far town',E("()=>%s.into===__v.id&&!!%s.path"%(A,A)));E("()=>{slice.S.speed=20}");pg.wait_for_function("()=>%s.in===__v.id"%A,timeout=60000);E("()=>{slice.S.speed=1}");check('and goes in when it arrives',True)
    E("()=>slice.order(%s,{x:Math.round(__v.x)+6,y:Math.round(__v.y)+3})"%A);pg.wait_for_timeout(500);check('an order takes it out again',E("()=>!%s.in"%A));E("()=>{const a=%s;a.path=null;a.prog=null;a.x=__v.x+3;a.y=__v.y;slice.garrisonIn(a,__v)}"%A);check('close by it goes in at once',E("()=>%s.in===__v.id"%A))
    # the town is lost: the army is not trapped
    E("()=>{const f=slice.S.kingdoms.kingdoms.find(k=>!k.kin);slice.Places.capture(__v,f.id);__v.kingdom=f.id}");pg.wait_for_timeout(500);check('a lost town throws it out',E("()=>!%s.in&&slice.S.armies.includes(%s)"%(A,A)));check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
