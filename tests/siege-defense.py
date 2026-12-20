"""Chromium WebGL smoke test. Run from the repo root with CHROMIUM set if needed."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else Path('game/siege/index.html').resolve().as_uri()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY']} if url.startswith('https') and 'HTTPS_PROXY' in os.environ else None)
 pg=browser.new_page(viewport={'width':844,'height':390},has_touch=True,ignore_https_errors=True)
 pg.set_default_timeout(60000)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 pg.add_init_script("""
 window.addEventListener('DOMContentLoaded',()=>{
 const advance=Siege.tick;
 window.skip=1;
 Siege.tick=(s,dt)=>{for(let i=0;i<window.skip&&!s.winner;i++)advance(s,dt);window.skip=1;window.battle=s;};
 });""")
 pg.goto(url,timeout=90000)
 js=pg.evaluate
 def tap(q): pg.locator(q).tap()
 def shot(name):
  if os.getenv('SIEGE_SHOTS'):pg.screenshot(path=os.path.join(os.environ['SIEGE_SHOTS'],name+'.png'))
 pg.wait_for_selector('#deploy')
 pg.set_viewport_size({'width':390,'height':844})
 tap('#defend');tap('#deploy');tap('#overview')
 pg.wait_for_timeout(800);shot('posts')
 assert js("autoPosts.textContent==='Hybrid'")
 tap('#autoPosts');tap('[data-mode="Hybrid"]')
 pg.wait_for_timeout(800);shot('close')
 pg.touchscreen.tap(170,336)
 assert js("guide.textContent.includes('Tower')"),js('guide.textContent')
 tap('#savePosts')
 assert js("guide.textContent.includes('Saved')")
 pg.reload();tap('#defend');tap('#deploy')
 assert js("!document.querySelector('#start') && wave.textContent==='Starts in'")
 assert js("clock.textContent.startsWith('0:1')")
 tap('#autoPosts');shot('menu');tap('[data-mode="Automatic"]')
 assert js("autoPosts.textContent==='Automatic'")
 tap('#autoPosts');tap('[data-mode="Custom"]')
 assert js("autoPosts.textContent==='Custom'")
 tap('#autoPosts');tap('[data-mode="Hybrid"]')
 tap('#autoPosts')
 pg.wait_for_function('window.battle && battle.time>0')
 assert js("battle.pins[8]==='7.35/0/12' && battle.units[160].y===12")
 assert js("!defenseMenu.open && wave.textContent==='Siege'")
 print('PASS 15s automatic start, defense modes, portrait overview, automatic placement, tower tap, save and reload',url)
 assert not errors,errors
