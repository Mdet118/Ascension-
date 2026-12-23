# bugs found by playing the game from the start (2026-12-23): a phone, real taps
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8841';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));lost=[];pg.on('response',lambda r:r.status==404 and 'localhost' in r.url and lost.append(r.url))
    E=pg.evaluate;w=pg.wait_for_timeout
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q);w(200)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(500)
    check('letters you have read are not counted as unread',E("()=>Reports.unread(slice.K,'letter')")==0)
    # the first target lies in the mist, and still your army knows it should move in
    E("()=>{const S=slice.S,a=S.armies.find(a=>a.owner==='you'),t=S.places.find(p=>p.id===slice.K.story.target);window.__noSave=true;slice.inside&&slice.leavePlace();S.selected=a.id;slice.centerOn(t)}");w(900);pg.touchscreen.tap(195,430);w(500)
    check('an army sent to a place in the mist will move in',E("()=>slice.S.armies.find(a=>a.owner==='you').goal===slice.K.story.target"))
    check('the first garrison is one a beginner can beat',E("()=>slice.S.places.find(p=>p.id===slice.K.story.target).garrison<=50"))
    # the build screen closes with the town
    E("()=>{slice.enterPlace(slice.S.places[0]);slice.skipIntro();for(const r in slice.K.res)slice.K.res[r]=9000;Builder.open('Workshop')}");w(1200)
    check('the Siege Workshop has its picture',not [u for u in lost if 'cards' in u])
    check('green buttons have light words',E("()=>getComputedStyle([...document.querySelectorAll('.bgo')].pop()).color")=='rgb(255, 250, 240)')
    E("()=>slice.leavePlace()");w(400);check('leaving the town closes the build screen',not E("()=>document.querySelector('#builder').classList.contains('on')"));pg.touchscreen.tap(195,430);w(300)
    # the academy says what a subject does
    E("()=>{slice.enterPlace(slice.S.places[0]);slice.skipIntro();const c=slice.cityOf(slice.S.places[0]),q=CityPlan.best(c,'Academy');Object.assign(c.tiles[q.i],{building:'Academy',level:1});slice.Economy.touch(c);slice.showTile(q.i)}");w(500)
    t=E("()=>slice.panel.innerText");check('every subject says what it does and costs','Archers hit 4% harder a level' in t and t.count(' a level')==16)
    pg.locator('#panel button',has_text='Archery').tap() if pg.locator('#panel button',has_text='Archery').count() else pg.locator('button:visible',has_text='Archery').first.tap();w(400);check('research starts',E("()=>slice.K.researching[0].tech")=='Archery')
    # soldiers are reported as a group
    E("()=>{const K=slice.K,c=slice.cityOf(slice.S.places[0]);K.reports=[];slice.panel.style.display='none';K.training=[{type:'infantry',count:3,per:2,prog:0}]}");pg.wait_for_function("()=>!slice.K.training.length");w(1500)
    R=E("()=>slice.K.reports.map(r=>r.title).filter(t=>/trained/.test(t))");print(R);check('three men trained are one message',len(R)==1 and R[0].startswith('3 Guards'))
    check('nothing broke',not errs or print(errs))
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
