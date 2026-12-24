# Taps on the map: army, then town, then Go inside, and it marches there and goes in; name plates count as the town; a foreign town tells what it is. And the Siege Workshop.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8791'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    pg.goto('http://localhost:8791/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.ArmySheet&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    pg.wait_for_timeout(1500)
    E("()=>{window.__noSave=true;const S=slice.S;S.coolUntil=1e9;slice.K.story.rival=null;slice.K.court.next=1e9;S.armies=S.armies.filter(a=>a.owner==='you');for(const r in slice.K.res)slice.K.res[r]=3000}")
    A="slice.S.armies[0]";H="slice.S.places[0]"
    at=lambda js:E("()=>{const o=%s,p=slice.toScreen(o.x+.5,o.y+.5);return[p[0]/devicePixelRatio,p[1]/devicePixelRatio]}"%js)
    def tap(js):pg.wait_for_timeout(500);pg.touchscreen.tap(*at(js));pg.wait_for_timeout(700)
    march=lambda:(pg.click('#sendcard [data-do=march]'),pg.wait_for_timeout(300))
    shot=lambda n:SHOT and pg.screenshot(path=os.path.join(SHOT,'L_mt_%s.png'%n))
    E("()=>{const h=%s,a=%s;a.x=h.x+7;a.y=h.y+5;slice.centerOn({x:h.x+3,y:h.y+3});slice.S.selected=null}"%(H,A));pg.wait_for_timeout(1500)
    tap(A);ok(E("()=>slice.S.selected===%s.id"%A),'a tap chooses the army');shot('army');tap(H);ok(E("()=>!%s.path&&!slice.inside"%A),'a tap on the town alone moves nobody');march();ok(E("()=>%s.into===%s.id&&!slice.inside&&slice.panel.style.display!=='block'"%(A,H)),'Go inside sends it there');shot('march')
    E("()=>{slice.S.speed=6}");pg.wait_for_function("()=>%s.in===%s.id"%(A,H));E("()=>{slice.S.speed=1}");ok(True,'and it goes in by itself')
    pg.wait_for_timeout(500);box=E("()=>{const b=slice.labelBoxes.find(b=>b[4]===%s);return b&&[(b[0]+b[2]/2)/devicePixelRatio,(b[1]+b[3]-4)/devicePixelRatio]}"%H);ok(bool(box),'the town has a name plate');pg.touchscreen.tap(*box);pg.wait_for_function('()=>!!slice.inside',timeout=20000);ok(E("()=>!!slice.inside"),'a tap on the name plate opens the town')
    E("()=>{slice.leavePlace()}");pg.wait_for_timeout(400)
    v=E("()=>{const h=%s,p=slice.S.places.filter(p=>p.owner!=='you'&&p.kind==='village'&&(slice.kingOf(p.kingdom)||{}).kin&&p!==h).sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y))[0];window.V=p;for(let i=-3;i<=3;i++)0;slice.fogOn=false;slice.centerOn(p);slice.S.selected=null;return p.name}"%H);pg.wait_for_timeout(1200)
    tap('V');ok(v in pg.inner_text('#sendcard'),'the card names it');pg.locator('#sendcard button',has_text='More').click();ok(pg.locator('#visitpanel').count()==1 and v in pg.inner_text('#visitpanel'),'a foreign village tells what it is: '+v);shot('visit')
    pg.locator('button',has_text='Look inside').click();pg.wait_for_timeout(2500);ok(E("()=>slice.inside&&slice.inside.pl===V"),'you may look inside a friendly village');shot('friend');E("()=>{const c=slice.cityOf(V);slice.showTile(c.tiles.findIndex(t=>t.building==='House'||t.building==='Hall'))}");pg.wait_for_timeout(300);t=E("()=>slice.panel.style.display==='none'?'':[...slice.panel.querySelectorAll('button')].filter(b=>!b.disabled).map(b=>b.innerText).join('|')");ok(not any(w in t for w in ['Upgrade','Remove','Move']),'but not change it: '+t);E("()=>slice.leavePlace()");pg.wait_for_timeout(300)
    E("()=>{const a=%s;a.in=null;a.x=V.x+4;a.y=V.y+4;a.path=null;a.prog=null}"%A);tap('V');march();E("()=>{slice.S.speed=4}");pg.wait_for_function("()=>%s.in===V.id"%A);ok(True,'your army is taken in as a guest');E("()=>{slice.S.speed=1;slice.S.selected=null}")
    tap('V');pg.locator('#sendcard button',has_text='More').click();pg.locator('button',has_text='March out').click();pg.wait_for_timeout(300);ok(E("()=>!%s.in"%A),'and marches out again')
    # an enemy place: win, and the army moves in
    E("""()=>{const a=%s;V.kingdom=undefined;V.owner='neutral';V.garrison=20;a.x=V.x+4;a.y=V.y+4;a.path=null;a.prog=null;slice.S.selected=a.id;slice.S.coolUntil=0;slice.S.speed=3}"""%A);tap('V');march();ok(E("()=>%s.goal===V.id&&!!%s.path"%(A,A)),'Attack sends the army against a strange village')
    pg.wait_for_selector('#contact [data-c=enter]:visible');pg.click('#contact [data-c=enter]');fr=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();fr.wait_for_selector('#cards button')
    r=E("()=>{const f=document.querySelector('iframe[title=\"Ascension battle\"]'),g=f.encounter.groups,mine=f.encounter.engines[0];f.complete({won:true,counts:g.map(x=>x.team===0?x.count:0),marches:[],guns:{bolt:0,stone:1},gate:0,side:0});return mine}");pg.wait_for_function("()=>!slice.battle")
    ok(r=={'bolt':1,'stone':1} and E("()=>V.owner==='you'&&%s.in===V.id"%A),'after the victory the army moves in');ok(E("()=>%s.engines.bolt===0&&%s.engines.stone===1"%(A,A)),'and the broken ballista is gone');E("()=>{slice.S.coolUntil=1e9;slice.S.speed=1}")
    # the workshop and the army screen
    E("()=>{const s=slice,h=s.S.places[0],a=s.S.armies[0],c=s.cityOf(h),i=CityPlan.best(c,'Workshop').i;a.goal=null;s.enterTown(a,h);Object.assign(c.tiles[i],{building:'Workshop',level:1});s.Economy.touch(c);window.WI=i;s.enterPlace(h)}");pg.wait_for_timeout(2500)
    E("()=>{slice.skipIntro();slice.showTile(WI)}");pg.wait_for_timeout(400);t=pg.inner_text('#sel') if pg.locator('#sel').count() else E("()=>slice.panel.innerText");ok('Build a Catapult' in t and 'Build a Ballista' in t,'the workshop builds engines');shot('work')
    pg.locator('button',has_text='Build a Catapult').click();pg.wait_for_timeout(300);E("()=>{slice.Economy.tick(slice.K,200)}");ok(E("()=>slice.K.engines.stone===1"),'a catapult is ready')
    E("()=>ArmySheet.open(slice.S.armies[0])");pg.wait_for_timeout(500);pg.locator('[data-gun=stone1]').scroll_into_view_if_needed();pg.click('[data-gun=stone1]');pg.wait_for_timeout(300);ok(E("()=>slice.S.armies[0].engines.stone===2&&slice.K.engines.stone===0"),'and the army takes it along');shot('sheet')
    ok(not errs,'no errors '+str(errs[:2]))
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
