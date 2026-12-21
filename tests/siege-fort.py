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
 pg.goto(url.split("?")[0]+"?site=fort&perf=1",timeout=90000)
 js=pg.evaluate
 def tap(q): pg.locator(q).tap()
 def shot(name):
  if os.getenv('SIEGE_SHOTS'):pg.screenshot(path=os.path.join(os.environ['SIEGE_SHOTS'],name+'.png'))
 pg.wait_for_selector('#deploy')
 pg.set_viewport_size({'width':390,'height':844})
 assert js("source.selectedOptions[0].textContent.includes('Fort')")
 tap('#deploy')
 pg.wait_for_function('window.battle && battle.time>0',timeout=120000)
 pg.wait_for_function("document.querySelector('output').textContent.includes('FPS')",timeout=120000)
 print('Portrait',js("document.querySelector('output').textContent"))
 pg.set_viewport_size({'width':844,'height':390})
 js("document.querySelector('output').textContent=''")
 pg.wait_for_function("document.querySelector('output').textContent.includes('FPS')",timeout=120000)
 print('Landscape',js("document.querySelector('output').textContent"))
 assert js("battle.city.filter(b=>b.t==='tower').length===6")
 assert not errors,errors
 print('PASS fort')
 browser.close()
