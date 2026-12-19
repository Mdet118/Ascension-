"""Army groups in the real game: recruiting, save round trip, old-save migration, army panel."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

CHROME = next((c for c in ('/usr/bin/chromium', '/usr/bin/google-chrome') if Path(c).exists()), None)

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    for mobile in (True, False):
        p = browser.new_page(viewport={'width': 390 if mobile else 1280, 'height': 820},
                             has_touch=mobile, is_mobile=mobile)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        serve(p, lambda: Path('classic.html').read_text())
        p.goto('http://localhost/')
        enter_classic(p)
        ev = p.evaluate

        # Recruit a mixed army: it forms one group per class, within the group limit.
        ev("""()=>{
          s=fresh('Frost');s.tiles.forEach(t=>t.terrain='grass');draw();
          for(const k of classes)enlist(k,20);
          if(!createCommander())throw Error('no commander');
          const a=fieldArmies()[0];
          if(!transferArmy(a,'Guard',6)||!transferArmy(a,'Archer',2))throw Error('transfer failed');
        }""")
        groups = ev("fieldArmies()[0].groups.map(g=>[g.id,g.units.Guard,g.units.Archer,g.units.Cavalry,g.units.Mage])")
        assert groups == [[1, 6, 0, 0, 0], [2, 0, 2, 0, 0]], groups
        assert ev("commanderCapacity(fieldArmies()[0])") == 90, 'army capacity is groups times group size (3 x 30 at level 1)'

        # Recruiting more soldiers joins the matching group; the totals never drift.
        ev("transferArmy(fieldArmies()[0],'Guard',2)")
        assert ev("fieldArmies()[0].groups.map(g=>g.units.Guard+g.units.Archer)") == [8, 2]
        assert ev("(()=>{const a=fieldArmies()[0];return classes.every(k=>a.groups.reduce((n,g)=>n+g.units[k],0)===a.units[k])})()")

        # Casualties are taken from the groups.
        ev("(()=>{const a=fieldArmies()[0];a.units.Guard-=3;realm().units.Guard-=3;realm().army-=3})()")
        assert ev("fieldArmies()[0].groups.map(g=>g.units.Guard+g.units.Archer)") == [5, 2]

        # The army panel lists the groups.
        ev("showArmyManagement()")
        text = ev("document.querySelector('dialog[open]').innerText")
        assert 'Groups 2/3 · up to 30 soldiers each' in text, text
        assert 'Group 1 · 5 Guard · 5/30' in text and 'Group 2 · 2 Archer · 2/30' in text, text
        ev("document.querySelector('dialog[open]').close()")

        # A saved game keeps its groups.
        raw = ev("JSON.stringify(s)")
        assert '"groups"' in raw
        ev("raw=>{const next=decodeSave(raw);if(!next)throw Error('save rejected');enterWorld(next,false,false,raw)}", raw)
        assert ev("fieldArmies()[0].groups.map(g=>g.units.Guard+g.units.Archer)") == [5, 2]

        # An older save with no groups gains them on load without losing a soldier.
        old = ev("""()=>{const o=JSON.parse(JSON.stringify(s));o.frontier.armies.forEach(a=>delete a.groups);return JSON.stringify(o)}""")
        assert '"groups"' not in old
        ev("raw=>{const next=decodeSave(raw);if(!next)throw Error('old save rejected');enterWorld(next,false,false,raw)}", old)
        assert ev("fieldArmies()[0].groups.map(g=>g.units.Guard+g.units.Archer)") == [5, 2]
        assert ev("fieldArmies()[0].units.Guard")==5 and ev("fieldArmies()[0].units.Archer")==2

        # A save whose group counts disagree with the army is repaired, not trusted.
        bad = ev("""()=>{const o=JSON.parse(JSON.stringify(s));o.frontier.armies[0].groups[0].units.Guard=99;return JSON.stringify(o)}""")
        ev("raw=>{const next=decodeSave(raw);if(!next)throw Error('save rejected');enterWorld(next,false,false,raw)}", bad)
        assert ev("fieldArmies()[0].groups.reduce((n,g)=>n+g.units.Guard,0)") == 5

        # A save with malformed groups is rejected like any other corrupt field.
        broken = ev("""()=>{const o=JSON.parse(JSON.stringify(s));o.frontier.armies[0].groups=[{id:1,units:{Guard:'many'}}];return JSON.stringify(o)}""")
        assert ev("raw=>{try{return !decodeSave(raw)}catch{return true}}", broken)

        assert not errors, errors
        p.close()
    browser.close()
print('army group browser checks passed on phone and desktop')
