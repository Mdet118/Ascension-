# Burning an enemy's stores on the map: the red button beside a hostile place, what it costs and what it does; the turned spy sends them where you wait.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8789'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    pg.goto('http://localhost:8789/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Firebrand&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    pg.wait_for_timeout(1500)
    n=E("""()=>{const s=slice,S=s.S;window.__noSave=true;S.coolUntil=1e9;s.K.story.rival=null;s.K.court.next=1e9;S.speed=0;const k=S.kingdoms.kingdoms.find(k=>k.empire==='vellmark'),p=S.places.find(p=>p.owner===k.id&&!p.capitalOf);k.met=true;k.relation=10;k.gold=600;const a=S.armies.find(a=>a.owner==='you');a.x=p.x+2;a.y=p.y+2;a.path=null;S.selected=a.id;window.__k=k;window.__p=p;window.__a=a;s.centerOn(p);return p.name}""")
    pg.wait_for_selector('#burnBtn:visible');ok('not at war' in pg.inner_text('#burnBtn') and pg.locator('#burnBtn').is_disabled(),'no torches in peace')
    E("()=>{__k.relation=-60}");pg.wait_for_function("()=>!document.querySelector('#burnBtn').disabled");pg.wait_for_timeout(500);t=pg.inner_text('#burnBtn');ok('of your men' in t,'the button says what it costs: '+t.replace('\n',' | '))
    r=E("()=>{const a=document.querySelector('#burnBtn').getBoundingClientRect(),b=document.querySelector('#scoutBtn').getBoundingClientRect();return a.height>=44&&a.bottom<=b.top&&a.right<=innerWidth}");ok(r,'and stands clear above Scout')
    if SHOT:pg.screenshot(path=os.path.join(SHOT,'L_burn1.png'))
    pg.click('#burnBtn');pg.wait_for_timeout(1500);ok(E("()=>__k.gold<600&&__a.count<200&&slice.K.burnt===1&&__p.burntAt!=null"),'their treasury shrinks and '+n+' burns')
    if SHOT:pg.screenshot(path=os.path.join(SHOT,'L_burn2.png'))
    ok('Nothing is left' in pg.inner_text('#burnBtn'),'once is enough for a while')
    ok(E("()=>{Firebrand.fool(__k,slice.S.places[0],slice.S.time);const env=slice.kingEnv(),a=slice.Kingdoms.raidParty(env,__k,{id:__k.lords[0].id,name:'x',style:'Defensive'},slice.S.places[0],120,60);a.grudge=false;a.path=null;a.prog=null;a.target=null;a.wait=0;a.tired=0;__k.nextThink=0;slice.S.armies=slice.S.armies.filter(x=>x.kid!==__k.id);slice.S.armies.push(a);__k.gold=0;for(let i=0;i<4;i++)slice.Kingdoms.tick(slice.kingEnv(),slice.S.kingdoms,1);return a.target===slice.S.places[0].id&&/spy/.test(a.why)}"),'a fooled lord marches where you wait')
    ok(not errs,'no errors '+str(errs[:2]))
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
