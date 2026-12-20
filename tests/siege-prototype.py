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
 for w,h in [(320,568),(390,844),(667,375),(844,390)]:
  pg.set_viewport_size({'width':w,'height':h})
  assert js('''()=>[...document.querySelectorAll('#plan button')].every(b=>{
   const r=b.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
  })'''),(w,h)
 shot('aerial')
 for i,name in [(3,'North'),(4,'West'),(1,'South'),(2,'East')]:
  tap('#compass button:nth-child('+str(i)+')')
  assert js("deploy.textContent").endswith(name)
 tap('#deploy')
 tap('#change');tap('#deploy')
 pg.wait_for_selector('#cards button')
 for w,h in [(320,568),(390,844),(667,375),(844,390)]:
  pg.set_viewport_size({'width':w,'height':h})
  assert js("""()=>[...document.querySelectorAll('#hud button')].every(b=>{
    const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+.2&&r.bottom<=innerHeight+.2&&r.top>=0
  })"""),(w,h)
  if w==390:shot('portrait')
 shot('deploy')
 assert js("ourRes.textContent==='Reserve +320' && theirRes.textContent==='Relief +48'")
 assert pg.locator('#tags .tag:not([hidden])').count()>=5
 tap('#theirQueue');shot('queue')
 assert pg.locator('#rows input').count()==2
 tap('#rows input:first-of-type >> nth=0');tap('#done')
 assert js("theirRes.textContent==='Relief +24'")
 tap('#ourQueue');tap('#rows input:first-of-type >> nth=0');tap('#done')
 assert js("theirRes.textContent==='Relief +48'")
 assert pg.locator('#cards button').count()==6
 pg.touchscreen.tap(335,172)
 assert js("unit.textContent==='Left guard'"),js('unit.textContent')
 tap('#cards button:nth-child(4)')
 assert js("objective.textContent.includes('32')")
 assert js("objective.textContent.includes('40') && objective.textContent.includes('30%')")
 shot('range')
 pg.touchscreen.tap(557,186)
 assert js("objective.textContent.startsWith('Formation placed')"),js("objective.textContent")
 assert js("clock.textContent==='3:00' && !window.battle")
 tap('#cards button:nth-child(4)');assert js("objective.textContent.includes('32')")
 client=pg.context.new_cdp_session(pg)
 def touch(kind,points):
  client.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
 touch('Start',[(522,192)])
 touch('Move',[(528,192)])
 touch('End',[])
 pg.wait_for_function("document.getElementById('follow').getAttribute('aria-pressed')==='false'")
 assert js("objective.textContent.includes('32')")
 def mini():return js("document.getElementById('mini').toDataURL()")
 before=mini()
 touch('Start',[(300,175),(490,180)])
 touch('Move',[(275,168),(532,187)])
 touch('Move',[(231,155),(590,203)])
 touch('End',[])
 pg.wait_for_function("prev=>document.getElementById('mini').toDataURL()!==prev",arg=before)
 assert js("objective.textContent.includes('32')")
 tap('#follow')
 for name in ['Ballistas','Catapults','Both engines']:
  tap('#engine');assert js("engine.textContent")==name
 tap('#start');pg.wait_for_function("window.battle && battle.time>0")
 assert js("battle.side===1 && battle.units[84].x>26 && !battle.targets.some(Boolean)")
 tap('#ourQueue');t=js('battle.time');pg.wait_for_timeout(250);assert js('battle.time')==t
 tap('#done');pg.wait_for_function('battle.time>'+str(t))
 tap('#pause');tap('#follow');tap('#all');pg.touchscreen.tap(561,236)
 assert js("battle.targets.every(p=>p && p.zone===0)"),js("battle.targets")
 assert js("new Set(battle.targets.map(p=>p.x+','+p.z)).size===6")
 tap('#start');tap('#compass button:first-child');tap('#deploy')
 tap('#cards button:first-child');tap('#routes button:nth-child(2)')
 assert js("document.querySelector('#routes button:nth-child(2)').getAttribute('aria-pressed')==='true'")
 tap('#hold');assert js("hold.textContent==='March'")
 tap('#hold');js('window.battle=null');tap('#start');pg.wait_for_function('window.battle && battle.time>0')
 assert js("battle.orders[0]===1")
 tap('#pause');t=js('battle.time');pg.wait_for_timeout(400);assert js('battle.time')==t
 tap('#speed');assert js("speed.textContent==='2×'")
 tap('#fit');tap('#mini');tap('#follow');tap('#start');tap('#deploy');tap('#start')
 js('window.skip=260');pg.wait_for_function('battle.time>8 && battle.arrows.length>0')
 tap('#pause')
 assert js("document.querySelectorAll('.tag.foe:not([hidden])').length>0")
 shot('battle')
 for name in ['Field ballista','Field catapult','Castle ballista','Castle catapult']:
  tap('#battery')
  assert js("objective.textContent").startswith(name),js("objective.textContent")
  shot(name.replace(' ',''))
 tap('#pause')
 for wave in [1,2,3]:
  js('window.skip=5500');pg.wait_for_selector('#end:not([hidden])')
  assert js("battle.round")==wave
  shot('result'+str(wave))
  if wave<3:
   assert js("result.textContent==='Wave repelled'")
   n=js('battle.score[1]')
   assert js("battle.engines.some(e=>e.team && e.shots)")
   tap('#next');assert int(js("red.textContent"))==n+24
   assert js("blue.textContent==='160' && clock.textContent==='3:00'")
   assert js('ourRes.textContent')==('Reserve +160' if wave==1 else 'No reserves')
   assert js('theirRes.textContent')==('Relief +24' if wave==1 else 'No relief')
   tap('#start')
 assert js("result.textContent==='Keep captured'")
 tap('#again');assert js("blue.textContent==='160'&&red.textContent==='200'&&end.hidden")
 assert not errors,errors
 print('PASS aerial, safe staging, range, touch orders, camera, artillery modes and four inspections, three waves, relief, victory and reset',url)
 browser.close()
