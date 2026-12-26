# (the town panel is drawn again every second, so its buttons are pressed directly; the full screens get real taps)
# Train, hire and research on their own screens (2026-12-23): real taps on a phone, upright and sideways
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8846';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for vw,vh in [(390,844),(844,390)]:
      L=f'{vw}x{vh}: ';pg=b.new_context(viewport={'width':vw,'height':vh},has_touch=True,is_mobile=True,device_scale_factor=2 if OUT else 1).new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
      shot=lambda n:pg.screenshot(path=f'{OUT}/{n}_{vw}.png') if OUT else None
      pg.goto('http://localhost:'+PORT+'/game/')
      for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q);w(200)
      pg.wait_for_function('()=>window.slice&&window.TownScreens&&!document.querySelector("#hall")')
      for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(500)
      E("()=>{window.__noSave=true;slice.K.court.next=1e9;slice.S.coolUntil=1e9;slice.enterPlace(slice.S.places[0]);slice.skipIntro();slice.ctSync()}");w(1200)
      job=lambda n:pg.locator(f'[data-do={n}]')
      # one tap from the bottom bar, then the soldiers
      pg.locator('#citytabs [data-tab=army]').tap();w(300);shot('army');pg.locator('#tstabs [data-go=train]').tap();w(400);shot('train')
      check(L+'the Army tab leads to the training screen',E("()=>TownScreens.on")=='train' and pg.locator('.tsu button').count()==3)
      pg.locator('.tsu [data-t=archers]').tap();w(200);t=pg.inner_text('#townscreen');check(L+'a card tells what an archer is good for','Good against guards' in t and 'Weak to cavalry' in t)
      r0=E("()=>({...slice.K.res})");n=E("()=>+document.querySelector('#tsn input').value");job('train').tap();w(300)
      c=E("n=>slice.Economy.trainCost('archers',n)",n);r1=E("()=>({...slice.K.res})");check(L+f'the green button trains {n} archers for the price shown',E("()=>slice.Economy.queued(slice.K)")==n and all(abs(r0[k]-r1[k]-v)<3 for k,v in c.items()))
      check(L+'the queue is on the screen','Training now' in pg.inner_text('#tsq'))
      E("()=>{for(const r in slice.K.res)slice.K.res[r]=0}");w(1300);check(L+'without the means the button says what is missing',job('train').is_disabled() and 'You need' in job('train').inner_text())
      E("()=>{for(const r in slice.K.res)slice.K.res[r]=4000;slice.K.training=[]}");w(1300);pg.locator('.tsm').tap();mx=E("()=>+document.querySelector('#tsn input').value");check(L+'Max fills the free places',mx==E("()=>slice.Economy.queueCap(slice.K)"))
      check(L+'a full army is told where new men go','Your army is full' in pg.inner_text('#townscreen'))
      # promised soldiers walk over by themselves, and only when asked
      E("()=>{const a=slice.myArmies()[0];a.troops=slice.troopsOf?slice.troopsOf(a):a.troops;a.troops.archers-=20;a.count-=20;slice.K.reserve={infantry:0,archers:0,cavalry:0}}");w(1300);check(L+'with room in the army the box appears',pg.locator('.tsj input').is_checked())
      pg.locator('.tsu [data-t=archers]').tap();E("()=>{const r=document.querySelector('#tsn input');r.value=5;r.oninput()}");job('train').tap();n0=E("()=>slice.myArmies()[0].count");E("()=>{slice.K.training[0].per=.1}");pg.wait_for_function("n=>slice.myArmies()[0].count===n+5",arg=n0);check(L+'five trained men joined the army',E("()=>slice.K.reserve.archers")==0)
      pg.locator('.tsj').tap();w(100);E("()=>{const r=document.querySelector('#tsn input');r.value=3;r.oninput()}");job('train').tap();E("()=>{slice.K.training[0].per=.1}");pg.wait_for_function("()=>slice.K.reserve.archers===3");w(1500);check(L+'without the tick they wait in the keep',E("()=>slice.myArmies()[0].count")==n0+5)
      check(L+'every button is big enough',E("()=>[...document.querySelectorAll('#townscreen button')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44})"))
      pg.locator('.tsx').tap();w(300);check(L+'closing goes back to the town',not E("()=>TownScreens.on") and pg.locator('#citytabs').is_visible())
      # no tavern: the way is shown
      pg.locator('#citytabs [data-tab=army]').tap();w(300);pg.locator('#tstabs [data-go=leaders]').tap();w(200);pg.locator('.arw [data-go=hire]').tap();w(300);shot('notavern');check(L+'without a Tavern it offers to build one','Build a Tavern' in pg.inner_text('#townscreen'));pg.locator('.tsx').tap()
      E("()=>{const c=slice.cityOf(slice.S.places[0]);for(const n of['Tavern','Academy']){const q=CityPlan.best(c,n);Object.assign(c.tiles[q.i],{building:n,level:2,remaining:0})}slice.Economy.touch(c);slice.K.res.gold=300;TownScreens.open('hire')}");w(500);shot('hire')
      a=pg.inner_text('#tsface h2');pg.locator('.tsa.r').tap();w(200);check(L+'one face at a time, and the next with a tap',pg.inner_text('#tsface h2')!=a and pg.locator('#tsface svg, #tsface img').count()>0)
      check(L+'too poor: the button says how much is missing',job('hire').is_disabled() and 'more gold' in job('hire').inner_text())
      E("()=>{slice.K.res.gold=9000}");w(1300);nm=pg.inner_text('#tsface h2');job('hire').tap();w(300);shot('welcome');check(L+'the new commander is yours and says hello',E("n=>slice.K.commanders.some(c=>c.name===n)",nm) and '\u201c' in pg.inner_text('#townscreen'))
      pg.locator('#tsfoot .tsgo.alt').first.tap();w(300);check(L+'he leads your army with one tap',E("()=>slice.commanderOf(slice.myArmies()[0]).name")==nm)
      # research
      check(L+'and you see him on the army',E("()=>TownScreens.on")=='armies' and nm in pg.inner_text('#townscreen'));pg.locator('.tsx').tap();w(200)
      pg.locator('#citytabs [data-tab=kingdom]').tap();w(300);shot('kingdom');E("()=>document.querySelector('#tabpanel .mainjob').click()");w(300);shot('research')
      n=0
      for g in ['Economy','Military','Defense','Governance']:pg.locator(f'.tst [data-g={g}]').tap();w(120);n+=pg.locator('.tsr').count()
      check(L+'sixteen subjects in four groups',n==16)
      pg.locator('.tst [data-g=Defense]').tap();pg.locator('[data-tech=Archery]').tap();w(150);t=pg.inner_text('#tsbody');check(L+'it says what the next level gives','Archers hit 4% harder' in t);E("()=>{slice.K.tech.Archery=2}");w(100);pg.locator('[data-tech=Archery]').tap();t=pg.inner_text('#tsbody');check(L+'now and next stand side by side','hit 8% harder' in t and 'hit 12% harder' in t)
      job('research').tap();w(300);check(L+'research starts',E("()=>slice.K.researching[0].tech")=='Archery' and 'ready in' in pg.inner_text('#tsbody'));pg.locator('.tsx').tap();w(200)
      # buildings: the job first, moving and removing behind the dots
      for n,j in [('Barracks','train'),('Tavern','hire'),('Academy','research')]:
        E("n=>{const c=slice.cityOf(slice.S.places[0]);slice.showTile(c.tiles.findIndex(t=>t.building===n))}",n);w(200);shot('tile_'+n);t=pg.inner_text('#tilepanel');check(L+n+': its job is the first button and Remove is out of the way',pg.locator('#tilepanel button').nth(1).get_attribute('data-job')==j and 'Remove' not in t)
      E("()=>document.querySelector('#tilemore').click()");w(200);check(L+'the dots show Move and Remove','Remove' in pg.inner_text('#tilepanel') and 'Move' in pg.inner_text('#tilepanel'))
      E("()=>document.querySelector('#tilepanel .mainjob').click()");w(200);check(L+'the button opens the screen',E("()=>TownScreens.on")=='research');check(L+'nothing sticks out sideways',E("()=>document.querySelector('#tsbody').scrollWidth<=document.querySelector('#tsbody').clientWidth+1"))
      check(L+'nothing broke',not errs or print(errs[:3]));pg.context.close()
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
