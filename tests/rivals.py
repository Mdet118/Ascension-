# Rival AI kingdoms in the real game at desktop, phone landscape and phone portrait: placed far away and hidden in fog, own colours,
# tap for info, armies get raised and walk, grab neutral places, raid resolution (win/lose/castle), warnings, contact prompt names the
# kingdom, saves (incl. an older save without kingdoms). Screenshots to $RIVAL_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8802'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('RIVAL_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8802/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      E("()=>{window.__noSave=true;window.__autoRaids=true}")
      ks=E("()=>slice.S.kingdoms.kingdoms.map(k=>({id:k.id,name:k.name,style:k.style}))")
      check(label+': eight rival empires exist on the 384 x 384 map ('+', '.join(k['name']+'/'+k['style'] for k in ks)+')',len(ks)==8)
      check(label+': each holds a capital, a castle and three villages',E("()=>slice.S.kingdoms.kingdoms.every(k=>slice.S.places.filter(p=>p.owner===k.id).length===5&&slice.S.places.some(p=>p.id===k.id+'-capital'))"))
      check(label+': rivals are far from your castle and hidden in the fog',E("()=>{slice.fogOn=true;const c=slice.S.places[0];return slice.S.places.filter(p=>p.capitalOf).every(p=>Math.hypot(p.x-c.x,p.y-c.y)>=42)&&slice.S.places.filter(p=>p.kingdom).every(p=>Math.hypot(p.x-c.x,p.y-c.y)>=15&&!slice.seePlace(p))}"))
      check(label+': each kingdom has its own territory colour',E("()=>new Set(slice.S.kingdoms.kingdoms.map(k=>k.color.join())).size===8"))
      # tap a rival capital once explored
      txt=E("""()=>{const p=slice.S.places.find(p=>p.id==='k1-capital');slice.Fog.revealAll(slice.FG);slice.fogSnap=true;slice.S.selected=null;slice.tap({x:p.x,y:p.y});return document.getElementById('info').textContent}""")
      check(label+': tapping a rival place explains its ruler, style and garrison','Expansionist' in txt and 'belongs to' in txt and 'Garrison' in txt)
      # armies get raised and walk
      E("()=>{slice.S.speed=8;slice.S.coolUntil=1e9;slice.S.time=Math.max(slice.S.time,30)}")
      pg.wait_for_function("()=>slice.S.armies.filter(a=>a.role==='kingdom').length>=2",timeout=40000)
      check(label+': rivals raise armies from their gold',True)
      pg.wait_for_timeout(4000)
      mv=E("()=>slice.S.armies.filter(a=>a.role==='kingdom').map(a=>({k:a.kid,n:a.count,t:a.troops.infantry+a.troops.archers+a.troops.cavalry}))")
      check(label+': rival armies are mixed and add up',all(x['n']==x['t'] and x['n']>=60 for x in mv))
      E("()=>{slice.S.speed=1}")
      # raid maths through the same function the game uses
      E("""()=>{const s=slice,k=s.S.kingdoms.kingdoms[0],v=s.S.places.find(p=>p.kind==='village'&&p.owner==='neutral'&&!p.kingdom);v.owner='you';v.garrison=30;window.__v=v.id;window.__k=k.id;window.__arm={id:'t1',owner:'foe',role:'kingdom',kid:k.id,x:v.x,y:v.y,count:140,troops:{infantry:60,archers:30,cavalry:50}}}""")
      r=E("()=>{const s=slice,v=s.S.places.find(p=>p.id===window.__v),r=s.kingEnv().attackYou(window.__arm,v);return {w:r.attWins,owner:v.owner,k:v.kingdom}}")
      check(label+': a strong raid takes your village for the rival',r['w'] and r['owner'].startswith('k') and r['k']==r['owner'])
      check(label+': the loss is told to the player',any('Lost' in t['text'] for t in E("()=>slice.toastLog")))
      E("""()=>{const s=slice,v=s.S.places.find(p=>p.id===window.__v);v.owner='you';v.garrison=90;v.kingdom=undefined;s.S.armies.push({id:'my1',owner:'you',x:v.x,y:v.y,count:100,troops:{infantry:50,archers:30,cavalry:20},path:null,prog:null});window.__arm.count=110}""")
      r=E("()=>{const s=slice,v=s.S.places.find(p=>p.id===window.__v),mine=s.S.armies.find(a=>a.id==='my1'),r=s.kingEnv().attackYou(window.__arm,v);return {w:r.attWins,owner:v.owner,mine:mine.count,g:v.garrison}}")
      check(label+': a defended village with your army beside it holds, and the defenders lose some men',(not r['w']) and r['owner']=='you' and 1<=r['mine']<100)
      check(label+': the repulse is told to the player',any('beat back' in t['text'] for t in E("()=>slice.toastLog")))
      g0=E("()=>slice.K.res.gold");E("()=>{window.__arm.count=900;const c=slice.S.places[0];c.garrison=50;window.__arm.x=c.x;window.__arm.y=c.y}")
      r=E("()=>{const s=slice,c=s.S.places[0],r=s.kingEnv().attackYou(window.__arm,c);return {w:r.attWins,owner:c.owner,g:c.garrison,gold:s.K.res.gold}}")
      lost=E("()=>{const s=slice,c=s.S.places[0],city=s.S.cities[c.id];return {name:c.name,inEcon:s.K.cities.includes(city),reserve:s.K.reserve.infantry+s.K.reserve.archers+s.K.reserve.cavalry}}")
      check(label+': a won raid on the castle takes it (owner '+r['owner']+', '+lost['name']+')',r['w'] and r['owner'].startswith('k') and lost['name']=='Fallen castle')
      check(label+': the fallen castle leaves your economy and its keep soldiers are lost',not lost['inEcon'] and lost['reserve']==0)
      check(label+': the loss of the castle is told',any('castle has fallen' in t['text'] for t in E("()=>slice.toastLog")))
      E("()=>{const s=slice,c=s.S.places[0];c.owner='you';c.kingdom=undefined;c.name='Your castle';c.garrison=c.max;s.K.cities.unshift(s.cityOf(c))}")
      # incoming warning
      n0=len(E("()=>slice.toastLog"))
      E("""()=>{const s=slice,k=s.S.kingdoms.kingdoms[0],v=s.S.places.find(p=>p.id===window.__v);s.kingEnv().onEvent({type:'incoming',kingdom:k,army:window.__arm,place:v,eta:200})}""")
      check(label+': an incoming raid is announced with an ETA',any('marches on' in t['text'] and 'min' in t['text'] for t in E("()=>slice.toastLog")[n0:]))
      # contact prompt names the kingdom
      # the level's own test enemy may already have opened a prompt: drop non-kingdom foes and dismiss an open prompt so the rival army is the one met
      E("()=>{const A=slice.S.armies;for(let i=A.length-1;i>=0;i--)if(A[i].owner==='foe'&&A[i].role!=='kingdom')A.splice(i,1);if(slice.contact)document.querySelector('#contact button[data-c=hold]').click()}")
      E("""()=>{const s=slice,m=s.S.armies.find(a=>a.owner==='you'),k=s.S.armies.find(a=>a.role==='kingdom');k.x=m.x+1.5;k.y=m.y;k.path=null;k.prog=null;k.wait=1e6;s.S.coolUntil=0;s.S.time=Math.max(s.S.time,5)}""");pg.wait_for_timeout(800)
      cm=E("()=>document.getElementById('cmsg').textContent");check(label+': meeting a rival army names its kingdom ('+cm+')',E("()=>!!slice.contact&&slice.contact.foe.role==='kingdom'") and 'army (' in cm and not cm.startswith('Enemy'))
      E("()=>{document.querySelector('#contact button[data-c=hold]').click()}")
      # saves
      E("()=>{window.__noSave=false;slice.S.coolUntil=0}")
      d=E("()=>{const k=slice.saveData();localStorage.setItem(slice.SAVE_KEY,JSON.stringify(k));return {rivals:k.S.kingdoms.kingdoms.length,lost:k.S.places.filter(p=>p.kingdom).length}}")
      check(label+': saves include the kingdoms and rival places',d['rivals']==8 and d['lost']>=24)
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      check(label+': a reload restores kingdoms (gold and armies kept)',E("()=>slice.S.kingdoms.kingdoms.length===8&&slice.S.kingdoms.kingdoms.every(k=>k.gold>=0)&&slice.S.armies.some(a=>a.role==='kingdom')"))
      E("()=>{const d=JSON.parse(localStorage.getItem(slice.SAVE_KEY));delete d.S.kingdoms;d.S.places=d.S.places.filter(p=>!p.kingdom);d.S.armies=d.S.armies.filter(a=>a.role!=='kingdom');localStorage.setItem(slice.SAVE_KEY,JSON.stringify(d))}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      check(label+': an older save without kingdoms gets them added',E("()=>slice.S.kingdoms.kingdoms.length===8&&slice.S.places.filter(p=>p.kingdom).length===40"))
      if SHOTS:
        os.makedirs(SHOTS,exist_ok=True)
        E("()=>{window.__noSave=true;slice.Fog.revealAll(slice.FG);slice.fogSnap=true;slice.cam.s=Math.max(slice.cam.s,20);const p=slice.S.places.find(p=>p.id==='k1-capital');slice.centerOn({x:p.x+4,y:p.y})}");pg.wait_for_timeout(900)
        pg.screenshot(path=os.path.join(SHOTS,'rival-'+label.replace(' ','-')+'.png'))
      check(label+': no page errors',len(errs)==0)
      if errs:print(errs)
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails) if fails else print('all pass')
sys.exit(1 if fails else 0)
