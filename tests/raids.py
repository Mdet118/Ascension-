"""Exercise raid navigation and rendering with actual browser gestures."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for mobile in (True, False):
        p=browser.new_page(viewport={'width':390 if mobile else 1280,'height':820},
                           has_touch=mobile,is_mobile=mobile)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        serve(p,lambda:Path('classic.html').read_text())
        p.goto('http://localhost/')
        enter_classic(p)
        ev=p.evaluate
        assert '0.7 preview · The Living Kingdom' in p.inner_text('main > small')
        click=p.tap if mobile else p.click
        assert not p.is_visible('#raidView')
        ev("""s=fresh('Frost');s.tick=47;s.tiles.forEach(t=>t.terrain='grass');
          s.tiles[44].building='Watchtower';draw();
          for(const k of classes)enlist(k,100);
          step()""")
        assert p.is_visible('#raidView')
        assert ev("document.querySelectorAll('#muster use').length===4 && $('battleoverlay').querySelectorAll('.ally').length===9")
        before=ev('JSON.stringify(s)')
        click('#raidView')
        assert ev('JSON.stringify(s)')==before
        assert ev("""()=>{
          const r=$('viewport').getBoundingClientRect(),t=$('map').firstChild.getBoundingClientRect();
          return Math.abs(r.x+r.width/2-t.x-t.width/2)<2 && Math.abs(r.y+r.height/2-t.y-t.height/2)<2
        }""")
        ev("""s.tick=12;Object.assign(realm().battle,{hp:5000,at:54,home:78});step()""")
        assert ev("realm().battle.hit>0 && $('battleoverlay').querySelectorAll('.missile').length>=1")
        ev("""realm().order='Hold';realm().battle.at=42;realm().battle.home=78;step()""")
        assert ev("$('battleoverlay').querySelectorAll('.missile').length===3")
        assert ev("document.querySelector('.spell').getAttribute('d').includes('Q')")
        assert ev("$('battleoverlay').getAnimations({subtree:true}).length===18")
        ev("document.querySelectorAll('#controls button')[2].click()")
        assert ev("$('battleoverlay').getAnimations({subtree:true}).every(a=>a.playbackRate===3)")
        ev("document.querySelectorAll('#controls button')[0].click()")
        p.emulate_media(reduced_motion='reduce')
        p.wait_for_function("$('battleoverlay').getAnimations({subtree:true}).length===0")
        click('#raidView')
        assert ev("Array.from($('battleoverlay').querySelectorAll('use')).every(el=>el.getBBox().width>0)")
        p.locator('#gameframe').screenshot(path='/tmp/raid-'+str(mobile)+'.png')
        ev("realm().battle.hp=1;step()")
        assert 'defeated' in p.inner_text('#raidReport')
        assert ev("!Object.hasOwn(realm(),'stance') && !needsCityMigration(s)")
        ev("step()")
        assert not p.is_visible('#raidView') and ev("!$('battleoverlay').firstChild")
        for at,round_no,outcome in [(78,0,'breached'),(1,23,'retreat')]:
            ev('b=>{realm().battle=b;step()}',dict(at=at,round=round_no,home=0,hp=9999))
            assert outcome in p.inner_text('#raidReport')
        ev("realm().battle.at=-1;stats()")
        assert not p.is_visible('#raidView')
        assert not errors,errors
        print('raids pass, touch =',mobile)

        # Standing orders update both controls immediately but move on ticks only.
        ev("""setSpeed(0);setLayout(true);s.tick=5;
          realm().battle={at:0,home:42,round:0,hp:99999};stats()""")
        p.set_viewport_size(dict(width=320,height=568))
        order=p.locator('#raidOrder')
        assert order.is_visible()
        order.select_option('Defend Hall')
        assert ev("realm().battle.home===42 && !speed && $('muster').lastChild.textContent.includes('Defend Hall')")
        ev('step()')
        assert ev('realm().battle.home===54'),ev('realm().battle')
        order.select_option('Hold')
        ev('step()')
        assert ev('realm().battle.home===54')
        ev("$('muster').lastChild.click()")
        assert order.input_value()=='Defend Hall'
        ev('step()')
        assert ev('realm().battle.home===66')
        ev('step()')
        assert ev('realm().battle.home===78')
        assert 'At Hall' in p.inner_text('#raidReport')
        p.set_viewport_size(dict(width=568,height=320))
        p.wait_for_timeout(120)
        assert ev("""()=>{const r=$('raidOrder').getBoundingClientRect();
          return r.height>=44 && r.right<=innerWidth && r.bottom<=innerHeight &&
          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===$('raidOrder')}""")
        ev("writeSave('ascension-v01');readSave('ascension-v01')")
        assert ev("realm().battle.home===78 && realm().order==='Defend Hall' && !speed")
        order.select_option('Intercept')
        ev('step()')
        assert ev('realm().battle.home!==78')
        ev("""realm().battle.home=42;neighbors(42).forEach(i=>s.tiles[i].building='Wall')""")
        order.select_option('Defend Hall')
        ev('step()')
        assert ev('realm().battle.home===42')
        # Encircled defenders lack line of sight. Let the raid resolve
        # through movement or timeout instead of assuming an instant hit.
        ev('for(let i=0;i<24 && !realm().battle.done;i++)step()')
        assert ev("!!realm().battle.done")
        assert not order.is_visible()
        assert not errors,errors
        print('orders pass',mobile)
        p.close()
