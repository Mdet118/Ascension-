# City tabs in a real browser at three screen sizes: a bottom bar inside a town you hold (Build, Citizens, Army, Economy, Kingdom),
# one panel above it, badges, tax buttons that change the economy, queue after building, tile taps, leaving, and the layout rules
# (tap targets 44 px or more, panel and info line sit above the bar, no sideways overflow).
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/city-tabs');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8798'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else 0)
      pg.goto('http://localhost:8798/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      check(label+': no tab bar on the map',pg.evaluate("()=>{const b=document.getElementById('citytabs');return !b||getComputedStyle(b).display==='none'}"))
      pg.evaluate("()=>(slice.enterPlace(slice.S.places[0]),slice.skipIntro())");pg.wait_for_timeout(500)
      bar=pg.locator('#citytabs');check(label+': the tab bar shows in your castle',bar.is_visible())
      names=pg.evaluate("()=>[...document.querySelectorAll('#citytabs button')].map(b=>b.getAttribute('aria-label'))")
      check(label+': five tabs in order %s'%names,names==['Build','Citizens','Army','Economy','Kingdom'])
      sz=pg.evaluate("()=>[...document.querySelectorAll('#citytabs button')].map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})")
      check(label+': every tab is a 44 px target or bigger %s'%sz,all(w>=44 and h>=44 for w,h in sz))
      bt=pg.evaluate("()=>document.getElementById('citytabs').getBoundingClientRect().top")
      check(label+': the info line sits above the bar',pg.evaluate("()=>document.getElementById('info').getBoundingClientRect().bottom")<=bt+1)
      def tab(n):pg.locator('#citytabs button[aria-label=%s]'%n).click();pg.wait_for_timeout(250)
      # build
      tab('Build');t=pg.inner_text('#tabpanel');check(label+': Build lists builders and what can be built','builders' in t and 'Farm' in t and 'Nothing is being built' in t)
      check(label+': the panel sits above the bar',pg.evaluate("()=>document.getElementById('tilepanel').getBoundingClientRect().bottom")<=bt+1)
      check(label+': the active tab is marked',pg.evaluate("()=>document.querySelector('#citytabs button[aria-label=Build]').getAttribute('aria-selected')")=='true')
      pg.screenshot(path=OUT+'/build_%s.png'%tag)
      pg.evaluate("()=>{const c=slice.cityOf(slice.S.places[0]);const i=c.tiles.findIndex(t=>!t.building&&t.terrain==='grass');slice.K.res.wood=500;slice.K.res.stone=500;slice.kcmds.dispatch({type:'build',city:c.id,tile:i,name:'Quarry'})}");pg.wait_for_timeout(1300)
      t=pg.inner_text('#tabpanel');check(label+': a new site appears in the queue and the panel refreshes itself','Under construction' in t and 'Quarry' in t)
      # citizens + tax
      tab('Citizens');t=pg.inner_text('#tabpanel');check(label+': Citizens shows homes, mood and tax','homes' in t and 'Mood' in t and 'Tax 30%' in t)
      g0=pg.evaluate("()=>slice.Economy.rates(slice.K).gold");pg.get_by_role('button',name='+ 5%').click();pg.wait_for_timeout(300)
      tx=pg.evaluate("()=>[slice.K.tax,slice.Economy.rates(slice.K).gold,slice.Economy.morale(slice.K)]")
      check(label+': +5%% tax changes the economy (%s)'%tx,abs(tx[0]-.35)<1e-9 and 'Tax 35%' in pg.inner_text('#tabpanel'))
      for _ in range(13):pg.get_by_role('button',name='+ 5%').click()
      pg.wait_for_timeout(300);check(label+': tax stops at 100% and the button disables',pg.evaluate("()=>slice.K.tax")==1 and pg.get_by_role('button',name='+ 5%').is_disabled())
      check(label+': heavy tax gets advice about mood or tax',any(w in pg.inner_text('#tabpanel') for w in ('tax','Lower')))
      pg.screenshot(path=OUT+'/citizens_%s.png'%tag)
      for _ in range(20):pg.get_by_role('button',name='− 5%').click()
      pg.wait_for_timeout(200);check(label+': tax stops at 0%',pg.evaluate("()=>slice.K.tax")==0 and pg.get_by_role('button',name='− 5%').is_disabled())
      pg.evaluate("()=>slice.kcmds.dispatch({type:'setTax',value:.3})")
      # army
      tab('Army');t=pg.inner_text('#tabpanel');check(label+': Army shows soldiers, the keep and upkeep','soldiers' in t and 'Upkeep' in t)
      pg.get_by_role('button',name='Open the keep').click();pg.wait_for_timeout(300)
      check(label+': Open the keep shows the keep panel and clears the tab highlight','In the keep' in pg.inner_text('#tilepanel') and pg.evaluate("()=>document.querySelectorAll('#citytabs [aria-selected=true]').length")==0)
      # economy
      tab('Economy');t=pg.inner_text('#tabpanel');check(label+': Economy lists the five resources with storage',all(r in t for r in ('food','wood','stone','iron','gold')) and '/h' in t)
      pg.screenshot(path=OUT+'/economy_%s.png'%tag)
      # badges: starve the army
      pg.evaluate("()=>{slice.K.res.food=0;slice.K.reserve.infantry=9000}");pg.wait_for_timeout(1300)
      bd=pg.evaluate("()=>[...document.querySelectorAll('#citytabs .ctbadge')].map(b=>b.style.display!=='none'?b.textContent:'')")
      check(label+': a starving economy raises warning badges on Economy and Army %s'%bd,bd[3]=='!' and bd[2]=='!')
      pg.evaluate("()=>{slice.K.res.food=600;slice.K.reserve.infantry=0}")
      # kingdom
      tab('Kingdom');t=pg.inner_text('#tabpanel');check(label+': Kingdom shows places, armies and commanders','places held' in t and 'armies 1/1' in t and 'commanders' in t)
      pg.screenshot(path=OUT+'/kingdom_%s.png'%tag)
      pg.get_by_role('button',name='Manage armies').click();pg.wait_for_timeout(250);check(label+': Kingdom opens the armies list','Your armies' in pg.inner_text('#tilepanel'))
      # tapping the active tab again closes the panel
      tab('Economy');tab('Economy');check(label+': tapping the open tab closes it',pg.evaluate("()=>document.getElementById('tilepanel').style.display")=='none')
      # a tile tap replaces the tab panel
      tab('Build');pg.evaluate("()=>{const c=slice.cityOf(slice.S.places[0]);slice.showTile(c.tiles.findIndex(t=>t.building==='House'))}");pg.wait_for_timeout(200)
      check(label+': tapping a building opens its panel and the tab highlight clears',pg.evaluate("()=>!document.querySelector('#tabpanel')&&document.querySelectorAll('#citytabs [aria-selected=true]').length===0"))
      ov=pg.evaluate("()=>[document.documentElement.scrollWidth-innerWidth,document.getElementById('tilepanel').scrollWidth-document.getElementById('tilepanel').clientWidth]");check(label+': no sideways overflow %s'%ov,ov[0]<=1 and ov[1]<=1)
      # leave
      tab('Kingdom');pg.get_by_role('button',name='Leave to the map').click();pg.wait_for_timeout(400)
      check(label+': leaving hides the bar and gives the info line its place back',pg.evaluate("()=>getComputedStyle(document.getElementById('citytabs')).display==='none'&&document.getElementById('info').style.bottom===''&&!slice.inside"))
      # a place you do not hold has no bar
      pg.evaluate("()=>{const pl=slice.S.places.find(p=>p.owner==='neutral'&&p.kind==='village');slice.enterPlace(pl);slice.skipIntro()}");pg.wait_for_timeout(400)
      check(label+': no tab bar in a place you do not hold',pg.evaluate("()=>getComputedStyle(document.getElementById('citytabs')).display==='none'"))
      check(label+': no page errors %s'%errs[:2],not errs);pg.close()
    br.close()
finally:srv.terminate()
print('FAILS',len(fails));sys.exit(1 if fails else 0)
