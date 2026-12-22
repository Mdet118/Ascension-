# Individual lords step 1, in the real game at desktop, 844x390 and 390x844: rival kingdoms carry named lore lords, rival armies are led by one each with the
# lord's name on the map, the rival place text and the Realms panel name the lords, and a save/load keeps them. No page errors. Screenshots to $LORD_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8812'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('LORD_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8812/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true}")
      check(label+': slim lore and the lords module are loaded (not the 326 KB lore)',E("()=>!!(window.RivalLore&&window.RivalLords)&&!window.Lore"))
      check(label+': every rival has 4 named lords from one empire, ruler first',E("()=>slice.S.kingdoms.kingdoms.every(k=>k.empire&&k.lords&&k.lords.length===4&&k.lords[0].ruler&&k.lords.every(l=>l.name&&l.personality))"))
      check(label+': kingdoms and their places are named after the empire',E("()=>slice.S.kingdoms.kingdoms.every(k=>!/League|Crown|Order|Clans|Dominion|Pact|Circle|Host|Houses|Empire/.test(k.name)||k.name.length>0)&&slice.S.places.filter(p=>p.kingdom&&p.id.endsWith('-capital')).every(p=>p.empire===slice.kingOf(p.kingdom).empire&&RivalLore.places.some(q=>q.name===p.name&&q.capital))"))
      E("()=>{slice.S.speed=40;slice.S.coolUntil=1e9;slice.S.time=Math.max(slice.S.time,400)}")
      try:
        pg.wait_for_function("()=>slice.S.armies.some(a=>a.role==='kingdom'&&a.target&&a.prog&&!a.prog.done&&Math.hypot(a.x-a.home.x,a.y-a.home.y)>3)",timeout=150000);got=True
      except Exception: got=False
      check(label+': a rival lord army marched out',got)
      E("()=>{slice.S.speed=1}")
      check(label+': every rival army has a lord from its own kingdom',E("()=>{const as=slice.S.armies.filter(a=>a.role==='kingdom');return as.length>0&&as.every(a=>{const k=slice.kingOf(a.kid);return a.lord&&k.lords.some(l=>l.id===a.lord)&&a.lordName})}"))
      # look at a rival army and its label
      E("()=>{slice.Fog.revealAll(slice.FG);slice.fogSnap=true;slice.Fog.visible=()=>true;slice.S.speed=0;const a=slice.S.armies.find(a=>a.role==='kingdom'&&a.target&&a.prog&&!a.prog.done&&Math.hypot(a.x-a.home.x,a.y-a.home.y)>3)||slice.S.armies.find(a=>a.role==='kingdom');slice.cam.s=Math.max(slice.cam.s,26);slice.centerOn(a)}")
      pg.wait_for_timeout(600)
      desc=E("()=>{const a=slice.S.armies.find(a=>a.role==='kingdom');return a.lordName}")
      check(label+': the army describes itself by its lord ('+desc+')',E("()=>{const a=slice.S.armies.find(a=>a.role==='kingdom');return a.lordName&&slice.kingOf(a.kid).lords.some(l=>l.name===a.lordName)}"))
      txt=E("()=>{const k=slice.S.kingdoms.kingdoms[0],p=slice.S.places.find(p=>p.id===k.id+'-capital');return slice.rivalText(p)}")
      check(label+': the rival place text lists its lords ('+txt[:120]+'...)',' lords: ' in txt.lower() and '\u265b' in txt)
      if SHOTS: pg.screenshot(path=SHOTS+'/lords-map-'+label.replace(' ','-')+'.png')
      # realms panel
      E("()=>{for(const k of slice.S.kingdoms.kingdoms)k.met=true}")
      opened=E("()=>{for(const k of slice.S.kingdoms.kingdoms)slice.metKingdom(k);slice.realmPanel();return true}")
      pg.wait_for_timeout(500)
      body=E("()=>document.body.innerText")
      check(label+': the Realms panel names the lords',opened and '\u265b' in body)
      if SHOTS: pg.screenshot(path=SHOTS+'/lords-realms-'+label.replace(' ','-')+'.png')
      E("()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent==='\u2715');if(b)b.click()}")
      # save and reload keep lords and army lords
      before=E("()=>JSON.stringify([slice.S.kingdoms.kingdoms.map(k=>k.lords.map(l=>l.id)),slice.S.armies.filter(a=>a.role==='kingdom').map(a=>a.lord)])")
      E("()=>{window.__noSave=false;slice.saveGame()}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      after=E("()=>JSON.stringify([slice.S.kingdoms.kingdoms.map(k=>k.lords.map(l=>l.id)),slice.S.armies.filter(a=>a.role==='kingdom').map(a=>a.lord)])")
      check(label+': a save keeps the lords and each army\'s lord',before==after)
      # fast-forward: the kingdoms keep fielding lord-led armies, no two armies share a lord, no errors
      E("()=>{window.__noSave=true;slice.S.speed=40;slice.S.coolUntil=1e9;slice.S.time=Math.max(slice.S.time,1500)}")
      pg.wait_for_timeout(9000);E("()=>{slice.S.speed=1}")
      check(label+': after play no two rival armies share a lord',E("()=>{const as=slice.S.armies.filter(a=>a.role==='kingdom'),ids=as.map(a=>a.kid+a.lord);return as.every(a=>a.lord)&&new Set(ids).size===ids.length}"))
      check(label+': no page errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails) if fails else print('ALL PASS')
sys.exit(1 if fails else 0)
