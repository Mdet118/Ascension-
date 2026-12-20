# Battle feel in a real browser at three sizes: open a field battle, let the armies meet, and check the effects the player sees:
# soldiers do not swing in unison, flinches happen when men fall, sparks and dust appear at contact, arrows are drawn along their arc,
# cavalry kick up dust, particles stay under the cap, no errors, and frames stay quick enough. Screenshots go to $OUT.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/battle-feel');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8798'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8798/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      pg.evaluate("()=>{const [m,f]=slice.S.armies.filter(a=>a.owner==='you'||a.owner==='foe');f.x=m.x+1;f.y=m.y;f.path=null;slice.S.time=5}");pg.wait_for_timeout(600)
      pg.click('#contact button[data-c=attack]');pg.click('#contact button[data-c=enter]');pg.wait_for_timeout(500)
      check(label+': a battle opened',pg.evaluate("()=>!!slice.battle"))
      pg.evaluate("()=>{slice.battle.setup=0}")
      # let the lines close in and fight; sample what is on screen over time
      seen={'attack':0,'defend':0,'parts':0,'maxparts':0,'spark':0,'dust':0,'flash':0,'hit':0,'arrows':0}
      pg.evaluate("()=>{window.__acts=[];const o=Sprites.draw;Sprites.draw=function(ctx,type,team,dx,dy,action){window.__acts.push(action);return o.apply(this,arguments)}}")
      shot=False
      for i in range(40):
        pg.wait_for_timeout(500)
        st=pg.evaluate("""()=>{const b=slice.battle;if(!b)return null;const acts=window.__acts.splice(0);const L=b.pfx?b.pfx.list:[];
          return {acts:acts.reduce((m,a)=>(m[a]=(m[a]||0)+1,m),{}),parts:L.length,spark:L.filter(p=>p.kind==='spark').length,dust:L.filter(p=>p.kind==='dust').length,flash:L.filter(p=>p.kind==='flash').length,arrows:(b.fx||[]).length}}""")
        if not st:break
        seen['attack']+=st['acts'].get('attack',0);seen['defend']+=st['acts'].get('defend',0);seen['hit']+=st['acts'].get('hit',0)
        seen['maxparts']=max(seen['maxparts'],st['parts']);seen['spark']=max(seen['spark'],st['spark']);seen['dust']=max(seen['dust'],st['dust']);seen['flash']=max(seen['flash'],st['flash']);seen['arrows']=max(seen['arrows'],st['arrows'])
        if not shot and st['spark']+st['flash']>0 and st['acts'].get('attack',0)>0:pg.screenshot(path=OUT+'/fight_%s.png'%tag);shot=True
      print(label,seen)
      check(label+': soldiers swing',seen['attack']>0)
      check(label+': soldiers also block (not one endless swing)',seen['defend']>0)
      check(label+': contact makes sparks or flashes',seen['spark']+seen['flash']>0)
      check(label+': dust puffs appear',seen['dust']>0)
      check(label+': men falling make others flinch',seen['hit']>0)
      check(label+': arrows were in the air',seen['arrows']>0)
      check(label+': particles stay under the cap (%d)'%seen['maxparts'],seen['maxparts']<=240)
      # frame time while the fight is on
      ft=pg.evaluate("""()=>new Promise(r=>{const t=[];let l=performance.now(),n=0;function f(now){t.push(now-l);l=now;if(++n<60)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);r([t[Math.floor(t.length/2)],t[Math.floor(t.length*.95)]])}}requestAnimationFrame(f)})""")
      print(label,'frame ms median/p95 (headless software render):',ft)
      check(label+': frames stay under 100 ms at the 95th percentile in headless software rendering, which only catches a pathological slowdown, not a phone result (%s)'%ft,ft[1]<100)
      check(label+': no page errors %s'%errs[:2],not errs)
      pg.close()
    br.close()
finally:srv.terminate()
print('FAILS',len(fails));sys.exit(1 if fails else 0)
