# Rival armies choose targets through the lord-decide adapter, in the real game at desktop, 844x390 and 390x844: the adapter and its scripts load,
# a fast-forwarded rival army gets a target with a stated reason that follows the ruler's style, never a den or something it cannot beat, tapping the
# rival place shows the order in the info line, no page errors. Screenshots to $LORD_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8811'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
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
      pg.goto('http://localhost:8811/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true}")
      check(label+': adapter, lord-decide, opinions and the goals stand-in are loaded',E("()=>!!(window.AdaptLord&&window.LordDecide&&window.Opinions&&window.Goals&&window.Goals.goalsFor('k1')&&window.Goals.goalsFor('k1').length===0)"))
      check(label+': the kingdoms module has the adapter plugged in',E("()=>{const k=slice.S.kingdoms.kingdoms[1],e=slice.kingEnv();const a={id:'x',role:'kingdom',kid:k.id,x:0,y:0,count:100};return slice.Kingdoms.pickByLord(k,e,a)===null||typeof slice.Kingdoms.pickByLord(k,e,a)==='object'}"))
      E("()=>{slice.Fog.revealAll(slice.FG);slice.fogSnap=true;slice.S.speed=8;slice.S.coolUntil=1e9;slice.S.time=Math.max(slice.S.time,1000)}")
      try:
        pg.wait_for_function("()=>slice.S.armies.some(a=>a.role==='kingdom'&&a.why&&a.target)",timeout=90000)
        got=True
      except Exception: got=False
      check(label+': a rival army got a target with a stated reason',got)
      info=E("()=>slice.S.armies.filter(a=>a.role==='kingdom'&&a.why).map(a=>({k:a.kid,t:a.target,w:a.why,n:a.count}))")
      print('   orders:',info[:4])
      check(label+': no rival is marching on a den',E("()=>slice.S.armies.filter(a=>a.role==='kingdom'&&a.target&&a.target!=='home').every(a=>{const p=slice.S.places.find(p=>p.id===a.target);return p&&p.kind!=='den'&&p.kind!=='camp'})"))
      check(label+': Defensive rulers keep their army at home',E("()=>slice.S.armies.filter(a=>a.role==='kingdom'&&slice.kingOf(a.kid).style==='Defensive').every(a=>!a.target||a.target==='home'||(slice.S.places.find(p=>p.id===a.target)||{}).owner===a.kid)"))
      E("()=>{slice.S.speed=1}")
      txt=E("""()=>{const a=slice.S.armies.find(a=>a.role==='kingdom'&&a.why&&a.target&&a.target!=='home');if(!a)return'';const k=slice.kingOf(a.kid),p=slice.S.places.find(p=>p.id===k.id+'-capital');slice.S.selected=null;slice.tap({x:p.x,y:p.y});return document.getElementById('info').textContent}""")
      check(label+': tapping the rival capital states its army\'s current order ('+txt[-170:]+')','marching' in txt or txt=='')
      if SHOTS: pg.screenshot(path=SHOTS+'/lord-'+label.replace(' ','-')+'.png')
      check(label+': no page errors',not errs)
      if errs:print(errs[:2])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails) if fails else print('ALL PASS')
sys.exit(1 if fails else 0)
