# Lords on the field: the ground and the sky, your lord rides where you draw, and a duel like a film.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8778'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':700},has_touch=True);src=open('game/siege/view.js').read();k=src.rindex('})');cx.route('**/siege/view.js*',lambda r:r.fulfill(body=src[:k]+';window.__v={load:()=>[renderer.info.render.triangles,renderer.info.render.calls],toScreen,state:()=>state,cam:()=>[tx,tz,dist,auto],cine:()=>cine&&[cine.phase,cine.t]};'+src[k:],content_type='text/javascript'));cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:SHOT and pg.screenshot(path=os.path.join(SHOT,'L_d_%s.png'%n))
    pg.goto('http://localhost:8778/game/')
    for q in ['#guest','#newCampaign']:pg.click(q)
    for q in ['[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    E("()=>{window.__noSave=true;const s=slice,S=s.S,k=S.kingdoms.kingdoms.find(k=>k.empire==='vellmark'),m=S.armies.find(a=>a.owner==='you');S.coolUntil=1e9;const L={biome:'plains',hills:[{x:14,z:22,r:15,h:3},{x:-14,z:-22,r:15,h:3}],woods:[{x:36,z:18,r:9},{x:-36,z:-18,r:9}],river:{bend:5,ford:22,bridge:true},sky:'rain'};if(L)BattleField.make=()=>L;Weather.at=()=>({kind:L.sky==='rain'?'rain':'dry',k:1});for(const l of k.lords)l.personality={H:3,B:3,G:3,L:3,M:3,A:3,C:5};const a={id:'foe1',owner:'foe',role:'kingdom',kid:k.id,lord:k.lords[0].id,lordName:k.lords[0].name,x:m.x,y:m.y,count:200,troops:{infantry:84,archers:66,cavalry:50},path:null,prog:null};S.armies.push(a);s.K.commanders[0].level=6;s.offerBattle(m,a);0}")
    pg.click('#contact [data-c=enter]');f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_selector('#cards button');F=f.evaluate
    f.wait_for_function("()=>document.body.className===''",timeout=60000);pg.wait_for_timeout(1200)
    V="()=>{const s=__v.state();"
    ok(F(V+"return !!s.land.river&&s.heroes.every(Boolean)}") and 'Rain' in f.inner_text('#wave'),'a river, rain, and both lords on the field');shot('field')
    r=F(V+"const h=s.heroes[0];h.x=0;h.z=40;return 1}");pg.wait_for_timeout(700);r=F(V+"const h=s.heroes[0];return __v.toScreen(h.x,h.z)}")
    pg.mouse.move(r[0],r[1]-12);pg.mouse.down();pg.mouse.move(r[0]+40,r[1]-60,steps=5);pg.mouse.move(r[0]+90,r[1]-90,steps=5);pg.wait_for_timeout(200);pg.mouse.up();ok(F(V+"return !!s.heroes[0].way}"),'your lord rides along the line you draw')
    f.wait_for_function("()=>!document.getElementById('challenge').hidden",timeout=30000);F(V+"s.heroes[1].p.B=4}");f.click('#challenge');f.wait_for_function("()=>__v.cine()&&__v.cine()[0]==='intro'",timeout=20000);pg.wait_for_timeout(700)
    ok(f.locator('#hud').is_hidden() and len(f.inner_text('[data-p=title]'))>4,'the screen becomes a film: '+f.inner_text('[data-p=title]').replace('\n',' | '));shot('intro')
    F("()=>{localStorage.setItem('ascension-duel','1')}")
    f.wait_for_function("()=>__v.cine()&&__v.cine()[0]==='fight'",timeout=60000);pg.wait_for_timeout(300);shot('guard');n=F('()=>__v.load()');ok(n[0]<260000 and n[1]<220,'light enough for a phone: %d triangles, %d draws'%tuple(n));ok(F("()=>new Promise(r=>{const g=document.querySelector('[data-p=gauge]'),t0=performance.now();(function f(){const d=__v.state().duel;if(d&&d.state==='guard'&&g.className==='guard'&&getComputedStyle(g).display==='block')r(true);else if(performance.now()-t0>25000)r(false);else requestAnimationFrame(f)})()})"),'marks show where he guards')
    f.wait_for_function("()=>__v.state().duel.state==='wind'",timeout=20000);pg.wait_for_timeout(500);shot('wind')
    d=F("()=>({left:[-90,0],right:[90,0],high:[0,-90],low:[0,90]})[__v.state().duel.dir]");pg.mouse.move(200,330);pg.mouse.down();pg.mouse.move(200+d[0],330+d[1],steps=3);pg.mouse.up();ok(F("()=>__v.state().duel.log.some(e=>['guard','parry'].includes(e.kind))"),'a swipe towards his blade turns it')
    # from here a steady hand plays: late parries, and strokes past his guard
    F("()=>{window.HAND=setInterval(()=>{const d=__v.state().duel;if(!d||d.t<d.me.busy||window.WAIT)return;const go=k=>document.dispatchEvent(new KeyboardEvent('keydown',{key:{left:'ArrowLeft',right:'ArrowRight',high:'ArrowUp',low:'ArrowDown'}[k],bubbles:true}));const S=['left','right','high','low'];if(d.state==='wind'){if(d.until-d.t<.3)go(d.dir)}else if(d.state==='guard'){if(d.t-d.since>.35)go(S.find(x=>x!==d.dir))}else go(S.find(x=>!d.combo.includes(x))||'left')},30)}")
    f.wait_for_function("()=>{const d=__v.state().duel;return !d||d.state==='open'}",timeout=60000);pg.wait_for_timeout(120);shot('open');pg.wait_for_timeout(330);shot('strike')
    f.wait_for_function("()=>__v.cine()&&__v.cine()[0]==='end'||!__v.cine()",timeout=90000);F("()=>clearInterval(window.HAND)");pg.wait_for_timeout(700);shot('fall')
    ok(F(V+"return s.duelWon&&s.heroes[1].hp===0}"),'the better swordsman wins');pg.wait_for_timeout(1800);shot('end')
    f.wait_for_function("()=>!__v.cine()",timeout=60000);ok(f.locator('#hud').is_visible(),'and the battle goes on')
    F(V+"const e=s.heroes[1];e.hp=e.max;e.fell=null;s.duels=0;s.dareAt=.01}");f.wait_for_selector('#duel.ask',timeout=90000);ok('calls your name' in f.inner_text('[data-p=title]').lower(),'a bold lord calls you out');shot('dare');f.click('[data-p=no]');pg.wait_for_timeout(300);ok(f.locator('#hud').is_visible() and F("()=>!__v.cine()"),'you may refuse')
    ok(not errs,'no errors '+str(errs[:2]))
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
