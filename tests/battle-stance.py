# Battle stance buttons (owner request): All engage / All hold, and squads attack the moment the setup timer ends.
# Real clicks at desktop, phone landscape and phone portrait; screenshots to $OUT.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
OUT=os.environ.get('SHOTS','/tmp')
srv=subprocess.Popen([sys.executable,'-m','http.server','8807'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
START="()=>{const s=slice,[m,f]=s.S.armies;f.x=m.x+1.5;f.y=m.y;s.offerBattle(m,f);s.endOffer(true)}"
MODE="()=>slice.Squads.modeOf(slice.battle,'you')"
YOU="()=>slice.battle.squads.filter(q=>q.side==='you')"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_')
      for run in ('engage-default','hold-in-setup'):
        pg=b.new_page(viewport={'width':vw,'height':vh},device_scale_factor=1,has_touch=(label!='desktop'));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('http://localhost:8807/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
        pg.evaluate("()=>{window.__noSave=true;slice.fogOn=false}");pg.evaluate(START);pg.wait_for_timeout(500)
        if run=='engage-default':
          check(label+': both stance buttons show during setup',pg.is_visible('#bmode [data-mode=engage]') and pg.is_visible('#bmode [data-mode=hold]'))
          check(label+': a battle starts in the engage stance',pg.evaluate(MODE)=='engage')
          r=pg.evaluate("()=>{const a=document.getElementById('bmode').getBoundingClientRect(),f=document.getElementById('bfit').getBoundingClientRect();return{a:[a.left,a.top,a.right,a.bottom],f:[f.left,f.top,f.right,f.bottom],w:innerWidth,h:innerHeight}}")
          a,f=r['a'],r['f']
          check(label+': the stance buttons fit on screen and do not cover the whole-field button',a[0]>=0 and a[2]<=r['w'] and a[3]<=r['h']-60 and (a[1]>=f[3]-1 or a[3]<=f[1]+1 or a[0]>=f[2] or a[2]<=f[0]))
          pg.screenshot(path=OUT+'/stance_setup_%s.png'%tag)
          # nobody is ordered during setup; the instant the timer ends they have a target
          pg.evaluate("()=>{slice.battle.setup=.3}");pg.wait_for_timeout(120)
          o0=pg.evaluate(YOU+".call(null).map(q=>!!q.attack)") if False else pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='you').map(q=>!!q.attack)")
          pg.wait_for_timeout(1500)
          o1=pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='you').map(q=>!!q.attack||!!q.target)")
          check(label+': squads attack right after the timer ends (no order given by hand)',not any(o0) and all(o1))
          pg.click('#bmode [data-mode=hold]');pg.wait_for_timeout(200)
          check(label+': All hold: the mode flips and every order is dropped',pg.evaluate(MODE)=='hold' and pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='you').every(q=>!q.attack&&!q.path)"))
          g=pg.evaluate("()=>document.querySelector('#bmode [data-mode=hold]').style.background");check(label+': the active button is highlighted',g!='' and g!=pg.evaluate("()=>document.querySelector('#bmode [data-mode=engage]').style.background"))
          p0=pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='you').map(q=>[q.x,q.y])");pg.wait_for_timeout(2500)
          p1=pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='you').map(q=>[q.x,q.y])")
          check(label+': held squads stay where they stand',all(abs(a[0]-c[0])+abs(a[1]-c[1])<.01 for a,c in zip(p0,p1)))
          pg.click('#bmode [data-mode=engage]');pg.wait_for_timeout(1400)
          check(label+': All engage sends them in again',pg.evaluate(MODE)=='engage' and pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='you').some(q=>q.attack||q.target)"))
          pg.screenshot(path=OUT+'/stance_fight_%s.png'%tag)
        else:
          pg.click('#bmode [data-mode=hold]');pg.evaluate("()=>{slice.battle.setup=.2}");pg.wait_for_timeout(300)
          p0=pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='you').map(q=>[q.x,q.y])");pg.wait_for_timeout(2000)
          p1=pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='you').map(q=>[q.x,q.y])")
          check(label+': hold chosen during setup is kept when the timer ends',pg.evaluate(MODE)=='hold' and all(abs(a[0]-c[0])+abs(a[1]-c[1])<.01 for a,c in zip(p0,p1)))
        check(label+': no page errors ('+run+')',not errs)
        pg.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
