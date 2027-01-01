# One Army screen: armies, training and commanders under three tabs; one main button per army (2026-12-23). Real taps on a phone, upright and sideways
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8849';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def near(l):   # the screen may draw itself again at that very moment: look once more
  for _ in range(4):
    try:return l.evaluate("e=>e.scrollIntoView({block:'center'})")
    except Exception as x:
      if 'attached' not in str(x) and 'detached' not in str(x):raise
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for vw,vh in [(390,844),(844,390)]:
      L=f'{vw}x{vh}: ';pg=b.new_context(viewport={'width':vw,'height':vh},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
      pg.goto('http://localhost:'+PORT+'/game/');pg.tap('#guest');pg.tap('#playNow');pg.wait_for_selector('#letter button');pg.locator('#letter button').tap();pg.wait_for_function('()=>window.slice&&window.KeepSafe&&window.ArmyScreen&&!document.querySelector("#hall")')
      E("()=>{window.__noSave=true;slice.K.court.next=1e9;slice.S.coolUntil=1e9;slice.K.story.rival=null;slice.K.story.untold=null}");w(300);main=lambda i=0:pg.locator('[data-main]').nth(i);n=lambda i=0:E("i=>Math.round(slice.myArmies()[i].count)",i)
      pg.tap('#cbtn');w(300);check(L+'the Army button opens it, three tabs under the thumb',E("()=>TownScreens.on")=='armies' and pg.locator('#tstabs button').count()==3 and E("()=>[...document.querySelectorAll('#tstabs button')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.bottom<=innerHeight+1})"))
      # one place to raise it says so; a barracks, a tavern, two villages and three commanders later there is more to do
      check(L+'one army: a captain can lead a second one at once','can lead a second army' in pg.inner_text('#arraise') and pg.locator('[data-do=half]').count()==1)
      E("""()=>{const c=slice.cityOf(slice.S.places[0]);for(const n of['Tavern','Barracks'])if(!slice.Economy.allBuildings(slice.K).some(t=>t.building===n)){const q=CityPlan.best(c,n);Object.assign(c.tiles[q.i],{building:n,level:2,remaining:0})}slice.Economy.touch(c);for(const r in slice.K.res)slice.K.res[r]=4000;
        slice.S.places.filter(p=>p.kind==='village').slice(0,2).forEach(p=>slice.Places.capture(p,'you'));for(const n of slice.Commanders.offers(slice.K)[0].names.slice(0,2))slice.kcmds.dispatch({type:'hire',name:n});
        const a=slice.myArmies()[0];slice.garrisonIn(a,slice.S.places[0]);a.whole={infantry:84,archers:66,cavalry:50};a.troops={infantry:50,archers:41,cavalry:30};a.count=121;slice.K.reserve={infantry:120,archers:80,cavalry:40};TownScreens.redraw()}""")
      check(L+'an army that lost men: filling up is the main button','Fill up' in main().inner_text() and '79' in main().inner_text());main().tap();w(200)
      check(L+'one tap brings the same mix back',E("()=>{const t=slice.myArmies()[0].troops;return [t.infantry,t.archers,t.cavalry].join()}")=='84,66,50' and E("()=>{const r=slice.K.reserve;return Math.round(r.infantry+r.archers+r.cavalry)}")==161)
      r=pg.locator('[data-do=raise]');near(r);check(L+'raising an army says how many go and who stays','161' in r.inner_text() and 'nobody stays' in r.inner_text());f0=pg.get_attribute('#arraise .face','aria-label');pg.locator('#arraise .face').tap();w(150);check(L+'a tap on the picture shows the next commander',pg.get_attribute('#arraise .face','aria-label')!=f0)
      pg.locator('[data-do=raise]').tap();w(300);check(L+'a new army stands in the castle',E("()=>slice.myArmies().length")==2 and n(1)==161 and E("()=>!!slice.commanderOf(slice.myArmies()[1])"))
      check(L+'nobody left to fill it: training is the main button, for this army','Train' in main(1).inner_text());near(main(1));main(1).tap();w(300);check(L+'and the training screen knows how many and for whom',E("()=>TownScreens.on")=='train' and E("()=>slice.K.trainTo===slice.myArmies()[1].id") and int(pg.input_value('#tsn input'))>1)
      # more: halt, split and hand over live behind the dots
      pg.locator('#tstabs [data-go=armies]').tap();w(250);d=pg.locator('[data-more]').nth(1);near(d);d.tap();w(200);t=pg.inner_text('.arx');check(L+'the dots hold the rarer orders',all(x in t for x in['Rename','Split in two','Give half to']))
      g=pg.locator('.arx button',has_text='Give half');E("()=>{const a=slice.myArmies()[0];a.troops.infantry-=40;a.count-=40}");near(g);g.tap();w(200);check(L+'men go from one army to the other',n(0)==200 and n(1)==121)
      # commanders
      pg.locator('#tstabs [data-go=leaders]').tap();w(250);check(L+'every commander has a picture',pg.locator('.arw [data-who]').count()==3 and pg.locator('.arw [data-who] svg,.arw [data-who] img').count()>=3 and 'Free' in pg.inner_text('.arw'))
      fr=pg.locator('.arw [data-who]',has=pg.locator('.free')).first;who=fr.get_attribute('data-who');fr.tap();w(200);check(L+'one tap tells what he does','Leads up to' in pg.inner_text('#tsbody'));le=pg.locator('[data-lead]').first;near(le);aid=le.get_attribute('data-lead');le.tap();w(250);check(L+'and he leads the army you choose',E("([w,a])=>slice.K.commanders.find(c=>c.id===w).army===a",[who,aid]) and E("()=>TownScreens.on")=='armies')
      # the squads page and back
      q=pg.locator('[data-squads]').first;near(q);q.tap();w(250);check(L+'squads are one tap away',pg.locator('#armysheet .asslot').count()==6);pg.locator('#asfoot button').first.tap();w(250);check(L+'and the way back leads here',E("()=>TownScreens.on")=='armies')
      E("()=>document.querySelector('#tsbody').scrollTo(0,0)");main().tap();w(400);check(L+'March out: selected on the map, everything closed',E("()=>{const a=slice.myArmies()[0];return !a.in&&slice.S.selected===a.id&&!TownScreens.on}"))
      # after a battle the mix is remembered by itself
      E("()=>{const a=slice.myArmies()[0];delete a.whole;const f=slice.S.armies.find(a=>a.owner!=='you'&&!a.lord);f.count=40;f.troops=null;f.x=a.x+1;f.y=a.y;slice.offerBattle(a,f);slice.endOffer(false)}");check(L+'a battle remembers what the army was',E("()=>{const w=slice.myArmies()[0].whole;return !!w&&w.infantry+w.archers+w.cavalry>0}"))
      E("()=>{TownScreens.open('armies')}");check(L+'nothing sticks out and every button fits a thumb',E("()=>document.querySelector('#tsbody').scrollWidth<=document.querySelector('#tsbody').clientWidth+1&&[...document.querySelectorAll('#townscreen button')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44})"))
      check(L+'nothing broke',not errs or print(errs[:3]));pg.context.close()
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
