"""Split deployments, pursuit ownership, legacy load and town transitions."""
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
    def dispatch_selected():
        index=ev("fieldArmies().indexOf(selectedArmy())+1")
        tap('#march')
        tap(f"#sendArmyDialog button:nth-of-type({index})")
        assert not p.is_visible('#sendArmyDialog')
    tap('#titleNew')
    if normal:
        tap('#devMode')
    p.fill('#seed','Tarn')
    tap('#beginWorld')
    load_frontier(p)
    ev("""realm().army=5;troops().Guard=5;
      s.generation.cells[212]='Plains';stats();
      const old=structuredClone(s);
      delete old.frontier.armies;
      old.frontier.second={size:2,armyAt:210};
      localStorage.setItem('ascension-v01',JSON.stringify(old));
      readSave('ascension-v01');visitRegion(212)""")
    assert ev("fieldArmies().length===2 && !frontier().second && stationed(210)===5")
    assert ev("JSON.parse(localStorage.getItem('ascension-v01')).frontier.second.size===2")
    tap('#viewSwitch')
    tap('#splitArmy')
    assert p.locator('#commanderDialog section').count()==2
    tap('#commanderDialog button:text-is("Close")')
    tap('#selectArmy')
    assert ev('forceSize(selectedArmy())===2')
    dispatch_selected()
    tap('#selectArmy')
    ev('visitRegion(209)')
    dispatch_selected()
    ev('for(let i=0;i<6;i++)step()')
    assert ev('stationed(209)===3 && stationed(211)===2 && stationed(210)===0')
    assert ev('!canManageArmy(selectedArmy())')
    ev("writeSave('ascension-v01-2');readSave('ascension-v01-2')")
    assert ev('!speed && fieldArmies()[1].goal===212 && stationed(211)===2')
    tap('#viewSwitch')
    ev("for(let i=0;i<6;i++)step();frontier().band={id:212,hp:10,round:0};visitRegion(212)")
    tap('#selectArmy')
    tap('#fightBand')
    tap('#selectArmy')
    assert p.is_disabled('#fightBand')
    ev('engageBandits(212);step()')
    assert ev('frontier().band.hp===6 && frontier().band.force===2')
    ev("writeSave('ascension-v01-2');readSave('ascension-v01-2')")
    tap('#viewSwitch')
    tap('#selectArmy')
    tap('#fightBand')
    assert ev('frontier().band.round===0')
    ev("""visitRegion(211);$('regionAction').click();$('regionInfo').querySelector('button').click();closePanel()""")
    assert p.is_hidden('#fightBand')
    tap('#visitTown')
    p.keyboard.press('Escape')
    assert ev("!$('townBoard').open && strategic.open")
    dispatch_selected()
    tap('#selectArmy')
    dispatch_selected()
    ev('for(let i=0;i<12;i++)step()')
    assert ev('stationed(211)===5')
    # Only capital reserves can be disbanded. A remote army is unaffected.
    ev('disband()')
    assert ev('realm().army===5 && stationed(211)===5')
    for corruption in ['units.Guard=-1','units.Guard=5','goal=9999','armyAt=-1','id=1']:
        assert ev("""()=>{const v=structuredClone(s);v.frontier.armies[1].%s;
          try{decodeSave(JSON.stringify(v));return false}catch{return true}}"""%corruption)
    ev("""orderMarch(210);selectNextArmy();orderMarch(210);for(let i=0;i<6;i++)step()""")
    assert ev('stationed(210)===5')
    ev("""for(const a of fieldArmies())releaseReserve(a,'Guard',forceSize(a));
          for(let i=0;i<4;i++)disband()""")
    assert ev('realm().army===1 && reserveUnits().Guard===1')
    ev('disband()')
    assert ev('!realm().army && fieldArmies().every(a=>!forceSize(a))')
    assert not errors,errors
    print('armies pass',width,height,touch,normal)
    p.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(390,664,True,True),(844,320,True,False),(1280,820,False,True)]:
        check(browser,*args)
