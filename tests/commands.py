"""Actual touch holds, raid commands and frontier encounters."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, load_frontier

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height,normal in [(390,664,True),(844,320,False)]:
        p=browser.new_page(viewport=dict(width=width,height=height),is_mobile=True,has_touch=True)
        p.set_default_timeout(3000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        serve(p,lambda:Path('classic.html').read_text())
        p.goto('http://localhost/')
        ev=p.evaluate
        tap=p.tap
        tap('#titleNew')
        p.fill('#seed','Tarn')
        if normal:tap('#devMode')
        tap('#beginWorld')
        load_frontier(p)
        c=p.context.new_cdp_session(p)
        def hold(x,y,drag=False):
            def send(action,points):
                c.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=points))
            send('Start',[dict(x=x,y=y)])
            if drag:send('Move',[dict(x=x+40,y=y)])
            p.wait_for_timeout(620)
            send('End',[])
            p.wait_for_timeout(75)
        ev("""s.tiles.forEach(t=>t.terrain='grass');resetCamera(true);draw()""")
        def point():
            return ev("""()=>{const r=$('map').children[77].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}""")
        hold(*point(),True)
        assert not ev("$('armyMenu').open")
        ev('resetCamera(true)')
        hold(*point())
        assert ev("$('armyMenu').open && $('armyMenu').site===77"),errors
        assert p.is_disabled('[data-order=Move]')
        tap('#dismissOrders')
        ev("""realm().army=3;troops().Guard=3;realm().battle={home:78,at:0,hp:80,statVersion:1,round:0};stats()""")
        hold(*point())
        assert ev("$('armyMenu').open && $('armyMenu').site===77 && !realm().destination")
        tap('[data-order=Move]')
        assert ev("realm().destination===77 && realm().battle.home===78 && !speed")
        ev("step();decodeSave(JSON.stringify(s))")
        assert ev('realm().battle.home===77')
        hold(*point())
        tap('[data-order=Surround]')
        ev('Object.assign(realm().battle,{at:65,round:0});step()')
        assert ev('realm().battle.at===65')
        ev('step()')
        assert ev('realm().battle.at===65 && canSurround(realm(),realm().battle) && realm().battle.hit>0')
        ev("""realm().battle=null;createCommander();assignReserve(selectedArmy(),'Guard',3);
          for(const i of [211,212])s.generation.cells[i]='Plains';
          frontier().known=[210,211,...frontier().known.filter(id=>id!==210&&id!==211)];
          visitRegion(211);s.tick=5;step()""")
        assert ev('s.frontier.band.id===211')
        ev("visitRegion(212);s.tick=11;step()")
        assert ev('s.frontier.band.id===212')
        tap('#viewSwitch')
        r=p.locator('#strategicMap').bounding_box()
        hold(r['x']+r['width']/2,r['y']+r['height']/2)
        assert p.is_visible('#fightBand')
        food=ev('s.r.food')
        tap('[data-field=Attack]')
        assert ev('s.r.food')==food-(3 if normal else 0)
        assert ev("decodeSave(JSON.stringify(s)).frontier.band.round===1")
        tap('#fightBand')
        assert ev('!s.frontier.band.round')
        tap('#fightBand')
        ev("writeSave('ascension-v01');readSave('ascension-v01')")
        assert ev('s.frontier.band.round===1 && !speed')
        ev('window.xp=realm().xp;window.gold=s.r.gold;s.tick++;for(let n=0;n<12;n++){advanceArmy();roamBandits()}')
        assert ev('!s.frontier.band && realm().xp===window.xp+10 && s.r.gold===window.gold+8')
        # Neither invalid encounter data nor an out-of-range march may load.
        for change in ["q.order='Move';q.destination=v.tiles.length",
                       "v.frontier.band={id:211,hp:-1,round:1}",
                       "v.frontier.band={id:211,hp:6,round:4}"]:
            assert ev("""()=>{const v=structuredClone(s),q=v.realm;
              %s;try{decodeSave(JSON.stringify(v));return false}catch{return true}}"""%change)
        ev("""s.frontier.band={id:211,hp:9,round:0};s.r.food=0;engageBandits(211)""")
        assert ev('s.frontier.band.round')==(0 if normal else 1)
        ev("""s.r.food=10; s.frontier.band.round=0;engageBandits(211);
          realm().battle={at:0,home:78,hp:20,round:0};roamBandits()""")
        assert ev('s.frontier.band.round===0 && s.frontier.band.hp===9')
        assert not errors,errors
        print('commands pass',width,height,normal)
        p.close()
