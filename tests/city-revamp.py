# The town after the 2026-12-21 revamp, the reports list and the quest lines, on phones and landscape through the real title screen:
# the lesson strip, picture cards, placing on a gold spot, harvest signs, moving, removing, family posts, reports with a badge, and a reload.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8799';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
    for vw,vh in [(390,844),(844,390),(360,640)]:
      L='%dx%d: '%(vw,vh);cx=b.new_context(viewport={'width':vw,'height':vh},has_touch=True);pg=cx.new_page();errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
      shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'town_%d_%s.png'%(vw,n)))
      box=lambda q:pg.locator(q).bounding_box()
      pg.add_init_script("localStorage.setItem('ascension-town','flat')");pg.goto('http://localhost:'+PORT+'/game/')
      for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
      pg.wait_for_function('()=>window.slice&&window.QuestUI&&!document.querySelector("#hall")',timeout=60000)
      for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
      pg.wait_for_timeout(2500);check(L+'before the first conquest only the goal is on the map',E("()=>document.getElementById('quest').style.display==='none'&&document.getElementById('goal').style.display==='block'&&!document.getElementById('goal').classList.contains('slim')"));E("()=>{QuestLines.state(slice.K).follow='learn'}");pg.wait_for_function("()=>/Visit your home/.test((document.querySelector('#quest')||{}).innerText||'')",timeout=30000);check(L+'a lesson you follow is on the map, and the goal keeps to one line',E("()=>document.getElementById('goal').classList.contains('slim')&&document.getElementById('goal').offsetHeight<56"));check(L+'the first lesson is on the map','Visit your home' in pg.inner_text('#quest'));shot('map')
      g,q,m=box('#goal'),box('#quest'),E("()=>{const r=slice.miniBox.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]}");hit=lambda a,l,r,t,bt:a['x']<r and a['x']+a['width']>l and a['y']<bt and a['y']+a['height']>t
      check(L+'goal, lesson and small map do not overlap',q['y']>=g['y']+g['height']-1 and not hit(q,*m))
      over=E("()=>{const t=document.getElementById('top');return [t.scrollWidth-t.clientWidth,Math.max(...[...document.querySelectorAll('#topbtns button')].map(b=>b.getBoundingClientRect().right))]}");check(L+'the top buttons fit %s'%over,over[1]<=vw)
      pg.click('#quest');pg.wait_for_timeout(300);check(L+'the lesson takes you home',E("()=>!!slice.inside"));pg.wait_for_function("()=>slice.K.quests&&slice.K.quests.at.learn===1",timeout=8000)
      r=E("()=>{const r=slice.Economy.rates(slice.K);return [r.wood,r.stone,slice.K.pop,slice.Economy.housing(slice.K)+10]}");check(L+'a new town already earns wood and stone, and has room %s'%r,r[0]>0 and r[1]>0 and r[2]<r[3])
      pg.wait_for_function("()=>document.getElementById('qhand').style.display==='block'",timeout=15000);check(L+'a gold hand points at the first sign',True);E("()=>slice.collectAll()");pg.wait_for_function("()=>slice.K.quests.at.learn===2",timeout=9000);check(L+'the first harvest is the first lesson',True)
      pg.click('#citytabs button[aria-label=Build]');pg.wait_for_timeout(300);pg.click('#btabs [data-tab=work]');pg.click('[data-card=Farm]');t=pg.inner_text('#binfo');check(L+'the shop says what a Farm gives, its price and time','an hour' in t and '15' in t and 'ready in' in t);shot('build')
      check(L+'the screen does not run over the side',E("()=>document.getElementById('binfo').scrollWidth<=innerWidth"))
      pg.click('#btabs [data-tab=civic]');check(L+'People holds the House card',pg.locator('[data-card=House]').count()==1);pg.click('#btabs [data-tab=work]')
      pg.click('[data-card=Lumbermill]');pg.click('[data-do=build]');pg.wait_for_timeout(1800);check(L+'placing shows gold spots',E("()=>Builder.marks().some(s=>s.bonus>0)"));shot('place')
      # tap a gold spot that is clear of the panel and the buttons
      xy=E("""()=>{const s=slice,B=s.insideBox(),k=devicePixelRatio;for(const q of Builder.marks().filter(q=>q.bonus>0)){const t=s.spotAt(q.i,B),x=t[0]/k,y=t[1]/k;if(document.elementFromPoint(x,y)===document.getElementById('c'))return [x,y,q.i]}}""");check(L+'a gold spot can be tapped',bool(xy))
      if xy:pg.touchscreen.tap(xy[0],xy[1]);pg.wait_for_timeout(300);check(L+'the mill goes to the spot',E("()=>Builder.ghost.i")==xy[2]);pg.click('[data-do=drop]');pg.wait_for_timeout(200);check(L+'and is built there with its bonus',E("i=>{const t=slice.cityOf(slice.S.places[0]).tiles[i];return t.building==='Lumbermill'&&t.bonus>0&&t.remaining>0}",xy[2]))
      E("()=>Builder.mode&&Builder.close()")
      E("()=>slice.Economy.tick(slice.K,40)");pg.wait_for_function("()=>slice.K.quests.at.learn>=2",timeout=9000);check(L+'the lesson moves on when it is really built',True)
      # harvest
      E("()=>{for(const c of slice.K.cities)for(const t of c.tiles)if(slice.Economy.BUILDINGS[t.building]?.makes)t.basket=600}");pg.wait_for_selector('#gather',state='visible',timeout=6000);shot('harvest');w=E("()=>slice.K.res.wood+slice.K.res.food");pg.click('#gather');pg.wait_for_timeout(200);check(L+'collecting fills the stores',E("()=>slice.K.res.wood+slice.K.res.food")>w+50)
      # move and remove by hand
      i=E("()=>slice.cityOf(slice.S.places[0]).tiles.findIndex(t=>t.building==='Farm')");E("i=>slice.showTile(i)",i);pg.click('#tilemore');pg.get_by_role('button',name='Move (free)').click();pg.locator('#binfo .alt').click();pg.click('[data-do=drop]');pg.wait_for_timeout(200)
      j=E("()=>slice.cityOf(slice.S.places[0]).tiles.findIndex(t=>t.building==='Farm')");check(L+'the farm moved',j!=i);E("i=>slice.showTile(i)",j);pg.wait_for_timeout(200);t=pg.inner_text('#tilepanel');check(L+'the panel says what it gives now and next','an hour' in t and 'tier 2' in t);shot('panel')
      pg.click('#tilemore');pg.get_by_role('button',name='Remove',exact=True).click();pg.get_by_role('button',name='Tap again').click();check(L+'two taps remove it',E("()=>!slice.cityOf(slice.S.places[0]).tiles.some(t=>t.building==='Farm')"))
      E("()=>slice.familyPanel()");n=E("()=>slice.kinsfolk().length");pg.locator('#familypanel button',has_text='faster building').nth(1).click();check(L+'a relative (of %d) takes the post'%n,n>0 and E("()=>slice.K.posts.steward.v")>0);shot('family')
      # reports
      E("()=>slice.note({kind:'battle',icon:'\u2694',title:'Victory at Test',text:'You: 10 fought',place:{x:30,y:30}})");pg.wait_for_timeout(1100);check(L+'the badge counts unread reports',int(pg.inner_text('#pbtn i'))>0);pg.click('#pbtn');pg.wait_for_timeout(200);shot('reports')
      t=pg.inner_text('#reportspanel');check(L+'letters and battles are listed','A letter from' in t and 'Victory at Test' in t);pg.click('#reportspanel [data-kind=battle]');check(L+'the Battles filter works','A letter from' not in pg.inner_text('#reportspanel'));pg.get_by_role('button',name='Show').first.click();check(L+'Show goes to the place on the map',E("()=>!slice.inside&&slice.toScreen(30,30)[0]>0"))
      pg.click('#qbtn');t=pg.inner_text('#questpanel');check(L+'every quest line is listed',all(x in t for x in ['Main story','Learn to rule','Master builder','Warlord','Pathfinder','Silver tongue']));shot('quests')
      E("slice.saveGame('t')");n=E("()=>slice.K.reports.length");pg.reload();pg.click('#guest') if pg.locator('#guest').count() and not pg.locator('#continueGame').count() else None;pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.QuestUI&&!document.querySelector("#hall")',timeout=60000)
      check(L+'reports, quests and posts come back after a reload',E("()=>slice.K.reports.length")>=n and E("()=>slice.K.quests.at.learn")>=2 and E("()=>!!slice.K.posts.steward"));check(L+'no errors %s'%errs[:2],not errs);cx.close()
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
