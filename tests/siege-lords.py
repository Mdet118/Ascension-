# A siege with lords: he stands at your gate, the duel is fought before the wall, and squads of rank III show their second skill.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8781'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':700},has_touch=True);src=open('game/siege/view.js').read();k=src.rindex('})');cx.route('**/siege/view.js*',lambda r:r.fulfill(body=src[:k]+';window.__v={toScreen,state:()=>state,cam:()=>[tx,tz,dist,auto],cine:()=>cine&&[cine.phase,cine.t]};'+src[k:],content_type='text/javascript'));cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:SHOT and pg.screenshot(path=os.path.join(SHOT,'L_v_%s.png'%n))
    pg.goto('http://localhost:8781/game/')
    for q in ['#guest','#newCampaign']:pg.click(q)
    for q in ['[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    E("""()=>{const s=slice,v=s.S.places[0];window.__noSave=true;s.S.coolUntil=1e9;s.S.time=9000;const k=s.S.kingdoms.kingdoms.find(k=>k.empire==='vellmark'),m=s.S.armies.find(a=>a.owner==='you');for(const l of k.lords)l.personality={H:3,B:4,G:3,L:3,M:3,A:3,C:2};
      m.x=v.x+1;m.y=v.y+1;m.path=null;Warband.sync(m,200);for(const q of m.squads)q.tier=3;const a={id:'raid',owner:'foe',role:'kingdom',kid:k.id,lord:k.lords[0].id,lordName:k.lords[0].name,x:v.x,y:v.y+4,count:260,troops:s.Kingdoms.troopsFor(260,k.style),path:null,prog:null};s.S.armies.push(a);const r=s.kingEnv().attackYou(a,v);if(r===null)a.held=v.id}""")
    pg.click('#contact [data-c=enter]');f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_selector('#cards button');F=f.evaluate;V="()=>{const s=__v.state();"
    f.wait_for_function("()=>document.body.className===''",timeout=90000);pg.wait_for_timeout(5500)
    print(F(V+"return JSON.stringify([s.heroes&&s.heroes.map(h=>h&&[h.name,h.x|0,h.z|0]),s.gates,s.time])}"))
    ok(F(V+"return !!s.heroes&&s.heroes.every(Boolean)&&s.heroes[1].z<0&&s.heroes[0].z>3}"),'both lords are there, on their own sides of the gate');shot('siege')
    ok(f.locator('#elite button:visible').count()>=3,'second skills for rank III: '+f.inner_text('#elite').replace('\n',' '))
    F(V+"s.gates[0]=Math.max(s.gates[0],60);s.dareAt=1e9;s.dare=null}");f.wait_for_selector('#challenge:not([hidden])',timeout=120000);f.click('#challenge');f.wait_for_function("()=>__v.cine()&&__v.cine()[0]==='intro'",timeout=20000);pg.wait_for_timeout(900);shot('intro')
    F("()=>{localStorage.setItem('ascension-duel','1')}")
    f.wait_for_function("()=>__v.cine()&&__v.cine()[0]==='fight'",timeout=60000);pg.wait_for_timeout(300);shot('guard');ok(F("()=>new Promise(r=>{const g=document.querySelector('[data-p=gauge]'),t0=performance.now();(function f(){const d=__v.state().duel;if(d&&d.state==='guard'&&g.className==='guard'&&getComputedStyle(g).display==='block')r(true);else if(performance.now()-t0>25000)r(false);else requestAnimationFrame(f)})()})"),'marks show where he guards')
    f.wait_for_function("()=>__v.state().duel.state==='wind'",timeout=20000);pg.wait_for_timeout(500);shot('wind')
    d=F("()=>({left:[-90,0],right:[90,0],high:[0,-90],low:[0,90]})[__v.state().duel.dir]");pg.mouse.move(200,330);pg.mouse.down();pg.mouse.move(200+d[0],330+d[1],steps=3);pg.mouse.up();ok(F("()=>__v.state().duel.log.some(e=>['guard','parry'].includes(e.kind))"),'a swipe towards his blade turns it')
    # from here a steady hand plays: late parries, and strokes past his guard
    F("()=>{window.HAND=setInterval(()=>{const d=__v.state().duel;if(!d||d.t<d.me.busy||window.WAIT)return;const go=k=>document.dispatchEvent(new KeyboardEvent('keydown',{key:{left:'ArrowLeft',right:'ArrowRight',high:'ArrowUp',low:'ArrowDown'}[k],bubbles:true}));const S=['left','right','high','low'];if(d.state==='wind'){if(d.until-d.t<.3)go(d.dir)}else if(d.state==='guard'){if(d.t-d.since>.35)go(S.find(x=>x!==d.dir))}else go(S.find(x=>!d.combo.includes(x))||'left')},30)}")
    f.wait_for_function("()=>{const d=__v.state().duel;return !d||d.state==='open'}",timeout=60000);pg.wait_for_timeout(120);shot('open');pg.wait_for_timeout(330);shot('strike')
    f.wait_for_function("()=>__v.cine()&&__v.cine()[0]==='end'||!__v.cine()",timeout=90000);F("()=>clearInterval(window.HAND)");pg.wait_for_timeout(700);shot('fall')
    pg.wait_for_timeout(2500);shot('end');ok(F(V+"return s.duelWon===true}"),'the duel before the gate is won');f.wait_for_function("()=>!__v.cine()",timeout=60000)
    F(V+"for(const q in s.elite)if(s.elite[q].team===1)s.elite[q].fill=1}");pg.wait_for_timeout(400);shot('vets');b=f.locator('#elite button');i=F("()=>[...document.querySelectorAll('#elite button')].findIndex(b=>/Fire/.test(b.textContent))");b.nth(i).click();f.wait_for_function("()=>__v.state().fires.length>0||__v.state().winner",timeout=30000);pg.wait_for_timeout(700);shot('fire');print(F(V+"return JSON.stringify([s.fires,s.time,Object.values(s.lines).filter(l=>!l.team).map(l=>[l.x|0,l.z|0])])}"));ok(F(V+"return s.fires.length>0||!!s.winner}"),'fire arrows burn the ground')
    ok(not errs,'no errors '+str(errs[:2]))
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
