"""Exercise roster configuration, AI budgets, pagination and pre-change saves."""
from pathlib import Path
from subprocess import check_output
from playwright.sync_api import sync_playwright
from hosting import serve, enter_classic

baseline='41ddd9a655a28589240f0117203d23da9aef7dab'
def historical(name):
    return check_output(['git','show',baseline+':'+name]).decode()

previous=historical('classic.html')
# A historical page must run its own UI, not today's interface against old scripts.
previous_assets={name:historical(name) for name in ('interface.js','interface.css')}
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for touch in (True,False):
        p=browser.new_page(viewport=dict(width=390 if touch else 1280,height=820),
                           has_touch=touch,is_mobile=touch)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        p.on('dialog',lambda d:d.accept())
        p.set_default_timeout(5000)
        html=previous
        serve(p,lambda:html)
        def old_asset(route):
            name=route.request.url.split('/')[-1]
            mime='text/css' if name.endswith('.css') else 'application/javascript'
            route.fulfill(content_type=mime,body=previous_assets[name])
        p.route('**/interface.*',old_asset)
        p.goto('http://localhost/Ascension-/')
        p.unroute('**/interface.*',old_asset)
        enter_classic(p)
        ev=p.evaluate
        tap=p.tap if touch else p.click
        ev("""s=fresh('Legacy');draw();s.tick=47;step();
              world()[99].wealth=731;world()[98].relation=54;writeSave('ascension-v01')""")
        legacy=ev("localStorage['ascension-v01']")
        html=Path('classic.html').read_text()
        if not touch:
            html=html.replace('TEST_UNLIMITED=true','TEST_UNLIMITED=false')
        p.reload()
        enter_classic(p)
        assert ev("world().length===9 && $('kingdoms').value==='10'"),errors
        ev("readSave('ascension-v01')")
        # The original predates commander rosters and automatic capital sight.
        assert ev("""raw=>{
            const old=JSON.parse(raw);
            return s.tiles.length===288 && old.tiles.length===144 &&
                old.tiles.every((t,i)=>s.tiles[i].building===t.building &&
                    s.tiles[i].terrain===(t.terrain==='water'?'grass':t.terrain)) &&
                originalKeys().some(k=>localStorage.getItem(k)===raw) &&
                ['generation','r','factions','tick','pop'].every(key=>
                JSON.stringify(s[key])===JSON.stringify(old[key])) &&
                localStorage.getItem('ascension-v01')===raw
        }""",legacy)
        loaded_legacy=ev('JSON.stringify(s)')
        assert ev("world().length===100 && world()[99].wealth===731 && s.tick===48")
        ev("$('worldpanel').open=true;worldPage=9;worldRender()")
        assert ev("$('worldlist').children.length===10 && $('worldnext').disabled")
        if touch:
            tap('#layoutToggle')
        for total in (10,25,50,100):
            tap('[data-panel=settings]')
            if not ev("$('seed').closest('details').open"):
                tap('#panel-settings details summary')
            p.select_option('#kingdoms',str(total))
            p.fill('#seed','Harbor')
            tap('#controls button:nth-child(6)')
            assert ev('world().length')==total-1,errors
            assert ev("$('worldpanel').open || !$('worldlist').childElementCount")
            assert ev('worldPage===0 && s.tick===0 && !speed')
            tap('[data-panel=realm]')
            if not ev("$('worldpanel').open"):
                tap('#worldpanel summary')
            p.wait_for_selector("#worldlist .person")
            assert str(total)+' kingdoms' in p.inner_text('#worldsummary')
            assert ev("$('worldprev').disabled")
            rows=0
            for i in range((total+8)//10):
                if i:
                    tap('#worldnext')
                assert ev('worldPage')==i
                rows+=p.locator('#worldlist .person').count()
            assert rows==total-1 and ev("$('worldnext').disabled")
            assert ev("""()=>{
                const row=$('worldlist').lastChild,a=world().at(-1);
                s.tiles[65].building='Trade Post';s.r.gold=30;
                const gold=s.r.gold,food=s.r.food;
                a.relation=10;
                row.children[0].click();
                if(a.relation!==20||s.r.gold!==gold-(TEST_UNLIMITED?0:5))return false;
                a.wealth=7;row.children[1].click();
                if(a.wealth!==7||s.r.food!==food)return false;
                a.wealth=8;row.children[1].click();
                return a.wealth===0&&s.r.food===food-(TEST_UNLIMITED?0:10)
                  &&s.r.gold===gold+8-(TEST_UNLIMITED?0:5);
            }""")
            ev("""frontier().position=399;frontier().known.push(399);
                $('atlas').open=true;atlas();$('atlas').open=false;
                world().at(-1).wealth=347;writeSave('ascension-v01-2')""")
            assert ev("$('regionInfo').textContent.includes('Previously explored')")
            ev("frontier().position=capitalIndex()+1;$('atlas').open=true;atlas();$('atlas').open=false;frontier().position=399")
            assert ev("$('regionInfo').textContent.includes(world()[(capitalIndex()+1)%world().length].name)")
            saved=ev('JSON.stringify(s)')
            ev("world().at(-1).wealth=0;readSave('ascension-v01-2')")
            assert ev('JSON.stringify(s)')==saved
            assert ev("""()=>{
              for(const corrupt of [v=>v.factions.pop(),v=>delete v.factions,
                v=>v.factions[1].id=0,v=>v.generation.kingdoms=11,v=>v.factions=null]){
                const v=structuredClone(s);corrupt(v);
                try{decodeSave(JSON.stringify(v));return false}catch{}
              }
              return true
            }""")
            ev("""$('worldpanel').open=false;closePanel();
                Object.assign(world()[0],{land:1,wealth:10,power:20});
                s.tick=23;step()""")
            assert ev('world()[0].wealth===8 && world()[0].power===22')
            print('total',total,'touch',touch,'ticks, ms, pop, army',ev("""()=>{
              const start=performance.now();
              for(let i=0;i<2400;i++)step();
              return [2400,Math.round(performance.now()-start),s.pop,realm().army]
            }"""))
            assert ev('world().every(a=>Number.isFinite(a.wealth)&&a.wealth>=0)')
            assert ev('world().length')==total-1
        assert ev("localStorage['ascension-v01']")==legacy
        ev("readSave('ascension-v01')")
        assert ev('JSON.stringify(s)')==loaded_legacy
        assert not errors,errors
        print('kingdoms pass',touch)
        p.close()
