# Fishing, hunting, selling, the book, people on the road, treasure and towers, played with taps on a phone (upright), then the main screens sideways
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8879';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
FISHER="""()=>{const w=document.querySelector('#wild'),ev=(n,x)=>w.dispatchEvent(new PointerEvent(n,{clientX:x,clientY:400,pointerId:1,bubbles:true}));window.__b=setInterval(()=>{const t=document.querySelector('#wild .tag.top'),i=document.querySelector('#wild .meter i');if(!i){clearInterval(window.__b);return}if(parseFloat(i.style.left)>72)ev('pointerup',200);else{ev('pointerdown',200);ev('pointermove',/Drag left/.test(t.textContent)?120:280)}},40)}"""
PULL="""()=>{window.__p=setInterval(()=>{if(document.querySelector('#wild .tag.red')){clearInterval(window.__p);document.querySelector('#wild .sheet button').click()}},30)}"""
ARCHER="""()=>{const w=document.querySelector('#wild'),ev=(n,x,y)=>w.dispatchEvent(new PointerEvent(n,{clientX:x,clientY:y,pointerId:1,bubbles:true}));let x=200,y=600,t0=performance.now();ev('pointerdown',x,y);window.__a=setInterval(()=>{const c=document.querySelector('#wild .ring'),i=document.querySelector('#wild .fig');if(!c||!i){clearInterval(window.__a);return}const k=c.getAttribute('transform')+i.style.left;if(k===window.__k)return;window.__k=k;/* one correction for each picture */const R=c.getBoundingClientRect(),I=i.getBoundingClientRect(),dx=I.left+I.width/2-R.left-R.width/2,dy=I.top+i.offsetHeight*.56-R.top-R.height/2,t=performance.now()-t0;x+=dx*.8;y+=dy*.8;ev('pointermove',x,y);if(t>1500&&Math.hypot(dx,dy)<14||t>4500){clearInterval(window.__a);ev('pointerup',x,y)}},30)}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    E=pg.evaluate;w=pg.wait_for_timeout
    def shot(n):OUT and pg.screenshot(path=os.path.join(OUT,'wild_'+n+'.png'))
    chip=lambda t:pg.locator('#wildchips button',has_text=t);wb=lambda t:pg.locator('#wild button',has_text=t).first;press=lambda t:wb(t).evaluate('b=>b.click()')
    inside="()=>{const s=document.querySelector('#wild .sheet').getBoundingClientRect();return s.left>=-1&&s.right<=innerWidth+1&&s.bottom<=innerHeight+1&&[...document.querySelectorAll('#wild .sheet button')].every(b=>{const r=b.getBoundingClientRect();return r.right<=innerWidth&&r.height>=43})}"
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q);w(200)
    pg.wait_for_function('()=>window.slice&&window.WildsUI&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(500)
    check('nothing to do where the army stands at the start',pg.locator('#wildchips button').count()==0)
    E("()=>{slice.K.story.step='x';slice.S.coolUntil=1e9;slice.K.reports=[];Wilds.state(slice.K).next=1e9;Wilds.state(slice.K).talk=1e9}")
    put=lambda x,y:(E("([x,y])=>{const a=slice.myArmies()[0];a.x=x;a.y=y;a.path=null;slice.S.selected=a.id;slice.centerOn(a)}",[x,y]),w(900))
    shore=E("()=>{const w=slice.w,T=slice.T,L=w.lakes.slice().sort((a,b)=>Math.hypot(a.x-150,a.y-206)-Math.hypot(b.x-150,b.y-206))[0];for(let r=3;r<16;r++)for(let i=0;i<60;i++){const x=Math.round(L.x+Math.cos(i/9.5)*r),y=Math.round(L.y+Math.sin(i/9.5)*r);if(T.cellSpeed(w,x,y)>0)return[x,y]}}")
    wood=E("()=>{const w=slice.w,T=slice.T,L=[];for(let y=195;y<235;y++)for(let x=120;x<200;x++)if(w.biome[y*w.N+x]===3&&T.cellSpeed(w,x,y)>0)L.push([x,y]);return L[L.length>>1]}")
    # ---- fishing
    put(*shore);t0=E('()=>slice.S.time');chip('Fish here').tap();w(1500);check('fishing opens, the clock stands still',E('()=>WildsUI.on&&slice.S.speed===0'));check('shadows are in the water',pg.locator('.shade').count()>=1);shot('spot')
    n=0
    while E("()=>!(slice.K.wild.fished)") and n<3:
      n+=1
      if pg.locator('.shade').count():bb=pg.locator('.shade').first.bounding_box();pg.touchscreen.tap(bb['x']+bb['width']/2,bb['y']+bb['height']/2)
      E(PULL);pg.wait_for_selector('.meter');E(FISHER);w(900);shot('reel');pg.wait_for_selector('.meter',state='detached');w(200)
      if not E("()=>slice.K.wild.fished"):press('Cast again');w(1200)
    check('a fish is caught',E('()=>slice.K.wild.fished')==1);shot('catch');check('it is new in the book',E('()=>Wilds.known(slice.K)')==1);press('Keep it');w(500)
    check('it is in the bag, the game goes on',E('()=>Wilds.count(slice.K)===1&&!WildsUI.on&&slice.S.speed>0'));check('no other button is left hidden',E("()=>!document.body.classList.contains('wilding')"))
    # ---- hunting
    n=0
    while E("()=>!(slice.K.wild.hunted)") and n<4:
      n+=1;E("()=>{slice.K.wild.rest={}}");put(*wood);chip('Hunt here').tap();w(900)
      for _ in range(4):
        if pg.locator('.bow').count():break
        l=E("()=>/Wet|Warm|Fresh|Still|Birds/.test([...document.querySelectorAll('#wild .tag.gold')][0].textContent)");press('Go left' if l else 'Go right');w(700)
      check('the bow is out',pg.locator('.bow').count()==1);n==1 and shot('bow');E(ARCHER);pg.wait_for_function("()=>document.querySelector('#wild .sheet')")
      w(200);shot('hunt')
      if not E("()=>slice.K.wild.hunted"):press('Back to the map');w(400)
    check('the hunt brings something home',E('()=>slice.K.wild.hunted')==1);press('Keep it');w(400);check('two things in the bag',E('()=>Wilds.count(slice.K)')==2)
    # ---- the market, from the Economy tab
    E("()=>{slice.enterPlace(slice.S.places[0]);slice.skipIntro();slice.cityTab('economy')}");w(500);g=E('()=>slice.K.res.gold');check('the Economy tab has the section',pg.locator('#wildsec').count()==1);pg.locator('#wildsec button',has_text='Sell at').tap();w(500);check('the market fits the screen',E(inside));shot('market');press('Sell all');w(400);check('selling pays',E('()=>slice.K.res.gold')>g and E('()=>Wilds.count(slice.K)')==0)
    E("()=>WildsUI.book()");w(300);check('the book shows all sixteen',pg.locator('#wild .card').count()==16 and pg.locator('#wild .card:not(.no)').count()==2);shot('book');press('Close');w(200)
    # ---- people on the road, one of each kind
    put(*shore)
    for m in E("()=>Wilds.MEET.map(m=>m.id)"):
      E("m=>{const a=slice.myArmies()[0];slice.K.res.gold=500;slice.K.res.food=500;slice.K.res.wood=500;slice.K.wild.met={id:m,x:a.x+1,y:a.y+1,until:1e9}}",m);w(600);chip(E("m=>Wilds.meet(m).title",m)).tap();w(500);ok=E(inside);m=='wagon' and shot('road')
      pg.locator('#wild .opt').nth(1 if m=='merchant' else 0).evaluate('b=>b.click()');w(200);press('Later') if pg.locator('#wild button',has_text='Later').count() else press('Ride on');w(200)
      if m=='merchant':check('the merchant sold a map',E('()=>!!slice.K.wild.map'))
      check('met: '+m,ok and not E('()=>WildsUI.on'))
    # ---- treasure, tower, hut
    E("()=>{slice.K.wild.met=null;WildsUI.treasure()}");w(300);check('the map is drawn',E("()=>{const c=document.querySelector('#wild canvas'),r=c.getBoundingClientRect(),s=document.querySelector('#wild .sheet').getBoundingClientRect();return r.left>s.left&&r.right<s.right&&r.height>100}") and E(inside));shot('map');press('Close')
    m=E('()=>slice.K.wild.map');g=E('()=>slice.K.res.gold');put(m['x']+1,m['y']);chip('Dig here').tap();w(300);press('Take it home');check('treasure is dug up',E('()=>slice.K.res.gold')>g and E('()=>!slice.K.wild.map'))
    t=E("()=>{const t=WildsUI.TOWERS[0];return[t.x,t.y]}");put(t[0]+1,t[1]);n0=E('()=>slice.Fog.exploredCount(slice.FG)');chip('Climb the tower').tap();w(400);check('the tower shows the land',E('()=>slice.Fog.exploredCount(slice.FG)')>n0+1500);w(1800)
    E("()=>{slice.K.wild.fished=3;slice.K.res.wood=300;slice.K.res.gold=300;slice.K.wild.keepme=7}");put(*shore);chip('Build a fishing hut').tap();w(300);press('Build');w(300);check('the hut feeds your people',E("()=>slice.K.wild.huts.length===1&&Wilds.hutRates(slice.K).food>0"))
    E("()=>{Wilds.keep(slice.K,'trout',1);slice.saveGame('t')}");pg.reload();pg.click('#guest') if pg.locator('#guest').count() and not pg.locator('#continueGame').count() else None;pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.WildsUI&&!document.querySelector("#hall")');w(1500)
    check('bag, book and hut come back after a reload',E("()=>Wilds.count(slice.K)===1&&Wilds.known(slice.K)>=2&&slice.K.wild.huts.length===1&&slice.K.wild.dug===1"))
    # ---- sideways
    pg.set_viewport_size({'width':844,'height':390});w(900);E("()=>{document.querySelectorAll('#letter button').forEach(b=>b.click());slice.K.wild.rest={};slice.K.wild.met=null;WildsUI.fish(slice.myArmies()[0])}");w(1200);check('sideways: fishing fits',E(inside) and E("()=>{const s=document.querySelector('#wild .sheet').getBoundingClientRect();return[...document.querySelectorAll('.shade')].every(b=>b.getBoundingClientRect().left+52<s.left+30)}"));shot('land1');E("()=>{WildsUI.shut();WildsUI.market(slice.S.places[0])}");w(300);check('sideways: the market fits',E(inside));shot('land2');E('()=>WildsUI.shut()')
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED %s'%fails);sys.exit(bool(fails))
