import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w,h in [(390,844),(844,390),(1280,900)]:
        p=b.new_page(viewport=dict(width=w,height=h))
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        p.goto((Path(__file__).resolve().parents[1]/'game/portrait-gallery.html').as_uri())
        assert p.locator('svg').count()==209
        assert p.evaluate("""[...document.querySelectorAll('svg')].every(s=>
          !new DOMParser().parseFromString(s.outerHTML,'image/svg+xml').querySelector('parsererror') &&
          [...s.querySelectorAll('path')].every(x=>x.getTotalLength()>0))""")
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors[:2]
        p.screenshot(path=f'/tmp/faces-{w}.png')
        p.close()
