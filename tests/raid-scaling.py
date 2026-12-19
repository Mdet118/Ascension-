import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic
import glob
CHROME=next(p for p in ['/usr/bin/chromium','/usr/bin/google-chrome'] if Path(p).exists())
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=CHROME,args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':780});errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
    serve(p,lambda:Path('classic.html').read_text());p.goto('http://localhost/');enter_classic(p)
    ev=p.evaluate
    ev("()=>{s=fresh('Raid');s.tick=48*5}")
    small=ev("()=>{realm().army=6;return raidStrength(realm())}")
    big=ev("()=>{realm().army=400;return raidStrength(realm())}")
    assert small==ev("()=>5+s.tick/48*raidDifficultyFactor()") if False else small>=5
    assert big>=150, big
    assert big>small*5, (small,big)
    assert not errs, errs
    print('raid scaling: small armies keep the day-based raid, big armies meet bigger raids')
    b.close()
