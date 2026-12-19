"""Smoke-test the current game from both supported local test URLs."""
from pathlib import Path
from playwright.sync_api import sync_playwright

from hosting import serve


def check(browser, base, width, height, touch, testing):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=touch, is_mobile=touch)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)

    def check_response(response):
        if not response.ok:
            errors.append(f'{response.status} {response.url}')
        if response.request.resource_type in ('script', 'stylesheet'):
            if 'text/html' in response.headers.get('content-type', ''):
                errors.append(f'HTML returned for {response.url}')

    page.on('response', check_response)
    serve(page, lambda: Path('classic.html').read_text())
    page.goto(base)
    assert not errors, errors
    assert page.evaluate("typeof fixedWorld === 'function' && typeof civilizationNeeds === 'function'")
    tap = page.tap if touch else page.click
    tap('#titleNew')
    page.fill('#kingdomName', 'High Pines')
    if not testing:
        tap('#devMode')
    tap('#beginWorld')
    assert page.evaluate('mapFirst() && !speed && s.tick === 0')
    assert page.evaluate("!guideWorld && s.pop===112 && s.realm.army===24 && s.tiles.length===288")
    assert page.evaluate('[TEST_UNLIMITED, TEST_RECRUIT]') == [testing, testing]
    snapshot = """() => [s.kingdom.name, s.generation, s.tick, s.pop, s.realm.army,
                         s.tiles, s.r, s.factions]"""
    state = page.evaluate(snapshot)
    assert state[0] == 'High Pines' and state[1]['size'] == 48 and len(state[7]) == 9
    tap('#viewSwitch')
    assert page.is_visible('#strategicMap')
    tap('#viewSwitch')
    tap('[data-panel=settings]')
    tap('#controls button:text-is("Save")')
    assert page.evaluate("localStorage.getItem($('slot').value) !== null")
    page.reload()
    tap('#titleLoad')
    tap('#saveChoices button:first-child')
    assert page.evaluate("!$('titleScreen').open && !speed && !scrollX && !scrollY")
    assert page.evaluate(snapshot) == state
    assert not errors, errors
    page.close()
    print('Pages smoke passed', base, width, height, 'testing', testing)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    check(browser, 'http://localhost/Ascension-/', 390, 844, True, True)
    check(browser, 'http://localhost/Ascension-/', 844, 390, True, False)
    check(browser, 'http://localhost/', 1280, 820, False, False)
