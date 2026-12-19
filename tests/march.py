"""World marches, settlements, defense, ownership and finite deposits."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, load_frontier

def check(browser,width,height,touch,normal):
    p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,is_mobile=touch)
    p.set_default_timeout(4000)
    p.add_init_script("""window.timers=0;const schedule=window.setInterval;
      window.setInterval=(...args)=>{timers++;return schedule(...args)}""")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    serve(p,lambda:Path('classic.html').read_text())
    p.goto('http://localhost/Ascension-/')
    ev=p.evaluate
    tap=p.tap if touch else p.click
    assert ev("$('titleScreen').open && !speed && !$('titleHome').hidden")
    tap('#titleNew')
    if normal:
        tap('#devMode')
    p.fill('#seed','Tarn')
    tap('#beginWorld')
    load_frontier(p)
    ev("""realm().army=2;troops().Guard=2;createCommander();assignReserve(selectedArmy(),'Guard',2);
      s.generation.cells[212]='Plains';s.generation.deposits[212]={kind:'gold',remaining:2};
      s.r.wood=160;s.r.stone=100;stats()""")
    tap('#viewSwitch')
    p.locator('#strategicMap').scroll_into_view_if_needed()
    p.wait_for_timeout(150)
    def pick(dx):
        r=p.locator('#strategicMap').bounding_box()
        (p.touchscreen.tap if touch else p.mouse.click)(r['x']+r['width']/2+dx,r['y']+r['height']/2)
    pick(108)
    assert ev("isRegionVisible(212) && marchETA(212,selectedArmy())===12")
    tap('#march')
    assert '12h' in p.inner_text('#sendArmyDialog button:first-of-type')
    tap('#sendArmyDialog button:first-of-type')
    assert ev("selectedArmy().goal===212 && !speed")
    ev("for(let i=0;i<6;i++)step();writeSave('ascension-v01');readSave('ascension-v01')")
    assert ev("selectedArmy().armyAt===211 && selectedArmy().goal===212 && !speed")
    tap('#viewSwitch')
    ev("for(let i=0;i<6;i++)step()")
    assert ev("selectedArmy().armyAt===212 && selectedArmy().goal==null")
    cost=ev('[s.r.wood,s.r.stone]')
    tap('#claimHub')
    ev("placeHub(212)")
    assert ev('[s.r.wood,s.r.stone]')==([cost[0]-15,cost[1]-5] if normal else cost)
    assert ev("""()=>{const gold=s.r.gold;townDay();townDay();townDay();
        return frontier().hubs.length===1 && s.r.gold===gold+2 &&
        s.generation.deposits[212].remaining===0}""")
    assert ev('territory(212).color===s.kingdom.color')
    ev("""window.foreign=Number(Object.keys(s.generation.homes)[0]);
        frontier().known.push(foreign);frontier().position=foreign;stats()""")
    for _ in range(2):
        tap('[aria-label="Zoom world out"]')
    assert ev("!fogEnabled && $('regionSummary').textContent.includes(territory(foreign).name)")
    ev("$('toggleFog').click()")
    assert ev("strategic.scale<=36 && !isRegionVisible(foreign) && !$('regionSummary').textContent.includes(territory(foreign).name)")
    ev("""visitRegion(211);$('regionAction').click();$('regionInfo').querySelector('button').click();
      closePanel();window.t=frontier().towns[0];Object.assign(t.stock,{wood:30,stone:20})""")
    p.get_by_role('button',name='Center capital').click()
    p.locator('#strategicMap').scroll_into_view_if_needed()
    pick(54)
    assert ev("$('townBoard').open && townView.id===211")
    tap('#townTools button:nth-child(5)')
    tap('#townPlots button:first-child')
    tap('#townConfirm')
    tap('#townBack')
    assert ev("t.layout.plots[0]==='Watchtower' && t.stock.wood===22 && t.stock.stone===14")
    ev("""selectedArmy().armyAt=210;s.tick=24;frontier().band={id:212,hp:6,round:0};roamBandits()""")
    assert ev("!frontier().band && t.stock.food===5")
    ev("""t.layout.plots[0]=null;frontier().band={id:212,hp:6,round:0};roamBandits()""")
    assert ev("t.stock.food===2")
    pick(0)
    assert ev("!strategic.open && !speed")
    assert ev("""()=>{const old=structuredClone(s);delete old.generation.homes;
      delete old.frontier.armyAt;delete old.frontier.hubs;
      const loaded=decodeSave(JSON.stringify(old));
      return !loaded.generation.homes && loaded.frontier.towns[0].stock.food===2}""")
    assert not errors,errors
    print('march pass',width,height,touch,normal)
    p.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(390,664,True,True),(844,320,True,False),(1280,820,False,True)]:
        check(browser,*args)
