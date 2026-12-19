"""Render the same settlement on desktop and touch Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

with sync_playwright() as w:
    browser = w.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for touch in (False, True):
        p = browser.new_page(viewport={'width':390 if touch else 1280,'height':820},
                             has_touch=touch, is_mobile=touch)
        errors = []
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
        serve(p,lambda:Path('classic.html').read_text())
        p.goto('http://localhost/')
        enter_classic(p)
        ev = p.evaluate
        ev("""s=fresh('Hill');s.tick=12;
          for(const [i,b] of ['Forge','Bakery','House','Mill','Workshop'].entries())s.tiles[52+i].building=b;
          s.tiles[52].remaining=2;draw()""")
        assert ev("document.querySelectorAll('.plume').length===2")
        assert ev("art({building:'Farm',level:2},55)!==art({building:'Farm'},55)")
        assert ev("document.querySelectorAll('.current').length===s.tiles.filter(t=>t.terrain==='water').length")
        animations = """()=>[...document.querySelectorAll('.current,.plume,.walker,.forest svg')]
          .flatMap(el=>el.getAnimations()).map(a=>a.playState)"""
        assert set(ev(animations))=={'paused'}
        ev("document.querySelectorAll('#controls button')[1].click()")
        assert set(ev(animations))=={'running'}
        p.emulate_media(reduced_motion='reduce')
        assert ev(animations)==[]
        ev("speed=0;draw()")
        p.locator('#viewport').screenshot(path='/tmp/terrain-'+str(touch)+'.png')
        assert ev("""()=>{
          const map=$('map');
          const render=riverTexture;
          let uri='';
          riverTexture=(lines,lakes,mask)=>{uri=lines+lakes;return render(lines,lakes,mask)};
          s.tiles.forEach(t=>{t.terrain='grass';t.building=null});
          for(const i of [11,12,48,61,90,91,102,103])s.tiles[i].terrain='water';
          draw();
          riverTexture=render;
          if(!map.style.getPropertyValue('--riverbed').includes('data:image/png'))return false;
          return !uri.includes('M736 32h64') && uri.includes('M32 288l64 64')
            && uri.includes('M416 480h64v64h-64Z') && map.children.length===288;
        }""")
        ev("s=fresh('Hill');draw();s.tiles.forEach(t=>t.terrain='grass');draw()")
        assert ev("$('map').style.getPropertyValue('--riverbed')==='none'")
        assert not errors,errors
        print('terrain pass, touch =',touch)
        p.close()
