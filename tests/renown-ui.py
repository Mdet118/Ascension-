# Renown in a real browser at three sizes: Kingdom tab rank line, a won battle awards once, rank-up toast, the ledger survives a save and reload.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/renown-ui');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8798'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
WIN="()=>{const b=slice.battle;for(const q of b.squads)if(q.side==='foe')q.dead=true;b.over={winner:'you'};slice.finishBattle()}"
FIGHT="()=>{const s=slice,m=s.S.armies.find(z=>z.owner==='you'),f=s.S.armies.find(z=>z.owner==='foe');f.x=m.x+1.5;f.y=m.y;s.offerBattle(m,f);s.endOffer(true);return !!s.battle}"
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else 0)
      pg.goto('http://localhost:8798/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      pg.evaluate("()=>{window.__noSave=false}")
      pg.evaluate("()=>(slice.enterPlace(slice.S.places[0]),slice.skipIntro())");pg.wait_for_timeout(400)
      pg.locator('#citytabs button[aria-label=Kingdom]').click();pg.wait_for_timeout(300)
      t=pg.inner_text('#tabpanel');check(label+': Kingdom tab shows the rank and points to the next','Knight' in t and 'renown 0' in t and '60 more for Baron' in t)
      pg.screenshot(path=OUT+'/kingdom_%s.png'%tag)
      pg.evaluate("()=>slice.leavePlace()");pg.wait_for_timeout(300)
      pg.evaluate("()=>{slice.K.renownLedger={points:55,ids:['old']}}")
      check(label+': a first fight starts',pg.evaluate(FIGHT))
      pg.evaluate("()=>{slice.battle.over={winner:'foe'};slice.finishBattle()}");pg.wait_for_timeout(300)
      check(label+': a lost battle awards nothing',pg.evaluate("()=>slice.K.renownLedger.points===55&&slice.K.renownLedger.ids.length===1"))
      pg.wait_for_timeout(300);check(label+': a fight starts',pg.evaluate(FIGHT))
      pg.evaluate(WIN);pg.wait_for_timeout(2300)
      led=pg.evaluate("()=>slice.K.renownLedger")
      check(label+': a won battle adds 12 renown and one id %s'%led,led['points']==67 and len(led['ids'])==2 and led['ids'][0]=='old')
      check(label+': rank-up toast says Baron',pg.evaluate("()=>/Baron/.test(document.body.innerText)"))
      pg.screenshot(path=OUT+'/rankup_%s.png'%tag)
      check(label+': replaying the same event pays nothing',pg.evaluate("()=>{const id=slice.K.renownLedger.ids[1];return AdaptRenown.award(slice.K,{id,kind:'battle',confirmed:true,won:true,army:{id:'a',owner:'you'},foe:{id:'f'},lost:{id:'f'}})===null}"))
      pg.evaluate("()=>slice.saveGame&&slice.saveGame('t')");pg.wait_for_timeout(200)
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      led2=pg.evaluate("()=>slice.K.renownLedger");check(label+': the ledger survives save and reload %s'%led2,bool(led2) and led2['points']==67)
      check(label+': no page errors %s'%errs[:2],not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
