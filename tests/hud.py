"""Exercise the shipped HUD, sprites, hit targets and live commander roster."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from hosting import serve


def check(browser,width,height):
    touch=width<1000
    p=browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,is_mobile=touch)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.set_default_timeout(3500)
    serve(p,lambda:Path('classic.html').read_text())
    p.goto('http://localhost/Ascension-/')
    ev=p.evaluate
    tap=p.tap if touch else p.click
    tap('#titleNew')
    p.fill('#seed','Juniper')
    p.select_option('#kingdoms','100')
    tap('#startGuide')
    tap('#beginWorld')
    tap('#guideStop')
    tap('#fieldGuideButton')
    assert ev('mapFirst() && TEST_UNLIMITED && TEST_RECRUIT && !speed'),errors
    assert ev("""()=>{const r=$('viewport').getBoundingClientRect();
        return r.width===innerWidth && r.height>=innerHeight*.75 &&
            document.documentElement.scrollHeight===innerHeight &&
            document.documentElement.scrollWidth===innerWidth}""")
    def targets():
        return ev("""()=>Array.from(document.querySelectorAll(
            '#layoutHud button,#mainnav button,#mapbar button')).filter(b=>{
            const r=b.getBoundingClientRect();
            if(!r.width)return false;
            return r.width<43.95||r.height<43.95||r.bottom>innerHeight+.1||r.left<0||
                r.right>innerWidth+.1||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }).map(b=>[b.id||b.dataset.panel||b.dataset.speed,b.getBoundingClientRect().toJSON()])""")
    assert not targets(),targets()
    initial=ev('JSON.stringify(s)')
    assert ev("""async()=>{
        const models=new Set([...document.querySelectorAll('#map image.village')]
            .map(el=>el.getAttribute('href')));
        if(!models.has('./village/hall.webp')||models.size<6)return false;
        for(const name of ['House','Farm','Warehouse','Lumbermill','Barracks']){
            const el=document.createElement('div');
            el.innerHTML=art({building:name},65);
            models.add(el.querySelector('image').getAttribute('href'));
        }
        await Promise.all([...models].map(url=>{const i=new Image();i.src=url;return i.decode()}));
        const variants=Array.from({length:25},(_,i)=>art({building:'House'},i));
        return new Set(variants).size===3 && variants.every((v,i)=>v===art({building:'House'},i))
    }""")
    tap('#zin')
    previous=ev('camera.x')
    tap('#minimap',position=dict(x=18,y=18))
    assert ev('camera.x')!=previous
    p.focus('#minimap')
    p.keyboard.press('ArrowRight')
    p.keyboard.press('Home')
    assert ev("camera.z===1 && !$('navigator').hidden")
    tap('#overview')
    assert ev("$('navigator').hidden")
    tap('#overview')
    tap('[data-panel=economy]')
    assert ev("activePanel==='economy' && $('stockList').children.length===5")
    tap('[data-panel=economy]')
    tap('#researchNav')
    assert ev("$('cityResearch').open && $('researchStatus').textContent.includes('Academy')")
    tap('#researchClose')
    tap('#diplomacyNav')
    assert ev("activePanel==='realm' && $('worldpanel').open")
    tap('[data-panel=realm]')
    ev('resetCamera(true)')
    tap('#map .tile:nth-child(79)')
    assert 'Hall' in p.inner_text('#buildingOverview h2')
    tap('#buildingOverview .disclosure')
    assert not p.is_visible('#buildingOverview svg')
    tap('#buildingOverview .disclosure')
    p.keyboard.press('Escape')
    assert ev('JSON.stringify(s)')==initial,errors
    tap('[data-panel=build]')
    assert p.locator('[data-building=House] .build-sample image').count()==1
    tap('[data-building=House]')
    tap('#map .tile:nth-child(66)')
    assert p.is_visible('.ghost image.village')
    tap('#rotateSite')
    assert ev('pendingPlacement.angle===90')
    tap('#dropSite')
    tap('#finishBuild')
    assert ev('JSON.stringify(s)')==initial
    tap('[data-panel=military]')
    tap('#armySheet button:has-text("Manage armies")')
    tap('#commanderDialog button:has-text("Create army")')
    tap('#commanderDialog section div:first-of-type button:text-is("Recruit 10")')
    assert '10/10' in p.inner_text('#forceTitle')
    assert '10/10' in p.inner_text('#commanderDialog strong')
    ev("troops().Guard--;realm().army--;reconcileForces();stats()")
    assert '9/10' in p.inner_text('#forceTitle')
    assert '9/10' in p.inner_text('#commanderDialog strong')
    tap('#commanderDialog section div:first-of-type button:text-is("−1")')
    ev('disband();stats()')
    assert ev("forceSize(selectedArmy())===8 && realm().army===8")
    tap('#commanderDialog button:text-is("Close")')
    tap('#armySheet .disclosure')
    assert not p.is_visible('#forceDetail')
    tap('#armySheet .disclosure')
    tap('#locateForce')
    assert ev("strategic.open && !speed && $('navigator').hidden")
    assert not targets(),targets()
    tap('#viewSwitch')
    assert ev("!strategic.open && !$('navigator').hidden")
    ev("note('Raids','Raid at dawn');note('Building','House ready');stats()")
    tap('#journalButton')
    p.select_option('#eventLevel','alert')
    assert 'Raid at dawn' in p.inner_text('#events') and 'House ready' not in p.inner_text('#events')
    tap('#journalButton')
    ev("writeSave('ascension-v01')")
    saved=ev('JSON.stringify(s)')
    p.reload()
    tap('#titleLoad')
    tap('#saveChoices button:first-child')
    assert ev('JSON.stringify(s)')==saved
    tap('[data-panel=military]')
    assert '8/10' in p.inner_text('#forceTitle')
    assert not errors,errors
    print('HUD and art pass',width,height)
    p.close()


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(390,844),(844,390),(1280,720),(1920,1080)]:
        check(browser,w,h)
