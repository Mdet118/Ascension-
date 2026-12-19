"""Campaign battles use real mixed armies: the clash decides who wins, for rivals and for you."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

CHROME = next((c for c in ('/usr/bin/chromium', '/usr/bin/google-chrome') if Path(c).exists()), None)

# One rival marches on another rival's home. `forced` says what the stubbed clash decides.
RIVAL = """forced=>{
  s=fresh('War');const war=startConquest(),g=s.generation;
  const calls=[];const real=Clash.resolveClash;
  Clash.resolveClash=o=>{calls.push(o);const r=real(o);return forced===null?r:{...r,attackerWon:forced}};
  const [homeId,fi]=Object.entries(g.homes).find(([id,i])=>i===1)||Object.entries(g.homes)[1];
  const id=Number(homeId),def=fi+1,key=def===1?2:1,ai=s.factions[key-1];
  const from=war.land.findIndex(v=>v===-1);
  war.land[from]=key;ai.power=60;ai.fieldAt=from;s.factions[def-1].power=30;
  war.marches=[{key,from,id,eta:s.tick,def,duration:18}];
  conquestTick();
  Clash.resolveClash=real;
  return {calls:calls.length,ownerIsAttacker:war.land[id]===key,ownerIsDefender:war.land[id]===def,
    first:calls[0]&&{a:calls[0].attackers.extra,d:calls[0].defenders.extra,ad:calls[0].attackers.style,dd:calls[0].defenders.style}};
}"""

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    p = browser.new_page(viewport={'width': 1100, 'height': 800})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    serve(p, lambda: Path('classic.html').read_text())
    p.goto('http://localhost/')
    enter_classic(p)
    won = p.evaluate(RIVAL, True)
    lost = p.evaluate(RIVAL, False)
    assert won['calls'] >= 1 and won['first']['a'] > 0 and won['first']['d'] > 0, won
    assert won['first']['ad'] in ('Aggressive','Defensive','Expansionist','Economic'), 'armies follow the ruler style'
    assert won['ownerIsAttacker'], 'when the clash goes to the attacker the city falls'
    assert lost['ownerIsDefender'] and not lost['ownerIsAttacker'], 'when the defender wins the city holds'
    assert not errors, errors
    browser.close()
print('war armies: rival campaigns are decided by real army clashes')
