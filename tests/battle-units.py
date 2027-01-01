# In battle your lord and your siege engines are units: a tap chooses them, the next tap sends them; every engine has its own health bar.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8792'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':700},has_touch=True);src=open('game/siege/view.js').read();k=src.rindex('})');cx.route('**/siege/view.js*',lambda r:r.fulfill(body=src[:k]+';window.__v={see:(x,z,d)=>{auto=false;look(x,z,d,.8)},load:()=>[renderer.info.render.triangles,renderer.info.render.calls],toScreen,state:()=>state,cam:()=>[tx,tz,dist,auto],cine:()=>cine&&[cine.phase,cine.t]};'+src[k:],content_type='text/javascript'));cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:SHOT and pg.screenshot(path=os.path.join(SHOT,'L_en_%s.png'%n))
    pg.goto('http://localhost:8792/game/')
    for q in ['#guest','#newCampaign']:pg.click(q)
    for q in ['[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    E("()=>{window.__noSave=true;const s=slice,S=s.S,k=S.kingdoms.kingdoms.find(k=>k.empire==='vellmark'),m=S.armies.find(a=>a.owner==='you');S.coolUntil=1e9;const L={biome:'plains',hills:[{x:14,z:22,r:15,h:3},{x:-14,z:-22,r:15,h:3}],woods:[{x:36,z:18,r:9},{x:-36,z:-18,r:9}],river:{bend:5,ford:22,bridge:true},sky:'rain'};if(L)BattleField.make=()=>L;Weather.at=()=>({kind:L&&L.sky==='rain'?'rain':'dry',k:1});for(const l of k.lords)l.personality={H:3,B:3,G:3,L:3,M:3,A:3,C:5};const a={id:'foe1',owner:'foe',role:'kingdom',kid:k.id,lord:k.lords[0].id,lordName:k.lords[0].name,x:m.x,y:m.y,count:200,troops:{infantry:84,archers:66,cavalry:50},path:null,prog:null};S.armies.push(a);s.K.commanders[0].level=6;m.engines={bolt:1,stone:1};s.offerBattle(m,a);0}")
    pg.click('#contact [data-c=enter]');f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_selector('#cards button');F=f.evaluate
    f.wait_for_function("()=>document.body.className===''",timeout=60000);pg.wait_for_timeout(1200)
    V="()=>{const s=__v.state();"
    ok(F(V+"return !!s.land.river&&s.heroes.every(Boolean)}") and 'Rain' in f.inner_text('#wave'),'a river, rain, and both lords on the field');shot('field')
    F("()=>document.querySelector('#pace [data-pace=\"0\"]').click()")
    g=F(V+"const g=s.engines.filter(e=>e.mobile&&e.team===0);return g.map(e=>[e.id,e.type])}");ok(len(g)==2,'the ballista and the catapult of the army are on the field')
    ok(F("()=>[...document.querySelectorAll('#cards button')].filter(b=>!b.hidden).length===6"),'with cards of their own')
    f.locator('#cards button',has_text='Catapult').click();pg.wait_for_timeout(900);ok(F("()=>[...document.querySelectorAll('.lordtag.gun')].some(g=>!g.hidden&&g.innerText.includes('Catapult'))"),'and a health bar over it');shot('gun')
    x=F(V+"const e=s.engines.find(e=>e.mobile&&!e.team&&e.type==='stone');window.G0=[e.x,e.z];return __v.toScreen(e.x+8,e.z-9)}");pg.touchscreen.tap(*x);pg.wait_for_timeout(300);ok(F(V+"return !!s.engines.find(e=>e.mobile&&!e.team&&e.type==='stone').way}"),'a tap on the ground: the crew rolls it there')
    F("()=>document.querySelector('#pace [data-pace=\"1\"]').click()");f.wait_for_function("()=>{const e=__v.state().engines.find(e=>e.mobile&&!e.team&&e.type==='stone');return Math.hypot(e.x-G0[0],e.z-G0[1])>2}",timeout=90000);shot('roll');F("()=>document.querySelector('#pace [data-pace=\"0\"]').click()")
    for _ in range(4):   # the camera glides back to the men when it is left alone: measure and tap close together
        F(V+"const h=s.heroes[0];__v.see(h.x,h.z+13,48)}");pg.wait_for_timeout(500);r=F(V+"const h=s.heroes[0];return __v.toScreen(h.x,h.z)}");pg.touchscreen.tap(r[0],r[1]-14);pg.wait_for_timeout(250)
        if F("()=>document.querySelector('#lord').getAttribute('aria-pressed')==='true'"):break
        print('again',r,F("()=>__v.cam()"))
    ok(F("()=>document.querySelector('#lord').getAttribute('aria-pressed')==='true'"),'a tap on your lord chooses him');shot('lord')
    for _ in range(4):   # the same glide: look at him again, measure and tap close together; a tap that missed must not have let go of him
        F(V+"const h=s.heroes[0];__v.see(h.x,h.z+13,48)}");pg.wait_for_timeout(500);r=F(V+"const h=s.heroes[0];return __v.toScreen(h.x-9,h.z-7)}");pg.touchscreen.tap(*r);pg.wait_for_timeout(300)
        if F(V+"return !!s.heroes[0].way||s.heroes[0].foe!=null}"):break
        print('again',r,F("()=>__v.cam()"),F("()=>document.querySelector('#lord').getAttribute('aria-pressed')"),F("r=>{const e=document.elementFromPoint(r[0],r[1]);return e&&(e.id||e.tagName)}",r))
        if F("()=>document.querySelector('#lord').getAttribute('aria-pressed')!=='true'"):F("()=>document.querySelector('#lord').click()")
    ok(F(V+"return !!s.heroes[0].way||s.heroes[0].foe!=null}"),'and the next tap sends him')
    r=F("()=>{const b=document.querySelector('#lord').getBoundingClientRect();return[b.width,b.height,b.right<=innerWidth&&b.left>=0]}");ok(r[1]>=38 and r[2],'his button is on the screen');F(V+"s.duels=0;s.dare=null;s.time=Math.max(s.time,4.5)}");f.click('#lord');pg.wait_for_timeout(200)
    F(V+"const e=s.engines.find(e=>e.mobile&&!e.team&&e.type==='bolt');e.hp=30;__v.see(e.x,e.z,40)}");F("()=>document.querySelector('#pace [data-pace=\"1\"]').click()");pg.wait_for_timeout(1500);ok(F("()=>[...document.querySelectorAll('.lordtag.gun')].some(g=>g.dataset.hp<=30)"),'the bar shows the damage');shot('hurt');ok(F("()=>[...document.querySelectorAll('#routes button')].every(b=>{const r=b.getBoundingClientRect();return!r.width||r.left>=0&&r.right<=innerWidth})"),'no order runs off the screen')
    ok(not errs,'no errors '+str(errs[:3]))
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
