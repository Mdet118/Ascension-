# The music in the running game: title, map, town, a battle won and a battle lost. Checks what plays, how fast, and that sound never drops out.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8791';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    cx=b.new_context(viewport={'width':390,'height':844},has_touch=True)
    cx.add_init_script("""localStorage.setItem('ascension-map','flat');
      window.heard=[];window.AudioContext=class extends AudioContext{constructor(){super();window.audio=this}
        createGain(){const g=super.createGain();if(!window.meter){window.meter=this.createAnalyser();meter.fftSize=16384;g.connect(meter);
          setInterval(()=>{const d=new Float32Array(16384);meter.getFloatTimeDomainData(d);let s=0;for(const x of d)s+=x*x;heard.push([audio.currentTime,Math.sqrt(s/16384),SFX.settings().playing])},100)}return g}}""")
    pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    pg.goto('http://localhost:'+PORT+'/game/')
    def plays(name,label,limit=8000):
      t=time.time()
      try:pg.wait_for_function("n=>window.SFX&&SFX.settings().playing===n",arg=name,timeout=limit,polling=50);ok=True
      except Exception:ok=False
      check('%s: %s plays after %.1f s'%(label,name,time.time()-t),ok);return ok
    pg.click('#guest');plays('menu','title')
    pg.wait_for_timeout(2500)
    for q in ['#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Town3D&&window.QuestUI&&!document.querySelector("#hall")')
    plays('map','entering the realm',20000);pg.wait_for_timeout(1500)
    for _ in range(3):
      if pg.locator('#letter button').count():pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    E("()=>{window.__noSave=true;Deeds.tales(slice.K).next=1e9;Lands.favours(slice.K).next=1e9;slice.K.court.next=1e9;slice.S.coolUntil=1e9}")
    pg.wait_for_function("async()=>{const c=await caches.open('ascension-road');return (await c.keys()).length===6}",timeout=60000);check('all six pieces are stored for playing without a connection',True)
    pg.wait_for_timeout(3000);E("()=>slice.enterPlace(slice.S.places[0])");plays('city','into town');pg.wait_for_timeout(4000)
    E("()=>slice.leavePlace()");plays('map','out of town');pg.wait_for_timeout(4000)
    for won in (True,False):
      E("""()=>{const s=slice.S,me=slice.myArmies()[0];me.count=Math.max(me.count,60);slice.offerBattle(me,{id:'f'+Math.random(),owner:'foe',name:'Raiders',x:me.x+1,y:me.y,count:40,troops:{infantry:20,archers:10,cavalry:10}});slice.endOffer(true)}""")
      plays('battle','a fight begins');pg.wait_for_timeout(5000)
      E("w=>{document.querySelectorAll('iframe').forEach(f=>f.remove());const b=slice.battle;b.over={winner:w?'you':'foe'};slice.finishBattle()}",won)
      piece='victory' if won else 'defeat'
      plays(piece,'the fight is over');t=time.time();plays('map','then the realm again',30000)
      check('%s was heard for %.0f s first'%(piece,time.time()-t),11<time.time()-t<19);pg.wait_for_timeout(3000)
    h=[x for x in E('()=>heard') if x[1]>0 or x[2]];start=next(i for i,x in enumerate(h) if x[1]>.01);h=h[start:]
    worst=gap=0
    for a,z in zip(h,h[1:]):
      gap=gap+z[0]-a[0] if z[1]<.003 else 0;worst=max(worst,gap)
    check('longest silence in %.0f s of play: %.1f s'%(h[-1][0]-h[0][0],worst),worst<.5)
    check('no errors '+str(errs[:2]),not errs);b.close()
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
