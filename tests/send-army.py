# Sending armies: one tap tells what a thing is, two taps let you choose the army, nothing marches by itself, a march can be called back, and the view stays still.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8797'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
def run(p,W,H0):
    print('--',W,H0);b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':W,'height':H0},has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate;cd=cx.new_cdp_session(pg);w=pg.wait_for_timeout
    pg.goto('http://localhost:8797/game/');pg.tap('#guest');pg.tap('#playNow');pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();pg.wait_for_function('()=>window.slice&&window.SendArmy&&!document.querySelector("#hall")&&!document.querySelector("#letter")');w(1500)
    # a second army that waits in the castle, everything visible. Two taps may be minutes apart on a slow machine, so the test sets the time between them (SendArmy.gap)
    E("""()=>{window.__noSave=true;const G=slice,S=G.S,K=G.K,h=S.places[0];S.coolUntil=1e9;K.court.next=1e9;K.story.rival=null;G.fogOn=false;S.armies=S.armies.filter(a=>a.owner==='you');for(const r in K.res)K.res[r]=3000;Object.assign(K.reserve,{infantry:100,archers:60,cavalry:20});
      const c=G.Commanders.make(G.Commanders.POOL.find(p=>p[0]==='Brenna Ashford'));K.commanders.push(c);if(G.armyCap()<2)for(const p of S.places.filter(p=>p.kind==='village').slice(0,1)){G.Places.capture(p,'you');G.addCity(p)}window.R=G.formArmy(h,c.id,{infantry:60,archers:30,cavalry:10})}""")
    ok(E("()=>R.ok&&slice.myArmies().length===2"),'two armies: '+str(E("()=>R.reason||''")));sh=lambda n:SHOT and pg.screenshot(path=os.path.join(SHOT,'send_%d_%s.png'%(W,n)))
    at=lambda js:E("()=>{const o=%s,p=slice.toScreen(o.x+.5,o.y+.5);return[p[0]/devicePixelRatio,p[1]/devicePixelRatio]}"%js)
    def tap(js):E("()=>{SendArmy.gap=1}");pg.touchscreen.tap(*at(js));w(400)
    def dbl(js):
        E("()=>{SendArmy.close(true);SendArmy.gap=60000}");x,y=at(js)
        for i in(0,1):cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        w(400);E("()=>{SendArmy.gap=1;document.querySelector('#sendcard').classList.remove('shy')}")
    cam=lambda:E("()=>[slice.cam.x,slice.cam.y,slice.cam.s].map(v=>Math.round(v*1000))");txt=lambda:pg.inner_text('#sendcard');mode=lambda:E("()=>SendArmy.now&&SendArmy.now.mode");still="()=>slice.myArmies().every(a=>!a.path)"
    E("()=>{const G=slice,S=G.S,a=G.myArmies()[0];window.T=S.places.filter(p=>p.owner!=='you'&&!p.kingdom&&p.kind!=='den'&&p.kind!=='camp').sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y))[0];S.selected=null;G.picked=null;G.centerOn({x:T.x,y:T.y+4})}");w(1200);c0=cam()
    tap('T');t=txt();ok(E("()=>T.name") in t and 'guard' in t and mode()=='card','one tap tells about the place: '+t.replace('\n',' | ')[:150]);ok(E(still),'and nobody marches');ok(E("()=>SendArmy.route&&SendArmy.route.length>1"),'the road is drawn');sh('card')
    r=E("()=>{const r=document.querySelector('#sendcard').getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]}");ok(r[0]>=0 and r[1]>=0 and r[2]<=W and r[3]<=H0,'the card is on the screen');ok(E("()=>[...document.querySelectorAll('#sendcard button')].every(b=>b.getBoundingClientRect().height>=44)"),'its buttons are big enough');E("()=>SendArmy.close()")
    dbl('T');ok(mode()=='pick' and pg.locator('#sendcard [data-send]').count()==2,'two taps list all armies');ok(E(still),'and still nobody marches');sh('pick')
    E("()=>{window.A=slice.myArmies().find(a=>a.in);window.B=slice.myArmies().find(a=>!a.in)}");pg.tap('#sendcard [data-send="%s"]'%E("()=>A.id"));w(200);ok(E("()=>A.goal===T.id&&!!A.path&&!B.path"),'the army you tap goes, and only that one');ok(cam()==c0,'the view did not move')
    ok(pg.locator('[data-do=back]').count()==1,'Call back is offered');pg.tap('[data-do=back]');w(300);ok(E("()=>!A.path&&A.in===slice.S.places[0].id&&!A.goal"),'called back, it is in the castle again');sh('back')
    # another army on the map
    E("()=>{slice.S.speed=0;const k=slice.S.kingdoms.kingdoms.find(k=>!k.kin&&k.lords&&k.lords.length);window.F={id:'foe-test',owner:'foe',role:'kingdom',kid:k.id,lord:k.lords[0].id,lordName:k.lords[0].name,x:B.x-5,y:B.y+5,count:340,troops:{infantry:200,archers:100,cavalry:40}};slice.S.armies.push(F);slice.centerOn({x:B.x-3,y:B.y+7})}");w(900)
    tap('F');sh('foe0');t=txt();ok('340 soldiers' in t and E("()=>F.lordName") in t and 'Too strong' in t,'one tap tells about another army: '+t.replace('\n',' | ')[:150]);ok('peace' in t,'and warns before a war');sh('foe');pg.tap('#sendcard [data-do=march]');w(300);ok(E("()=>slice.myArmies().some(a=>a.attack==='foe-test')"),'Attack goes after it');pg.tap('[data-do=back]');w(200);ok(E("()=>slice.myArmies().every(a=>!a.attack&&!a.path)"),'and can be called back');E("()=>{slice.S.armies=slice.S.armies.filter(a=>a!==F)}")
    # your own army and your own town
    tap('B');t=txt();ok('soldiers' in t and 'Look after it' in t,'one tap on your army tells about it');sh('mine');E("()=>{SendArmy.close();slice.picked=null}")
    dbl('slice.S.places[0]');ok(mode()=='pick' and not E("()=>!!slice.inside"),'two taps on your castle ask who should go there');E("()=>{SendArmy.close();SendArmy.gap=300}");w(500);pg.touchscreen.tap(*at('slice.S.places[0]'));pg.wait_for_function('()=>!!slice.inside');ok(E("()=>!SendArmy.now"),'one tap still opens it');E("()=>{slice.skipIntro();slice.leavePlace();SendArmy.gap=1}");w(500)
    # the world map
    E("()=>slice.openWorld()");w(1200);q=E("()=>{const q=slice.atlasToScreen(T.x+.5,T.y+.5);return[q[0]/devicePixelRatio,q[1]/devicePixelRatio]}");pg.touchscreen.tap(*q);w(500);ok(mode()=='card','the world map answers too');sh('world');E("()=>SendArmy.close()")
    ok(E("()=>!document.body.classList.contains('sending')"),'closed, everything else is back');ok(not errs,'no errors '+str(errs[:2]));b.close()
try:
  with sync_playwright() as p:
    for v in[tuple(map(int,a.split('x')))for a in sys.argv[1:]]or((393,760),(360,640),(844,390)):run(p,*v)
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
