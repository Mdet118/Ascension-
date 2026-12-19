"""World holds on touch and desktop, recurring marches and supported encounters."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve


def check(browser,width,height):
    touch=width<1000
    p=browser.new_page(viewport=dict(width=width,height=height),is_mobile=touch,has_touch=touch)
    p.set_default_timeout(4000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    serve(p,lambda:Path('classic.html').read_text())
    p.goto('http://localhost/Ascension-/')
    ev=p.evaluate
    tap=p.tap if touch else p.click
    tap('#titleNew')
    tap('#devMode')
    tap('#beginWorld')
    tap('#viewSwitch')
    c=p.context.new_cdp_session(p)

    def hold(dx=1,drag=False):
        p.wait_for_timeout(200)
        r=p.locator('#strategicMap').bounding_box()
        x,y=r['x']+r['width']/2+dx*54,r['y']+r['height']/2
        if touch:
            c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
            if drag:
                c.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[dict(x=x-42,y=y)]))
        else:
            p.mouse.move(x,y)
            p.mouse.down()
            if drag:
                p.mouse.move(x-42,y)
        p.wait_for_timeout(750)
        if touch:
            c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        else:
            p.mouse.up()
        p.wait_for_timeout(160)
        assert ev("$('fieldOrders').open")!=drag
        if not drag:
            assert ev("""()=>[...$('fieldOrders').querySelectorAll('button')].every(b=>{
                const r=b.getBoundingClientRect();return r.height>=44&&r.top>=0&&r.bottom<=innerHeight})""")

    hold(drag=True)
    tap('[aria-label="Center capital"]')
    original=ev('JSON.stringify(s)')
    hold()
    tap('#fieldCancel')
    assert ev('JSON.stringify(s)')==original
    hold()
    tap('[data-field=Patrol]')
    assert ev('selectedArmy().patrolFrom===capitalIndex()&&selectedArmy().goal===capitalIndex()+1')
    ev("advanceArmy();writeSave('ascension-v01');readSave('ascension-v01')")
    assert ev('!strategic.open&&selectedArmy().travel===1&&!speed')
    assert ev("""()=>{const v=structuredClone(s);v.frontier.armies[0].patrolFrom=-1;
        try{decodeSave(JSON.stringify(v));return false}catch{return true}}""")
    ev('for(let i=1;i<6;i++)advanceArmy()')
    assert ev('selectedArmy().armyAt===capitalIndex()+1&&selectedArmy().goal===capitalIndex()')
    ev('for(let i=0;i<6;i++)advanceArmy()')
    assert ev('selectedArmy().armyAt===capitalIndex()&&selectedArmy().goal===capitalIndex()+1')
    tap('#viewSwitch')
    hold()
    assert ev("selectedArmy().goal===capitalIndex()+1&&!speed")
    tap('[data-field=Hold]')
    assert ev('selectedArmy().goal==null&&selectedArmy().patrolFrom==null')
    hold()
    tap('[data-field=Move]')
    ev('for(let i=0;i<6;i++)advanceArmy()')
    assert ev('selectedArmy().armyAt===capitalIndex()+1&&selectedArmy().goal==null')
    hold()
    tap('[data-field=Retreat]')
    assert ev('selectedArmy().goal===capitalIndex()')
    ev("""for(let i=0;i<6;i++)advanceArmy();
          frontier().band={id:capitalIndex()+1,hp:10,round:0};s.r.food=20;stats()""")
    hold()
    assert ev("!document.querySelector('[data-field=Surround]').disabled")
    ev("frontier().band.id=capitalIndex()-1")
    tap('[data-field=Surround]')
    assert ev('!frontier().band.round&&s.r.food===20')
    tap('#fieldCancel')
    ev("frontier().band.id=capitalIndex()+1")
    hold()
    tap('[data-field=Surround]')
    assert ev("s.r.food===17&&decodeSave(JSON.stringify(s)).frontier.band.surround")
    ev('for(let i=0;i<6;i++)advanceArmy();roamBandits()')
    assert ev('!frontier().band')
    ev("frontier().band={id:capitalIndex()+1,hp:10,round:0};stats()")
    hold()
    tap('[data-field=Attack]')
    hold()
    tap('[data-field=Retreat]')
    assert ev("!frontier().band.round && selectedArmy().goal===capitalIndex() && s.r.food===14")
    tap('#fitWorld')
    hold(0)
    tap('#fieldCancel')
    assert ev('chart.fitted && !speed')
    assert not errors,errors
    print('field orders pass',width,height)
    p.close()


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for size in [(390,844),(844,320),(1280,820)]:
        check(browser,*size)
    browser.close()
