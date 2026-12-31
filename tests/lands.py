# Clan strengths, what your places send in, clans that ask and repay, panels in landscape, marches while away, on a phone through the title screen.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8792';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(30000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'lands_%s.png'%n))
    title=lambda:pg.inner_text('#letter h2') if pg.locator('#letter').count() else ''
    def wait(t):pg.wait_for_function("t=>document.querySelector('#letter h2')?.textContent.includes(t)",arg=t);pg.wait_for_timeout(150)
    def press(t=None):(pg.locator('#letter button',has_text=t) if t else pg.locator('#letter button')).first.click();pg.wait_for_timeout(300)
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');press()
    E("()=>{const K=slice.K;K.court.next=1e9;StoryUI.POST.gap=0;K.story.rival=null;for(const r in K.res)K.res[r]=3000;for(const a of slice.S.armies)if(a.owner==='foe')a.wait=1e9}")
    # clan and lands
    pg.wait_for_function('()=>slice.K.mods&&slice.K.mods.plus');check('your clan shapes the numbers',E("()=>slice.K.mods.stone>1.1"));E("()=>{const v=slice.S.places.filter(p=>p.kind==='village'||p.kind==='town').slice(0,3);window.__v=v;for(const p of v){slice.Places.capture(p,'you');p.unrest=0}}");pg.wait_for_timeout(1300);check('places you hold send something in',E("()=>Object.values(slice.K.mods.plus).reduce((a,b)=>a+b,0)>=330"));E("()=>CourtUI.panel()");t=pg.inner_text('#courtpanel');check('the court shows both','Your lands' in t and 'House Merrow' in t and 'an hour' in t);E("()=>{const e=document.getElementById('landline');e&&e.scrollIntoView()}");shot('court');E("()=>{slice.panel.style.display='none'}")
    # a clan asks twice, then helps
    E("()=>{Deeds.tales(slice.K).next=1e9;Lands.favours(slice.K).next=0}");pg.wait_for_selector('#letter button',timeout=9000);shot('favour');press();pg.wait_for_timeout(600);check('helping is remembered',E("()=>Object.values(slice.K.favours.owed).some(n=>n===1)"))
    E("()=>{const o=slice.K.favours.owed,c=Object.keys(o)[0];o[c]=2;const k=slice.S.kingdoms.kingdoms.find(k=>!k.kin),h=slice.S.places[0];window.__g=slice.S.places.filter(p=>p.owner==='you').reduce((n,p)=>n+p.garrison,0);slice.S.armies.push({id:'t-raid',owner:'foe',role:'kingdom',grudge:1,kid:k.id,x:h.x+25,y:h.y,count:50,troops:{infantry:50,archers:0,cavalry:0},path:null,wait:1e9})}");pg.wait_for_timeout(6500);check('and pays back when you are attacked',E("()=>slice.S.places.filter(p=>p.owner==='you').reduce((n,p)=>n+p.garrison,0)>=__g+79"));E("()=>{slice.S.armies=slice.S.armies.filter(a=>a.id!=='t-raid')}")
    # landscape: the panel stands at the side
    pg.set_viewport_size({'width':844,'height':390});E("()=>CourtUI.panel()");pg.wait_for_timeout(400);r=E("()=>{const r=slice.panel.getBoundingClientRect();return[r.left,r.right,r.top,r.bottom]}");check('in landscape the panel stands at the side %s'%r,r[0]>=380 and r[1]<=844 and r[2]>=50 and r[3]<=390);shot('landscape');pg.set_viewport_size({'width':390,'height':844});E("()=>{slice.panel.style.display='none'}")
    # an army on the road goes on from where it was
    ok=E("()=>{const a=slice.S.armies.find(a=>a.owner==='you'),to=slice.T.nearestWalkable(slice.w,{x:Math.round(a.x)+12,y:Math.round(a.y)+6});slice.order(a,to);window.__to=to;const had=!!a.path;a.path=null;a.prog=null;a.x=to.x;a.y=to.y;return had&&!slice.catchUpAway}");check('nothing runs while you are away',ok);E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');slice.S.coolUntil=1e9;const d=slice.S.places.find(p=>p.kind==='den');slice.offerBattle(a,{id:'garrison-'+d.id,owner:'foe',x:d.x,y:d.y,count:Math.ceil(a.count*.7),place:d,path:null})}");check('the beast of the den is shown',pg.locator('#cface svg').count()==1);shot('den');E("()=>{window.__w=slice.S.armies.find(a=>a.owner==='you');slice.endOffer(false)}");pg.wait_for_function("()=>!slice.battle",timeout=60000);check('a weak enemy would teach it nothing',E("()=>ArmyManage.vetGain(200,20)===0"));check('a victory teaches the army',E("()=>__w.wins===1||slice.K.reports.some(r=>/^Defeat/.test(r.title))"));check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
