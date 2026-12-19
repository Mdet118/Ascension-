"""The simulation step is deterministic and made of phases that can run on their own.

The real-time clock will run these phases separately, so running them by hand in order must give
exactly the same game as step(), and the same seed must always give the same game.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

CHROME = next((c for c in ('/usr/bin/chromium', '/usr/bin/google-chrome') if Path(c).exists()), None)

SETUP = """seed=>{
  CLOCK.workPerHour=1;CLOCK.workMs=2000;CLOCK.battleWork=0;  // the old one-tick-per-hour clock
  s=fresh(seed);TEST_UNLIMITED=false;speed=0;
  s.r={food:900,wood:900,stone:900,gold:900};
  for(const k of classes)troops()[k]+=3;realm().army+=12;
  const open=s.tiles.map((t,i)=>i).filter(i=>!s.tiles[i].building&&s.tiles[i].terrain==='grass'&&i%7===0).slice(0,6);
  for(const i of open){s.tiles[i].building='House';s.tiles[i].remaining=3}
  draw();
}"""
RUN = """steps=>{for(let i=0;i<steps;i++){step();if(i%400===399)s.r={food:900,wood:900,stone:900,gold:900}}return JSON.stringify(s)}"""
# The same hour, with each phase called by hand in the documented order.
MANUAL = """steps=>{
  for(let i=0;i<steps;i++){
    s.tick++;advanceJobs();realmTick();livingTick();accrueEconomy();advanceConstruction();
    districtGrowthTick();dailyEvents();stats();
    if(i%400===399)s.r={food:900,wood:900,stone:900,gold:900};
  }
  return JSON.stringify(s);
}"""

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

    def play(runner, seed='Clock'):
        p = browser.new_page(viewport={'width': 1280, 'height': 820})
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        serve(p, lambda: Path('classic.html').read_text())
        p.goto('http://localhost/')
        enter_classic(p)
        p.evaluate(SETUP, seed)
        state = p.evaluate(runner, 960)  # 40 game days, with raids
        assert not errors, errors
        p.close()
        return state

    first = play(RUN)
    assert first == play(RUN), 'the same seed must play out identically'
    assert first != play(RUN, 'Other'), 'a different seed must differ'
    assert first == play(MANUAL), 'running the phases by hand must equal step()'
    browser.close()
print('clock phases: deterministic, and phase-by-phase equals step() over 960 steps')
