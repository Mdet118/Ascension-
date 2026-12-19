# Caravans and bandit patrols in the real game at desktop, phone landscape and phone portrait: they spawn and walk,
# stay hidden in the fog, are not hostile caravans (no contact prompt), can be attacked for cargo, patrols give a contact prompt,
# arrival fee at a held place, camp destruction disbands patrols, saves keep them. Screenshots to $LIFE_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8798'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('LIFE_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8798/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=true}")
      check(label+': Life module loaded and state exists',E("()=>!!slice.Life&&!!slice.S.life&&slice.S.life.nextCaravan>0"))
      # advance game time quickly by stepping the life tick directly with the real movement loop running
      E("()=>{slice.S.speed=1;slice.S.time=30;slice.S.coolUntil=1e9}")
      pg.wait_for_function("()=>slice.S.armies.some(a=>a.role==='caravan')&&slice.S.armies.some(a=>a.role==='patrol')",timeout=15000)
      check(label+': a caravan and a bandit patrol appear',True)
      info=E("()=>{const c=slice.S.armies.find(a=>a.role==='caravan'),pt=slice.S.armies.find(a=>a.role==='patrol');return{c:{x:c.x,y:c.y,n:c.count,cargo:c.cargo,to:c.to},p:{x:pt.x,y:pt.y,n:pt.count,camp:pt.campId}}}")
      check(label+': they carry guards and cargo',info['c']['n']>=14 and info['c']['cargo']['gold']>0 and info['p']['n']>=30)
      # hidden in fog: far from every sight source
      E("()=>{const c=slice.S.armies.find(a=>a.role==='caravan');c.x=3;c.y=3;c.path=null;c.prog=null;slice.fogTick(0,true)}")
      check(label+': a caravan out in the fog is not seen',E("()=>!slice.seeFoe(slice.S.armies.find(a=>a.role==='caravan'))"))
      # move it into sight next to the army
      E("()=>{const m=slice.S.armies.find(a=>a.owner==='you'),c=slice.S.armies.find(a=>a.role==='caravan');c.x=m.x+3.5;c.y=m.y;c.wait=1e6;c.path=null;c.prog=null;slice.fogTick(0,true)}")
      check(label+': a caravan in sight is seen',E("()=>slice.seeFoe(slice.S.armies.find(a=>a.role==='caravan'))"))
      # not hostile: standing next to it raises no contact prompt
      E("()=>{const m=slice.S.armies.find(a=>a.owner==='you'),c=slice.S.armies.find(a=>a.role==='caravan');c.x=m.x+1.5;c.y=m.y;slice.S.coolUntil=0;slice.S.time=Math.max(slice.S.time,5)}");pg.wait_for_timeout(700)
      check(label+': a caravan is not an enemy: no contact prompt',E("()=>!slice.contact&&!slice.offer&&!slice.battle"))
      if SHOTS:
        E("()=>{const m=slice.S.armies.find(a=>a.owner==='you');slice.cam.s=Math.max(slice.cam.s,22);slice.centerOn({x:m.x+1.8,y:m.y})}");pg.wait_for_timeout(500)
        pg.screenshot(path=os.path.join(SHOTS,'life-caravan-'+label.replace(' ','-')+'.png'))
      E("()=>{const m=slice.S.armies.find(a=>a.owner==='you'),c=slice.S.armies.find(a=>a.role==='caravan');c.x=m.x+3.5;c.y=m.y;slice.S.coolUntil=0}")
      # attack it by tap: engage and win -> cargo
      g0=E("()=>slice.K.res.gold");cg=E("()=>slice.S.armies.find(a=>a.role==='caravan').cargo.gold")
      E("""()=>{const m=slice.S.armies.find(a=>a.owner==='you'),c=slice.S.armies.find(a=>a.role==='caravan');slice.S.selected=m.id;slice.tap({x:c.x,y:c.y})}""")
      txt=E("()=>document.getElementById('info').textContent");check(label+': tapping a caravan with an army selected orders an attack','ttack' in txt and 'caravan' in txt.lower())
      pg.wait_for_function("()=>!!slice.offer||!!slice.battle",timeout=8000)
      E("()=>slice.endOffer(true)");pg.wait_for_timeout(300)
      check(label+': the fight is on',E("()=>!!slice.battle"))
      E("()=>{const b=slice.battle;for(let i=0;i<6000&&!b.over;i++)slice.Squads.step(b,.1)}");pg.wait_for_function("()=>!slice.battle",timeout=8000)
      g1=E("()=>slice.K.res.gold")
      check(label+': beating the guards pays the cargo (gold '+str(round(g0))+' -> '+str(round(g1))+')',g1>=g0+cg*0.9)
      check(label+': the beaten caravan is gone',E("()=>slice.S.armies.filter(a=>a.role==='caravan').length")==0)
      # patrol: hostile contact
      pn=E("()=>slice.S.armies.filter(a=>a.role==='patrol').length")
      E("()=>{const m=slice.S.armies.find(a=>a.owner==='you'),pt=slice.S.armies.find(a=>a.role==='patrol');pt.x=m.x+1.5;pt.y=m.y;pt.path=null;pt.prog=null;pt.wait=1e6;slice.S.coolUntil=0;slice.S.time=Math.max(slice.S.time,5)}");pg.wait_for_timeout(700)
      check(label+': a patrol raises the contact prompt',E("()=>!!slice.contact&&slice.contact.foe.role==='patrol'"))
      check(label+': the prompt names it',  'patrol' in E("()=>document.getElementById('cmsg').textContent").lower())
      E("()=>{document.querySelector('#contact button[data-c=attack]').click()}");pg.wait_for_timeout(300)
      E("()=>slice.endOffer(true)");pg.wait_for_timeout(300)
      E("()=>{const b=slice.battle;for(let i=0;i<6000&&!b.over;i++)slice.Squads.step(b,.1)}");pg.wait_for_function("()=>!slice.battle",timeout=8000)
      check(label+': a beaten patrol is removed',E("()=>slice.S.armies.filter(a=>a.role==='patrol').length")==pn-1)
      # arrival fee at a held place
      E("""()=>{const s=slice,v=s.S.places.find(p=>p.kind==='village');v.owner='you';s.S.armies=s.S.armies.filter(a=>a.role!=='caravan');
        const c={id:'t-car',owner:'foe',role:'caravan',x:v.x-1,y:v.y,count:20,troops:{infantry:12,archers:8,cavalry:0},cargo:{gold:100,food:10,iron:5,wood:5},from:'x',to:v.id,path:null,prog:null,speed:.7,wait:0,paid:false};
        s.S.armies.push(c);window.__g0=s.K.res.gold;s.S.coolUntil=0}""")
      pg.wait_for_timeout(1500)
      check(label+': a caravan reaching a place you hold pays the trade fee',E("()=>slice.K.res.gold>=window.__g0+39"))
      check(label+': ...and the player is told',any('trade fee' in t['text'] for t in E("()=>slice.toastLog")))
      # save keeps life
      E("()=>{window.__noSave=false;slice.S.armies=slice.S.armies.filter(a=>a.id!=='t-car')}")
      E("()=>{slice.S.life.nextCaravan=slice.S.time-1;slice.S.life.n=1}");pg.wait_for_timeout(600)
      E("()=>{slice.S.coolUntil=0;slice.S.selected=null}")
      ok=E("()=>{const k=slice.saveData();return JSON.stringify(k).length>0&&!!k.S.life}");check(label+': saves include the life state',ok)
      E("()=>{const k=slice.saveData();localStorage.setItem(slice.SAVE_KEY,JSON.stringify(k))}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      check(label+': a reload restores life state',E("()=>!!slice.S.life&&slice.S.life.n>=1"))
      # old save without life
      E("()=>{const d=JSON.parse(localStorage.getItem(slice.SAVE_KEY));delete d.S.life;localStorage.setItem(slice.SAVE_KEY,JSON.stringify(d))}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      check(label+': an older save without life still loads',E("()=>!!slice.S.life&&slice.S.life.nextPatrol!==undefined"))
      # camp destroyed -> patrols disband
      E("()=>{window.__noSave=true;slice.S.time+=400}")
      pg.wait_for_function("()=>slice.S.armies.some(a=>a.role==='patrol')",timeout=20000)
      E("()=>{slice.S.places=slice.S.places.filter(p=>p.kind!=='camp')}");pg.wait_for_timeout(500)
      check(label+': destroying the camp disbands its patrols',E("()=>!slice.S.armies.some(a=>a.role==='patrol')"))
      check(label+': no page errors',len(errs)==0)
      if errs:print(errs)
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails) if fails else print('all pass')
sys.exit(1 if fails else 0)
