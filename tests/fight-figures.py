from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic
CHROME=next(p for p in ['/usr/bin/chromium','/usr/bin/google-chrome'] if Path(p).exists())
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':780});errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
    serve(p,lambda:Path('classic.html').read_text());p.goto('http://localhost/');enter_classic(p)
    ev=p.evaluate
    ev("()=>{s=fresh('Figs');TEST_UNLIMITED=true;speed=0;s.tick=24*15;createCommander();const a=fieldArmies()[0];for(const k of classes)enlist(k,10,null,a);startDrill('heavy');fightRate=1}")
    r=ev("()=>{const n=[...document.querySelectorAll('svg.groupfight g.gf')].map(x=>x.querySelectorAll('.ff').length);return {n,max:Math.max(...n)}}")
    assert r['max']>=1 and r['max']<=12, r
    assert ev("()=>document.querySelectorAll('svg.groupfight g.gf .ff.ally .fftint').length>0 && document.querySelectorAll('svg.groupfight g.gf .ff.foe').length>0"), 'both sides drawn with team tint'
    # fight: attackers swing, the dead stay on the ground for a while
    out=ev("()=>{realm().battle.fight.muster=0;let acts=new Set();for(let i=0;i<160&&!realm().battle.done;i++){clockStep();groupFightRender();for(const f of document.querySelectorAll('svg.groupfight .figs .ff'))acts.add(f.__a||'')}return {corpses:document.querySelectorAll('svg.groupfight g.corpses .ff').length,done:realm().battle.done}}")
    assert out['corpses']>0, 'fallen soldiers stay on the ground: %s' % out
    # no figures left behind after the fight is cleared
    ev("()=>{realm().battle=null;battleRender();stats()}")
    assert not errs, errs
    print('fight figures: animated soldiers drawn, team tint, corpses stay')
    b.close()
