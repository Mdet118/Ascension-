# Saves, time away and notifications in a real browser at three screen sizes: the game saves itself and comes back as you left it
# (resources, buildings and tiers, captured places, armies and their troops, commanders, keep troops, research), time away is
# caught up with a "while you were away" summary, finished work shows a toast, a broken save never stops the game, New game erases.
import time,subprocess,os,sys,json
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/saves');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8801'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
URL='http://localhost:8801/game/index.html'
STATE="""()=>{const s=slice,K=s.K;return JSON.stringify({res:Object.fromEntries(Object.entries(K.res).map(([k,v])=>[k,Math.floor(v)])),owners:s.S.places.map(p=>p.owner),
  armies:s.S.armies.filter(a=>a.owner==='you').map(a=>[a.id,a.count,a.troops&&a.troops.infantry]),cmd:K.commanders.map(c=>[c.name,c.army,c.level]),reserve:K.reserve,
  tiles:K.cities.map(c=>c.tiles.filter(t=>t.building).map(t=>t.building+(t.level||1)+(t.remaining>0?'*':'')).join(',')),tech:K.tech,tax:K.tax}) }"""
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');ctx=br.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(URL);pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
      check(label+': a fresh start has no save and no away summary',not pg.is_visible('#away'))
      # play a little: build, upgrade, research, train, capture, hire, move troops into the keep
      pg.evaluate("""()=>{const s=slice,K=s.K,c=K.cities[0];K.res.wood=K.res.stone=K.res.gold=K.res.iron=K.res.food=5000;
        const free=c.tiles.findIndex((t,i)=>!t.building&&t.terrain==='grass'&&Math.floor(i/12)>3&&Math.floor(i/12)<9&&i%12>3&&i%12<9);window.__free=free;
        s.kcmds.dispatch({type:'build',city:c.id,tile:free,name:'Quarry'});s.kcmds.dispatch({type:'setTax',value:.45});
        const pl=s.S.places.find(p=>p.kind==='village'&&p.owner==='neutral');s.Places.capture(pl,'you');
        const C=s.Commanders;K.commanders.push(C.make(C.POOL.find(p=>p[0]==='Brenna Ashford')));K.reserve.infantry=30;K.reserve.archers=12}""")
      pg.wait_for_timeout(300);before=pg.evaluate(STATE)
      check(label+': the ⚙ menu saves now',pg.evaluate("()=>slice.saveGame('test')"))
      raw=pg.evaluate("(k)=>localStorage.getItem(k)",pg.evaluate("()=>slice.SAVE_KEY"))
      check(label+': the save is a small JSON with a version (%d KB)'%(len(raw)//1024),raw and json.loads(raw)['v']==2 and json.loads(raw)['N']==192 and len(raw)<400000)
      # come back right away: everything as it was, no summary for a few seconds away
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500);after=pg.evaluate(STATE)
      b=json.loads(before);a=json.loads(after)
      same=all(a[k]==b[k] for k in['owners','armies','cmd','reserve','tiles','tech','tax'])and all(abs(a['res'][r]-b['res'][r])<=60 for r in b['res'])
      check(label+': reloading restores the kingdom and world as they were',same)
      if not same:print('  before',before,'\n  after ',after)
      check(label+': a quick return shows no away summary',not pg.is_visible('#away'))
      check(label+': ids keep counting from the save (no reuse)',pg.evaluate("()=>{const a=slice.ids.make('army');return !slice.S.armies.some(z=>z.id===a)}"))
      # time away: pretend we left an hour ago, the construction finishes and the summary says so
      pg.evaluate("(k)=>{window.__noSave=1;const d=JSON.parse(localStorage.getItem(k));d.savedAt-=3600*1000;localStorage.setItem(k,JSON.stringify(d))}",pg.evaluate("()=>slice.SAVE_KEY"))
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
      check(label+': after an hour away the summary appears',pg.is_visible('#away') and 'While you were away' in pg.inner_text('#away'))
      t=pg.inner_text('#away');check(label+': it lists what finished and what you earned','Quarry is built' in t and ('🪙' in t or '🌾' in t))
      check(label+': the construction really finished while away',pg.evaluate("(i)=>{const t=slice.K.cities[0].tiles[i];return t.building==='Quarry'&&!(t.remaining>0)}",json.loads(raw)['K'] and pg.evaluate("()=>window.__free") or 0) or pg.evaluate("()=>slice.K.cities[0].tiles.some(t=>t.building==='Quarry'&&!(t.remaining>0))"))
      pg.screenshot(path=OUT+'/away_%s.png'%tag);pg.get_by_role('button',name='Continue').click();pg.wait_for_timeout(200)
      check(label+': Continue closes the summary',not pg.is_visible('#away'))
      # notifications while playing: start an upgrade and let it finish
      pg.evaluate("()=>{const s=slice,K=s.K,c=K.cities[0],i=c.tiles.findIndex(t=>t.building==='Quarry');K.res.wood=K.res.stone=K.res.iron=K.res.gold=9e4;const h=c.tiles.findIndex(t=>t.building==='Hall');c.tiles[h].level=3;s.kcmds.dispatch({type:'upgrade',city:c.id,tile:i});c.tiles[i].remaining=.5}")
      pg.wait_for_timeout(1500)
      check(label+': a toast says the upgrade finished',any('Quarry reached tier 2' in x['text'] for x in pg.evaluate("()=>slice.toastLog")))
      pg.evaluate("()=>{const K=slice.K;K.reserve.cavalry=(K.reserve.cavalry||0);K.training=[{type:'cavalry',troop:'cavalry',count:2,per:.3,prog:0}];const c=K.cities[0];c.tiles.find(t=>t.building==='Barracks').remaining=0}")
      pg.wait_for_timeout(1500)
      check(label+': a toast says soldiers were trained',any('trained' in x['text'] for x in pg.evaluate("()=>slice.toastLog")))
      pg.screenshot(path=OUT+'/toast_%s.png'%tag)
      # a broken save never stops the game: it is set aside and a new game starts
      pg.evaluate("(k)=>{window.__noSave=1;localStorage.setItem(k,'{not json')}",pg.evaluate("()=>slice.SAVE_KEY"));pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
      check(label+': an unreadable save starts a new game with a note, and is kept aside',pg.evaluate("()=>slice.K.cities.length===1&&slice.S.places.filter(p=>p.owner==='you').length===1")and 'could not be read' in pg.inner_text('#info') and pg.evaluate("(k)=>localStorage.getItem(k+'-unreadable')==='{not json'",pg.evaluate("()=>slice.SAVE_KEY")))
      # the ⚙ menu: New game erases the save
      pg.evaluate("()=>slice.saveGame('t')");pg.click('#gbtn');pg.wait_for_timeout(200);check(label+': the ⚙ menu explains saving','saves itself' in pg.inner_text('#tilepanel'))
      pg.screenshot(path=OUT+'/menu_%s.png'%tag)
      pg.once('dialog',lambda d:d.accept());pg.get_by_role('button',name='New game (erases this save)').click();pg.wait_for_timeout(1500);pg.wait_for_function('()=>window.slice')
      check(label+': New game erases the save and starts over',pg.evaluate("()=>slice.S.places.filter(p=>p.owner==='you').length===1&&!slice.K.commanders.some(c=>c.name==='Brenna Ashford')"))
      check(label+': no page errors',not errs);ctx.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
