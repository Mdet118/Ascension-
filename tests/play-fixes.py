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
    E("()=>{const S=slice.S,a=S.armies.find(a=>a.owner==='you'),t=S.places.find(p=>p.id===slice.K.story.target);window.__noSave=true;slice.inside&&slice.leavePlace();S.selected=a.id;slice.centerOn(t)}");w(900);pg.touchscreen.tap(195,430);pg.click('#sendcard [data-do=march]');w(500)
    check('an army sent to a place in the mist will move in',E("()=>slice.S.armies.find(a=>a.owner==='you').goal===slice.K.story.target"))
    check('the first garrison is one a beginner can beat',E("()=>slice.S.places.find(p=>p.id===slice.K.story.target).garrison<=50"))
    # the battle card lies on top of everything on the map
    E("()=>{const G=slice,S=G.S,a=S.armies.find(a=>a.owner==='you'),t=S.places.find(p=>p.id===G.K.story.target);G.offerBattle(a,{id:'x',owner:'foe',role:'garrison',count:t.garrison,place:t,x:t.x,y:t.y})}");w(1300)
    check('the World button does not lie on the battle card',E("()=>{const c=document.querySelector('#contact'),r=c.getBoundingClientRect();for(let x=r.left+6;x<r.right-4;x+=12)for(let y=r.top+6;y<r.bottom-4;y+=12){const e=document.elementFromPoint(x,y);if(e&&!c.contains(e))return false}return getComputedStyle(c).display!=='none'}"))
    check('the first town has no moat',E("()=>!slice.cityOf(slice.S.places.find(p=>p.id===slice.K.story.target)).moat"))
    E("()=>{document.querySelector('#contact').style.display='none'}")
    # a town you take does not finish the House lesson for you
    check('houses in another town do not count for the lesson',E("()=>{const G=slice,K=G.K,q=QuestLines.line('learn').quests.find(q=>q.id==='house'),x={S:G.S,K,E:G.Economy},o=G.cityOf(G.S.places.find(p=>p.id===K.story.target)),n=q.have(x);if(!K.cities.includes(o))K.cities.push(o);const m=q.have(x);K.cities=K.cities.filter(c=>c!==o);return n===0&&m===0}"))
    # the build screen closes with the town
    E("()=>{slice.enterPlace(slice.S.places[0]);slice.skipIntro();for(const r in slice.K.res)slice.K.res[r]=9000;Builder.open('Workshop')}");w(1200)
    check('the Siege Workshop has its picture',not [u for u in lost if 'cards' in u])
    check('green buttons have light words',E("()=>getComputedStyle([...document.querySelectorAll('.bgo')].pop()).color")=='rgb(255, 250, 240)')
    E("()=>slice.leavePlace()");w(400);check('leaving the town closes the build screen',not E("()=>document.querySelector('#builder').classList.contains('on')"));pg.touchscreen.tap(195,430);w(300)
    # soldiers are reported as a group
    E("()=>{const K=slice.K,c=slice.cityOf(slice.S.places[0]);K.reports=[];slice.panel.style.display='none';K.training=[{type:'infantry',count:3,per:2,prog:0}]}");pg.wait_for_function("()=>!slice.K.training.length");w(1500)
    R=E("()=>slice.K.reports.map(r=>r.title).filter(t=>/trained/.test(t))");print(R);check('three men trained are one message',len(R)==1 and R[0].startswith('3 Guards'))
    check('nothing broke',not errs or print(errs))
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
