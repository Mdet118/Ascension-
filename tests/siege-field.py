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
 print(js('Array.from(source.options,o=>o.textContent)'),errors)
 for name in ['Forest','Desert']:
  pg.select_option('#source',label='Field · '+name)
  shot('map'+name)
  if name=='Desert':tap('#defend')
  js('window.battle=null');tap('#deploy');shot(name)
  pg.wait_for_function('window.battle && battle.time>0')
  assert js('battle.field.biome')==name.lower()
  assert js('battle.units.every(u=>!u.high) && battle.walls.length===0')
  js('window.skip=530');pg.wait_for_function('battle.time>17')
  shot(name+'Fight')
  js('window.skip=3900');pg.wait_for_selector('#end:not([hidden])')
  assert js('battle.winner.includes("wins")')
  tap('#again')
 pg.select_option('#source',label='Starter castle');tap('#defend');tap('#deploy')
 tap('#cards button:nth-child(3)');shot('sortie')
 pg.touchscreen.tap(194,319)
 print(js('guide.textContent'),errors)
 assert js('guide.textContent.includes("Outside")')
 assert not errors,errors
 print('PASS field combat and exterior deployment')
