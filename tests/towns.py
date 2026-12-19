"""Independent frontier construction, town stores and save validation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve, load_frontier

def check(browser,width,height,touch,normal):
    p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,is_mobile=touch)
    p.set_default_timeout(4000)
    p.add_init_script("""window.timers=0;const schedule=window.setInterval;
      window.setInterval=(...args)=>{timers++;return schedule(...args)}""")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    serve(p,lambda:Path('classic.html').read_text())
    p.goto('http://localhost/Ascension-/')
    ev=p.evaluate
    tap=p.tap if touch else p.click
    assert ev("$('titleScreen').open && !speed && !$('titleHome').hidden")
    tap('#titleNew')
    if normal:
        tap('#devMode')
    p.fill('#seed','Tarn')
    tap('#beginWorld')
    load_frontier(p)
    tap('#viewSwitch')
    ev("s.r.wood=150;s.r.stone=120")
    for region in [209,211]:
        ev(f"visitRegion({region});$('regionAction').click();$('regionInfo').querySelector('button').click();closePanel()")
    assert ev('frontier().towns.map(t=>t.id)')==[209,211],errors
    # Simulate a pre-layout save with outlying farms and a trade road.
    ev('''()=>{
      const old=structuredClone(s);
      delete old.generation.homes;
      Object.assign(old.frontier.towns[0],{farms:3,road:true});
      localStorage.setItem('ascension-v01',JSON.stringify(old));
      readSave('ascension-v01');setWorldView(true);
      window.localTown=frontier().towns[1];window.initialTimers=timers
    }''')
    assert ev('frontier().towns[0].farms===3 && frontier().towns[0].road')
    before=ev('JSON.stringify(s)')
    tap('#visitTown')
    def plot(n):
        tap(f'#townPlots button:nth-child({n})')
    def tool(n):
        tap(f'#townTools button:nth-child({n})')
    plot(13)
    assert 'Hall' in p.inner_text('#townMessage')
    plot(1)
    assert p.is_disabled('#townConfirm') and 'needs' in p.inner_text('#townMessage')
    tap('#townCancel')
    assert ev('JSON.stringify(s)')==before
    ev('decodeSave(JSON.stringify(s));Object.assign(localTown.stock,{wood:40,stone:20});stats()')
    plot(1)
    if touch:
        p.set_viewport_size(dict(width=height,height=width))
        p.wait_for_timeout(150)
    assert ev("""()=>{
        const board=$('townBoard'),r=board.getBoundingClientRect();
        return r.top>=0 && r.bottom<=innerHeight && board.scrollHeight<=board.clientHeight &&
          board.scrollWidth<=board.clientWidth && townView.site===0
    }"""),(width,height,ev("[$('townBoard').scrollHeight,$('townBoard').clientHeight]"))
    tap('#townConfirm')
    ev('confirmTownPlan()')
    assert ev('localTown.farms===2 && localTown.stock.wood===34')
    assert p.locator('#townPlots .blocked').count()==0
    plot(1)
    assert p.is_disabled('#townConfirm')
    tool(2)
    plot(2)
    ev('localTown.stock.stone=0;confirmTownPlan()')
    assert ev('localTown.stock.wood===34 && !localTown.layout.plots[1]')
    ev('localTown.stock.stone=20;stats()')
    tap('#townConfirm')
    tool(3)
    plot(3)
    tap('#townConfirm')
    assert ev('localTown.stock.wood===22 && localTown.stock.stone===14')
    plot(4)
    ev('''()=>{
      const vein=s.generation.deposits[211];
      window.expectedStone=14+1+1+Number(landscapes[s.generation.cells[211]][1]==='stone')+
        Number(vein?.kind==='stone' && vein.remaining>0);
      s.tick=23;step()
    }''')
    assert ev('townView.site===3 && localTown.stock.food===9 && localTown.stock.wood===26 && localTown.stock.stone===expectedStone'),ev('localTown')
    tap('#townCancel')
    tool(4)
    plot(1)
    tap('#townConfirm')
    assert ev('localTown.farms===1 && !localTown.layout.plots[0] && localTown.stock.wood===26')
    tap('#townClock button[data-rate="1"]')
    tap('#townBack')
    assert ev('speed===1')
    ev("setSpeed(0);visitRegion(209);frontier().towns[0].stock.wood=8;$('regionAction').click()")
    p.get_by_role('button',name='Visit town',exact=True).click()
    plot(2)
    tap('#townConfirm')
    assert ev("frontier().towns[0].layout.plots[1]==='Farm' && localTown.layout.plots[1]==='Lumbermill' && timers===initialTimers")
    tap('#townBack')
    ev("writeSave('ascension-v01')")
    saved=ev('frontier().towns')
    assert saved[0]['farms']==4 and saved[0]['road']
    ev('setWorldView(false);setWorldView(true)')
    assert ev('frontier().towns')==saved
    for mutation in ['t.layout.version=2','t.layout.plots.pop()','t.layout.plots[12]="Farm"',
                     't.layout.plots[0]="bad"','t.farms=0','t.id=211']:
        assert ev("""()=>{const copy=structuredClone(s),t=copy.frontier.towns[0];
          %s;try{decodeSave(JSON.stringify(copy));return false}catch{return true}}"""%mutation)
    p.reload()
    tap('#titleLoad')
    tap('#saveChoices button:first-child')
    assert ev('frontier().towns')==saved and not ev('speed')
    assert not errors,errors
    print('towns pass',width,height,touch,normal)
    p.close()

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for args in [(320,568,True,True),(844,390,True,False),(1280,820,False,True),(1280,820,False,False)]:
        check(browser,*args)
