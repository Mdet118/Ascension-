"""Run python tests/realms.py from the repository root with Playwright, Chromium
at /usr/bin/chromium and git history containing the navigation baseline.
An optional old.html at the root overrides that baseline for compatibility tests.
"""
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for mobile in [False,True]:
  for normal in [False,True]:
   p=b.new_page(viewport={'width':390 if mobile else 1280,'height':820},has_touch=mobile,is_mobile=mobile)
   p.set_default_timeout(3500)
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
   import subprocess
   html=Path('old.html').read_text() if Path('old.html').exists() else subprocess.check_output(['git','show','0575201e6f0452199048ecfac790e8f6289078ff:index.html']).decode()
   serve(p,lambda:html)
   p.goto('http://localhost/')
   enter_classic(p)
   ev=p.evaluate
   ev("s.tiles[0].terrain='grass';s.r.wood=75;document.querySelectorAll('#controls button')[3].click()")
   quiet=ev("localStorage['ascension-v01']")
   ev("s.tick=47;step();document.querySelectorAll('#controls button')[3].click()")
   raid=ev("localStorage['ascension-v01']")
   assert ev("realm().battle.round===0 && !('at' in realm().battle) && !('home' in realm().battle)")
   html=Path('index.html').read_text()
   if normal:html=html.replace('TEST_UNLIMITED=true','TEST_UNLIMITED=false')
   p.reload()
   enter_classic(p)
   load="document.querySelectorAll('#controls button')[4].click()"
   ev("speed=1;"+load)
   assert ev("speed===0 && s.tick===48 && realm().battle.at===0 && realm().battle.home===78")
   ev("step()")
   assert ev("realm().battle.round===1") and ev("localStorage['ascension-v01']")==raid
   ev("raw=>{localStorage['ascension-v01']=raw}",quiet)
   ev(load)
   assert ev("s.r.wood===75 && $('navigator').hidden")
   p.on('dialog',lambda d:d.accept())
   click=p.tap if mobile else p.click
   ev("selected='House';armTool()")
   click('.tile:first-child')
   click('#placeSite')
   assert ev("s.tiles[0].building==='House' && s.r.wood===75-(TEST_UNLIMITED?0:defs.House.cost.wood)")
   ev("document.querySelectorAll('#controls button')[3].click()")
   p.reload()
   enter_classic(p)
   ev(load)
   assert ev("s.tiles[0].building==='House'")
   click('#zin')
   click('#overview')
   click('#minimap',position={'x':65,'y':65})
   assert ev("camera.x<0 && $('navigator').hidden")
   x,y=ev("()=>{let r=$('viewport').getBoundingClientRect();return [r.x+150,r.y+135]}")
   before=ev('camera.x')
   if mobile:
    c=p.context.new_cdp_session(p)
    def touch(t,*xs):c.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[dict(x=i,y=y,id=j) for j,i in enumerate(xs)]})
    touch('Start',x);touch('Move',x+45);touch('End')
    assert ev('camera.x')>before
    touch('Start',x-30,x+30);touch('Move',x-60,x+60);touch('End',x-60);touch('End')
    assert ev('camera.z')>2
   else:
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+45,y,steps=6);p.mouse.up()
    assert ev('camera.x')>before
   assert ev('s.tiles.filter(t=>t.building).length')==2
   ev('for(let i=0;i<60;i++)step()')
   assert ev("count('House')===1")
   assert not errors,errors
   ev("s=fresh();s.r.stone=150;s.tiles.forEach(t=>t.terrain='grass');selected='Road';armTool();draw()")
   click('#resetview')
   for tool in ['Road','Wall']:
    ev("selected='"+tool+"'")
    row=1 if tool=='Road' else 2
    start,end=ev("["+str(row*12+1)+","+str(row*12+4)+"].map(i=>$('map').children[i].getBoundingClientRect().toJSON())")
    y=start['y']+start['height']/2
    x=start['x']+start['width']/2
    dest=end['x']+end['width']/2
    ev("Object.assign(s.tiles[10],{building:'House',remaining:1});draw()")
    def construction_tick():
     assert ev("()=>{const old=document.getElementById('map').firstChild;step();if(!old.isConnected)return false;draw();return !old.isConnected && s.tiles[10].remaining===0}")
    if mobile:
     touch('Start',x);construction_tick();touch('Move',dest);touch('End')
    else:
     p.mouse.move(x,y);p.mouse.down();construction_tick();p.mouse.move(dest,y,steps=5);p.mouse.up()
    assert ev('plan')==list(range(row*12+1,row*12+5)),ev('plan')
    stone=ev('s.r.stone')
    if tool=='Road':
     click('#reject')
     assert ev('plan.length===0') and ev('s.r.stone')==stone
     ev('extend('+str(row*12+1)+');extend('+str(row*12+4)+')')
    click('#accept')
    assert ev('count(selected)===4')
    assert ev('s.r.stone')==stone-(4*ev('defs[selected].cost.stone') if normal else 0)
   ev("s.tick=0;selected='Gate';place(26);$('placeSite').click();selected='Watchtower';place(27);$('placeSite').click()")
   assert ev("count('Gate')===1 && s.tiles[27].remaining===4")
   ev("selected='Wall';extend(66);extend(90);confirmPlan()")
   assert ev("$('accept').disabled && s.tiles[78].building==='Hall'")
   ev("clearPlan();s.tiles[90].building='Farm';s.tiles[91].building='Barracks';s.r.gold=100;draw()")
   ev("selected='Upgrade';place(90);enlist('Archer',1)")
   assert ev("s.tiles[90].level===2 && realm().army===1")
   if not normal:
    ev('for(const k of classes)enlist(k,100)')
    assert ev('realm().army===401 && economy().workers>=0 && builders()===1')
   ev("$('atlas').open=true;atlas();$('regions').children[25].click();$('regionInfo').querySelector('button').click()")
   assert ev('frontier().towns.length===1')
   ev("$('atlas').open=false")
   ev("for(let i=0;i<49;i++)step()")
   assert ev("realm().battle && $('battleoverlay').getAnimations({subtree:true}).every(a=>a.playbackRate===0)")
   ev("for(let i=0;i<191;i++)step()")
   assert ev("realm().raids===5 && frontier().towns[0].stock.wood>0 && s.people.some(p=>p.skills.Farm>0)")
   ev("$(\x27atlas\x27).open=true;atlas()")
   wood=ev("frontier().towns[0].stock.wood")
   ev("Array.from($('regionInfo').querySelectorAll('button')).find(b=>b.textContent.includes('Receive 5 wood')).click()")
   assert ev("frontier().towns[0].stock.wood")==wood-5
   ev("document.querySelectorAll('#controls button')[3].click()")
   saved=ev('JSON.stringify(s)')
   p.reload()
   enter_classic(p)
   ev(load)
   assert ev('JSON.stringify(s)')==saved
   ev("document.querySelector('[data-panel=settings]').click()")
   with p.expect_download() as download:
    click('text=Export save')
   assert download.value.path().read_text()==saved
   assert not errors,errors
   assert ev("new Set(activeBuildings.map(building=>art({building},50))).size===activeBuildings.length")
   ev("s=fresh();s.tiles.forEach(t=>t.terrain='grass');for(let i=60;i<72;i++)s.tiles[i].building='Wall';s.tiles[66].building='Gate';draw()")
   assert ev("route(54,78,false).length===1 && route(54,78,true).includes(66)")
   ev("s.people[1].mood=10;enlist('Guard',1,s.people[1])")
   assert ev("realm().army===0")
   ev("s.tiles[19].building='Barracks';s.r.gold=30;enlist('Guard',1,s.people[0])")
   assert ev("realm().army===1 && s.people[0].service==='Guard'")
   ev("disband();s.tiles[66].building=null;s.tick=47;step();step()")
   assert ev("realm().battle.at===12")
   ev("document.querySelectorAll('#controls button')[2].click()")
   assert ev("$('battleoverlay').getAnimations({subtree:true}).some(a=>a.playbackRate===3)")
   ev("document.querySelectorAll('#controls button')[0].click()")
   assert ev("$('battleoverlay').getAnimations({subtree:true}).every(a=>a.playbackRate===0)")
   assert not errors,errors
   if not mobile:
    ev("s=fresh();Object.assign(world()[0],{land:1,power:20,wealth:10});s.tick=23;step()")
    assert ev("world()[0].wealth===8 && world()[0].power===22")
    print(ev("""()=>{const start=performance.now();
     for(let i=0;i<2400;i++)step();
     return [performance.now()-start,performance.memory.usedJSHeapSize,world().length]}"""))
    assert ev("world().every(a=>Number.isFinite(a.wealth)&&a.wealth>=0)")
    assert not errors,errors
   print('pass',mobile,normal)
   p.close()
