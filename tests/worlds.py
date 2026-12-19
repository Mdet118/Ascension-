"""Seed, frontier and persistence checks. Run with python tests/worlds.py."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic, load_frontier

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for touch in (False, True):
        p = browser.new_page(is_mobile=touch, has_touch=touch,
                             viewport={'width': 390 if touch else 1280, 'height': 820})
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        serve(p,lambda:Path('classic.html').read_text())
        p.on('dialog', lambda d: d.accept())
        p.goto('http://localhost/')
        enter_classic(p)
        ev = p.evaluate
        click = p.tap if touch else p.click
        assert ev("""()=>{
          const seen=new Set();
          for(const n of worldSizes)for(let k=0;k<100;k++){
            const seed='Coast '+k, v=fresh(seed,n), c=n*(n+1)/2;
            if(JSON.stringify(v)!==JSON.stringify(fresh(seed,n)))return false;
            const cells=v.generation.cells;
            if(cells.length!==n*n||cells[c-1]!=='Forest'||cells[c+1]!== (n===fixedWorldSize?'Plains':'Mountains'))return false;
            for(let y=4;y<=8;y++)for(let x=4;x<=8;x++)if(v.tiles[y*12+x].terrain!=='grass')return false;
            if(v.tiles.some(t=>t.terrain==='water')||!['rock','forest'].every(t=>v.tiles.some(a=>a.terrain===t)))return false;
            seen.add(cells.join());
          }
          return seen.size===301;
        }"""
        )
        for n in (14,20,30):
            click('[data-panel=settings]')
            if not ev("$('seed').closest('details').open"):
                click('#panel-settings details summary')
            p.fill('#seed','Frostgate 🏔')
            click('#controls button:nth-child(6)')
            assert ev('worldWidth()===48')
            load_frontier(p,n)
            assert ev("s.generation.seed==='Frostgate 🏔' && speed===0")
            assert ev('worldWidth()')==n
            assert ev('frontier().position')==n*(n+1)//2
            assert ev("""()=>{
              $('atlas').open=true;atlas();
              $('regions').children[23].click();
              $('regionInfo').querySelector('button').click();
              const t=frontier().towns[0];
              s.generation.deposits[t.id]={kind:'gold',remaining:1};
              townDay();townDay();
              if(t.stock.gold!==1||s.generation.deposits[t.id].remaining!==0)return false;
              if(t.stock.wood!==6)return false;
              for(const i of [0,worldWidth()**2-1]){
                frontier().position=i;frontier().known.push(i);atlas();
                if($('regions').children.length!==49||$('regionInfo').querySelector('button'))return false;
                if(!$('regions').querySelector('[aria-label^="Region '+i+' · explored"]'))return false;
              }
              return true;
            }""")
            ev("s.tiles[65].building='House';draw()")
            click('#controls button:nth-child(4)')
            before=ev("JSON.stringify(s)")
            p.reload()
            enter_classic(p)
            click('[data-panel=settings]')
            click('#controls button:nth-child(5)')
            assert ev('JSON.stringify(s)')==before
            assert ev("""()=>{const v=JSON.parse(JSON.stringify(s));v.generation.cells.pop();
              try{decodeSave(JSON.stringify(v));return false}catch{return true}}""")
        # An unseeded frontier must retain its original independent town economy.
        assert ev("""()=>{
          const legacy=fresh('old',20);delete legacy.generation;delete legacy.factions;
          legacy.frontier={position:211,known:[210,211],towns:[
            {id:211,pop:2,farms:1,stock:{food:5,wood:0,gold:0,stone:0}}
          ]};
          const raw=JSON.stringify(legacy);
          localStorage.setItem('ascension-v01',raw);
          readSave('ascension-v01');
          if(s.generation||world().length!==100||worldWidth()!==20||frontier().position!==211)return false;
          if(JSON.stringify(s.tiles)!==JSON.stringify(legacy.tiles))return false;
          townDay();
          return frontier().towns[0].stock.wood===2&&localStorage.getItem('ascension-v01')===raw;
        }""")
        assert not errors,errors
        print('worlds pass, touch =',touch)
        p.close()
