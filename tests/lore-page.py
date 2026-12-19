"""Exercise the standalone lore browser offline at desktop and phone sizes."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width,height in [(390,844),(844,390),(1280,900)]:
        page=browser.new_page(viewport=dict(width=width,height=height),offline=True,has_touch=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((Path(__file__).resolve().parents[1]/'game/lore.html').as_uri())
        assert page.locator('section:visible').count()==8
        assert page.locator('svg').count()==64
        assert page.locator('.lord:visible').count()==209
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=f"{os.getenv('OUT','/tmp')}/lore-{width}.png")
        search=page.locator('#search')
        search.fill('aveline')
        assert page.locator('.lord:visible').count()==1
        page.locator('.lord:visible summary').tap()
        assert 'Tomas Merrow' in page.locator('.profile:visible').inner_text()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=f"{os.getenv('OUT','/tmp')}/detail-{width}.png")
        page.select_option('#empire','vellmark')
        assert 'No matches' in page.locator('#count').inner_text()
        search.fill('')
        assert page.locator('.lord:visible').count()==26
        page.locator('section:visible .realm summary').tap()
        assert 'Ice Moot' in page.locator('.realm details[open]').inner_text()
        page.select_option('#empire','')
        for term,count in [('Kingsward',8),('Silver Tom',1),('Corbin Blackfeather',1)]:
            search.fill(term)
            assert page.locator('.lord:visible').count()==count
        page.locator('nav a').tap()
        page.wait_for_url('**/banner-gallery.html')
        assert page.locator('svg').count()==64
        assert not errors,errors
        page.close()
