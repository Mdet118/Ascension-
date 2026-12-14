"""Capital expansion is opt-in, append-only and protected by a recovery copy."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve

def check(browser,touch,normal):
    p=browser.new_page(is_mobile=touch,has_touch=touch,
                       viewport=dict(width=390 if touch else 1280,height=720))
    p.set_default_timeout(4500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    serve(p,lambda:Path('index.html').read_text())
    p.goto('http://localhost/Ascension-/')
    tap=p.tap if touch else p.click
    ev=p.evaluate
    accept=False
    p.on('dialog',lambda d:d.accept() if accept else d.dismiss())
    tap('#titleNew')
    p.fill('#seed','Southbank')
    if normal:
        tap('#devMode')
    tap('#beginWorld')
    assert ev("!s.capitalGrid && s.tiles.length===144 && s.tiles[78].building==='Hall'"),errors
    tap('[data-panel=realm]')
    if normal:
        ev('s.r.stone=0')
        tap('#expandCity')
        assert '20 stone' in p.inner_text('#districtNotice')
        assert ev("!s.capitalGrid && s.r.wood===80")
    ev("""s.r.wood=300;s.r.stone=300;s.tick=47;step();
        Object.assign(s.tiles[65],{building:'House',remaining:3});
        for(const i of [137,138])s.tiles[i].terrain='grass';
        draw();writeSave('ascension-v01');""")
    before=ev('JSON.stringify(s)')
    tap('#expandCity')
    assert ev('JSON.stringify(s)')==before
    accept=True
    ev("window.realWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')};void 0")
    tap('#expandCity')
    assert ev('JSON.stringify(s)')==before
    assert 'No land' in p.inner_text('#districtNotice')
    ev("Storage.prototype.setItem=window.realWrite;void 0")
    tap('#expandCity')
    assert ev('cityRows()===14 && s.tiles.length===168'),errors
    assert ev('localStorage.getItem(recoveryKey)')==ev("localStorage['ascension-v01']")==before
    assert ev("""()=>{
        const old=JSON.parse(localStorage.getItem(recoveryKey));
        return ['tick','generation','factions','realm','people','pop'].every(
          k=>JSON.stringify(s[k])===JSON.stringify(old[k])) &&
          JSON.stringify(s.tiles.slice(0,144))===JSON.stringify(old.tiles)
    }""")
    assert ev("s.r.wood===(TEST_UNLIMITED?300:260) && s.r.stone===(TEST_UNLIMITED?300:280)")
    assert ev("""neighbors(138).includes(150) && !neighbors(143).includes(144) &&
          !onBoundary(138) && onBoundary(162) && route(162,78,true).at(-1)===78""")
    assert ev("""$('map').children.length===168 && $('minimap').children.length===1 && $('minimap').style.backgroundImage.startsWith('url(') &&
       Math.abs($('map').offsetHeight-$('crew').offsetHeight)<=1 &&
       $('battleoverlay').firstChild.getAttribute('viewBox')==='0 0 600 700'""")
    ev("""selected='Road';extend(138);extend(162);confirmPlan();
          selected='Wall';extend(137);extend(161);confirmPlan()""")
    assert ev("""[138,150,162].every(i=>s.tiles[i].building==='Road') &&
          [137,149,161].every(i=>s.tiles[i].building==='Wall')""")
    ev("""selected='Farm';armTool();$('previewMode').checked=true;place(163)""")
    tap('#placeSite')
    assert ev("s.tiles[163].building==='Farm' && s.tiles[163].remaining>0")
    ev("""realm().battle.at=162;realm().battle.home=150;draw();
          writeSave('ascension-v01-2')""")
    expanded=ev('JSON.stringify(s)')
    assert ev("""()=>{
        for(const change of [v=>v.tiles.pop(),v=>delete v.capitalGrid,v=>v.capitalGrid.height=13,
          v=>v.capitalGrid.width=13,v=>v.capitalGrid.hall=77,v=>v.capitalGrid.version=2,
          v=>v.realm.battle.at=168,v=>v.capitalGrid.id='other']){
          const v=structuredClone(s);change(v);
          try{decodeSave(JSON.stringify(v));return false}catch{}
        }
        return true
    }""")
    ev("readSave(recoveryKey)")
    assert ev('JSON.stringify(s)')==before
    p.reload()
    tap('#titleLoad')
    tap('#saveChoices button:nth-child(2)')
    assert ev('JSON.stringify(s)')==expanded,errors
    tap('#raidView')
    assert ev("""()=>{const r=$('map').children[162].getBoundingClientRect();
       const v=$('viewport').getBoundingClientRect();
       return Math.abs(r.y+r.height/2-v.y-v.height/2)<3}""")
    ev('for(let i=0;i<3;i++)expandCapital()')
    assert ev("cityRows()===20 && s.tiles.length===240 && $('expandCity').disabled")
    if touch:
        p.set_viewport_size(dict(width=844,height=320))
        p.wait_for_timeout(200)
        assert ev("!$('navigator').hidden")
        tap('#overview')
        assert ev("$('navigator').hidden")
        tap('#overview')
        assert ev("""()=>{
            const r=$('minimap').getBoundingClientRect();
            return r.width>48&&r.bottom<=$('mainnav').getBoundingClientRect().top&&
                   document.elementFromPoint(r.x+r.width/2,r.bottom-3).closest('#minimap')!==null
        }"""),p.locator('#minimap').bounding_box()
        r=p.locator('#minimap').bounding_box()
        p.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']*.96)
        assert ev("!$('navigator').hidden && $('map').children[234].getBoundingClientRect().top<innerHeight")
    ev('for(let i=0;i<120;i++)step();decodeSave(JSON.stringify(s))')
    assert ev("!s.tiles[163].remaining && s.tiles[78].building==='Hall'")
    assert not errors,errors
    print('district pass',touch,normal)
    p.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for touch in (True,False):
        for normal in (True,False):
            check(browser,touch,normal)
