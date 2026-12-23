# The council, a plot at home and the heir who carries on, on a phone through the title screen.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8791';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(30000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'moot_%s.png'%n))
    title=lambda:pg.inner_text('#letter h2') if pg.locator('#letter').count() else ''
    def wait(t):pg.wait_for_function("t=>document.querySelector('#letter h2')?.textContent.includes(t)",arg=t);pg.wait_for_timeout(150)
    def press(t=None):(pg.locator('#letter button',has_text=t) if t else pg.locator('#letter button')).first.click();pg.wait_for_timeout(300)
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');press()
    E("()=>{const K=slice.K;K.court.next=1e9;StoryUI.POST.gap=0;K.story.rival=null;for(const r in K.res)K.res[r]=3000;for(const a of slice.S.armies)if(a.owner==='foe')a.wait=1e9}")
    E("()=>{Deeds.tales(slice.K).next=1e9;Lands.favours(slice.K).next=1e9;window.__kin=slice.S.kingdoms.kingdoms.find(k=>k.kin);__kin.relation=80;slice.K.renownLedger={points:300,ids:[]}}")
    # the council
    E("()=>RealmLife.mootPanel()");shot('council');check('the council can be called','The council' in pg.inner_text('#mootpanel') and pg.locator('[data-motion=war]').count()>=1);g=E("()=>slice.K.res.gold");pg.click('[data-motion=purse]');wait('A common purse');shot('vote');t=pg.inner_text('#letter');check('five heads give their reasons',t.count('\u2714')+t.count('\u2718')==5);press();check('a passed motion pays',E("()=>slice.K.res.gold")>g+80 if 'passes' in t else True);E("()=>RealmLife.mootPanel()");check('then the council rests','meets again' in pg.inner_text('#mootpanel'));E("()=>{slice.panel.style.display='none';slice.K.moot.at=-1e9;window.__t=slice.S.kingdoms.kingdoms.find(k=>!k.kin);RealmLife.propose(Moot.MOTIONS[0],__t)}");wait('War with');p2='passes' in pg.inner_text('#letter h2');press();check('a vote for war is war',(not p2) or E("()=>slice.Kingdoms.relBetween(__kin,__t)<=-80&&__t.relation<=-55"))
    # a plot
    E("()=>{const v=slice.S.places.find(p=>p.kind==='village');slice.Places.capture(v,'you');window.__v=v;slice.K.refused={[RealmLife.heads()[0].clan]:2};slice.K.plotAt=0;for(const p of slice.S.places)if(p.owner==='you'&&p!==slice.S.places[0]&&p!==v)p.garrison=999;v.garrison=1;Math.random=()=>.99}");wait('Whispers in');shot('plot');press('Arrest');wait('Whispers in');pg.wait_for_timeout(200);check('a failed arrest loses a place',E("()=>__v.owner===__kin.id"));press();check('it burns for a while',E("()=>__v.burntAt!=null"))
    # the heir
    old=E("()=>slice.K.playerLordId");E("()=>{slice.K.plotAt=1e9;slice.K.court.next=1e9;const f=slice.S.kingdoms.kingdoms.find(k=>!k.kin);for(const p of slice.S.places)if(p.owner==='you')slice.Places.capture(p,f.id);slice.S.armies=slice.S.armies.filter(a=>a.owner!=='you')}");wait('Everything is gone');shot('heir');press();pg.wait_for_timeout(700);new=E("()=>slice.K.playerLordId");check('the heir leads now',new!=old and E("()=>slice.K.ancestors.length===1&&!slice.kinsfolk().some(p=>slice.K.ancestors.includes(p.id))"));check('his name is on the bar',E("()=>document.querySelector('#top b').textContent===RivalLore.lords.find(l=>l.id===slice.K.playerLordId).name"))
    E("slice.saveGame('t')");pg.reload();pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")');pg.wait_for_timeout(1500);check('the heir is still there after a reload',E("()=>slice.K.playerLordId")==new);check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
