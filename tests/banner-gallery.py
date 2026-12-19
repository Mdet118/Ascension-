"""Run with Playwright Chromium or set CHROMIUM to a local executable."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width, height in [(1280, 900), (390, 844), (844, 390)]:
        page = browser.new_page(viewport=dict(width=width, height=height))
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto((Path(__file__).resolve().parents[1]/'game/banner-gallery.html').as_uri())
        assert page.locator('figure svg').count() == 64
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.evaluate("""[...document.querySelectorAll('svg')].every(s=>{
            const xml=new DOMParser().parseFromString(s.outerHTML,'image/svg+xml');
            return !xml.querySelector('parsererror') && s.querySelector('g').getBBox().width>0 &&
                [...s.querySelectorAll('path')].every(p=>p.getTotalLength()>0);
        })""")
        assert not errors, errors
        page.screenshot(path=f"{os.getenv('OUT','/tmp')}/arms-{width}.png",full_page=True)
        page.close()
