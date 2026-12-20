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
 pg.wait_for_selector('#cards button')
 for w,h in [(320,568),(390,844),(667,375),(844,390)]:
  pg.set_viewport_size({'width':w,'height':h})
  assert js("""()=>[...document.querySelectorAll('#hud button')].every(b=>{
    const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+.2&&r.bottom<=innerHeight+.2&&r.top>=0
  })"""),(w,h)
  if w==390:shot('portrait')
 shot('deploy')
 assert pg.locator('#cards button').count()==8
 pg.touchscreen.tap(316,217)
 assert js("unit.textContent==='Left guard'"),js('unit.textContent')
 tap('#all');pg.touchscreen.tap(620,235)
 assert js("orders.textContent.startsWith('Rally')")
 shot('rally')
 pg.mouse.move(450,185);pg.mouse.down();pg.mouse.move(365,160,steps=3);pg.mouse.up()
 pg.wait_for_function("document.getElementById('follow').getAttribute('aria-pressed')==='false'")
 assert js("orders.textContent.startsWith('Rally')")
 tap('#start');pg.wait_for_function("window.battle && battle.time>0")
 assert js("battle.targets.every(p=>p && p.zone===0)"),js("battle.targets")
 assert js("new Set(battle.targets.map(p=>p.x+','+p.z)).size===8")
 js("window.skip=96");pg.wait_for_function("battle.time>3")
 assert js("battle.units[0].x>-25")
 tap('#start')
 tap('#cards button:first-child');tap('#routes button:nth-child(2)')
 assert js("document.querySelector('#routes button:nth-child(2)').getAttribute('aria-pressed')==='true'")
 tap('#hold');assert js("hold.textContent==='March'")
 tap('#hold');js('window.battle=null');tap('#start');pg.wait_for_function('window.battle && battle.time>0')
 assert js("battle.orders[0]===1")
 tap('#pause');t=js('battle.time');pg.wait_for_timeout(400);assert js('battle.time')==t
 tap('#speed');assert js("speed.textContent==='2×'")
 tap('#fit');tap('#mini');tap('#follow');tap('#start');tap('#start')
 js('window.skip=420');pg.wait_for_function('battle.ladders[0]>0 && battle.time>10')
 tap('#gate');shot('ladders')
 js('window.skip=435');pg.wait_for_function('battle.gates[0]===0 && battle.time>24')
 js('window.skip=820');pg.wait_for_function('battle.gates[1]===0')
 tap('#keep');shot('streets')
 js('window.skip=4800');pg.wait_for_selector('#end:not([hidden])')
 assert js("result.textContent==='Keep captured'")
 tap('#again');assert js("blue.textContent==='200'&&red.textContent==='200'&&end.hidden")
 assert not errors,errors
 print('PASS touch HUD, orders, pause/speed, camera buttons, minimap, reset, accelerated siege, victory and replay',url)
 browser.close()
