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
 // Hold only the test page's deployment clock during slow software rendering.
 const actual=performance.now.bind(performance),repeat=window.setInterval;
 window.setInterval=(callback,interval,...args)=>{
  if(interval!==100)return repeat(callback,interval,...args);
  window.expire=()=>{performance.now=()=>actual()+16000;callback();performance.now=actual;};
  return 0;
 };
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
 assert js("wave.textContent==='Starts in'")
 assert pg.locator('#cards em').all_text_contents()==['Swordsmen','Axemen','Cavalry','Archers','Ballista','Catapult']
 for w,h in [(320,568),(390,844),(667,375),(844,390)]:
  pg.set_viewport_size({'width':w,'height':h})
  pg.wait_for_timeout(150)
  assert js("""()=>[...document.querySelectorAll('#cards button,#routes button,#score button')].every(b=>{
   const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+.2&&r.bottom<=innerHeight+.2&&r.top>=0
  })"""),(w,h)
 shot('attack')
 tap('#cards button:nth-child(3)');assert js("guide.textContent.includes('Cavalry')")
 tap('#cards button:first-child')
 pg.touchscreen.tap(550,210)
 assert js("guide.textContent.includes('placed')"),js("guide.textContent")
 js('window.expire()');pg.wait_for_function('window.battle && battle.time>0')
 assert js("!document.querySelector('#start,#pause,#speed')")
 pg.touchscreen.tap(290,206)
 assert js("battle.targets.some(Boolean)"),js('guide.textContent')
 pg.wait_for_selector('.waypoint:not([hidden])')
 shot('flag')
 tap("#allHold");assert js("battle.held.every(Boolean)")
 tap("#allGo");assert js("battle.held.every(v=>!v)")
 tap('#cards button:nth-child(6)')
 pg.wait_for_timeout(350)
 shot('aim')
 pg.touchscreen.tap(282,112)
 assert js('battle.engines[1].wall===0'),js('guide.textContent')
 js('window.skip=180');pg.wait_for_function('battle.walls[0].hp<100')
 pg.wait_for_selector('.damage:not([hidden])')
 tap('#cards button:nth-child(4)')
 tag=pg.locator('.tag.foe:not([hidden])').first
 r=tag.bounding_box()
 pg.touchscreen.tap(r['x']+8,r['y']+7)
 assert js('battle.focus[3]>=8'),js('guide.textContent')
 tap("#ourQueue");assert js("rows.textContent.includes('Merrow')")
 t=js("battle.time");pg.wait_for_function("battle.time>"+str(t))
 tap('#yield');tap('#yield');pg.wait_for_selector('#end:not([hidden])')
 assert js("result.textContent==='Attackers surrendered'")
 tap('#again')
 tap('#defend');tap('#compass button:first-child')
 tap('#build');pg.locator('#sites select').first.select_option('stone')
 pg.locator('#sites select').last.select_option('')
 tap('#finish');tap('#deploy')
 assert js("autoPosts.textContent==='Hybrid'")
 shot('defense')
 pg.touchscreen.tap(524,230)
 assert js("guide.textContent.includes('Archers posted')"),js('guide.textContent')
 tap('#cards button:nth-child(6)')
 assert js("guide.textContent.includes('Catapult')")
 tap("#theirQueue")
 assert js("rows.textContent.includes('Blackfeather')")
 shot('queue')
 tap('#done');tap('#cards button:first-child')
 js('window.battle=null');js('window.expire()');pg.wait_for_function('window.battle && battle.time>0')
 assert js("battle.engines[2].type==='stone' && battle.engines[5].removed")
 assert js("battle.units.slice(160,176).every(u=>u.zone===2&&Math.abs(u.z+36)<1&&u.y===5)")
 js('window.skip=720');pg.wait_for_function('battle.time>23')
 assert js('battle.units.some(u=>u.team&&u.ally)');shot('fight')
 tap('#theirQueue');tap('#back');tap('#defend');tap('#compass button:nth-child(2)')
 tap('#build');pg.locator('#sites select').first.select_option('bolt')
 pg.locator('#sites select').last.select_option('stone')
 tap('#finish');tap('#deploy')
 js('window.battle=null');js('window.expire()');pg.wait_for_function('window.battle && battle.time>0')
 js('window.skip=6000');pg.wait_for_selector('#end:not([hidden])')
 assert js('battle.arrived[0]===320')
 tap('#again');assert js("blue.textContent==='160' && red.textContent==='200'")
 # Fresh Playwright profile only. Confirm a campaign-shaped save is never overwritten.
 raw=js("""()=>{const c=City.create('castle',21);c.tiles[126].gateWear=.27;
 const data=JSON.stringify({v:2,K:{cityIds:['trial']},S:{places:[{id:'trial',name:'Varnholt'}],cities:{trial:c}}});
 localStorage.setItem('ascension-redesign-save',data);return data;}""")
 pg.reload();pg.wait_for_selector('#deploy')
 assert js("document.getElementById('source').selectedOptions[0].textContent==='Saved · Varnholt'")
 tap('#defend');tap('#deploy');js('window.expire()');pg.wait_for_function("window.battle && battle.time>0")
 assert js("battle.gates[1]===73 && battle.city.some(b=>b.t==='warehouse')")
 assert js("localStorage.getItem('ascension-redesign-save')")==raw
 assert not errors,errors
 print('PASS role switch, cards, placement, flag, continuous clock, reinforcement queue, surrender, platform swaps, wall archers, outside relief and siege result',url)
 browser.close()
