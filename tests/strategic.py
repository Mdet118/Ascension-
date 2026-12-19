"""Connected world and city cameras, exploration, economy and settlement actions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, load_frontier

def check(browser,width,height,touch,normal):
    p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,is_mobile=touch)
    p.set_default_timeout(4000)
    p.add_init_script("""// Count live timers. Switching away clears the World animation timer.
      window.timers=new Set();const schedule=window.setInterval,clear=window.clearInterval;
      window.clearInterval=id=>{timers.delete(id);clear(id)};
      window.setInterval=(...args)=>{const id=schedule(...args);timers.add(id);return id}""")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    serve(p,lambda:Path('classic.html').read_text())
    p.goto('http://localhost/Ascension-/')
    ev=p.evaluate
    ev("if(!fogEnabled)$('toggleFog').click()")
    tap=p.tap if touch else p.click
    assert ev("$('titleScreen').open && !speed && !$('titleHome').hidden")
    if not touch:
        ev("$('startMap').checked=false")
    tap('#titleNew')
    if normal:
        tap('#devMode')
    p.fill('#seed','Tarn')
    tap('#beginWorld')
    load_frontier(p)
    assert ev('mapFirst()')==touch,errors
    tap('#zin')
    city=ev('({...camera})')
    before=ev('JSON.stringify(s)')
    tap('#viewSwitch')
    assert ev('strategic.open && !speed') and ev('JSON.stringify(s)')==before,errors
    p.locator('#strategicMap').scroll_into_view_if_needed()
    p.wait_for_timeout(120)
    def point(dx=0,dy=0):
        box=p.locator('#strategicMap').bounding_box()
        return box['x']+box['width']/2+dx,box['y']+box['height']/2+dy
    def pick(dx,dy=0):
        (p.touchscreen.tap if touch else p.mouse.click)(*point(dx,dy))
    # Capital sight now includes 211. Selecting fog cannot spend food or
    # reveal it without dispatching an actual scout or bringing an army.
    pick(108)
    assert ev("strategic.pending===212 && !frontier().known.includes(212)")
    assert p.is_disabled('#regionAction') and p.is_disabled('#sendScout')
    ev("s.tiles[66].building='Scout Post';stats()")
    if normal:
        ev("s.r.food=1;stats()")
        assert p.is_disabled('#sendScout')
        ev("s.r.food=90;stats()")
    assert not p.is_disabled('#sendScout')
    explored=ev("realm().explored")
    pick(54)
    assert ev("frontier().position===211 && s.r.food===90 && strategic.pending===null")
    pick(54)
    assert ev("realm().explored")==explored
    tap('#regionAction')
    assert ev("$('atlas').open && activePanel==='realm'")
    def rejected(action,reason):
        snapshot=ev('JSON.stringify([s.r,realm().mana,frontier()])')
        choice=p.locator('#regionInfo button').filter(has_text=action)
        (choice.tap if touch else choice.click)()
        assert ev('JSON.stringify([s.r,realm().mana,frontier()])')==snapshot,action
        assert reason in p.inner_text('#regionNotice'),action
        assert ev("""()=>{
          const msg=$('regionNotice'),r=msg.getBoundingClientRect();
          return r.height>0 && r.y>=0 && r.bottom<=innerHeight &&
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===msg
        }"""),(action,width,height)
    if normal:
        ev("s.r.wood=5")
        rejected('Found town','35 wood')
        ev("s.r.wood=80")
    tap('#regionInfo button:first-of-type')
    assert ev('frontier().towns[0].id===211 && s.r.wood===(TEST_UNLIMITED?80:40)')
    assert not p.inner_text('#regionNotice')
    if normal:
        ev("s.r.stone=1")
        rejected('Trade road','11 stone')
        rejected('Send 5 stone','4 stone')
        ev("s.r.stone=25")
    rejected('Farm','6 wood')
    rejected('Receive 5 wood','5 wood')
    ev("stats()")
    assert '5 wood' in p.inner_text('#regionNotice')
    tap('#regionInfo button:nth-of-type(2)')
    assert not p.inner_text('#regionNotice')
    assert ev('frontier().towns[0].road && s.r.stone===(TEST_UNLIMITED?45:13)')
    if touch:
        tap('[data-panel=realm]')
    p.locator('#strategicMap').scroll_into_view_if_needed()
    state=ev('JSON.stringify(s)')
    c=p.context.new_cdp_session(p)
    x,y=point()
    if touch:
        def fingers(kind,*xs):
            c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[
                dict(x=a,y=y,id=i) for i,a in enumerate(xs)]))
        fingers('Start',x)
        fingers('Move',x+38)
        fingers('End')
        fingers('Start',x-25,x+25)
        fingers('Move',x-42,x+42)
        fingers('End')
    else:
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(x+38,y,steps=3)
        p.mouse.up()
        p.mouse.wheel(0,-100)
    p.wait_for_function("strategic.scale>54 && strategic.x!==10.5")
    assert ev('JSON.stringify(s)')==state
    pose='[strategic.x,strategic.y,strategic.scale]'
    previous=ev(pose)
    tap('#viewSwitch')
    assert ev('({...camera})')==city and ev('!strategic.open')
    tap('#viewSwitch')
    assert ev(pose)==previous
    assert ev('JSON.stringify(s)')==state
    ev("TEST_UNLIMITED=true;setSpeed(3);step()")
    assert ev("()=>{const n=timers.size,t=s.tick;for(let i=0;i<25;i++){setWorldView(false);setWorldView(true)}return speed===3&&timers.size===n&&t===s.tick}")
    ev("setSpeed(0);writeSave('ascension-v01');readSave('ascension-v01')")
    assert ev("!strategic.open && frontier().towns[0].road && frontier().known.includes(211)")
    ev("setWorldView(true)")
    assert ev('strategic.scale===54 && strategic.x===11.5')
    assert ev("!regionReachable(20,new Set([19]),20)")
    ev("""setWorldView(false);selected='House';armTool();$('previewMode').checked=true;place(65);
        setWorldView(true);step();setWorldView(false)""")
    assert ev("pendingSite===65 && !s.tiles[65].building && !$('sitePlan').hidden")
    ev("writeSave('ascension-v01')")
    p.reload()
    assert ev("$('titleScreen').open && !$('titleHome').hidden && !speed")
    tap('#titleLoad')
    tap('#saveChoices button:first-child')
    assert ev("!$('titleScreen').open && !strategic.open && !speed && frontier().towns[0].road")
    assert not errors,errors
    print('strategic pass',width,height,touch,normal)
    p.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(390,664,True,True),(844,320,True,True),(844,320,True,False),(1280,820,False,True),(1280,820,False,False)]:
        check(browser,*args)
