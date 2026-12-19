"""A held drag must reverse immediately after overshooting any World edge."""
from pathlib import Path

from playwright.sync_api import sync_playwright
from hosting import serve


def check(browser, width, height, touch):
    p = browser.new_page(viewport=dict(width=width, height=height), has_touch=touch,
                         is_mobile=touch, device_scale_factor=3 if touch else 1)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    serve(p, lambda: Path('classic.html').read_text())
    p.goto('http://localhost/Ascension-/')
    tap = p.tap if touch else p.click
    tap('#titleNew')
    tap('#beginWorld')
    before = p.evaluate('JSON.stringify(s)')
    tap('#viewSwitch')
    x, y = width // 2, height // 2
    client = p.context.new_cdp_session(p)

    def fingers(kind, *points):
        client.send('Input.dispatchTouchEvent', dict(type='touch' + kind, touchPoints=[
            dict(x=a, y=b, id=i+1) for i, (a, b) in enumerate(points)]))

    if touch:
        fingers('Start', (x-32, y), (x+32, y))
        fingers('Move', (x-60, y), (x+60, y))
        fingers('End')
        assert p.evaluate('strategic.scale') == 101.25

    for dx, dy in [(0, 1), (0, -1), (1, 0), (-1, 0), (1, -1)]:
        # Set only the starting pose. Exercise the actual pointer capture and clamps.
        pose = '[strategic.x,strategic.y,strategic.scale]'
        p.evaluate("""([dx,dy])=>{
            const edge=d=>d>0?.5:d<0?worldWidth()-.5:worldWidth()/2;
            strategic.x=edge(dx);strategic.y=edge(dy);updateWorldView(true)
        }""", [dx, dy])
        a, b, scale = p.evaluate(pose)
        if touch:
            fingers('Start', (x, y))
            fingers('Move', (x+96*dx, y+96*dy))
        else:
            p.mouse.move(x, y)
            p.mouse.down()
            p.mouse.move(x+96*dx, y+96*dy)
        p.wait_for_function("() => new Promise(r => requestAnimationFrame(()=>r(true)))")
        assert p.evaluate(pose) == [a, b, scale]
        if touch:
            fingers('Move', (x+48*dx, y+48*dy))
            fingers('End')
        else:
            p.mouse.move(x+48*dx, y+48*dy)
            p.mouse.up()
        u, v, zoom = p.evaluate(pose)
        assert zoom == scale
        assert abs((u-a)*scale-48*dx) < 1 and abs((v-b)*scale-48*dy) < 1, (dx, dy, u, v)
    assert p.evaluate('JSON.stringify(s)') == before
    assert p.evaluate('!scrollX && !scrollY && !speed && strategic.pending===null')
    assert not errors, errors
    print('Edge reversal pass', width, height)
    p.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for args in [(390, 844, True), (844, 390, True), (1280, 820, False)]:
        check(browser, *args)
