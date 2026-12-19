"""Incoming-attack warning in a real browser: border flash, popup, jump to the attack, citizens sheltering."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

CHROME = next((c for c in ('/usr/bin/chromium', '/usr/bin/google-chrome') if Path(c).exists()), None)

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    for mobile in (True, False):
        for reduced in (False, True):
            p = browser.new_page(viewport={'width': 390 if mobile else 1280, 'height': 820},
                                 has_touch=mobile, is_mobile=mobile,
                                 reduced_motion='reduce' if reduced else 'no-preference')
            errors = []
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            serve(p, lambda: Path('classic.html').read_text())
            p.goto('http://localhost/')
            enter_classic(p)
            ev = p.evaluate
            click = p.tap if mobile else p.click
            sheltered = "document.querySelectorAll('#crew .sheltering').length"
            figures = "document.querySelectorAll('#crew .citizen').length||document.querySelectorAll('#crew > *').length"

            # Peaceful: nothing flashes, nobody is hiding.
            assert not ev("document.body.classList.contains('under-attack')")
            assert ev("$('attackAlert').hidden")
            assert ev(sheltered) == 0

            # A raid gathers: border, popup with direction, and every citizen figure heads home.
            ev("""s=fresh('Frost');s.tick=47;s.tiles.forEach(t=>t.terrain='grass');draw();step()""")
            assert ev("document.body.classList.contains('under-attack')")
            assert not ev("$('attackAlert').hidden")
            text = ev("$('attackAlert').innerText")
            assert 'Raiders gathering' in text and 'coming from the' in text, text
            assert ev("getComputedStyle($('attackFlash')).display") == 'block'
            assert ev("getComputedStyle($('attackFlash')).pointerEvents") == 'none'
            assert ev(sheltered) > 0
            if reduced:
                # Reduced motion: steady border, citizens are simply indoors.
                assert ev("getComputedStyle($('attackFlash')).animationName") == 'none'
                assert ev("[...document.querySelectorAll('#crew .sheltering')].every(f=>f.style.opacity==='0')")
            else:
                assert ev("$('attackFlash').getAnimations().length>=1")
                assert ev("document.querySelector('#crew .sheltering').getAnimations().length>=1")

            # The popup button takes the camera to the raiders and does not change the game.
            before = ev('JSON.stringify(s)')
            click('#attackAlert button:not(.secondary)')
            assert ev("$('attackAlert').hidden")
            # In a city fight the button opens the full-screen battle view; only that view flag changes.
            assert ev("document.body.classList.contains('battle-mode')") and ev("realm().battle.hud===true")
            ev("delete realm().battle.hud")
            assert ev('JSON.stringify(s)') == before
            ev("battleLeave()")
            assert not ev("document.body.classList.contains('battle-mode')")
            # The same warning is not shown again while the raid stays in the same phase.
            ev('stats()')
            assert ev("$('attackAlert').hidden")
            # Dismiss works too.
            ev("realm().battle.round=25;stats()")
            assert not ev("$('attackAlert').hidden") and 'Raiders attacking' in ev("$('attackAlert').innerText")
            click('#attackAlert button.secondary')
            assert ev("$('attackAlert').hidden")
            assert ev("document.body.classList.contains('under-attack')"), 'border stays while the threat lasts'

            # Raid over: everything returns to normal and citizens go back to work.
            ev("realm().battle=null;stats()")
            assert not ev("document.body.classList.contains('under-attack')")
            assert ev("$('attackAlert').hidden")
            assert ev(sheltered) == 0
            assert ev("getComputedStyle($('attackFlash')).display") == 'none'

            # A rival army marching on the capital from the north-east opens the world map there.
            ev("""()=>{
              const cap=capitalIndex();s.conquest.land[cap]=0;
              s.conquest.marches=[{key:1,from:cap-4*48+6,id:cap,eta:s.tick+12,duration:12}];stats();
            }""")
            text = ev("$('attackAlert').innerText")
            assert 'Rival army approaching' in text and 'north-east' in text and '12h' in text, text
            assert ev(sheltered) == 0, 'a distant army does not send citizens indoors yet'
            click('#attackAlert button:not(.secondary)')
            assert ev("document.body.classList.contains('world-view')")
            assert ev("""()=>{const cap=capitalIndex(),from=cap-4*48+6,n=worldWidth();
              return strategic.x===from%n+.5 && strategic.y===Math.floor(from/n)+.5}""")
            # Arrival within six hours sends citizens home.
            ev("""()=>{s.conquest.marches[0].eta=s.tick+3;stats()}""")
            ev("setWorldView(false)")
            ev("stats()")
            assert ev(sheltered) > 0
            ev("s.conquest.marches=[];stats()")
            assert not ev("document.body.classList.contains('under-attack')")

            assert not errors, errors
            p.close()
    browser.close()
print('attack alert browser checks passed on phone and desktop, normal and reduced motion')
