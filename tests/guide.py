"""Run from the repository root with Playwright and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for touch in (True,False):
        for normal in (True,False):
            p=browser.new_page(viewport={'width':390 if touch else 1280,'height':820},
                               has_touch=touch,is_mobile=touch)
            p.set_default_timeout(5000)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            html=Path('classic.html').read_text()
            if normal:html=html.replace('TEST_UNLIMITED=true','TEST_UNLIMITED=false')
            serve(p,lambda:html)
            p.goto('http://localhost/')
            enter_classic(p)
            p.evaluate("s=fresh('Guide');draw()")
            def click(selector):
                p.locator(selector).evaluate("el=>el.scrollIntoView({block:'center'})")
                (p.tap if touch else p.click)(selector)
            ev=p.evaluate
            assert ev("!$('fieldGuide').open && !guideWorld"),errors
            assert ev("Object.keys(defs).every(k=>buildingHelp(k).length>12)")
            before=ev("JSON.stringify(s)")
            click('#fieldGuide summary')
            p.select_option('#guideSelect','Farm')
            assert '4 food' in p.inner_text('#guideEffect')
            assert ev("selected==='House'")
            click('#guideStart')
            assert ev("JSON.stringify(s)")==before
            click('#guideStop')
            assert ev("!guideWorld && speed===0")
            if ev("!!$('previewMode')") and normal:
                ev("$('previewMode').checked=true")
            click('#guideStart')
            assert ev('document.body.scrollWidth<=document.documentElement.clientWidth')
            for index,name in enumerate(['House','Farm']):
                click('#guideAction')
                assert ev('selected')==name
                click('.tile:nth-child('+str(53+index)+')')
                if ev("pendingSite!==null"):
                    assert ev("$('guideProgress').value")==index
                    click('#placeSite')
                assert 'Open Settings' in p.inner_text('#guideAction')
                assert ev("$('guideProgress').value")==index
                click('#guideAction')
                click('#controls button:nth-child(2)')
                assert ev('speed===1')
                ev('for(let k=0;k<4;k++)step()')
                click('#controls button:nth-child(1)')
                assert ev("$('guideProgress').value")==index+1
            click('#guideAction')
            click('.tile:nth-child(65)')
            click('.tile:nth-child(66)')
            assert ev("$('guideProgress').value===2 && plan.length===2")
            click('#accept')
            assert ev("$('guideProgress').value===3")
            ev("writeSave(autoKey)")
            assert ev("!guideSaved")
            click('#guideAction')
            ev("window.realSet=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')};void 0")
            ev("writeSave('ascension-v01')")
            assert ev("!guideSaved && $('guideProgress').value===3")
            ev("Storage.prototype.setItem=window.realSet;void 0")
            click('#controls button:nth-child(4)')
            assert ev("$('guideProgress').value===4 && guideSaved")
            assert 'guideWorld' not in ev("localStorage.getItem('ascension-v01')")
            click('#guideAction')
            assert ev("!$('panel-economy').hidden")
            ev("readSave('ascension-v01')")
            assert ev("!guideWorld && !$('guideIntro').hidden")
            click('#guideStart')
            assert ev("$('guideProgress').value===3")
            assert not errors,errors
            print('guide pass, touch =',touch,'normal =',normal)
            p.close()
