# The army screen: fill, promote, gear, captains, banners, name, commander, and what it does in battle, on a phone through the title screen.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8789';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(30000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'sheet_%s.png'%n))
    title=lambda:pg.inner_text('#letter h2') if pg.locator('#letter').count() else ''
    def wait(t):pg.wait_for_function("t=>document.querySelector('#letter h2')?.textContent.includes(t)",arg=t);pg.wait_for_timeout(150)
    def press(t=None):(pg.locator('#letter button',has_text=t) if t else pg.locator('#letter button')).first.click();pg.wait_for_timeout(300)
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');press()
    E("()=>{const K=slice.K;K.court.next=1e9;K.story.rival=null;for(const r in K.res)K.res[r]=3000;for(const a of slice.S.armies)if(a.owner==='foe')a.wait=1e9}")
    E("()=>{Deeds.tales(slice.K).next=1e9;Lands.favours(slice.K).next=1e9;slice.S.coolUntil=1e9;const K=slice.K;K.reserve={infantry:120,archers:80,cavalry:40};K.renownLedger={points:100,ids:[]};const a=slice.S.armies.find(a=>a.owner==='you');a.count=120;a.troops={infantry:60,archers:40,cavalry:20}}")
    A="slice.S.armies.find(a=>a.owner==='you')";sq="()=>%s.squads"%A;tot=lambda:E("()=>{const a=%s;return a.count===a.squads.reduce((n,s)=>n+s.n,0)&&a.count===Object.values(a.troops).reduce((x,y)=>x+y,0)}"%A)
    sheet=pg.locator('#armysheet');pop=pg.locator('#aspick')
    # tapping a selected army opens it, and so does the flag at the top
    pg.click('#armiesbtn');pg.wait_for_selector('[data-squads]');check('one Army screen, and the squads one tap on',pg.locator('#tstabs button').count()==3);pg.click('[data-squads]');check('the army screen opens',sheet.is_visible() and 'army' in pg.inner_text('#ashead h1'));pg.wait_for_timeout(300);shot('open');check('six squads are shown',pg.locator('.asslot').count()==6 and tot());w=E("()=>document.getElementById('asbody').scrollWidth-innerWidth");check('it fits the phone',w<=0)
    small=E("()=>[...document.querySelectorAll('#armysheet button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&(r.width<43||r.height<43)}).map(b=>b.textContent.slice(0,20))");check('every button is big enough %s'%small,not small)
    # quick fill
    p0=E("()=>ArmySheet.power(%s)"%A);pg.locator('#asfoot .f').click();pg.wait_for_timeout(300);n=E("()=>%s.count"%A);check('Quick Fill adds soldiers from the keep (%d)'%n,n>120 and tot() and E("()=>Object.values(slice.K.reserve).reduce((a,b)=>a+b,0)")==240-(n-120));shot('filled')
    # one squad: promote, gear, men
    E("()=>{const c=slice.cityOf(slice.S.places[0]);const b=c.tiles.find(t=>t.building==='Barracks');b.level=3;ArmySheet.paint()}");pg.locator('.asslot').first.click();pg.locator('[data-do=promote]').click();pg.locator('[data-gear="0"]').click();pg.wait_for_timeout(150);shot('squad');check('a squad gains rank and gear',E(sq)[0]['tier']==2 and E(sq)[0]['gear'][0]==1);check('and the army is stronger',E("()=>ArmySheet.power(%s)"%A)>p0)
    f=E(sq)[0]['n'];E("()=>{const r=document.querySelector('#aspick input[type=range]');r.value=5;r.oninput();r.onchange()}");pg.wait_for_timeout(200);check('men go back to the keep',E(sq)[0]['n']==5 and tot());pg.locator('#aspick .asq').click()
    # promote all, captain, banner, name
    pg.locator('#asfoot .p').click();pg.wait_for_timeout(200);check('Promote raises the squads',sum(s['tier'] for s in E(sq))>8);pg.locator('[data-captain="0"]').click();pg.wait_for_timeout(150);shot('captain');pg.locator('#aspick [data-kin]').first.click();check('a relative becomes captain',E("()=>!!%s.captains[0]"%A));pg.locator('[data-banner="0"]').click();pg.locator('[data-flag=red]').click();check('a banner flies',E("()=>%s.banners[0]==='red'"%A));pg.locator('[data-banner="1"]').click();check('the second banner is for a Duke',E("()=>!%s.banners[1]"%A));shot('full')
    pg.locator('#ashead button[aria-label=Rename]').click();pg.fill('#aspick input','Swan Host');pg.locator('#aspick .it').click();check('it has a new name',pg.inner_text('#ashead h1')=='Swan Host')
    pg.locator('#ascmd button').click();check('the commander can be changed',pop.locator('.it').count()>=2);shot('commander');pg.locator('#aspick .asq').click()
    # it matters in battle, and losses keep the squads right
    E("()=>{ArmySheet.close();const a=%s,p=slice.S.places.find(p=>p.kind==='village'&&p.owner!=='you');p.garrison=30;slice.offerBattle(a,{id:'garrison-'+p.id,owner:'foe',x:p.x,y:p.y,count:30,place:p,path:null});window.__m=null;const f=CampaignBattle.resolve;CampaignBattle.resolve=(g,b)=>{window.__m=b.squads.filter(q=>q.side==='you').map(q=>[q.type,q.mult]);return f(g,b)};slice.endOffer(false)}"%A);pg.wait_for_function('()=>!slice.battle&&window.__m');check('rank, gear and banner count in battle %s'%E('()=>__m'),all(m>1.03 for _,m in E('()=>__m')))
    E("()=>ArmySheet.open()");pg.wait_for_timeout(200);check('after losses the squads still add up',tot());E("()=>ArmySheet.close()")
    pg.set_viewport_size({'width':844,'height':390});E("()=>ArmySheet.open()");pg.wait_for_timeout(300);shot('landscape');check('it fits sideways',E("()=>document.getElementById('asbody').scrollWidth-innerWidth")<=0);E("()=>ArmySheet.close()")
    E("slice.saveGame('t')");pg.reload();pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.ArmySheet&&!document.querySelector("#hall")');check('all of it is saved',E("()=>{const a=%s;return a.name==='Swan Host'&&a.banners[0]==='red'&&!!a.captains[0]&&a.squads.some(s=>s.tier>1)}"%A));check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
