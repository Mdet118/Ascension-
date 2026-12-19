"""The game's real-time settings: pace stamp, old-save conversion, speed buttons, fight rounds."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

CHROME = next((c for c in ('/usr/bin/chromium', '/usr/bin/google-chrome') if Path(c).exists()), None)

CHECK = """()=>{
  const out={};
  out.clock={...CLOCK};
  s=fresh('Real');out.pace=s.pace;
  // Speed buttons exist only in free testing mode.
  TEST_UNLIMITED=false;setSpeed(6);out.normal6=speed;setSpeed(0);
  stats();
  const fast=[...document.querySelectorAll('#controls button,#clockControls button')].filter(b=>/^[36]×$/.test(b.textContent));
  out.fastButtons=fast.length;out.fastHidden=fast.every(b=>b.hidden);
  TEST_UNLIMITED=true;setSpeed(6);out.test6=speed;stats();out.fastShownInTest=fast.every(b=>!b.hidden);
  speed=0;TEST_UNLIMITED=false;
  // An old save counts in game hours: jobs in progress are stretched to the new pace, once.
  const old=fresh('Old');delete old.pace;
  old.tiles[10]={...old.tiles[10],building:'House',remaining:3};
  old.research={levels:{},active:{name:'Agriculture',level:1,remaining:24}};
  old.training=[{person:1,type:'Guard',left:2,army:null}];
  const moved=migrateCity(old);
  out.old={pace:moved.pace,remaining:moved.tiles[10].remaining,research:moved.research.active.remaining,left:moved.training[0].left};
  migrateCity(moved);
  out.again={remaining:moved.tiles[10].remaining,research:moved.research.active.remaining,left:moved.training[0].left};
  // Fight rounds come every battleWork ticks, not once an hour.
  s=fresh('Fight');draw();speed=0;
  realm().battle={home:78,at:0,hp:80,statVersion:1,round:0};
  const hour=s.tick,rounds=[];
  for(let i=0;i<CLOCK.battleWork*3;i++){clockStep();rounds.push(realm().battle?.round??-1)}
  out.rounds=rounds;out.sameHour=s.tick===hour;
  // Building: a House takes its scaled time and finishes on the last second.
  s=fresh('Build');draw();speed=0;TEST_UNLIMITED=false;
  const need=constructionDuration('House');out.houseSeconds=need*CLOCK.workMs/1000;
  Object.assign(s.tiles[12],{terrain:'grass',building:'House',remaining:5});draw();
  for(let i=0;i<4;i++)clockStep();out.after4=s.tiles[12].remaining;
  clockStep();out.after5=s.tiles[12].remaining;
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
    assert r['clock'] == {'workMs': 1000, 'workPerHour': 560, 'battleWork': 6}, r['clock']
    assert r['pace'] == 560, r['pace']
    assert r['normal6'] == 1, 'only testing mode may go faster than real time'
    assert r['fastButtons'] >= 2 and r['fastHidden'], r
    assert r['test6'] == 6 and r['fastShownInTest'], r
    assert r['old'] == {'pace': 560, 'remaining': 1680, 'research': 13440, 'left': 6}, r['old']
    assert r['again'] == {'remaining': 1680, 'research': 13440, 'left': 6}, 'converted twice: %s' % r['again']
    assert r['rounds'] == [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3], r['rounds']
    assert r['sameHour'], 'fight rounds must not advance the calendar'
    assert r['houseSeconds'] == 1680, r['houseSeconds']
    assert (r['after4'], r['after5']) == (1, 0), (r['after4'], r['after5'])
    browser.close()
print('real time: pace stamp, old-save conversion, test-only speeds, fight rounds, build time')
