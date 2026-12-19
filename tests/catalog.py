"""Check the construction catalog and resource ledger in Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for touch in (True,False):
        for normal in (True,False):
            p=browser.new_page(viewport={'width':390 if touch else 1280,'height':820},
                               has_touch=touch,is_mobile=touch)
            errors=[]
            p.set_default_timeout(5000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            html=Path('classic.html').read_text()
            if normal:html=html.replace('TEST_UNLIMITED=true','TEST_UNLIMITED=false')
            serve(p,lambda:html)
            p.goto('http://localhost/')
            enter_classic(p)
            def click(selector):
                p.locator(selector).evaluate("e=>e.scrollIntoView({block:'center'})")
                (p.tap if touch else p.click)(selector)
            ev=p.evaluate
            assert not ev("$('previewMode').checked"), errors
            ev("s=fresh('Cedar');s.tiles[0].terrain='forest';s.tiles[1].terrain='water';draw()")
            p.fill('#buildingQuery','XYZ')
            assert p.locator('#tools .empty').count()==1
            p.fill('#buildingQuery','maGE t')
            assert p.locator('#tools button').count()==1
            click('#tools button')
            assert ev("selected==='Mage Tower'")
            p.fill('#buildingQuery','house')
            assert p.locator('#tools button').first.get_attribute('data-building')=='House'
            click('[data-building="House"]')
            click('#previewMode')
            ev("s.r.wood=0;stats()")
            before=ev('JSON.stringify(s)')
            click('.tile:first-child')
            assert ev("pendingSite===0 && $('placeSite').disabled===!TEST_UNLIMITED")
            assert ev("JSON.stringify(s)")==before
            click('#dropSite')
            assert ev("JSON.stringify(s)")==before and p.locator('.ghost').count()==0
            click('.tile:nth-child(2)')
            assert ev("$('placeSite').disabled && $('siteText').textContent.includes('water')")
            click('.tile:first-child')
            ev("s.r.wood=80;draw()")
            assert ev("!$('placeSite').disabled && $('siteText').textContent.includes('Clears forest')")
            assert p.locator('.ghost').count()==1
            click('#placeSite')
            assert ev("s.tiles[0].building==='House' && s.tiles[0].terrain==='grass' && pendingSite===null")
            assert ev("s.r.wood")==(60 if normal else 80)
            ev("s.tiles[3].terrain='grass';place(3);writeSave('ascension-v01');readSave('ascension-v01')")
            assert ev("pendingSite===null && !s.tiles[3].building && !$('map').querySelector('.ghost')")
            ev("s.tiles[4].building='Warehouse';s.tiles[5].building='Temple';draw()")
            click('[data-panel=economy]')
            assert p.locator('#stockList article').count()==5
            p.fill('#stockQuery','MaNa')
            assert p.locator('#stockList article').count()==1
            assert '+0.25' in p.inner_text('#stockList')
            p.fill('#stockQuery','wood')
            ev("s.r.wood=37;stats()")
            assert '37 / 500' in p.inner_text('#stockList')
            assert ev('document.body.scrollWidth<=document.documentElement.clientWidth')
            assert not errors,errors
            print('catalog pass, touch =',touch,'normal =',normal)
            p.close()
