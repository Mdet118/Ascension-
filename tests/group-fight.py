"""Group fights in the city: drills cost nothing, real raids write losses back, saves survive."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

CHROME = next((c for c in ('/usr/bin/chromium', '/usr/bin/google-chrome') if Path(c).exists()), None)

SETUP = """()=>{
  s=fresh('Fight');TEST_UNLIMITED=false;speed=0;
  createCommander();const a=fieldArmies()[0];
  troops().Guard=14;troops().Archer=6;realm().army=20;
  a.units.Guard=10;a.units.Archer=0;
  s.r={food:300,wood:200,stone:200,gold:200};
  draw();stats();
}"""
SNAP = """()=>JSON.stringify({troops:troops(),army:realm().army,xp:realm().xp,wins:realm().wins,raids:realm().raids,units:fieldArmies()[0].units,groups:fieldArmies()[0].groups,food:s.r.food})"""
RUN = """max=>{let n=0;while(realm().battle&&n++<max)clockStep();return n}"""

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    for width, height, touch in [(390, 664, True), (1280, 820, False)]:
        p = browser.new_page(viewport={'width': width, 'height': height}, has_touch=touch, is_mobile=touch)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('dialog', lambda d: d.accept())
        serve(p, lambda: Path('classic.html').read_text())
        p.goto('http://localhost/')
        enter_classic(p)
        ev = p.evaluate
        ev(SETUP)

        # The button opens a picker; a drill starts with the real defenders: two ally groups here.
        assert ev("$('simulateBattle').hidden===false"), 'the drill button is always available'
        ev("$('simulateBattle').click()")
        assert ev("document.getElementById('drillDialog').open")
        ev("document.querySelector('#drillChoices button:nth-child(2)').click()")  # even match
        assert ev("!!realm().battle?.fight && realm().battle.drill===true")
        before = ev(SNAP)
        assert ev("realm().battle.fight.groups.filter(g=>g.side==='ally').length")==2
        assert ev("realm().battle.fight.groups.filter(g=>g.side==='foe').reduce((n,g)=>n+GroupBattle.groupCount(g),0)")==ev("realm().battle.fight.groups.filter(g=>g.side==='ally').reduce((n,g)=>n+GroupBattle.groupCount(g),0)")
        assert ev("document.body.classList.contains('battle-mode') && getComputedStyle(document.querySelector('#battleHud')).display==='block' && !document.querySelector('#mainnav').offsetParent")
        # Nobody is warned about a drill: no alert, nobody runs home.
        assert not ev("attackAlertState(s,attackGeometry())"), 'a drill must not raise the attack alert'

        # Pause stops it, double speed doubles it.
        ev("fightRate=0");r0 = ev("realm().battle.round")
        ev("for(let i=0;i<10;i++)clockStep()")
        assert ev("realm().battle.round")==r0, 'a paused fight must not move'
        ev("fightRate=1");ev("for(let i=0;i<10;i++)clockStep()")
        assert ev("realm().battle.round")==r0+10, 'normal speed is one step a second'
        ev("fightRate=2");ev("for(let i=0;i<10;i++)clockStep()")
        assert ev("realm().battle.round")==r0+30, 'double speed is two steps a second'
        ev("fightRate=.5");ev("for(let i=0;i<10;i++)clockStep()")
        assert ev("realm().battle.round")==r0+35, 'half speed is one step every two seconds'
        ev("fightRate=1")

        # Orders: after the raiders form up, a group can be picked and sent somewhere.
        ev("while(realm().battle.fight.muster>0)clockStep()")
        ev("pickGroup(110)")
        assert ev("fightPick===110")
        tile = ev("fightSpots(realm().battle.fight.groups.find(g=>g.id===110).at,6,true)[3]")
        assert ev("fightTap(%d)" % tile), 'tapping a tile sends the picked group there'
        assert ev("realm().battle.fight.groups.find(g=>g.id===110).order.kind")=='move'
        ev("clockStep();clockStep();clockStep();clockStep();clockStep()")
        assert ev("realm().battle.fight.groups.find(g=>g.id===110).order.to")==tile

        # Save in the middle of a fight, load it back, and carry on.
        mid = ev("JSON.stringify(s)")
        ev("s=decodeSave(%r)" % mid)
        assert ev("!!realm().battle.fight && GroupBattle.groupCount(realm().battle.fight.groups[0])>0")
        ev("draw();stats()")

        # Play it out. A drill must cost nothing at all.
        n = ev(RUN, 1500)
        assert not ev("realm().battle"), 'the drill must end (took %d s)' % n
        after = ev(SNAP)
        for key in ('troops','army','xp','wins','raids','units','groups'):
            import json
            assert json.loads(before)[key]==json.loads(after)[key], ('a drill changed '+key, before, after)
        assert not errors, errors

        # The battle HUD: deploy by tapping a card, then a green tile; start early; results card; continue.
        ev(SETUP);ev("startDrill('even')")
        assert ev("!!document.querySelector('#battleHud .bh-tray .card')"), 'a card per defender group'
        ev("document.querySelector('#battleHud .bh-tray .card').click()")
        assert ev("fightPick!=null && !document.querySelector('#battleHud .bh-orders:not(.bh-all)').hidden"), 'picking a card shows the orders'
        zone = ev("realm().battle.fight.zone")
        assert len(zone)>5
        far = ev("realm().battle.fight.zone[realm().battle.fight.zone.length-1]")
        assert ev("fightTap(%d)" % far) and ev("realm().battle.fight.groups.find(g=>g.id===fightPick).at")==far, 'deploying places the group at once'
        outside = ev("s.tiles.findIndex((t,i)=>!realm().battle.fight.zone.includes(i)&&raidPassable(i,true))")
        before_at = ev("realm().battle.fight.groups.find(g=>g.id===fightPick).at")
        ev("fightTap(%d)" % outside)
        assert ev("realm().battle.fight.groups.find(g=>g.id===fightPick).at")==before_at, 'cannot deploy outside the zone'
        assert ev("document.querySelector('#bhStart').offsetParent!==null")
        ev("document.querySelector('#bhStart').click()")
        assert ev("realm().battle.fight.muster")==0, 'Start battle ends the forming-up wait'
        ev("document.querySelector('[data-order=advance]').click()")
        assert ev("realm().battle.fight.groups.find(g=>g.id===fightPick).order.kind")=='attack'
        assert ev("realm().battle.fight.foeArmy.faction.length>0 && realm().battle.fight.foeArmy.commander.level>=1"), 'raiders come from a named kingdom with a commander'
        assert ev("document.querySelector('#battleHud .bh-side.foe .lab').textContent")==ev("realm().battle.fight.foeArmy.faction")
        ev("document.querySelector('[data-all=hold]').click()")
        ev("document.querySelector('[data-all=advance]').click()")
        assert ev("fightGroups('ally').every(g=>g.order.kind==='attack')"), 'All advance orders every group'
        ev("document.querySelector('#bhRally').click()")
        assert ev("realm().battle.fight.rally.bonus>0 && document.querySelector('#bhRally').disabled"), 'rally boosts and then cools down'
        assert ev("fightMods(null,realm().battle.fight).ally.damage")>=.2
        for _ in range(61): ev("clockStep()")
        assert ev("rallyReady(realm().battle.fight)"), 'rally comes back after its cooldown'
        ev("realm().battle.fight.groups.filter(g=>g.side==='foe').forEach(g=>{g.units.Raider=0;g.pool.Raider=0})")
        ev("clockStep();clockStep()")
        assert ev("realm().battle.done")=='Fallen'
        assert ev("!document.querySelector('#battleHud .bh-result').hidden && document.querySelector('#battleHud .bh-result').innerText.includes('Victory') && document.querySelector('#battleHud .bh-result').innerText.includes('DRILL')")
        ev("document.querySelector('#bhContinue').click()")
        assert not ev("realm().battle") and not ev("document.body.classList.contains('battle-mode')")
        assert not errors, errors

        # Walls and towers hold soldiers; reserves wait; towers shoot.
        ev(SETUP)
        ev("""()=>{s.tick=24*15;const h=hallSite(),c=tileColumn(h),r=tileRow(h),idx=(x,y)=>y*cityWidth+x;
          for(let dx=-3;dx<=3;dx++){const t=s.tiles[idx(c+dx,r+3)];t.terrain='grass';t.building=dx===0?'Watchtower':'Wall';delete t.remaining}
          draw()}""")
        # Without a ramp nobody can climb: the walls are not manned.
        ev("startDrill('even')")
        assert ev("realm().battle.fight.walls.length")==0, 'no ramp, no climbing'
        ev("pickGroup(110)")
        assert not ev("fightTap(%d)" % ev("(()=>{const h=hallSite();return tileRow(h)*0+ (tileRow(h)+3)*cityWidth+tileColumn(h)-3})()")) or ev("realm().battle.fight.groups.find(g=>g.id===110).at")!=ev("(()=>{const h=hallSite();return (tileRow(h)+3)*cityWidth+tileColumn(h)-3})()")
        ev("realm().battle=null;battleRender()")
        # A ramp has to touch a wall; building it opens the stretch of wall beside it.
        assert ev("(()=>{const h=hallSite(),i=(tileRow(h)+3)*cityWidth+tileColumn(h)-4;return [rampNearWall(i),rampNearWall(hallSite()+1)]})()")==[True,False]
        ev("""()=>{const h=hallSite(),i=(tileRow(h)+3)*cityWidth+tileColumn(h)-4;s.tiles[i].terrain='grass';s.tiles[i].building='Ramp';delete s.tiles[i].remaining;draw();startDrill('even')}""")
        assert ev("realm().battle.fight.walls.length>=6 && realm().battle.fight.towers.length===1"), 'a ramp opens the wall beside it'
        assert ev("realm().battle.fight.groups.find(g=>g.id===190)?.pending===true"), 'the garrison waits as the reserve'
        wall = ev("realm().battle.fight.walls[0]")
        ev("pickGroup(110)")
        assert ev("rampartCapacity(%d)" % wall)==15
        assert ev("fightTap(%d)" % wall) and ev("realm().battle.fight.groups.find(g=>g.id===110).at")==wall, 'a group can man a wall'
        ev("realm().battle.fight.groups.find(g=>g.id===110).units.Guard=40")
        ev("realm().battle.fight.groups.find(g=>g.id===110).at=realm().battle.fight.zone[0]")
        ev("fightTap(%d)" % wall)
        assert ev("realm().battle.fight.groups.find(g=>g.id===110).at")!=wall, 'a wall only holds so many'
        ev("realm().battle.fight.groups.find(g=>g.id===110).units.Guard=10")
        ev("fightTap(%d)" % wall)
        assert ev("document.querySelector('#battleHud .card.sel .od').textContent")=='On wall'
        # Melee raiders cannot touch them.
        ev("realm().battle.fight.groups.filter(g=>g.side==='foe').forEach(g=>{g.units={Guard:12};g.pool={Guard:1200}})")
        ev("realm().battle.fight.groups.filter(g=>g.side==='foe').slice(1).forEach(g=>{g.units={Guard:0};g.pool={Guard:0};g.routed=true})")
        pool0 = ev("realm().battle.fight.groups.find(g=>g.id===110).pool.Guard")
        ev("realm().battle.fight.muster=0")
        for _ in range(80): ev("clockStep()")
        assert ev("realm().battle.fight.groups.find(g=>g.id===110).pool.Guard")==pool0, 'melee cannot hurt soldiers on a wall'
        assert ev("(realm().battle.fight.towers||[]).length")==1
        # The reserve can be sent in by hand.
        if ev("realm().battle&&!realm().battle.done&&realm().battle.fight.groups.find(g=>g.id===190)?.pending"):
            ev("pickGroup(190)")
            assert ev("[...document.querySelectorAll('#battleHud .bh-orders:not(.bh-all) button')].filter(b=>!b.hidden).map(b=>b.textContent).join()")=='Send in'
            ev("document.querySelector('[data-order=release]').click()")
            assert ev("realm().battle.fight.groups.find(g=>g.id===190).pending")==False
        ev("realm().battle=null;battleRender()")
        assert not errors, errors

        # Soldiers can climb a ramp during the fight, and you can build ramps from the menu.
        ev(SETUP)
        ev("""()=>{TEST_UNLIMITED=true;const h=hallSite(),c=tileColumn(h),r=tileRow(h),idx=(x,y)=>y*cityWidth+x;
          for(let dx=-3;dx<=3;dx++){const t=s.tiles[idx(c+dx,r+3)];t.terrain='grass';t.building='Wall';delete t.remaining}
          draw()}""")
        far = ev("(()=>{const h=hallSite();return (tileRow(h)+4)*cityWidth+tileColumn(h)+9})()")
        near_wall = ev("(()=>{const h=hallSite();return (tileRow(h)+3)*cityWidth+tileColumn(h)-4})()")
        ev("selected='Ramp';placing=true")
        ev("place(%d,true)" % far)
        assert ev("s.tiles[%d].building" % far)!='Ramp', 'a ramp must touch a wall'
        ev("place(%d,true)" % near_wall)
        assert ev("s.tiles[%d].building" % near_wall)=='Ramp', 'a ramp can be built beside a wall'
        ev("placing=false;selected=null;startDrill('even')")
        target = ev("(()=>{const h=hallSite();return (tileRow(h)+3)*cityWidth+tileColumn(h)-2})()")
        ev("realm().battle.fight.muster=0;realm().battle.fight.groups.filter(g=>g.side==='foe').forEach(g=>{g.pending=true;g.releaseAt=9999})")
        ev("pickGroup(110)")
        assert ev("fightTap(%d)" % target) and ev("realm().battle.fight.groups.find(g=>g.id===110).order.kind")=='move'
        for _ in range(120): ev("clockStep()")
        assert ev("realm().battle.fight.groups.find(g=>g.id===110).at")==target, 'the group walked up the ramp onto the wall'
        ev("realm().battle=null;battleRender()")
        assert not errors, errors

        # A real raid: soldiers can be lost and the losses reach the army, the groups and the totals.
        ev(SETUP)
        ev("s.tick=47;step()")
        assert ev("!!realm().battle?.fight && !realm().battle.drill"), 'a raid on the hour must start a group fight'
        ev("realm().battle.fight.groups.filter(g=>g.side==='foe').forEach(g=>{g.units.Raider=60;g.pool.Raider=60*unitStats.Raider.hp;g.start=60})")
        assert not ev("document.body.classList.contains('battle-mode')"), 'a real raid does not take over the screen until you choose to defend'
        ev("battleEnter()");assert ev("document.body.classList.contains('battle-mode')")
        ev("document.querySelector('#bhBack').click()");assert not ev("document.body.classList.contains('battle-mode')")
        ev("()=>{window.__w=-1;window.__o=finishGroupFight;finishGroupFight=function(q,b,r){window.__o(q,b,r);window.__w=b.wounded}}")
        ev(RUN, 2000)
        assert not ev("realm().battle")
        assert ev("window.__w")>=0, 'wounded are counted when a raid ends'
        ev("fieldArmies();")
        assert ev("fieldArmies()[0].units.Guard+fieldArmies()[0].units.Archer+fieldArmies()[0].units.Cavalry+fieldArmies()[0].units.Mage")<=ev("realm().army"), 'army never exceeds the total'
        assert ev("Object.values(troops()).reduce((a,b)=>a+b,0)")==ev("realm().army"), 'totals agree after losses'
        assert ev("realm().raids")==1
        assert ev("realm().wins")==1 or ev("s.r.food")<300, 'a won raid counts, a lost one costs food'
        assert ev("(fieldArmies()[0].groups||[]).reduce((n,g)=>n+Object.values(g.units).reduce((x,y)=>x+y,0),0)")==ev("Object.values(fieldArmies()[0].units).reduce((a,b)=>a+b,0)"), 'groups agree with the army after losses'
        # A drill pretends to wreck a gate; the real gate is untouched. A real raid really breaks it.
        ev(SETUP)
        gate = ev("(()=>{const i=s.tiles.findIndex((t,j)=>!t.building&&t.terrain==='grass'&&j>40);Object.assign(s.tiles[i],{building:'Gate'});delete s.tiles[i].remaining;return i})()")
        broke = ev("(()=>{const b={drill:true,fight:{}};const c=fightContext(b);return [c.breach(%d,1e6),s.tiles[%d].building,b.fight.opened.includes(%d)]})()" % (gate,gate,gate))
        assert broke==[True,'Gate',True], broke
        real = ev("(()=>{const b={fight:{}};const c=fightContext(b);return [c.breach(%d,1e6),s.tiles[%d].building]})()" % (gate,gate))
        assert real[0] is True and real[1]!='Gate', real
        assert not errors, errors
        p.close()
    browser.close()
print('group fight: drill costs nothing, real raid writes losses back, orders, pause, save mid-fight')
