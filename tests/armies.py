"""Split deployments, pursuit ownership, legacy load and town transitions."""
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
    ev("""realm().army=5;troops().Guard=5;visitRegion(209);visitRegion(211);
      s.generation.cells[212]='Plains';visitRegion(212);stats()""")
    tap('#viewSwitch')
    tap('#splitArmy')
    assert ev('forceSize(selectedArmy())===2 && stationed(210)===5')
    tap('#march')
    tap('#selectArmy')
    ev('visitRegion(209)')
    tap('#march')
    ev('step()')
    assert ev('stationed(209)===3 && stationed(211)===2 && stationed(210)===0')
    assert p.is_disabled('#splitArmy')
    ev("writeSave('ascension-v01');readSave('ascension-v01')")
    assert ev('!speed && frontier().second.goal===212 && stationed(211)===2')
    tap('#viewSwitch')
    ev("step();frontier().band={id:212,hp:10,round:0};visitRegion(212)")
    tap('#selectArmy')
    tap('#fightBand')
    tap('#selectArmy')
    assert p.is_disabled('#fightBand')
    ev('engageBandits(212);step()')
    assert ev('frontier().band.hp===6 && frontier().band.force===2')
    ev("writeSave('ascension-v01');readSave('ascension-v01')")
    tap('#viewSwitch')
    tap('#selectArmy')
    tap('#fightBand')
    assert ev('frontier().band.round===0')
    ev("""visitRegion(211);$('regionAction').click();$('regionInfo').querySelector('button').click();closePanel()""")
    assert p.is_hidden('#fightBand')
    tap('#visitTown')
    p.keyboard.press('Escape')
    assert ev("!$('townBoard').open && strategic.open")
    tap('#march')
    tap('#selectArmy')
    tap('#march')
    ev('step();step()')
    assert ev('stationed(211)===5')
    tap('#splitArmy')
    assert ev('!frontier().second && realm().army===5 && stationed(211)===5')
    tap('#splitArmy')
    for corruption in ['size=0','size=5','goal=9999','armyAt=-1']:
        assert ev("""()=>{const v=structuredClone(s);v.frontier.second.%s;
          try{decodeSave(JSON.stringify(v));return false}catch{return true}}"""%corruption)
    ev('disband();disband();disband();disband()')
    assert ev('!frontier().second && stationed(211)===1')
    ev('disband()')
    assert ev('!realm().army && frontier().armyAt==null && !frontier().second')
    assert not errors,errors
    print('armies pass',width,height,touch,normal)
    p.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(390,664,True,True),(844,320,True,False),(1280,820,False,True)]:
        check(browser,*args)
