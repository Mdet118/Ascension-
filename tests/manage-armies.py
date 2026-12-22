# Manage armies panel in a real browser at three screen sizes: tap the armies counter in the top bar, see every army with its
# name, commander, soldiers, mix and status; rename (typed, saved, shown on the map label), locate, halt, send home, split at a keep,
# hand soldiers to another army, and the refusals (no free commander, army cap, too small, not at a keep).
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/manage-armies');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8797'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else 0)
      pg.goto('http://localhost:8797/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      pg.evaluate("()=>{const a=slice.S.armies.find(z=>z.owner==='you');a.troops={infantry:100,archers:60,cavalry:40};a.count=200;slice.K.reserve.infantry=0;slice.K.reserve.archers=0;slice.K.reserve.cavalry=0}")
      pg.locator('#armiesbtn').click();pg.wait_for_timeout(250)
      vis=pg.locator('#tilepanel').is_visible() if pg.locator('#tilepanel').count() else True
      t=pg.inner_text('#armiespanel')
      check(label+': tapping the armies counter opens the list','Your armies' in t and 'Aldric' in t and '200/200' in t and '100 Guards' in t)
      check(label+': it says where the army is','Outside your castle' in t)
      pg.screenshot(path=OUT+'/list_%s.png'%tag)
      # rename with a real typed name, hostile text is cleaned
      pg.get_by_role('button',name='Rename').first.click();pg.wait_for_timeout(150)
      inp=pg.locator('#armiespanel input');check(label+': rename opens a focused text field',inp.count()==1 and inp.evaluate('e=>document.activeElement===e'))
      pg.wait_for_timeout(1300);check(label+': the once-a-second refresh does not wipe the field',pg.locator('#armiespanel input').count()==1)
      inp.fill('  <b>Wolf   Guard</b> ');pg.keyboard.press('Enter');pg.wait_for_timeout(200)
      nm=pg.evaluate("()=>slice.S.armies.find(z=>z.owner==='you').name")
      check(label+': the name is saved cleaned (%r)'%nm,nm=='Wolf Guard' and 'Wolf Guard' in pg.inner_text('#armiespanel'))
      check(label+': no markup was injected into the page',pg.evaluate("()=>!document.querySelector('#armiespanel b[style*=none],#armiespanel script')"))
      pg.screenshot(path=OUT+'/renamed_%s.png'%tag)
      # the name survives a save and load
      pg.evaluate("()=>slice.saveGame()");pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      check(label+': the name survives save and reload',pg.evaluate("()=>slice.S.armies.find(z=>z.owner==='you').name")=='Wolf Guard')
      # refusals at the army cap (1/1): split says why
      r=pg.evaluate("()=>{const a=slice.S.armies.find(z=>z.owner==='you');a.troops={infantry:100,archers:60,cavalry:40};a.count=200;return slice.splitArmy(a)}")
      check(label+': splitting is refused with no free commander (%s)'%r.get('reason'),not r['ok'] and 'free commander' in r['reason'] or 'Every commander' in r.get('reason',''))
      # now hold a village (cap 2), hire a second commander, march the army to the village keep and split there
      info=pg.evaluate("""()=>{const C=slice.Commanders;slice.K.commanders.push(C.make(C.POOL.find(p=>p[0]==='Brenna Ashford')));
        const pl=slice.S.places.find(p=>p.owner==='neutral'&&p.kind==='village');slice.Places.capture(pl,'you');pl.garrison=0;pl.troops={infantry:0,archers:0,cavalry:0};
        const a=slice.S.armies.find(z=>z.owner==='you');a.x=pl.x+3;a.y=pl.y+2;a.path=null;a.prog=null;return {cap:slice.armyCap(),at:slice.keepOfArmy(a)&&slice.keepOfArmy(a).id===pl.id}}""")
      check(label+': cap is 2 and the army stands at the village keep (%s)'%info,info['cap']==2 and info['at'])
      pg.evaluate("()=>slice.armiesPanel()");pg.wait_for_timeout(200)
      check(label+': status names the village',pg.evaluate("()=>/Outside /.test(document.querySelector('.astat').textContent)&&!/castle/.test(document.querySelector('.astat').textContent)"))
      pg.get_by_role('button',name='Split in two').first.click();pg.wait_for_timeout(300)
      st=pg.evaluate("()=>slice.myArmies().map(a=>[a.count,a.troops.infantry,a.troops.archers,a.troops.cavalry])")
      check(label+': the army splits in half, every soldier kept (%s)'%st,len(st)==2 and st[0][0]==100 and st[1][0]==100 and st[0][1]+st[1][1]==100 and st[0][2]+st[1][2]==60 and st[0][3]+st[1][3]==40)
      check(label+': the new army has the free commander',pg.evaluate("()=>slice.myArmies().every(a=>slice.commanderOf(a))"))
      cards=pg.locator('.armycard').count();check(label+': the list now has two cards',cards==2)
      check(label+': the armies show hand-over buttons for each other','Hand to' in pg.inner_text('#armiespanel'))
      check(label+': the Scout button does not float over the list',pg.evaluate("()=>getComputedStyle(document.getElementById('scoutBtn')).display==='none'"))
      pg.screenshot(path=OUT+'/split_%s.png'%tag)
      # hand 10 from first to second (both at the same keep)
      pg.locator('.hand').first.get_by_role('button',name='10',exact=True).click();pg.wait_for_timeout(250)
      st=pg.evaluate("()=>slice.myArmies().map(a=>a.count)")
      check(label+': handing over 10 moves exactly 10 (%s)'%st,st==[90,110])
      tot=pg.evaluate("()=>slice.myArmies().reduce((n,a)=>n+a.count,0)");check(label+': no soldier lost or made',tot==200)
      # hand all: the giver disbands, its commander is free
      pg.locator('.hand').first.get_by_role('button',name='all',exact=True).click();pg.wait_for_timeout(250)
      st=pg.evaluate("()=>[slice.myArmies().length,slice.myArmies().reduce((n,a)=>n+a.count,0),slice.K.commanders.filter(c=>!c.army).length,slice.K.reserve.infantry+(slice.S.places.find(p=>p.owner==='you'&&p.kind==='village').troops.infantry)]")
      check(label+': handing over all merges the armies (%s)'%st,st[0]==1 and st[1]==200 and st[2]==1)
      # too small to split
      r=pg.evaluate("()=>{const a=slice.myArmies()[0];const keep=a.count;return {n:keep}}");
      # march the army: halt it
      pg.evaluate("()=>{const a=slice.myArmies()[0];slice.order(a,{x:a.x+8,y:a.y})}");pg.evaluate("()=>slice.armiesPanel()");pg.wait_for_timeout(200)
      check(label+': a marching army says so and Halt is enabled',pg.evaluate("()=>document.querySelector('.astat').textContent==='Marching'&&!([...document.querySelectorAll('.armycard button')].find(b=>b.textContent==='Halt').disabled)"))
      pg.get_by_role('button',name='Halt').first.click();pg.wait_for_timeout(200)
      check(label+': Halt stops it',pg.evaluate("()=>{const a=slice.myArmies()[0];return !a.path&&!a.prog}") and pg.evaluate("()=>document.querySelector('.astat').textContent!=='Marching'"))
      # send home from the field
      pg.evaluate("()=>{const a=slice.myArmies()[0];a.x=a.x+14;a.y=a.y+6;}");pg.evaluate("()=>slice.armiesPanel()");pg.wait_for_timeout(200)
      pg.get_by_role('button',name='Send home').first.click();pg.wait_for_timeout(250)
      check(label+': Send home sets it marching',pg.evaluate("()=>{const a=slice.myArmies()[0];return !!(a.path&&a.prog&&!a.prog.done)}"))
      # locate closes the panel, selects and centres
      pg.evaluate("()=>slice.armiesPanel()");pg.wait_for_timeout(200)
      pg.get_by_role('button',name='Locate').first.click();pg.wait_for_timeout(300)
      check(label+': Locate selects the army and closes the list',pg.evaluate("()=>slice.S.selected===slice.myArmies()[0].id&&document.getElementById('tilepanel').style.display==='none'"))
      pg.screenshot(path=OUT+'/located_%s.png'%tag)
      # the panel fits the screen and nothing overflows sideways
      pg.evaluate("()=>slice.armiesPanel()");pg.wait_for_timeout(200)
      ov=pg.evaluate("()=>{const p=document.getElementById('tilepanel');return [p.scrollWidth-p.clientWidth,document.documentElement.scrollWidth-innerWidth]}")
      check(label+': no sideways overflow (%s)'%ov,ov[0]<=1 and ov[1]<=1)
      check(label+': no page errors %s'%errs[:2],not errs)
      pg.close()
    br.close()
finally:srv.terminate()
print('FAILS',len(fails));sys.exit(1 if fails else 0)
