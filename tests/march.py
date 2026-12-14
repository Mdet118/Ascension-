"""World marches, settlements, defense, ownership and finite deposits."""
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
    ev("""realm().army=2;troops().Guard=2;
      s.generation.cells[212]='Plains';s.generation.deposits[212]={kind:'gold',remaining:2};
      s.r.wood=160;s.r.stone=100;stats()""")
    tap('#viewSwitch')
    p.locator('#strategicMap').scroll_into_view_if_needed()
    p.wait_for_timeout(150)
    def pick(dx):
        r=p.locator('#strategicMap').bounding_box()
        (p.touchscreen.tap if touch else p.mouse.click)(r['x']+r['width']/2+dx,r['y']+r['height']/2)
    for dx in [54,108]:
        pick(dx)
        tap('#regionAction')
    tap('#march')
    assert ev("frontier().goal===212 && !speed")
    ev("step();writeSave('ascension-v01');readSave('ascension-v01')")
    assert ev("frontier().armyAt===211 && frontier().goal===212 && !speed")
    tap('#viewSwitch')
    ev("step()")
    assert ev("frontier().armyAt===212 && frontier().goal==null")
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
    assert ev("strategic.scale<=36 && $('regionSummary').textContent.includes(territory(foreign).name)")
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
    ev("""frontier().armyAt=210;s.tick=24;frontier().band={id:212,hp:6,round:0};roamBandits()""")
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
