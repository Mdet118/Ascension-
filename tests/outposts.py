"""Reversible visibility, saved marches and staffed frontier camps."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve


def check(browser, width, height, normal):
    touch = width < 1000
    page = browser.new_page(viewport=dict(width=width,height=height),is_mobile=touch,has_touch=touch)
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    serve(page,lambda:Path('classic.html').read_text())
    page.goto('http://localhost/Ascension-/')
    ev=page.evaluate
    tap=page.tap if touch else page.click
    tap('#titleNew')
    if normal:
        tap('#devMode')
    tap('#beginWorld')
    ev("""if(!forceSize(selectedArmy()))throw Error("Expected starting army");
          s.r.wood=150;s.r.stone=90;stats();window.home=capitalIndex()""")
    tap('#viewSwitch')
    assert ev('!fogEnabled && strategic.visible.size===2304 && frontier().known.length<100')
    before=ev('JSON.stringify(s)')
    ev('strategic.pending=home+4;updateWorldView(true)')
    tap('#march')
    tap('#sendArmyDialog button:last-child')
    assert ev('JSON.stringify(s)')==before
    tap('[data-panel=settings]')
    tap('#toggleFog')
    assert ev("fogEnabled && !$('march').getClientRects().length && strategic.visible.size<100")
    assert ev('JSON.stringify(s)')==before
    tap('#toggleFog')
    ev('closePanel()')
    tap('#march')
    tap('#sendArmyDialog button:first-of-type')
    assert ev("selectedArmy().goal===home+4 && frontier().known.includes(home+4)")
    ev("$('toggleFog').click();writeSave('ascension-v01');readSave('ascension-v01')")
    assert ev('!strategic.open && marchPath(home+4).length===4 && selectedArmy().goal===home+4')
    ev("clearMarch(selectedArmy());selectedArmy().armyAt=home+1;frontier().position=home+1;stats()")
    tap('#viewSwitch')
    size="provinceMap(politicalSites()).sizes[0]"
    original=ev(size)
    page.once('dialog',lambda d:d.accept())
    tap('#buildWarCamp')
    assert ev("hasWarCamp(home+1) && !territory(home+1)")
    assert ev(size)>original
    tap('#fitWorld')
    page.select_option('#realmIndex',str(ev('home+1')))
    assert 'Garrisoned' in page.inner_text('#chartKey')
    ev("orderMarch(home)")
    assert ev(size)==original and 'Empty' in page.inner_text('#chartKey')
    ev('orderMarch(home+1)')
    tap('#chartVisit')
    ev("writeSave('ascension-v01')")
    cost=ev('[s.r.wood,s.r.stone]')
    page.once('dialog',lambda d:d.dismiss())
    tap('#claimHub')
    assert ev("hasWarCamp(home+1)") and ev('[s.r.wood,s.r.stone]')==cost
    if normal:
        ev('s.r.wood=0;placeHub(home+1,true)')
        assert ev("hasWarCamp(home+1)")
        ev('s.r.wood='+str(cost[0]))
    page.once('dialog',lambda d:d.accept())
    tap('#claimHub')
    ev('placeHub(home+1,true)')
    assert ev('[s.r.wood,s.r.stone]')==([cost[0]-15,cost[1]-5] if normal else cost)
    assert ev("!hasWarCamp(home+1)&&frontier().hubs.includes(home+1)&&!!decodeSave(JSON.stringify(s))")
    ev("readSave('ascension-v01');$('atlas').open=true;atlas()")
    assert ev("hasWarCamp(home+1)")
    page.once('dialog',lambda d:d.accept())
    ev("$('regionInfo').querySelector('button').click()")
    assert ev("!hasWarCamp(home+1)&&frontier().towns[0].id===home+1&&!!decodeSave(JSON.stringify(s))")
    assert ev('[s.r.wood,s.r.stone]')==([cost[0]-40,cost[1]-20] if normal else cost)
    page.reload()
    assert ev('fogEnabled')
    assert not errors,errors
    print('outpost and fog pass',width,height,normal)
    page.close()


with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(390,844,True),(844,390,False),(1280,820,True)]:
        check(b,*args)
    b.close()
