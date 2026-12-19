"""Journal, navigation and save-isolation checks in Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for mobile in (False, True):
        p = browser.new_page(has_touch=mobile,is_mobile=mobile,
                             viewport={'width':390 if mobile else 1280,'height':820})
        p.set_default_timeout(5000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        serve(p,lambda:Path('classic.html').read_text())
        p.goto('http://localhost/')
        enter_classic(p)
        ev=p.evaluate
        click=p.tap if mobile else p.click
        ev("""s=fresh('Willow',20);draw();selected='Road';extend(65);clearPlan();
            selected='House';armTool();place(65);$('placeSite').click();step()""")
        assert ev("!s.events && $('recentEvent').textContent==='No events yet'")
        ev("while(s.tick<12)step()")
        assert ev("s.events.filter(e=>e.kind==='Building').length===1 && s.events.at(-1).kind==='Population'")
        ev("""$('atlas').open=true;atlas();$('regions').children[25].click();
            $('regionInfo').querySelector('button').click();$('atlas').open=false;
            while(s.tick<48)step();realm().battle.hp=1;
            s.tiles[1].building='Watchtower';step();stats();stats()""")
        assert ev("s.events.filter(e=>e.kind==='Raids'&&!/bandit/i.test(e.message)).length===2")
        click('#journal summary')
        p.wait_for_selector('#events li')
        p.select_option('#eventKind','Raids')
        assert p.locator('#events li').count()==ev("s.events.filter(e=>e.kind==='Raids').length")
        p.fill('#eventSearch','REPELLED')
        assert p.locator('#events li').count()==1
        p.fill('#eventSearch','')
        p.select_option('#eventKind','Settlements')
        assert p.locator('#events li').count()==2
        assert ev("document.body.scrollWidth<=document.documentElement.clientWidth")
        view=p.locator('#events button')
        view.evaluate("b=>b.scrollIntoView({block:'center'})")
        ev("frontier().position=210;s.tick=71;document.querySelectorAll('#controls button')[2].click()")
        if mobile:
            client=p.context.new_cdp_session(p)
            r=view.bounding_box()
            def touch(kind,dx=0):
                points=[] if kind in ('End','Cancel') else [
                    dict(x=r['x']+r['width']/2+dx,y=r['y']+r['height']/2)]
                client.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
            touch('Start')
            touch('Move',-40)
            touch('End')
            touch('Start')
            touch('Cancel')
            assert ev("$('journal').open && frontier().position===210")
            # Removing the raid banner shifts the target while the finger stays still.
            ev("$('raidView').hidden=false")
            r=view.bounding_box()
            touch('Start')
        else:
            view.focus()
        ev("window.beforeView=$('events').querySelector('button');step()")
        assert ev("beforeView===$('events').querySelector('button')")
        assert ev("speed===3 && s.tick>=72")
        if mobile:
            ev("$('raidView').hidden=true")
            assert abs(view.bounding_box()['y']-r['y'])>r['height']/2
            touch('End')
        else:
            assert ev("document.activeElement===$('events').querySelector('button')")
            p.keyboard.press('Enter')
        ev('speed=0')
        assert ev("$('atlas').open && frontier().position===211 && !$('journal').open")
        ev("writeSave('ascension-v01')")
        saved=ev('JSON.stringify(s.events)')
        p.reload()
        enter_classic(p)
        ev("readSave('ascension-v01')")
        assert ev('JSON.stringify(s.events)')==saved
        ev("""for(let i=1;i<=125;i++)note('Towns','Sample '+i);stats()""")
        assert ev("s.events.length===100 && s.events[0].message==='Sample 26'")
        assert ev("""()=>{
          const v=JSON.parse(JSON.stringify(s));v.events.push(v.events[0]);
          try{decodeSave(JSON.stringify(v));return false}catch{}
          v.events=[{tick:0,kind:'Unknown',message:'Invalid'}];
          try{decodeSave(JSON.stringify(v));return false}catch{}
          delete v.events;replaceSettlement(decodeSave(JSON.stringify(v)));
          return !s.events && $('recentEvent').textContent==='No events yet';
        }""")
        ev("readSave(recoveryKey)")
        assert ev("s.events.length===100 && $('recentEvent').textContent.includes('Sample 125')")
        assert not errors,errors
        print('journal pass, touch =',mobile)
        p.close()
