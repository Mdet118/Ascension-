"""Expanded city culling and construction countdown regressions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height,touch in [(390,664,True),(844,320,True),(1280,820,False)]:
        p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,is_mobile=touch)
        errors=[]
        p.on('dialog',lambda d:d.accept())
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        serve(p,lambda:Path('classic.html').read_text())
        p.goto('http://localhost/Ascension-/')
        ev=p.evaluate
        # This test counts single construction steps, so it runs one work tick per hour.
        ev("CLOCK.workPerHour=1;CLOCK.workMs=1000;CLOCK.battleWork=0")
        ev("""$('titleNew').click();$('startGuide').checked=true;$('kingdoms').value='100';
            $('seed').value='Ridge';$('worldForm').requestSubmit();endGuide();closePanel();
            for(let i=0;i<4;i++)expandCapital();
            for(const t of s.tiles)if(!t.building)t.terrain='forest';
            Object.assign(s.tiles[137],{building:'Forge',remaining:3});
            Object.assign(s.tiles[234],{building:'Workshop',remaining:1});
            draw();resetCamera();camera.z=2;
            window.centerRow=y=>{
              const m=$('map'),v=$('viewport');
              camera.x=v.clientWidth/2-m.offsetWidth*camera.z/2;
              camera.y=v.clientHeight/2-y*m.offsetHeight*camera.z/cityRows();
              cameraApply()
            };
            centerRow(11.5);
            window.target=$('map').children[137];target.focus({preventScroll:true});
            window.originalMini=$('minimap').firstChild;window.crew=$('crew').firstChild;
            window.artCount=()=>$('map').querySelectorAll('.tile > svg').length""")
        assert ev("artCount()>0 && artCount()<120 && target.querySelector('svg')!==null")
        assert ev("!$('map').children[234].querySelector('svg')")
        ev("step()")
        assert ev("""target===document.activeElement && target.title.includes('2s left') &&
            target.querySelector('.construction').textContent.includes('2') &&
            originalMini===$('minimap').firstChild && !$('map').children[234].querySelector('svg')"""),errors
        ev("step();step()")
        assert ev("""target===document.activeElement && target.title==='Forge' &&
            !target.querySelector('.construction') && !!target.querySelector('.plume')""")
        ev("""selected='House';armTool();$('previewMode').checked=true;place(138);
            window.ghost=$('map').children[138].querySelector('.ghost');
            centerRow(19.5)""")
        assert ev("ghost && ghost.isConnected && $('map').children[234].querySelector('.plume')!==null")
        state=ev('JSON.stringify(s)')
        assert ev("""()=>{
          for(let n=0;n<30;n++)centerRow(n%2?11.5:19.5);
          const map=$('map'),v=$('viewport').getBoundingClientRect();
          return [...map.children].every(tile=>{
            const r=tile.getBoundingClientRect();
            const inside=r.right>v.left&&r.left<v.right&&r.bottom>v.top&&r.top<v.bottom;
            const count=tile.querySelectorAll(":scope > svg").length;
            return inside?count===1:count<=1;
          }) && ghost.isConnected && pendingSite===138
        }""")
        assert ev('JSON.stringify(s)')==state
        print('render pass',width,height,'mounted',ev('artCount()'),'of',ev('s.tiles.length'))
        assert not errors,errors
        p.close()
