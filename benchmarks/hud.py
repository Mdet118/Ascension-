"""Run from repo root, PYTHONPATH=tests python benchmarks/hud.py <output-directory>."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from hosting import serve

out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    print('Chromium',browser.version)
    for w,h in [(390,844),(844,390),(1280,720),(1920,1080)]:
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<=844,is_mobile=w<=844)
        serve(p,lambda:Path('index.html').read_text())
        p.set_default_timeout(4000)
        p.goto('http://localhost/Ascension-/')
        ev=p.evaluate
        ev("$('startMap').checked=true")
        p.click('#titleNew')
        p.fill('#seed','Juniper')
        p.select_option('#kingdoms','100')
        p.uncheck('#devMode')
        p.click('#beginWorld')
        ev("""()=>{
          s.tick=10;
          for(const [i,name] of [[53,'House'],[55,'Farm'],[76,'Warehouse'],[80,'Barracks'],[101,'Lumbermill'],[103,'House'],[65,'Road'],[77,'Road'],[89,'Road'],[90,'Road'],[91,'Road'],[79,'Road']]){
            Object.assign(s.tiles[i],{terrain:'grass',building:name});
          }
          draw();resetCamera()
        }""")
        p.wait_for_timeout(250)
        p.screenshot(path=str(out/f'city-{w}.jpg'),quality=88)
        if w==390:
            # Real current-schema save for interactive review. The fixture
            # adds no branch to new-world generation or the game runtime.
            raw=ev('JSON.stringify(s)')
            assert ev('raw=>JSON.stringify(decodeSave(raw))===raw',raw)
            (out/'juniper.json').write_text(raw)
            print(ev("""()=>[Object.keys(defs),Object.keys(s),Object.keys(realm()),Object.keys(frontier()),Array.from(document.querySelectorAll('.gamepanel button')).map(b=>b.textContent.slice(0,24)).slice(0,65)]"""))
        print(w,ev("""async()=>{
          const frames=[],latencies=[];let prev;
          const v=$('viewport'),r=v.getBoundingClientRect(),x=r.left+r.width*.53,y=r.top+r.height*.47;
          function send(type,dx){v.dispatchEvent(new PointerEvent(type,{clientX:x+dx,clientY:y,pointerId:1,pointerType:'mouse'}))}
          const orig=v.setPointerCapture;
          v.setPointerCapture=()=>{};
          send('pointerdown',0);
          for(let i=0;i<=60;i++){
            const t=await new Promise(requestAnimationFrame);
            const start=performance.now();
            send('pointermove',Math.sin(i/10)*60);
            if(prev){frames.push(t-prev);latencies.push(performance.now()-start)}
            prev=t;
          }
          send('pointerup',0);v.setPointerCapture=orig;
          const pair=a=>{a.sort((x,y)=>x-y);return [a[29],a[56]].map(n=>+n.toFixed(2))};
          return [s.factions.length,s.pop,realm().army,s.tiles.filter(t=>t.building).length,pair(frames),pair(latencies)]
        }"""))
        p.close()
