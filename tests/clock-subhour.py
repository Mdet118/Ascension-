"""The clock runs work ticks inside each game hour, and real time drives it."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

CHROME = next((c for c in ('/usr/bin/chromium', '/usr/bin/google-chrome') if Path(c).exists()), None)

CHECK = """()=>{
  const out={};
  s=fresh('Sub');TEST_UNLIMITED=true;speed=0;draw();
  CLOCK.workMs=500;CLOCK.workPerHour=4;
  // Count world events: realmTick runs only when an hour ends, jobs run on every work tick.
  let world=0,jobs=0;const rt=realmTick,aj=advanceJobs;
  realmTick=()=>{world++;rt()};advanceJobs=()=>{jobs++;aj()};
  const t0=s.tick;
  clockStep();clockStep();
  out.mid={tick:s.tick-t0,work:s.work,world,jobs};
  clockStep();clockStep();
  out.end={tick:s.tick-t0,work:s.work,world,jobs};
  step();  // finishes the hour in one go: one job pass, not four
  out.step={tick:s.tick-t0,work:s.work,world,jobs};
  // Real time: 500 ms per work tick, 2000 ms per hour, scaled by speed.
  const base=s.tick;let now=1000;clockLast=now;clockAcc=0;speed=1;
  clockFrame(now+500);
  out.frame1={tick:s.tick-base,work:s.work||0};
  clockFrame(now+1500);               // 1000 ms more = 2 work ticks
  out.frame2={tick:s.tick-base,work:s.work||0};
  clockLast=0;clockFrame(60000);       // an hour away adds at most one second
  out.away={tick:s.tick-base,work:s.work||0};
  speed=3;clockLast=100000;clockFrame(100500);  // 3x: 500 ms is 1500 ms of game time
  out.fast={tick:s.tick-base,work:s.work||0};
  speed=0;clockLast=200000;const before=JSON.stringify(s);clockFrame(205000);
  out.paused=before===JSON.stringify(s);
  // Scouts move once, in the middle of the hour.
  s=fresh('Scout');TEST_UNLIMITED=true;draw();clockWorld=s;
  s.frontier=s.frontier||{};s.frontier.scouts=[{id:1}];
  let moved=0;const as=advanceScouts;advanceScouts=()=>{moved++};
  speed=1;clockAcc=0;scoutedAt=-1;clockLast=0;
  clockFrame(500);out.scout1=moved;      // 500 ms of a 2000 ms hour
  clockFrame(1000);out.scout2=moved;     // half way: scouts move
  clockFrame(1500);clockFrame(1900);out.scout3=moved; // still the same hour
  clockFrame(2400);clockFrame(2900);out.scout4=moved;  // next hour's half way point
  advanceScouts=as;
  // (Skills grow once per hour, so the two differ by a few thousandths.)
  // Resources: one hour of work ticks earns what the old single hourly tick earned.
  const hourGain=wph=>{
    s=fresh('Econ');TEST_UNLIMITED=false;speed=0;draw();CLOCK.workPerHour=wph;
    s.r={food:100,wood:100,stone:100,gold:100};const a={...s.r};
    s.tick=7;           // a plain hour: no daily or twelve-hour events land on it
    step();
    return Object.fromEntries(Object.keys(a).map(k=>[k,s.r[k]-a[k]]));
  };
  const one=hourGain(1),many=hourGain(60);
  out.econ={one,many,same:Object.keys(one).every(k=>Math.abs(one[k]-many[k])<.01)};
  return out;
}"""

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    p = browser.new_page(viewport={'width': 1280, 'height': 820})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    serve(p, lambda: Path('classic.html').read_text())
    p.goto('http://localhost/')
    enter_classic(p)
    r = p.evaluate(CHECK)
    assert not errors, errors
    assert r['mid'] == {'tick': 0, 'work': 2, 'world': 0, 'jobs': 2}, r['mid']
    assert r['end'] == {'tick': 1, 'work': None, 'world': 1, 'jobs': 4}, r['end']
    assert r['step'] == {'tick': 2, 'work': None, 'world': 2, 'jobs': 5}, r['step']
    assert r['frame1'] == {'tick': 0, 'work': 1}, r['frame1']
    assert r['frame2'] == {'tick': 0, 'work': 3}, r['frame2']
    assert r['away'] == {'tick': 1, 'work': 1}, r['away']  # capped to 1000 ms = 2 ticks
    assert r['fast'] == {'tick': 2, 'work': 0}, r['fast']  # 3 more work ticks finish the hour
    assert r['paused'], 'a paused clock must not change the game'
    assert (r['scout1'], r['scout2'], r['scout3'], r['scout4']) == (0, 1, 1, 2), r
    assert r['econ']['same'], r['econ']
    assert any(abs(v) > 0 for v in r['econ']['one'].values()), 'the test hour must earn something'
    browser.close()
print('clock sub-hour: work ticks, hour boundary, real-time driver, speed, pause, scouts')
