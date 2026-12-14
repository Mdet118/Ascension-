"""Synthetic scale probe, independent of the normal population and housing limits.
From the repository root run PYTHONPATH=tests python benchmarks/population.py.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    print('Chromium',browser.version)
    for citizens,soldiers in [(4,0),(250,100),(1000,400),(2000,1000)]:
        p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        serve(p,lambda:Path('index.html').read_text())
        p.goto('http://localhost/Ascension-/')
        p.click('#titleNew')
        p.fill('#seed','Juniper')
        p.select_option('#kingdoms','100')
        p.click('#beginWorld')
        c=p.context.new_cdp_session(p)
        c.send('Performance.enable')
        p.evaluate("""([citizens,soldiers])=>{
            s.pop=citizens;people();
            if(soldiers)enlist('Guard',soldiers);
            draw();step();
        }""",[citizens,soldiers])
        data=p.evaluate("""()=>{
          const times=[];
          for(let n=0;n<96;n++){
            const t=performance.now();
            step();times.push(performance.now()-t);
          }
          times.sort((a,b)=>a-b);
          decodeSave(JSON.stringify(s));
          return [s.pop,realm().army,s.factions.length,$('crew').childElementCount,
              +times[47].toFixed(2),+times[91].toFixed(2)];
        }""")
        c.send('HeapProfiler.collectGarbage')
        stats={k['name']:k['value'] for k in c.send('Performance.getMetrics')['metrics']}
        print('start',citizens,soldiers,'end, AI, crew, tick p50/p95 ms',data,
              'heap after GC',int(stats['JSHeapUsedSize']))
        assert data[2]==99 and data[3]<=16 and not errors,errors
        p.close()
