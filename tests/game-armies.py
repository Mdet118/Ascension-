# More armies in a real browser at three screen sizes: the cap (1 + places held, max 8), raising a new army from the Barracks reserve
# with a free commander (real taps on the roster button), labels on the map, every army can start a garrison fight, a lost army frees its commander.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/armies');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8794'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8794/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
      check(label+': the top bar shows armies 1/1','⚑ 1/1' in pg.inner_text('#top'))
      pg.evaluate("()=>{const C=slice.Commanders;slice.K.commanders.push(C.make(C.POOL.find(p=>p[0]==='Brenna Ashford')))}")
      r=pg.evaluate("()=>slice.raiseBlock(slice.K.commanders[1])");check(label+': with no other place held a second army is refused ('+r+')','take another place' in (r or ''))
      pg.evaluate("()=>{const pl=slice.S.places.find(p=>p.owner==='neutral'&&p.kind==='village');slice.Places.capture(pl,'you');window.__held=pl.id}")
      check(label+': holding one more place allows two armies',pg.evaluate("()=>slice.armyCap()")==2)
      r=pg.evaluate("()=>slice.raiseBlock(slice.K.commanders[1])");check(label+': raising needs soldiers waiting at the Barracks ('+r+')','Needs 20' in (r or ''))
      pg.evaluate("()=>{slice.K.reserve.infantry=60;slice.K.reserve.archers=30;slice.K.reserve.cavalry=10;const a=slice.S.armies.find(z=>z.owner==='you');a.x+=9}")  # move the first army off so it does not soak up the reserve
      pg.wait_for_timeout(1200);pg.click('#cbtn');pg.wait_for_timeout(300)
      t=pg.inner_text('#tilepanel');check(label+': the roster shows the army count and a free commander','Armies 1/2' in t and 'free' in t)
      print('  before raise:',pg.evaluate("()=>slice.raiseBlock(slice.K.commanders[1])"),pg.evaluate("()=>!!slice.offer"))
      pg.get_by_role('button',name='Raise a new army').first.click();pg.wait_for_timeout(300)
      st=pg.evaluate("()=>{const m=slice.myArmies(),n=m[m.length-1],c=slice.commanderOf(n);return {n:m.length,count:n.count,cm:c&&c.name,sel:slice.S.selected===n.id,res:Object.values(slice.K.reserve).reduce((a,b)=>a+b,0),walk:slice.T.cellSpeed(slice.w,Math.round(n.x),Math.round(n.y))>0}}")
      check(label+': a real tap on Raise a new army makes a second army (%s)'%st,st['n']==2 and st['count']==100 and st['cm']=='Brenna Ashford' and st['sel'] and st['res']==0 and st['walk'])
      check(label+': the top bar shows armies 2/2','⚑ 2/2' in pg.inner_text('#top'))
      check(label+': a third army is refused at the cap',pg.evaluate("()=>{const C=slice.Commanders;slice.K.commanders.push(C.make(C.POOL.find(p=>p[0]==='Corin Hale')));slice.K.reserve.infantry=50;return /2\\/2/.test(slice.raiseBlock(slice.K.commanders[2]))}"))
      pg.evaluate("()=>{slice.K.reserve.infantry=0}")
      pg.click('#cbtn');pg.wait_for_timeout(200)
      # the new army takes orders and marches
      ok=pg.evaluate("()=>{const n=slice.myArmies()[1];slice.order(n,{x:Math.round(n.x)+3,y:Math.round(n.y)+2});return !!(n.path&&n.path.length)}");check(label+': the new army takes a march order',ok)
      pg.evaluate("()=>{const s=slice,c=s.S.places[0],cv=document.querySelector('canvas');s.cam.s*=1.6;const[sx,sy]=s.toScreen(c.x,c.y);s.cam.x+=(sx-cv.width/2)/s.cam.s;s.cam.y+=(sy-cv.height/2)/s.cam.s}");pg.wait_for_timeout(400);pg.screenshot(path=OUT+'/map_%s.png'%tag)
      # any of your armies starts the garrison fight at a place it stops beside
      pl=pg.evaluate("()=>{const s=slice,n=s.myArmies()[1],pl=s.S.places.find(p=>p.owner!=='you'&&p.kind!=='camp');n.x=pl.x-1.5;n.y=pl.y;n.path=null;n.prog=null;return pl.id}")
      pg.wait_for_timeout(700)
      check(label+': the second army starts a fight at a place it reaches',pg.evaluate("(id)=>!!slice.offer&&slice.offer.me===slice.myArmies()[1]&&slice.offer.foe.place.id===id",pl))
      pg.evaluate("()=>slice.endOffer(false)");pg.wait_for_timeout(300)
      # an army that is wiped out frees its commander
      pg.evaluate("()=>{const s=slice;if(s.battle){s.battle=null}const n=s.myArmies()[1];if(n)s.S.armies.splice(s.S.armies.indexOf(n),1)}");pg.wait_for_timeout(500)
      check(label+': a lost army frees its commander',pg.evaluate("()=>slice.K.commanders.find(c=>c.name==='Brenna Ashford').army===null"))
      check(label+': no page errors',not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
