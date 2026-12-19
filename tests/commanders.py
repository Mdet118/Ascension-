# Commanders roster in a real browser at desktop, phone landscape and phone portrait: the crown button, cards, swapping the leader, uniques in battle.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('SHOTS','/tmp')
srv=subprocess.Popen([sys.executable,'-m','http.server','8791'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_')
      pg=b.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8791/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
      bx=pg.locator('#cbtn').bounding_box()
      check(label+': the crown button is on screen and at least 40px tall',bx and bx['x']+bx['width']<=vw and bx['height']>=40)
      pg.click('#cbtn');pg.wait_for_timeout(300);t=pg.inner_text('#tilepanel')
      check(label+': the roster shows the starting commander, level, xp and army size','Aldric Vane' in t and 'level 1' in t and '/100 xp' in t and 'Leads up to 200' in t and 'leads your army' in t)
      check(label+': without a Tavern the roster says how to hire','Build a Tavern' in t)
      pg.screenshot(path=OUT+'/roster_%s.png'%tag)
      pg.evaluate("()=>{const C=slice.Commanders,k=slice.K;const a=C.make(C.POOL.find(p=>p[0]==='Khaldun Swiftblade'));a.level=12;a.xp=500;k.commanders.push(a);k.commanders.push(C.make(C.POOL.find(p=>p[0]==='Isolde of the Pass')))}")
      pg.wait_for_timeout(1300);t=pg.inner_text('#tilepanel')
      check(label+': the roster refreshes and lists hired commanders with their unique','Khaldun Swiftblade' in t and 'charge twice' in t and 'Archers on walls shoot farther' in t and 'coming with sieges' not in t)
      pg.get_by_text('Lead your army').first.click();pg.wait_for_timeout(300)
      lead=pg.evaluate("()=>slice.commanderOf(slice.S.armies.find(z=>z.owner==='you')).name")
      check(label+': Lead your army swaps the leader ('+lead+')',lead=='Khaldun Swiftblade')
      pg.screenshot(path=OUT+'/roster2_%s.png'%tag)
      check(label+': Khaldun\'s cavalry get two charges in battle',pg.evaluate("()=>{const s=slice,[m,f]=s.S.armies;f.x=m.x+1.5;f.y=m.y;s.offerBattle(m,f);s.endOffer(true);const q=s.battle.squads.find(q=>q.side==='you'&&q.type==='cavalry');return !!q&&q.charges===2}"))
      pg.evaluate("()=>{const b=slice.battle;for(const q of b.squads)if(q.side==='foe')q.dead=true;b.over={winner:'you'};slice.finishBattle()}");pg.wait_for_timeout(300)
      pg.click('#cbtn');pg.wait_for_timeout(200);pg.click('#cbtn');pg.wait_for_timeout(300)
      check(label+': the crown toggles the roster closed and open',pg.is_visible('#tilepanel'))
      check(label+': no page errors',not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
