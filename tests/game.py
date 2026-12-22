# Full game in a real browser: kingdom HUD, entering a city, building, upgrading, research, Town Hall tax.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
srv=subprocess.Popen([sys.executable,'-m','http.server','8790'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      pg=b.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8790/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
      hud=pg.inner_text('#top');check(label+': resource bar shows five resources and morale',all(x in pg.inner_html('#top') for x in ['🌾','🪵','🪨','⛏','🪙','🙂']))
      pg.evaluate("()=>(slice.enterPlace(slice.S.places[0]),slice.skipIntro())");pg.wait_for_timeout(400)
      e=pg.evaluate("()=>{const c=slice.cityOf(slice.S.places[0]);for(let r=3;r<10;r++)for(let cc=3;cc<10;cc++){const i=r*c.w+cc;if(!c.tiles[i].building&&c.tiles[i].terrain==='grass'){const p=slice.tileScreen(i);return {i,x:p[0],y:p[1]}}}}")
      if label=='phone portrait':
        check(label+': the city is shown upright and fills the width',pg.evaluate("()=>slice.upright()&&slice.viewSize(slice.S.places[0]).h>slice.viewSize(slice.S.places[0]).w&&slice.fieldBox(innerWidth,innerHeight,1,24,40).sx*24>innerWidth*.6"))
      else:
        check(label+': the city is shown turned on a wide screen',pg.evaluate("()=>!slice.upright()"))
      h=pg.evaluate("()=>{const c=slice.cityOf(slice.S.places[0]),i=c.tiles.findIndex(t=>t.building==='Hall'),p=slice.tileScreen(i);return {i,x:p[0],y:p[1]}}")
      pg.mouse.click(h['x'],h['y']);pg.wait_for_timeout(300)
      check(label+': tapping the hall on screen opens the Town Hall','Town Hall' in pg.inner_text('#tilepanel') and 'Tax' in pg.inner_text('#tilepanel'))
      pg.get_by_role('button',name='✕').first.click();pg.wait_for_timeout(150)  # close the hall panel first (it is taller now that it holds the keep, and covers the lower city on a short screen)
      pg.mouse.click(e['x'],e['y']);pg.wait_for_timeout(300)
      check(label+': tapping empty ground lists buildings',pg.is_visible('#tilepanel') and 'Quarry' in pg.inner_text('#tilepanel'))
      pg.evaluate("(i)=>{const v=slice.kcmds.dispatch({type:'build',city:slice.S.places[0].id,tile:i,name:'Quarry'});window.__v=v}",e['i']);check(label+': building a quarry is accepted',pg.evaluate("()=>window.__v.ok"))
      check(label+': the tile is now a construction site',pg.evaluate("(i)=>slice.cityOf(slice.S.places[0]).tiles[i].remaining>0",e['i']))
      w0=pg.evaluate("()=>slice.Economy.rates(slice.K).stone")
      pg.evaluate("()=>slice.Economy.tick(slice.K,600)");check(label+': after the build time the quarry produces stone',pg.evaluate("()=>slice.Economy.rates(slice.K).stone")>w0)
      pg.evaluate("(i)=>slice.showTile(i)",e['i']);check(label+': upgrade is refused with a reason until the keep is higher','Town Keep must be tier 2' in pg.inner_text('#tilepanel'))
      if label=='desktop':
        bk=pg.evaluate("()=>{const c=slice.cityOf(slice.S.places[0]),i=c.tiles.findIndex(t=>t.building==='Barracks'),p=slice.tileScreen(i);return {i,x:p[0],y:p[1]}}")
        pg.mouse.click(bk['x'],bk['y']);pg.wait_for_timeout(300)
        check('the Barracks panel offers training with costs in iron','Train 5 Guards' in pg.inner_text('#tilepanel') and 'iron' in pg.inner_text('#tilepanel'))
        pg.evaluate("()=>{slice.K.res.iron=slice.K.res.food=slice.K.res.gold=slice.K.res.wood=9999}")
        ok=pg.evaluate("()=>slice.kcmds.dispatch({type:'train',troop:'archers',count:5}).ok");check('training five archers is accepted',ok)
        pg.evaluate("()=>slice.Economy.tick(slice.K,200)");pg.wait_for_timeout(400)
        check('new soldiers wait in the castle keep',pg.evaluate("()=>slice.K.reserve.archers")==5)
        pg.evaluate("()=>{const a=slice.S.armies.find(z=>z.owner==='you');a.troops={infantry:60,archers:50,cavalry:40};a.count=150}")
        pg.wait_for_timeout(600)
        check('they do not join an army with room on their own',pg.evaluate("()=>slice.S.armies.find(z=>z.owner==='you').count")==150 and pg.evaluate("()=>slice.K.reserve.archers")==5)
        r=pg.evaluate("()=>slice.transfer(slice.S.places[0],slice.S.armies.find(z=>z.owner==='you'),{infantry:0,archers:5,cavalry:0},'in')")
        check('pulling them at the keep adds them to the army',r['ok'] and pg.evaluate("()=>slice.S.armies.find(z=>z.owner==='you').count")==155 and pg.evaluate("()=>slice.S.armies.find(z=>z.owner==='you').troops.archers")==55 and pg.evaluate("()=>slice.K.reserve.archers")==0)
        check('the army in battle uses its real troop mix',pg.evaluate("()=>{const a=slice.S.armies.find(z=>z.owner==='you');return JSON.stringify(slice.lineupOf(a).map(x=>x.count))===JSON.stringify(['infantry','archers','cavalry'].map(t=>a.troops[t]))}"))
      if label=='desktop':
        check('your first army starts with a commander',pg.evaluate("()=>!!slice.commanderOf(slice.S.armies.find(z=>z.owner==='you'))"))
        pg.evaluate("()=>{slice.K.res.wood=slice.K.res.stone=slice.K.res.gold=1e6;const c=slice.cityOf(slice.S.places[0]);let i=-1;for(let r=3;r<10&&i<0;r++)for(let cc=3;cc<10;cc++){const j=r*c.w+cc;if(!c.tiles[j].building&&c.tiles[j].terrain==='grass'){i=j;break}}window.__tv=i;slice.kcmds.dispatch({type:'build',city:slice.S.places[0].id,tile:i,name:'Tavern'});slice.Economy.tick(slice.K,600)}")
        pg.locator('#tilepanel').get_by_text('✕').click();pg.wait_for_timeout(200)
        tv=pg.evaluate("()=>{const p=slice.tileScreen(window.__tv);return {x:p[0],y:p[1]}}");pg.mouse.click(tv['x'],tv['y']);pg.wait_for_timeout(300)
        txt=pg.inner_text('#tilepanel');check('the Tavern lists candidates with rarity, skills and gold cost','Hire ' in txt and 'gold' in txt and 'new commanders in' in txt)
        hired=pg.evaluate("()=>{const n=slice.Commanders.offers(slice.K)[0].names[0];return slice.kcmds.dispatch({type:'hire',name:n}).ok}");check('hiring from the Tavern works',hired)
        check('commander bonuses reach the squads in battle',pg.evaluate("()=>{const s=slice,[m,f]=s.S.armies;f.x=m.x+1.5;f.y=m.y;s.offerBattle(m,f);s.endOffer(true);const q=s.battle.squads.find(q=>q.side==='you'&&q.type==='infantry');const ok=q.mult>1;s.battle.setup=0;return ok}"))
        pg.evaluate("()=>{const b=slice.battle;for(const q of b.squads)if(q.side==='foe')q.dead=true;b.over={winner:'you'};slice.finishBattle()}")
        check('the commander gains experience from a win',pg.evaluate("()=>{const c=slice.commanderOf(slice.S.armies.find(z=>z.owner==='you'));return c.xp>0||c.level>1}"))
      pg.screenshot(path='/tmp/game_%s.png'%label.replace(' ','_'))
      check(label+': no page errors',not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
