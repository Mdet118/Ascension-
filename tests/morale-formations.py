from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic
CHROME=next(p for p in ['/usr/bin/chromium','/usr/bin/google-chrome'] if Path(p).exists())
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':780});errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
    serve(p,lambda:Path('classic.html').read_text());p.goto('http://localhost/');enter_classic(p)
    ev=p.evaluate
    ev("()=>{s=fresh('Morale');TEST_UNLIMITED=true;speed=0;s.tick=24*15;createCommander();const a=fieldArmies()[0];for(const k of classes)enlist(k,10,null,a);startDrill('heavy')}")
    assert ev("()=>{const g=realm().battle.fight.groups.find(x=>x.side==='ally');pickGroup(g.id);return !document.querySelector('#battleHud .bh-orders:not(.bh-all) [data-order=\"form:shield\"]').hidden}"), 'formation buttons show for a picked group'
    ev("()=>{fightCommand('form:shield')}")
    assert ev("()=>realm().battle.fight.groups.find(x=>x.id===fightPick).form")=='shield'
    assert ev("()=>document.querySelector('#battleHud .bh-orders [data-order=\"form:shield\"]').getAttribute('aria-pressed')")=='true'
    ev("()=>{const f=realm().battle.fight;f.muster=0;for(const g of f.groups)if(g.side==='ally')g.morale=10;fightRally()}")
    assert ev("()=>realm().battle.fight.groups.filter(g=>g.side==='ally'&&!g.pending)[0].morale")>=40, 'rally restores morale'
    ev("()=>{for(let i=0;i<150&&!realm().battle.done;i++)clockStep();validateBattleSave?.()}") if False else None
    assert ev("()=>{const s2=JSON.parse(JSON.stringify(realm().battle.fight));return s2.groups.every(g=>g.morale===undefined||g.morale>=0)}")
    assert not errs, errs
    print('morale and formations: buttons, shield wall, rally restores morale')
    b.close()
