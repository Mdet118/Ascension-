"""Import the review village and exercise normal mode, terrain fallback and recovery."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve

fixture=Path('docs/hud/after/juniper.json')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(390,844),(1280,720)]:
        p=browser.new_page(viewport=dict(width=width,height=height),
                           is_mobile=width==390,has_touch=width==390)
        p.set_default_timeout(5000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        serve(p,lambda:Path('classic.html').read_text())
        p.goto('http://localhost/Ascension-/')
        ev=p.evaluate
        tap=p.tap if width==390 else p.click
        tap('#titleNew')
        tap('#beginWorld')
        assert ev('TEST_UNLIMITED && TEST_RECRUIT && world().length===9')
        start=ev('JSON.stringify(s)')
        tap('[data-panel=settings]')
        p.set_input_files('#importFile',fixture)
        p.wait_for_function("s.tick===10 && !speed")
        assert ev("""raw=>{
          const old=JSON.parse(raw);
          return originalKeys().some(k=>localStorage.getItem(k)===raw) &&
            s.tiles.length===288 && old.tiles.length===144 &&
            old.tiles.every((t,i)=>JSON.stringify({...t,terrain:t.terrain==='water'?'grass':t.terrain})===JSON.stringify(s.tiles[i])) &&
            ['tick','people','pop','generation','factions','r','events','realm'].every(
              k=>JSON.stringify(old[k])===JSON.stringify(s[k]));
        }""",fixture.read_text())
        ev('resetCamera(true)')
        assert ev('!TEST_UNLIMITED && !TEST_RECRUIT && world().length===99 && !realm().army')
        assert ev('localStorage.getItem(recoveryKey)')==start
        assert ev("""async paths=>{
          for(const url of paths){
            const img=new Image();img.src=url;
            await img.decode();
            if(!img.naturalWidth)return false;
          }
          return true;
        }""",[str(asset) for asset in Path('village').glob('*.webp')])
        # Simulate a failed decode on the Hall. The hit target stays in place.
        assert ev("""()=>{
          const tile=$('map').children[78];
          tile.querySelector('image.village').dispatchEvent(new Event('error'));
          return tile=== $('map').children[78] && !tile.querySelector('image') &&
            tile.querySelectorAll('svg path').length>0 && tile.title==='Hall';
        }""")
        ev("draw();step();writeSave('ascension-v01-2');readSave(recoveryKey)")
        assert ev("JSON.stringify(s)")==start
        ev("readSave('ascension-v01-2')")
        assert ev("s.tick===11 && !speed && count('House')===2 && count('Road')===6")
        ev("readSave(recoveryKey)")
        assert ev("TEST_UNLIMITED && TEST_RECRUIT && s.tick===0")
        assert not errors,errors
        print('village pass',width,height)
        p.close()
