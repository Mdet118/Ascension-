"""Run from the repository root with the same dependencies as realms.py."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for touch in (False, True):
        page = browser.new_page(has_touch=touch, is_mobile=touch,
                                viewport={'width': 390 if touch else 1280, 'height': 820})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        serve(page,lambda:Path('classic.html').read_text())
        page.clock.install()
        page.goto('http://localhost/')
        enter_classic(page)
        ev = page.evaluate
        def click(selector):
            page.locator(selector).evaluate("el=>el.scrollIntoView({block:'center'})")
            (page.tap if touch else page.click)(selector, timeout=5000)
        click('[data-panel=settings]')
        for i in range(1, 4):
            page.select_option('#slot', index=i-1)
            ev('n=>s.r.gold=n', i)
            click('#controls button:nth-child(4)')
        for i in range(1, 4):
            page.select_option('#slot', index=i-1)
            click('#controls button:nth-child(5)')
            assert ev('s.r.gold') == i

        def upload(data):
            page.set_input_files('#importFile', dict(name='world.json', mimeType='application/json', buffer=data))
            page.wait_for_function("!$('importFile').files.length")

        saved = ev('JSON.stringify(s)')
        broken = json.loads(saved)
        broken['tiles'][2]['building'] = 'Unknown'
        upload(json.dumps(broken).encode())
        page.wait_for_function("$('saveNotice').textContent.includes('Invalid')")
        assert ev('JSON.stringify(s)') == saved
        ev('s.r.gold=71;speed=1')
        upload(saved.encode())
        page.wait_for_function('s.r.gold===3 && speed===0')
        assert ev('document.body.scrollWidth <= document.documentElement.clientWidth')
        click('#recover')
        assert ev('s.r.gold') == 71
        page.select_option('#interval', '1')
        page.clock.fast_forward(61000)
        assert ev('localStorage.getItem(autoKey)') is None
        ev('speed=1')
        page.clock.fast_forward(61000)
        ev('speed=0')
        snapshot = ev('localStorage.getItem(autoKey)')
        assert snapshot and ev("JSON.parse(localStorage['ascension-v01']).r.gold") == 1
        page.reload()
        enter_classic(page)
        click('[data-panel=settings]')
        assert ev("$('interval').value") == '1'
        click('#resumeAuto')
        assert ev('JSON.stringify(s)') == snapshot
        page.select_option('#interval', '0')
        ev('speed=1')
        page.clock.fast_forward(61000)
        assert ev('localStorage.getItem(autoKey)') == snapshot
        ev('speed=0;s=fresh();s.tick=47;s.tiles.forEach(t=>{if(!t.building)t.terrain="water"});step()')
        assert ev('!decodeSave(JSON.stringify(s)).realm.battle')
        if not touch:
            ev('s=fresh("Legacy",20);delete s.generation.kingdoms;s.factions=createFactions(100);Object.assign(world()[0],{land:1,power:20,wealth:10});s.tick=23;step()')
            assert ev('world()[0].wealth===8 && world()[0].power===22')
            metrics = page.context.new_cdp_session(page)
            metrics.send("Performance.enable")
            print(ev('''()=>{const start=performance.now();
              for(let i=0;i<2400;i++){step();if(i%24===0)decodeSave(JSON.stringify(s))}
              return performance.now()-start}'''))
            print({m["name"]:m["value"] for m in metrics.send("Performance.getMetrics")["metrics"] if m["name"]=="JSHeapUsedSize"})
            assert ev('world().length===100 && world().every(a=>Number.isFinite(a.wealth)&&a.wealth>=0)')
        ev("speed=0;Storage.prototype.setItem=()=>{throw Error('quota')};void 0")
        before = ev('JSON.stringify(s)')
        click('#controls button:nth-child(5)')
        assert ev('JSON.stringify(s)') == before
        assert 'Original or recovery backup failed. Settlement unchanged.' in page.inner_text('#saveNotice')
        assert not errors, errors
        print('archives pass, touch =', touch)
        page.close()
