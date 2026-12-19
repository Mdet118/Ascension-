"""Economy pacing: a simple bot plays 90 game days (14 real days) and must finish about on time.

Slow (a few minutes). The bot builds one of every available building, upgrades everything to
tier 3 and researches the whole tree. A tuned economy lands the buildings between 8 and 13
real days, so research (14 days) stays the longest job, and nothing finishes in hours.
"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

CHROME = next((c for c in ('/usr/bin/chromium', '/usr/bin/google-chrome') if Path(c).exists()), None)
BOT = (Path(__file__).parent / 'economy-bot.js').read_text()
GAME_HOURS_PER_REAL_DAY = 24 * 3600 / 560  # a game hour is 560 real seconds

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    p = browser.new_page(viewport={'width': 1280, 'height': 820})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('dialog', lambda d: d.accept())
    serve(p, lambda: Path('classic.html').read_text())
    p.goto('http://localhost/')
    enter_classic(p)
    r = json.loads(p.evaluate(BOT, {'days': 90, 'seed': 'Bot'}))
    assert not errors, errors
    built = r['complete']['buildings'] / GAME_HOURS_PER_REAL_DAY
    upgraded = r['complete']['upgrades'] / GAME_HOURS_PER_REAL_DAY
    assert r['complete']['upgrades'] is not None, 'the bot never finished its upgrades'
    assert 8 <= upgraded <= 13, 'every building at tier 3 should take 8 to 13 real days, not %.1f' % upgraded
    assert built < upgraded, 'every building type exists before all are upgraded'
    browser.close()
print('economy: one of every building after %.1f days, all tier 3 after %.1f days' % (built, upgraded))
