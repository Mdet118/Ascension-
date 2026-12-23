# The book of war on the screen: advice before a fight, how an empire fights, a lord's fault, the insult that brings him, and a battle against his plan.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8776'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':700},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat');localStorage.setItem('ascension-drawn','1')");pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:SHOT and pg.screenshot(path=os.path.join(SHOT,'L_w_%s.png'%n))
    pg.goto('http://localhost:8776/game/')
    for q in ['#guest','#newCampaign']:pg.click(q)
    ok('Spearmen stop' in pg.inner_text('[data-id=aldmere]'),'the way your empire fights is on the first choice')
    for q in ['[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    E("()=>{window.__noSave=true;const S=slice.S;S.coolUntil=1e9;S.time=3000;window.kk=S.kingdoms.kingdoms.find(k=>!k.kin&&Warbook.faultOf(k.lords.find(l=>l.ruler).personality)==='rash')||S.kingdoms.kingdoms.find(k=>!Warbook.provokable(k,0));kk.met=true;kk.relation=0;slice.K.res.gold=500;slice.realmPanel();[...document.querySelectorAll('[data-more]')].find(b=>b.dataset.more===kk.id).click()}")
    name=E('()=>kk.name');card=pg.locator('div',has=pg.locator('b',has_text=name)).filter(has=pg.locator('button',has_text='Insult')).last
    ok('Beat them once or send a spy' in card.inner_text(),'what a lord does wrong has to be learned');E("()=>{kk.spied=1;slice.realmPanel()}");ok(pg.locator('[data-fault]').count()>0,'a spy brings his faults home')
    pg.locator('.realmmore:not([hidden]) [data-fault]').first.scroll_into_view_if_needed();shot('realm')
    card.locator('button',has_text='Insult').click();pg.locator('#tilepanel button',has_text='Tap again').click();   # the word on the button changes, so look for it in the whole panel
    ok(E("()=>kk.relation<=-30&&!!kk.provoked"),'the insult means war')
    E("()=>{slice.panel.style.display='none';for(const l of kk.lords)l.personality=Object.assign({},l.personality,{B:5,C:2});const S=slice.S,t=S.places.find(p=>p.id===kk.provoked.place);S.armies=S.armies.filter(a=>a.kid!==kk.id);const a={id:'hot',owner:'foe',role:'kingdom',kid:kk.id,lord:kk.lords[0].id,lordName:kk.lords[0].name,style:'Defensive',x:kk.capital.x,y:kk.capital.y,count:260,troops:{infantry:110,archers:70,cavalry:80},path:null,prog:null,speed:.85,wait:0,look:0};S.armies.push(a);window.hot=a;setInterval(()=>{const b=[...document.querySelectorAll('#letter button')].pop();if(b)b.click();else if(!S.speed)S.speed=1},300)}")
    pg.wait_for_function("()=>hot.target===kk.provoked.place&&hot.path",timeout=60000);ok(True,'and the hot head marches on the place you chose')
    pg.wait_for_function("()=>hot.tired>0");ok(True,'the road tires his men')
    # a fight in the open
    E("()=>{const s=slice,m=s.S.armies.find(a=>a.owner==='you');hot.path=null;hot.tired=.9;hot.x=m.x;hot.y=m.y;for(const l of kk.lords)l.personality=Object.assign({},l.personality,{C:5});s.offerBattle(m,hot)}")
    t=pg.inner_text('#cmsg');ok('tired' in t.lower(),'one line of advice: '+t.replace('\n',' | ')[-120:]);shot('advice')
    pg.click('#contact [data-c=enter]');f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_selector('#cards button');pg.wait_for_timeout(1000)
    f.wait_for_function("()=>document.body.className===''",timeout=60000);pg.wait_for_timeout(500);tx=f.inner_text('#guide');ok(any(w in tx for w in E("()=>Object.values(Warbook.DOCTRINE).map(d=>d.name)")),'the battle opens with how they fight: '+tx);shot('battle')
    pg.wait_for_timeout(12000);shot('battle2');ok(not errs,'no errors '+str(errs[:2]))
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
