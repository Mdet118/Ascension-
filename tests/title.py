"""Verify launch, touch viewport bounds, game settings and recovery isolation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve

def launch(browser,width,height,touch,difficulty):
    p=browser.new_page(viewport=dict(width=width,height=height),is_mobile=touch,has_touch=touch)
    p.set_default_timeout(4000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    serve(p,lambda:Path('classic.html').read_text())
    p.goto('http://localhost/Ascension-/')
    tap=p.tap if touch else p.click
    ev=p.evaluate
    def fits():
        bounds=ev("""()=>{
          const d=$('titleScreen'),root=document.documentElement;
          return [root.scrollHeight-innerHeight,root.scrollWidth-innerWidth,
             d.scrollHeight-d.clientHeight,d.scrollWidth-d.clientWidth,scrollX,scrollY,d.scrollTop];
        }""")
        assert max(bounds)<=1,(width,height,bounds,errors)
    assert ev("$('titleScreen').open && speed===0 && !s.tick"),errors
    assert p.is_checked('#startMap')
    if not touch:
        ev("$('startMap').checked=false")  # explicit Classic fallback
    fits()
    ev("localStorage.setItem(recoveryKey,'broken');localStorage.setItem('ascension-v01','bad')")
    for action in ['Load','Help','Credits','Options']:
        tap('#title'+action)
        fits()
        if action=='Load':
            assert p.locator('#saveChoices button:disabled').count()==5
        if action=='Options':
            p.select_option('#interval','5')
        tap('#titleBack')
    tap('#titleNew')
    fits()
    assert p.is_checked('#devMode')
    p.fill('#kingdomName','North & Vale')
    p.fill('#seed','Ridge')
    p.fill('#bannerColor','#2244bb')
    p.select_option('#difficulty',difficulty)
    assert p.input_value('#worldSize')=='48'
    p.select_option('#kingdoms','25')
    normal=difficulty!='Easy'
    if normal:
        tap('#devMode')
    tap('#startGuide')
    tap('#beginWorld')
    assert ev("!$('titleScreen').open && !speed && s.tick===0"),errors
    assert ev("s.kingdom.name==='North & Vale' && s.kingdom.color==='#2244bb'")
    assert ev("world().length===24 && worldWidth()===48 && s.generation.seed==='Ridge'")
    assert ev("s.pop===4 && s.tiles[cityHall].building==='Hall' && !count('House') && !count('Farm')")
    assert ev("$('guideProgress').value===0 && $('guideAction').textContent==='Select House'")
    assert ev("guideWorld===s && $('fieldGuide').open && $('interval').value==='5'")
    assert ev("TEST_UNLIMITED && TEST_RECRUIT")== (not normal)
    assert ev("localStorage.getItem(recoveryKey)==='broken'")
    tap('#guideStop')
    if touch:
        assert ev("mapFirst()")
        tap('#fieldGuideButton')
        for orientation in [(max(height,320),width),(width,height)]:
            p.set_viewport_size(dict(zip(('width','height'),orientation)))
            p.wait_for_timeout(100)
            for name in ['build','people','military','realm','economy','settings']:
                tap('[data-panel='+name+']')
                assert ev('activePanel')==name
                assert ev("""()=>{
                  const root=document.documentElement;
                  const visible=b=>{const r=b.getBoundingClientRect();
                    return r.top>=0&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1
                      &&r.height>=40&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
                  return scrollX===0&&scrollY===0&&root.scrollHeight<=innerHeight
                    &&root.scrollWidth<=innerWidth&&Array.from(document.querySelectorAll(
                      '#mainnav button,#clockControls button:not([hidden])')).every(visible)
                }"""),(width,height,orientation,name)
            tap('[data-panel=settings]')
    else:
        assert not ev('mapFirst()')
    ev("s.tick=47;step();writeSave('ascension-v01-2')")
    assert ev("realm().battle.hp")==dict(Easy=160,Normal=160,Hard=240)[difficulty]
    saved=ev("JSON.stringify(s)")
    assert ev("""()=>{
      for(const [key,value] of Object.entries({color:'url(bad)',name:' ',testing:'true',difficulty:42})){
        const v=structuredClone(s);v.kingdom[key]=value;
        try{decodeSave(JSON.stringify(v));return false}catch{}
      }
      return true
    }""")
    p.reload()
    tap('#titleLoad')
    fits()
    tap('#saveChoices button:nth-child(2)')
    assert ev("JSON.stringify(s)")==saved,errors
    assert ev("!speed && !guideWorld && $('slot').selectedIndex===1 && localStorage.getItem(recoveryKey)==='broken'")
    assert ev("TEST_UNLIMITED")== (not normal)
    assert not errors,errors
    print('title pass',width,height,difficulty)
    p.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(320,480,True,'Easy'),(568,268,True,'Hard'),(390,664,True,'Normal'),
                 (844,320,True,'Easy'),(1280,820,False,'Hard')]:
        launch(browser,*args)
