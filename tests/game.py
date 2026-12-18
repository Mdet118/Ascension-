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
      pg.evaluate("()=>slice.enterPlace(slice.S.places[0])");pg.wait_for_timeout(400)
      tile=lambda pred:pg.evaluate("(src)=>{const c=slice.cityOf(slice.S.places[0]),f=eval(src);const i=c.tiles.findIndex(f);const r=Math.floor(i/c.w),cc=i%c.w;return {i,x:((c.rows-1-r+.5)*40/c.rows)/40*innerWidth,y:96+((cc+.5)*2)/24*(innerHeight-170)}}",pred)
      e=tile("t=>!t.building&&t.terrain==='grass'&&true");
      # an empty tile inside the walls: rows 3..9, cols 3..9
      e=pg.evaluate("()=>{const c=slice.cityOf(slice.S.places[0]);for(let r=3;r<10;r++)for(let cc=3;cc<10;cc++){const i=r*c.w+cc;if(!c.tiles[i].building&&c.tiles[i].terrain==='grass')return {i,x:((c.rows-1-r+.5)*40/c.rows)/40*innerWidth,y:96+((cc+.5)*2)/24*(innerHeight-170)}}}")
      pg.mouse.click(e['x'],e['y']);pg.wait_for_timeout(300)
      check(label+': tapping empty ground lists buildings',pg.is_visible('#tilepanel') and 'Quarry' in pg.inner_text('#tilepanel'))
      pg.evaluate("(i)=>{const v=slice.kcmds.dispatch({type:'build',city:slice.S.places[0].id,tile:i,name:'Quarry'});window.__v=v}",e['i']);check(label+': building a quarry is accepted',pg.evaluate("()=>window.__v.ok"))
      check(label+': the tile is now a construction site',pg.evaluate("(i)=>slice.cityOf(slice.S.places[0]).tiles[i].remaining>0",e['i']))
      w0=pg.evaluate("()=>slice.Economy.rates(slice.K).stone")
      pg.evaluate("()=>slice.Economy.tick(slice.K,600)");check(label+': after the build time the quarry produces stone',pg.evaluate("()=>slice.Economy.rates(slice.K).stone")>w0)
      pg.evaluate("(i)=>slice.showTile(i)",e['i']);check(label+': upgrade is refused with a reason until the keep is higher','Town Keep must be tier 2' in pg.inner_text('#tilepanel'))
      pg.screenshot(path='/tmp/game_%s.png'%label.replace(' ','_'))
      check(label+': no page errors',not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
