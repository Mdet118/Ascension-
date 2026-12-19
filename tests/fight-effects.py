from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic
CHROME=next(p for p in ['/usr/bin/chromium','/usr/bin/google-chrome'] if Path(p).exists())
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':780});errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
    serve(p,lambda:Path('classic.html').read_text());p.goto('http://localhost/');enter_classic(p)
    ev=p.evaluate
    ev("()=>{s=fresh('FX');TEST_UNLIMITED=true;speed=0;s.tick=24*15;createCommander();const a=fieldArmies()[0];for(const k of classes)enlist(k,10,null,a);startDrill('heavy')}")
    ok=ev("()=>{let fx=0,flags=0;for(let i=0;i<150&&!realm().battle.done;i++){clockStep();groupFightRender();fx+=document.querySelectorAll('svg.groupfight .spark,svg.groupfight .bolt').length;flags=Math.max(flags,document.querySelectorAll('svg.groupfight g.gf path').length)}return {fx,flags}}")
    assert ok['flags']>0, 'every group carries a banner flag'
    assert ok['fx']>0, 'combat draws arrows or sparks'
    assert not errs, errs
    print('fight effects: banners, arrows and sparks drawn')
    b.close()
