"""A special title entry must not silently overwrite the selected manual save."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve

with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for touch in (True,False):
        p=b.new_page(has_touch=touch,is_mobile=touch,viewport=dict(width=390 if touch else 1200,height=740))
        p.set_default_timeout(5000)
        serve(p,lambda:Path('classic.html').read_text())
        p.goto('http://localhost/')
        tap=p.tap if touch else p.click
        ev=p.evaluate
        answers=[]
        p.on('dialog',lambda d:d.accept() if answers.pop(0) else d.dismiss())
        for index,seed in [(4,'Auto'),(5,'Recovery')]:
            p.reload()
            ev("""for(const [key,name] of [['ascension-v01','Original'],[autoKey,'Auto'],[recoveryKey,'Recovery']])
              localStorage.setItem(key,JSON.stringify(fresh(name)))""")
            original=ev("localStorage['ascension-v01']")
            tap('#titleLoad')
            tap('#saveChoices button:nth-child('+str(index)+')')
            assert ev('s.generation.seed')==seed
            tap('[data-panel=settings]')
            answers.extend([False,True])
            tap('#controls button:nth-child(4)')
            assert ev("localStorage['ascension-v01']")==original and answers==[True]
            tap('#controls button:nth-child(4)')
            assert ev("JSON.parse(localStorage['ascension-v01']).generation.seed")==seed and not answers
        print('recovered pass',touch)
        p.close()
