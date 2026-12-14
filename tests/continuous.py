"""Pan into frontier regions from the city without revealing hidden terrain."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve

def check(browser,width,height,touch,normal):
    p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,is_mobile=touch)
    p.set_default_timeout(4000)
    p.add_init_script("""window.timers=0;const schedule=window.setInterval;
      window.setInterval=(...args)=>{timers++;return schedule(...args)}""")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    serve(p,lambda:Path('index.html').read_text())
    p.goto('http://localhost/Ascension-/')
    ev=p.evaluate
    tap=p.tap if touch else p.click
    assert ev("$('titleScreen').open && !speed && !$('titleHome').hidden")
    tap('#titleNew')
    if normal:
        tap('#devMode')
    p.fill('#seed','Tarn')
    tap('#beginWorld')
    ev('resetCamera()')
    session=p.context.new_cdp_session(p)
    before=ev('JSON.stringify(s)')
    p.locator('#viewport').scroll_into_view_if_needed()
    v=p.locator('#viewport').bounding_box()
    x,y=v['x']+v['width']*.84,v['y']+v['height']*.54
    dx=v['width']*.63
    for _ in range(2 if touch else 1):
        if touch:
            for action,points in [('Start',[dict(x=x,y=y)]),('Move',[dict(x=x-dx,y=y)]),('End',[])]:
                session.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=points))
        else:
            p.mouse.move(x,y)
            p.mouse.down()
            p.mouse.move(x-dx,y,steps=5)
            p.mouse.up()
    assert ev("JSON.stringify(s)") == before
    assert ev("countryside.nodes.get(211)?.classList.contains('mist') && !strategic.open"),errors
    assert 'Scout 211' in p.inner_text('#countryLabel'),ev('[camera.x,camera.y]')
    tap('#countryLabel')
    assert ev("s.frontier.position===211 && s.r.food===(TEST_UNLIMITED?90:88)")
    assert not ev("countryside.nodes.get(211).classList.contains('mist')")
    ev("""setWorldView(true);$('regionAction').click();$('regionInfo').querySelector('button').click();
      closePanel();setWorldView(false)""")
    tap('#countryLabel')
    assert ev("$('townBoard').open && townView.id===211")
    assert ev("""[...$('townPlots').children].every(b=>{
        const c=getComputedStyle(b);return c.borderWidth==='0px' && c.backgroundColor==='rgba(0, 0, 0, 0)' && c.boxShadow==='none'
    })""")
    ev('currentTown().stock.wood=6;stats()')
    tap('#townPlots button:first-child')
    tap('#townConfirm')
    tap('#townBack')
    assert ev("countryside.nodes.get(211).querySelectorAll('svg').length===2")
    if touch:
        p.set_viewport_size(dict(width=height,height=width))
        p.wait_for_timeout(200)
        assert ev("Number($('countryLabel').dataset.region)===211")
        tap('#countryLabel')
        assert ev("$('townBoard').open")
        tap('#townBack')
    saved=ev('JSON.stringify(s)')
    for region in [0,19,380,399,211]:
        ev(f"camera.x={10-region%20}*$('map').offsetWidth;camera.y={10-region//20}*$('map').offsetHeight;cameraApply()")
        assert ev("Number($('countryLabel').dataset.region)")==region
        assert ev("countryside.nodes.size<=9 && !speed")
    assert ev('JSON.stringify(s)')==saved
    tap('#resetview')
    assert ev("$('countryLabel').hidden && getComputedStyle(document.querySelector('.tile.grass')).backgroundImage==='none'")
    assert not errors,errors
    print('continuous pass',width,height,touch,normal)
    p.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(390,664,True,True),(390,664,True,False),(1280,820,False,True)]:
        check(browser,*args)
