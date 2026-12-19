"""Political overview, input and fog regressions on current and legacy worlds."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, load_frontier


def check(browser, width, height, total, legacy=False):
    touch = width < 1000
    page = browser.new_page(viewport=dict(width=width, height=height),
                            is_mobile=touch, has_touch=touch)
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    serve(page, lambda: Path('classic.html').read_text())
    page.goto('http://localhost/Ascension-/')
    ev = page.evaluate
    tap = page.tap if touch else page.click
    tap('#titleNew')
    page.select_option('#kingdoms', str(total))
    if legacy:
        ev("$('startMap').checked=false")
    tap('#beginWorld')
    if legacy:
        load_frontier(page)
    tap('#viewSwitch')
    page.wait_for_timeout(100)
    state = ev('JSON.stringify(s)')
    if not legacy:
        assert ev("""()=>[...$('mapbar').querySelectorAll('.worldControl')].every(b=>{
            const r=b.getBoundingClientRect();
            return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })""")
    if touch:
        session = page.context.new_cdp_session(page)
        box = page.locator('#strategicMap').bounding_box()
        for span,active in [(25,True),(60,False)]:
            for event,radius in [('touchStart',85-span),('touchMove',span),('touchEnd',0)]:
                points = [dict(id=i,x=width/2+sign*radius,y=box['y']+box['height']/2)
                          for i,sign in enumerate([-1,1])] if radius else []
                session.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=points))
            assert ev("document.body.classList.contains('political')")==active
        session.detach()
    tap('#fitWorld')
    page.wait_for_timeout(140)
    print('atlas',width,ev('[strategic.scale,chart.marks.length,chart.fitted]'),errors)
    assert ev("document.body.classList.contains('political') && !livingMapState.timer")
    assert ev("chart.marks.length") == total
    assert ev("""()=>{const m=$('strategicMap');
        return chart.marks.every(({id,x,y,color})=>x>=0&&x<m.clientWidth&&y>=0&&y<m.clientHeight&&territory(id).color===color)
    }""")
    assert ev("JSON.stringify(s)") == state
    box = page.locator('#strategicMap').bounding_box()
    if legacy:
        assert ev('provinceMap(politicalSites())===null')
    elif total==10:
        for contested in (False,True):
            cell=ev("""contested=>{
                const m=provinceMap(politicalSites()),n=worldWidth(),v=strategic;
                const id=m.reach.findIndex((i,id)=>(contested?i===-2:i>0)&&
                    !v.known.has(id)&&id%n>6&&id%n<40&&Math.floor(id/n)>6&&
                    chart.marks.every(b=>Math.hypot(b.id%n-id%n,Math.floor(b.id/n)-Math.floor(id/n))>3));
                const [x,y]=atlasPoint(id%n+.5,Math.floor(id/n)+.5,n);
                return [id,m.sites[m.reach[id]]?.id,(x-v.x)*v.scale,(y-v.y)*v.scale];
            }""",contested)
            region,seat,x,y=cell
            assert region>=0
            page.touchscreen.tap(box['x']+box['width']/2+x,box['y']+box['height']/2+y)
            if contested:
                assert ev('strategic.scale===54 && strategic.pending')==region
                tap('#fitWorld')
                page.wait_for_timeout(150)
            else:
                assert ev('chart.selected')==seat
            assert ev("JSON.stringify(s)")==state
    target = ev("chart.marks.find(o=>!o.own&&!strategic.known.has(o.id))")
    (page.touchscreen.tap if touch else page.mouse.click)(box['x']+target['x'],box['y']+target['y'])
    assert ev("chart.selected")==target['id']
    assert ev("JSON.stringify(s)") == state
    flag=ev("$('chartSeal').toDataURL()")
    assert ev("realmFlag(chart.marks.find(o=>o.id===chart.selected).flag).toDataURL()")==flag
    tap('#chartVisit')
    assert ev("strategic.scale===54 && !$('chartLegend').getClientRects().length")
    assert ev('strategic.pending')==target['id']
    assert ev("JSON.stringify(s)")==state
    tap('[aria-label="Center capital"]')
    for _ in range(4):
        tap('[aria-label="Zoom world out"]')
    assert ev("document.body.classList.contains('political')")
    tap('[aria-label="Zoom world in"]')
    assert ev("!document.body.classList.contains('political')")
    tap('#politicalToggle')
    page.select_option('#realmIndex',str(target['id']))
    assert ev("chart.selected")==target['id']
    tap('#fitWorld')
    if touch:
        page.set_viewport_size(dict(width=height,height=width))
        page.wait_for_timeout(200)
        assert ev('chart.fitted && chart.marks.length')==total
    tap('#politicalToggle')
    assert ev("strategic.scale===54 && !speed")
    ev("writeSave('ascension-v01');readSave('ascension-v01')")
    assert ev('!strategic.open && !speed && s.tick===0 && world().length') == total-1
    assert ev("realmFlag(s.generation.homes[chart.selected]+1).toDataURL()")==flag
    if total==100:
        assert ev("""()=>{
            const flags=Array.from({length:101},(_,i)=>realmFlag(i,'#306b98').toDataURL());
            return new Set(flags).size===101 && politicalSites().every(o=>
                realmFlag(o.flag,o.color).toDataURL()===realmFlag(o.flag).toDataURL());
        }""")
    if not legacy and total==10:
        assert ev("""()=>{
            const before=provinceMap(politicalSites()),id=capitalIndex()+1;
            realm().army=2;troops().Guard=2;createCommander();assignReserve(selectedArmy(),'Guard',2);
            const a=selectedArmy();a.goal=id;a.travel=2;
            const c=document.createElement('canvas').getContext('2d');
            c.canvas.width=c.canvas.height=480;
            const state=JSON.stringify(s);
            campaignMarkers(c,0,0,10,48);
            if(JSON.stringify(s)!==state||!c.getImageData(0,0,480,480).data.some(x=>x))return false;
            clearMarch(a);a.armyAt=id;placeHub(id);
            const after=provinceMap(politicalSites());
            return after!==before&&after.sites[after.reach[id]].kind==='Hub'&&
                after.sizes[0]>before.sizes[0]&&after===provinceMap(politicalSites());
        }""")
    assert not errors,errors
    print('political pass',width,height,total)
    page.close()


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(390,844,10),(844,320,25),(320,568,50),(1280,820,100),(1280,820,10,True)]:
        check(browser,*args)
