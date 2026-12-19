"""Changing a paused battle order must release the previous animated SVG."""
from pathlib import Path

from playwright.sync_api import sync_playwright
from hosting import serve


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True,
                            is_mobile=True, reduced_motion='no-preference')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    serve(page, lambda: Path('classic.html').read_text())
    page.goto('http://localhost/Ascension-/')
    page.tap('#titleNew')
    page.fill('#seed', 'Juniper')
    page.tap('#beginWorld')
    ev = page.evaluate
    ev('s.tick=47;step();step()')
    assert ev('!speed && realm().battle.round===1')
    client = page.context.new_cdp_session(page)

    def nodes():
        client.send('HeapProfiler.collectGarbage')
        return client.send('Memory.getDOMCounters')['nodes']

    initial = nodes()
    ev("""for(let i=0;i<120;i++)setArmyOrder(i%2?'Hold':'Intercept')""")
    final = nodes()
    print('Paused raid DOM nodes after collection', initial, final)
    # Allow transient browser bookkeeping, but not 120 detached battle frames.
    assert final < initial + 1000
    assert ev("!speed && s.tick===49 && realm().order==='Hold'")
    assert ev("""()=>{
        const overlay=$('battleoverlay'), motion=overlay.getAnimations({subtree:true});
        if(!motion.length || motion.some(a=>a.playbackRate!==0))return false;
        realm().battle=null;
        battleRender();
        return !overlay.firstChild && motion.every(a=>a.playState==='idle');
    }""")
    assert not errors, errors
    browser.close()
