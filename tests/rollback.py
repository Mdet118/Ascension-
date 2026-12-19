"""Preserve the original kingdom through autosave, Recovery replacement and reload."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for touch in (True,False):
        p=browser.new_page(viewport=dict(width=390 if touch else 1280,height=720),
                           has_touch=touch,is_mobile=touch)
        p.clock.install()
        p.set_default_timeout(5000)
        errors=[]
        prompts=[]
        def confirm(d):
            prompts.append(d.message)
            d.accept()
        p.on('dialog',confirm)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        serve(p,lambda:Path('classic.html').read_text())
        p.goto('http://localhost/Ascension-/')
        ev=p.evaluate
        tap=p.tap if touch else p.click
        tap('#titleNew')
        p.fill('#seed','Alder')
        tap('#beginWorld')
        tap('[data-panel=settings]')
        p.select_option('#interval','1')
        # Load a pre-expansion save twice with different stock, exercising
        # the real migration and the independent original-kingdom archive.
        ev("""s=fresh('Alder',20);s.tiles.length=144;delete s.capitalGrid;
            draw();s.tick=47;step();writeSave('ascension-v01')""")
        original=ev('JSON.stringify(s)')
        ev("readSave('ascension-v01')")
        migrated=ev('JSON.stringify(s)')
        assert ev("cityRows()===24 && originalKeys().length===1")
        tap('[data-panel=realm]')
        tap('#expandCity')
        assert 'Recovery' in prompts[0] and 'Autosave' in prompts[0]
        assert ev('originalKeys().length===1 && cityRows()===26')
        ev('setSpeed(1)')
        p.clock.fast_forward(61000)
        ev('setSpeed(0)')
        assert ev('decodeSave(localStorage.getItem(autoKey)).capitalGrid.height===26')
        ev('expandCapital()')
        assert ev('decodeSave(localStorage.getItem(recoveryKey)).capitalGrid.height===26')
        assert ev("localStorage['ascension-v01']")==original
        ev("const copy=JSON.parse(localStorage['ascension-v01']);copy.r.gold+=1;localStorage['ascension-v01-2']=JSON.stringify(copy);readSave('ascension-v01-2');expandCapital()")
        assert ev('originalKeys().length===2')
        p.reload()
        tap('#titleLoad')
        tap('#saveChoices button:nth-child(4)')
        tap('[data-panel=settings]')
        tap('#originals summary')
        p.wait_for_selector('#originalList p:nth-child(2)')
        assert p.locator('#originalList p').count()==2
        with p.expect_download() as download:
            tap('#originalList p:last-child button:last-child')
        assert download.value.path().read_text()==original
        tap('#originalList p:last-child button:first-child')
        assert ev('JSON.stringify(s)')==migrated
        assert ev('!speed && confirmManualSave && cityRows()===24 && originalKeys().length===2')
        ev('expandCapital()')
        assert ev('originalKeys().length===2')
        assert not errors,errors
        print('rollback pass',touch)
        p.close()
