# Armies and the keep in a real browser at three screen sizes. Soldiers stay where they are (the castle keep for Barracks
# soldiers, a held place's keep for its garrison) until you move them by hand at a keep: pick soldiers, add them to an army
# that is there, send them back, or form a new army with a free commander. The 👑 roster selects armies and shows them; it does not move troops.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/armies');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8794'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
def click(pg,name):pg.get_by_role('button',name=name).first.click();pg.wait_for_timeout(150)
def pickrow(pg,t,label):pg.locator('.pickrow[data-t=%s]'%t).get_by_role('button',name=label,exact=True).click();pg.wait_for_timeout(120)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8794/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
      check(label+': the top bar shows armies 1/1','⚑ 1/1' in pg.inner_text('#top'))
      # soldiers from the Barracks wait in the castle keep and never join on their own
      pg.evaluate("()=>{const a=slice.S.armies.find(z=>z.owner==='you');a.troops={infantry:60,archers:40,cavalry:20};a.count=120;slice.K.reserve.infantry=50;slice.K.reserve.archers=30;slice.K.reserve.cavalry=10}")
      pg.wait_for_timeout(1000)
      check(label+': soldiers in the keep do not join the army by themselves',pg.evaluate("()=>slice.S.armies.find(z=>z.owner==='you').count")==120)
      # open the castle, tap the Keep shortcut: the keep panel lists what is here and the army at the castle
      pg.evaluate("()=>(slice.enterPlace(slice.S.places[0]),slice.skipIntro())");pg.wait_for_timeout(300);click(pg,'🏰 Keep');pg.wait_for_timeout(200)
      t=pg.inner_text('#tilepanel');check(label+': the keep shows its soldiers and the army at the castle','In the keep: 50 Guards' in t and 'Aldric Vane · 120/200' in t)
      pg.screenshot(path=OUT+'/keep_castle_%s.png'%tag)
      check(label+': the Keep button opens the keep first',pg.inner_text('#tilepanel').strip().split('\n')[0].find('Keep of your castle')>=0 or 'Keep of your castle' in pg.inner_text('#tilepanel')[:60])
      sh=pg.evaluate("()=>{const p=document.getElementById('tilepanel');p.scrollTop=p.scrollHeight;return p.scrollTop}");pg.wait_for_timeout(1300)
      check(label+': the panel keeps its scroll position through the once-a-second refresh (%d)'%sh,sh==0 or abs(pg.evaluate("()=>document.getElementById('tilepanel').scrollTop")-sh)<2)
      # pick 20 guards and 10 archers with real taps, add them to the army
      pickrow(pg,'infantry','+10');pickrow(pg,'infantry','+10');pickrow(pg,'archers','+10')
      check(label+': picks add up',pg.evaluate("()=>JSON.stringify(slice.pickOf(slice.S.places[0]))")=='{"infantry":20,"archers":10,"cavalry":0}')
      click(pg,"Add picked to Aldric's army")
      st=pg.evaluate("()=>{const a=slice.S.armies.find(z=>z.owner==='you');return [a.count,a.troops.infantry,a.troops.archers,slice.K.reserve.infantry,slice.K.reserve.archers]}")
      check(label+': adding picked soldiers moves exactly those (%s)'%st,st==[150,80,50,30,20])
      # the army cannot go over its commander's size
      pickrow(pg,'infantry','All here');pickrow(pg,'archers','All here');click(pg,"Add picked to Aldric's army")
      check(label+': the army fills only to its commander size (200)',pg.evaluate("()=>slice.S.armies.find(z=>z.owner==='you').count")==200)
      # sending soldiers back
      pickrow(pg,'cavalry','Clear');pickrow(pg,'infantry','Clear');pickrow(pg,'archers','Clear');pickrow(pg,'cavalry','+10');click(pg,'Send picked back to the keep')
      check(label+': picked soldiers go back to the keep',pg.evaluate("()=>[slice.S.armies.find(z=>z.owner==='you').count,slice.K.reserve.cavalry]")==[190,20])
      # forming: a free commander, but the cap is 1 while you hold no other place
      pg.evaluate("()=>{const C=slice.Commanders;slice.K.commanders.push(C.make(C.POOL.find(p=>p[0]==='Brenna Ashford')))}");pg.evaluate("(i)=>slice.showTile(i)",pg.evaluate("()=>slice.cityOf(slice.S.places[0]).tiles.findIndex(t=>t.building==='Hall')"))
      t=pg.inner_text('#tilepanel');check(label+': forming is refused at the army cap with a reason','Armies 1/1: take another place' in t)
      pg.evaluate("()=>slice.leavePlace()")
      # take a village: its garrison becomes troops in its keep; form a second army there from them
      vid=pg.evaluate("()=>{const pl=slice.S.places.find(p=>p.owner==='neutral'&&p.kind==='village');slice.Places.capture(pl,'you');pl.garrison=36;slice.addCityFor&&0;return pl.id}")
      pg.wait_for_timeout(300)
      pg.evaluate("(id)=>(slice.enterPlace(slice.S.places.find(p=>p.id===id)),slice.skipIntro())",vid);pg.wait_for_timeout(300);click(pg,'🏰 Keep');pg.wait_for_timeout(200)
      t=pg.inner_text('#tilepanel');check(label+': the village keep shows its garrison as troops and no army there','In the keep: 19 Guards' in t and 'No army of yours is at' in t)
      check(label+': the cap is now 2','armies 1/2' in t)
      pickrow(pg,'infantry','All here')
      check(label+': the form button is disabled under 20 picked',pg.get_by_role('button',name='Form an army with Brenna Ashford (up to 200)').is_disabled())
      t=pg.inner_text('#tilepanel');check(label+': fewer than 20 picked is refused with a reason','Pick at least 20' in t)
      pickrow(pg,'archers','All here');pickrow(pg,'cavalry','All here');pg.screenshot(path=OUT+'/keep_village_%s.png'%tag)
      click(pg,'Form an army with Brenna Ashford (up to 200)')
      st=pg.evaluate("(id)=>{const pl=slice.S.places.find(p=>p.id===id),m=slice.myArmies(),n=m[m.length-1],c=slice.commanderOf(n);return {n:m.length,count:n.count,cm:c&&c.name,near:Math.hypot(n.x-pl.x,n.y-pl.y)<6.5,g:Math.round(pl.garrison),sel:slice.S.selected===n.id}}",vid)
      check(label+': forming takes the picked village troops into a new army beside the village (%s)'%st,st['n']==2 and st['count']==36 and st['cm']=='Brenna Ashford' and st['near'] and st['g']<=2 and st['sel'])  # the village starts regrowing at once
      t=pg.inner_text('#tilepanel');check(label+': the new army is listed at the village keep','Brenna Ashford · 36/200' in t)
      pg.screenshot(path=OUT+'/keep_village_army_%s.png'%tag)
      # the village regrows, and its new troops stay in the keep
      pg.evaluate("(id)=>{const pl=slice.S.places.find(p=>p.id===id);pl.garrison=10}",vid);pg.wait_for_timeout(400)
      check(label+': regrown garrison troops wait in the village keep',pg.evaluate("(id)=>Math.floor(Object.values(slice.poolOf(slice.S.places.find(p=>p.id===id))).reduce((a,b)=>a+b,0))",vid)>=9 and pg.evaluate("()=>slice.myArmies()[1].count")==36)
      pg.evaluate("()=>slice.leavePlace()")
      # the crown selects armies and shows them; it has no troop controls
      pg.click('#cbtn');pg.wait_for_timeout(300);t=pg.inner_text('#tilepanel')
      check(label+': the roster lists armies and their troops but has no pull buttons','Army: 36/200' in t and 'Add picked' not in t and 'Form an army' not in t)
      pg.get_by_role('button',name='Select · show on map').first.click();pg.wait_for_timeout(300)
      check(label+': Select on the roster selects that army and closes the roster',pg.evaluate("()=>!!slice.S.selected")and not pg.is_visible('#tilepanel'))
      pg.screenshot(path=OUT+'/map_%s.png'%tag)
      # sending everyone back disbands the army and frees its commander
      tr=pg.evaluate("(id)=>{const pl=slice.S.places.find(p=>p.id===id),a=slice.myArmies()[1];return slice.transfer(pl,a,{infantry:999,archers:999,cavalry:999},'out')}",vid)
      print('  disband result:',tr)
      check(label+': sending all back disbands the army and frees its commander',pg.evaluate("()=>slice.myArmies().length===1&&slice.K.commanders.find(c=>c.name==='Brenna Ashford').army===null"))
      check(label+': no page errors',not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
