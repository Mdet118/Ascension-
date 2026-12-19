"""Exercise the opt-in shell with real browser inputs at a Pages subpath."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

def check(browser,width,height,touch,normal):
    p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,is_mobile=touch)
    p.set_default_timeout(3500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    html=Path('classic.html').read_text()
    if normal:
        html=html.replace('TEST_UNLIMITED=true','TEST_UNLIMITED=false')
    serve(p,lambda:html)
    p.goto('http://localhost/Ascension-/')
    enter_classic(p)
    ev=p.evaluate
    tap=p.tap if touch else p.click
    c=p.context.new_cdp_session(p)
    def panel(name):
        tap('[data-panel='+name+']')
    def tile(i):
        return '.tile:nth-child('+str(i+1)+')'
    def point(i):
        r=p.locator(tile(i)).bounding_box()
        return r['x']+r['width']/2,r['y']+r['height']/2
    def fingers(kind,*points):
        c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[
            dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
    def drag(a,b):
        if touch:
            fingers('Start',a)
            fingers('Move',b)
            fingers('End')
        else:
            p.mouse.move(*a)
            p.mouse.down()
            p.mouse.move(*b,steps=4)
            p.mouse.up()
    def layout():
        p.wait_for_timeout(150)
        r=p.locator('#viewport').bounding_box()
        print('viewport',r,errors)
        assert r['width']>=ev('innerWidth')-1 and r['height']>=.8*ev('innerHeight')
        assert ev('!scrollY && !scrollX && document.body.scrollWidth<=innerWidth')
        assert ev("Array.from($('mainnav').children).every(b=>b.getBoundingClientRect().bottom<=innerHeight+1)")
    ev("s=fresh('shell',20);delete s.generation.kingdoms;s.factions=createFactions(100);s.tiles.forEach(t=>t.terrain='forest');draw()")
    tap('#layoutToggle')
    layout()
    tap('[data-speed="3"]')
    for name in ['realm','economy','people','military','settings','build']:
        panel(name)
        assert ev('activePanel')==name and ev('speed')==3, errors
        if name in ('people','military'):
            selector='#roster button' if name=='people' else '#muster button'
            p.locator(selector).first.focus()
            assert ev('()=>{const b=document.activeElement;step();return b===document.activeElement && b.tagName==="BUTTON"}')
        panel(name)
        assert ev('activePanel===null')
    tap('[data-speed="0"]')
    tap('#journalButton')
    assert ev("$('journal').open")
    tap('#fieldGuideButton')
    tap('#guideStart')
    tap('#guideAction')
    ev("$('guideAction').click()")
    assert ev("activePanel==='build' && !$('panel-build').hidden && placing")
    tap('#fieldGuideButton')
    tap('#guideStop')
    tap('#fieldGuideButton')
    tap('#finishBuild')
    ev('resetCamera(true)')
    tap(tile(65))
    assert ev("!pendingSite && !s.tiles[65].building")
    a,b=point(65),point(66)
    old=ev('camera.x')
    drag(a,b)
    assert ev('camera.x')>old and ev('!plan.length')
    if touch:
        fingers('Start',a,b)
        fingers('Move',(a[0]-25,a[1]),(b[0]+25,b[1]))
        fingers('End')
    else:
        p.mouse.wheel(0,-120)
    p.wait_for_function('camera.z>1')
    if width==390:
        center="""()=>{const v=$('viewport'),m=$('map');return [(v.clientWidth/2-camera.x)/m.offsetWidth,(v.clientHeight/2-camera.y)/m.offsetHeight,camera.z,frontier().position]}"""
        before=ev(center)
        for w,h in [(height,width),(width,height)]:
            p.set_viewport_size(dict(width=w,height=h))
            layout()
            assert all(abs(x-y)<.01 for x,y in zip(before,ev(center))), (before,ev(center))
    tap('#resetview')
    ev('resetCamera(true)')
    def choose(name):
        panel('build')
        p.fill('#buildingQuery',name)
        tap('[data-building="'+name+'"]')
    choose('House')
    wood=ev('s.r.wood')
    tap(tile(78))
    assert ev("$('placeSite').disabled")
    tap('#dropSite')
    tap(tile(65))
    tap('#dropSite')
    assert ev('s.r.wood')==wood
    tap(tile(65))
    tap('#placeSite')
    assert ev("s.tiles[65].building==='House' && s.r.wood+(TEST_UNLIMITED?0:defs.House.cost.wood)")==wood
    for name in ['Road','Wall']:
        choose(name)
        before=ev('s.r')
        tap('#panmode')
        ev('resetCamera(true)')
        drag(point(76),point(77))
        assert ev('!plan.length')
        tap('#panmode')
        tap('#resetview')
        ev('resetCamera(true)')
        drag(point(76),point(77))
        assert ev('plan.length')==2,errors
        tap('#reject' if name=='Road' else '#accept')
        if name=='Road':
            assert ev('s.r')==before
        else:
            assert ev("s.tiles[76].building==='Wall' && s.tiles[77].building==='Wall'")
    ev("writeSave('ascension-v01');step();readSave('ascension-v01')")
    assert ev("!speed && !placing && s.tick===JSON.parse(localStorage.getItem('ascension-v01')).tick && s.tiles[76].building==='Wall'")
    tap('[data-speed="1"]')
    panel('settings')
    tap('#classicLayout')
    assert ev('!mapFirst() && speed===1')
    tap('#layoutToggle')
    tap('[data-speed="0"]')
    def metrics():
        c.send('HeapProfiler.collectGarbage')
        return c.send('Memory.getDOMCounters')
    start=metrics()
    ev('for(let i=0;i<20;i++){setLayout(false);setLayout(true);openPanel("people");closePanel()}')
    end=metrics()
    print(start,end)
    assert end['jsEventListeners']<=start['jsEventListeners']+2
    print(ev("""async()=>{const times=[];let prev;
      for(let i=0;i<31;i++){
        const t=await new Promise(requestAnimationFrame);
        if(prev)times.push(t-prev);
        camera.x+=1;cameraApply();prev=t;
      }
      times.sort((a,b)=>a-b);
      return [worldWidth(),world().length,s.pop,realm().army,times[15],times[28]]}"""))
    assert not errors,errors
    print('shell pass',width,touch,normal)
    p.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(390,844,True,True),(844,390,True,False),(768,1024,True,False),
                 (1280,820,False,True),(1280,820,False,False)]:
        check(browser,*args)
