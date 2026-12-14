"""Actual touch holds, raid commands and frontier encounters."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height,normal in [(390,664,True),(844,320,False)]:
        p=browser.new_page(viewport=dict(width=width,height=height),is_mobile=True,has_touch=True)
        p.set_default_timeout(3000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        serve(p,lambda:Path('index.html').read_text())
        p.goto('http://localhost/')
        ev=p.evaluate
        tap=p.tap
        tap('#titleNew')
        p.fill('#seed','Tarn')
        if normal:tap('#devMode')
        tap('#beginWorld')
        c=p.context.new_cdp_session(p)
        def hold(x,y,drag=False):
            def send(action,points):
                c.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=points))
            send('Start',[dict(x=x,y=y)])
            if drag:send('Move',[dict(x=x+40,y=y)])
            p.wait_for_timeout(620)
            send('End',[])
            p.wait_for_timeout(75)
        ev("""s.tiles.forEach(t=>t.terrain='grass');resetCamera();draw()""")
        def point():
            return ev("""()=>{const r=$('map').children[77].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}""")
        hold(*point(),True)
        assert not ev("$('armyMenu').open")
        ev('resetCamera()')
        hold(*point())
        assert ev("$('armyMenu').open && $('armyMenu').site===77"),errors
        assert p.is_disabled('[data-order=Move]')
        tap('#dismissOrders')
        ev("""realm().army=3;troops().Guard=3;realm().battle={home:78,at:0,hp:500,round:0};stats()""")
        hold(*point())
        tap('[data-order=Move]')
        assert ev("realm().destination===77 && realm().battle.home===78 && !speed")
        ev("step();decodeSave(JSON.stringify(s))")
        assert ev('realm().battle.home===77')
        hold(*point())
        tap('[data-order=Surround]')
        ev('Object.assign(realm().battle,{at:65,round:0});step()')
        assert ev('realm().battle.at===65')
        ev('step()')
        assert ev('realm().battle.at!==65')
        ev('realm().battle=null;visitRegion(211);s.tick=5;step()')
        assert ev('s.frontier.band.id===211')
        ev("s.generation.cells[212]='Plains';visitRegion(212);s.tick=11;step()")
        assert ev('s.frontier.band.id===212')
        tap('#viewSwitch')
        r=p.locator('#strategicMap').bounding_box()
        hold(r['x']+r['width']/2,r['y']+r['height']/2)
        assert p.is_visible('#fightBand')
        food=ev('s.r.food')
        tap('#fightBand')
        assert ev('s.r.food')==food-(3 if normal else 0)
        assert ev("decodeSave(JSON.stringify(s)).frontier.band.round===1")
        tap('#fightBand')
        assert ev('!s.frontier.band.round')
        tap('#fightBand')
        ev("writeSave('ascension-v01');readSave('ascension-v01')")
        assert ev('s.frontier.band.round===1 && !speed')
        ev('window.xp=realm().xp;window.gold=s.r.gold;s.tick++;roamBandits();roamBandits()')
        assert ev('!s.frontier.band && realm().xp===window.xp+10 && s.r.gold===window.gold+8')
        assert not errors,errors
        print('commands pass',width,height,normal)
        p.close()
