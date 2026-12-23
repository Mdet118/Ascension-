# A battle in the hand: skills under the squads, a volley where you tap, a line you draw, the camera that follows, warnings, lighter effects.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8777'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':700},has_touch=True);src=open('game/siege/view.js').read();k=src.rindex('})');cx.route('**/siege/view.js*',lambda r:r.fulfill(body=src[:k]+';window.__v={toScreen,state:()=>state,cam:()=>[tx,tz,dist,auto]};'+src[k:],content_type='text/javascript'));cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:SHOT and pg.screenshot(path=os.path.join(SHOT,'L_k_%s.png'%n))
    pg.goto('http://localhost:8777/game/')
    for q in ['#guest','#newCampaign']:pg.click(q)
    for q in ['[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    E("()=>{window.__noSave=true;const s=slice,S=s.S,k=S.kingdoms.kingdoms.find(k=>k.empire==='vellmark'),m=S.armies.find(a=>a.owner==='you');S.coolUntil=1e9;for(const l of k.lords)l.personality={H:3,B:3,G:3,L:3,M:3,A:3,C:5};const a={id:'foe1',owner:'foe',role:'kingdom',kid:k.id,lord:k.lords[0].id,lordName:k.lords[0].name,x:m.x,y:m.y,count:200,troops:{infantry:84,archers:66,cavalry:50},path:null,prog:null};S.armies.push(a);s.offerBattle(m,a)}")
    pg.click('#contact [data-c=enter]');f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_selector('#cards button');F=f.evaluate
    f.wait_for_function("()=>document.body.className===''",timeout=60000);pg.wait_for_timeout(1200)
    V="()=>{const s=__v.state();"
    ok(f.locator('#skills button:visible').count()==4 and 'Brace' in f.inner_text('#skills'),'four skills after the weapons: '+f.inner_text('#skills').replace('\n',' '))
    ok('Spearmen' in f.inner_text('#cards') and f.locator('#cards button:visible').count()==6,'the cards name your men and engines, and no empty ones')
    F(V+"for(const q in s.skill)if(!s.skill[q].team)s.skill[q].fill=1}")
    r=F(V+"const l=s.lines[2];return __v.toScreen(l.x,l.z)}");pg.mouse.move(r[0],r[1]-6);pg.mouse.down();t0=F(V+"return s.time}")
    for x,y in [(335,310),(345,250),(330,200),(290,160)]:pg.mouse.move(x,y,steps=4)
    pg.wait_for_timeout(500);shot('draw');pg.mouse.up();ok(F(V+"return !!s.ways&&!!s.ways[2]&&s.ways[2].way.length>=2}"),'the horse follows the line you drew')
    b=f.locator('#skills button');b.nth(3).click();ok('Tap where' in f.inner_text('#guide'),'the volley asks where');p=F(V+"const m=s.lines[3];return __v.toScreen(m.x,m.z-26)}");pg.mouse.click(p[0],max(100,p[1]))
    ok(F(V+"return s.rain.length===1}"),'and the arrows fly there');pg.wait_for_timeout(700);shot('volley')
    b.nth(0).click();pg.wait_for_timeout(400);ok(F(V+"return Object.values(s.skill).some(k=>!k.team&&k.kind==='brace'&&k.until>s.time)}"),'spears go down')
    f.wait_for_function("()=>{const s=__v.state();return s.time>16&&Object.values(s.skill).some(k=>k.team&&k.uses)||s.winner}",timeout=200000);pg.wait_for_timeout(800);shot('fight');c=F("()=>__v.cam()");ok(c[2]<100,'the camera is with the men: '+str([round(x) if not isinstance(x,bool) else x for x in c]))
    pg.mouse.move(60,250);pg.mouse.down();pg.mouse.move(120,330,steps=5);pg.mouse.up();pg.wait_for_timeout(300)
    if not F("()=>__v.cam()[3]"):
      ok(f.locator('#chase').is_visible(),'after you look around, one tap brings it back');f.click('#chase');ok(F("()=>__v.cam()[3]"),'it follows again')
    f.click('#ourQueue');was=f.inner_text('#effects');f.click('#effects');ok(f.inner_text('#effects')!=was,'lighter effects for a slow phone');f.click('#done');pg.wait_for_timeout(1200)
    f.evaluate("()=>document.querySelector('#pace [data-pace=\"2\"]').click()")
    f.wait_for_function("()=>__v.state().winner||__v.state().time>40",timeout=300000);shot('late');ok(F(V+"return s.fx.length>5}"),'things happened');ok(not errs,'no errors '+str(errs[:2]))
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
