"""Run from the project root with Chromium and Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for touch in (True, False):
        for normal in (False, True):
            p = browser.new_page(is_mobile=touch, has_touch=touch,
                                 viewport={'width':390 if touch else 1280,'height':820})
            errors = []
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            html = Path('classic.html').read_text()
            if normal:
                html = html.replace('TEST_UNLIMITED=true','TEST_UNLIMITED=false')
            serve(p,lambda:html)
            p.goto('http://localhost/')
            enter_classic(p)
            ev = p.evaluate
            click = p.tap if touch else p.click
            session = p.context.new_cdp_session(p)
            def drag(x,y,dx,dy):
                if touch:
                    for action,points in [('Start',[dict(x=x,y=y)]),('Move',[dict(x=x+dx,y=y+dy)]),('End',[])]:
                        session.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=points))
                else:
                    p.mouse.move(x,y)
                    p.mouse.down()
                    p.mouse.move(x+dx,y+dy,steps=4)
                    p.mouse.up()

            ev("s=fresh('Willow');s.tiles.forEach(t=>t.terrain='forest');s.tiles[78].terrain='grass';draw()")
            x,y=ev("()=>{let b=$('viewport').getBoundingClientRect();return [b.x+145,b.y+145]}")
            start=ev('JSON.stringify(s)')
            for dx,dy in [(60,0),(-120,0),(60,55),(0,-110),(0,55)]:
                oldX,oldY=ev('[camera.x,camera.y]')
                drag(x,y,dx,dy)
                assert ev('Math.round(camera.x)')==round(oldX+dx)
                assert ev('Math.round(camera.y)')==round(oldY+dy)
                assert ev("JSON.stringify(s)")==start
            ev("selected='Road'")
            click('#panmode')
            drag(x,y,40,55)
            assert ev("camera.pan && camera.x>35 && camera.y>50 && plan.length===0")
            assert ev("""()=>{const v=$('minimap').querySelector('.view').style;
                return parseFloat(v.left)===0&&parseFloat(v.width)<100}""")
            click('#resetview')
            click('#panmode')
            for row,tool in [(1,'Road'),(2,'Wall')]:
                ev('tool=>{selected=tool;armTool()}',tool)
                i=row*12+1
                x,y,dx=ev("""i=>{let r=$('map').children[i].getBoundingClientRect();
                  return [r.x+r.width/2,r.y+r.height/2,3*r.width]}""",i)
                drag(x,y,dx,0)
                assert ev("plan.length===4 && $('estimate').textContent.includes('Clears 4')")
                click('#reject')
                assert ev('JSON.stringify(s)')==start
                drag(x,y,dx,0)
                if normal:
                    ev("s.r.stone=0;confirmPlan()")
                    assert ev("plan.every(i=>s.tiles[i].terrain==='forest'&&!s.tiles[i].building)")
                    ev("s.r.stone=45")
                stone=ev('s.r.stone')
                click('#accept')
                assert ev("i=>s.tiles.slice(i,i+4).every(t=>t.terrain==='grass'&&t.building===selected)",i)
                assert ev('s.r.stone')==stone-(4*ev('defs[selected].cost.stone') if normal else 0)
                start=ev('JSON.stringify(s)')
            ev("selected='House';s.r.stone=100")
            click('.tile:first-child')
            click('#placeSite')
            assert ev("s.tiles[0].building==='House' && s.tiles[0].terrain==='grass'")
            assert ev("""()=>{s.tiles[2].terrain='rock';s.tiles[3].terrain='water';
                place(2);place(3);selected='Road';extend(1);extend(4);confirmPlan();
                return $('accept').disabled && !s.tiles[2].building && !s.tiles[3].building && s.tiles[1].terrain==='forest'}""")
            ev("""clearPlan();s=fresh('Moor');s.tick=8;s.pop=1;
                for(const i of [13,14])Object.assign(s.tiles[i],{terrain:'grass',building:'House',remaining:3});
                draw()""")
            assert ev("document.querySelectorAll('.builder').length===1 && $('map').children[14].classList.contains('queued')")
            assert ev("""()=>{const actor=$('crew').firstChild;step();
                return actor===$('crew').firstChild&&s.tiles[13].remaining===2&&s.tiles[14].remaining===3}""")
            click('#zin')
            assert ev("""()=>{let a=$('crew').firstChild.getBoundingClientRect(),b=$('map').children[13].getBoundingClientRect();
                return Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1}""")
            ev("document.querySelectorAll('#controls button')[2].click()")
            assert ev("$('crew').getAnimations({subtree:true})[0].playbackRate===3")
            ev("document.querySelectorAll('#controls button')[0].click()")
            assert ev("$('crew').getAnimations({subtree:true})[0].playState==='paused'")
            ev("step();step()")
            assert ev("!s.tiles[13].remaining && !$('map').children[14].classList.contains('queued')")
            p.emulate_media(reduced_motion='reduce')
            p.wait_for_function("$('crew').getAnimations({subtree:true}).length===0")
            ev("s=fresh('Moor');s.pop=100;draw()")
            assert ev("$('crew').children.length===16 && $('crew').querySelector('.traveler')!==null")
            assert not errors,errors
            print('pass, touch =',touch,'normal economy =',normal)
            p.close()
