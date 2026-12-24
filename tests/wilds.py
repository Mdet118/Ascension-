# Fishing, hunting, selling, the book, people on the road, treasure and towers, played with taps on a phone (upright), then the main screens sideways
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8879';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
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
    # ---- the three games: a frame over the map, played here by handing in a round (tests/wild3d.py plays them with a thumb)
    fr=lambda:next(f for f in pg.frames if 'wild3d' in f.url)
    def begin(t):
      chip(t).tap();pg.wait_for_function("()=>WildsUI.covered&&document.querySelector('#wildgame').contentWindow.Wild3");w(500);check(t+': the game can be seen and touched',E("()=>{const f=document.querySelector('#wildgame');return getComputedStyle(f).visibility==='visible'&&document.elementFromPoint(195,500)===f}"))
    def round(js):fr().evaluate(js);fr().wait_for_selector('#sheet');w(900)
    def back():fr().locator('.back').evaluate('b=>{setTimeout(()=>b.click(),0)}');w(700)
    put(*shore);t0=E('()=>slice.S.time');begin('Throw the net');check('the net opens, the clock stands still',E('()=>WildsUI.on&&slice.S.speed===0') and fr().evaluate('()=>Wild3.mode')=='net');shot('net')
    f0=E('()=>slice.K.res.food');round("()=>{const S=Wild3.G.S;S.kept={trout:12,perch:9};S.fish=21;S.nets=0;S.t=0}");t=fr().inner_text('#sheet');print(t.replace('\n',' | '));shot('net_end');check('the sheet tells what comes home','21 fish' in t and 'New in your book' in t and 'food' in t);check('fish are in the bag, the rest feeds your people',E('()=>Wilds.count(slice.K)')==2 and E('()=>slice.K.res.food')>f0 and E('()=>slice.K.wild.fished')==21)
    E('()=>{slice.K.res.gold=100}');fr().locator('.go').evaluate('b=>b.click()');round("()=>{const S=Wild3.G.S;S.kept={};S.fish=0;S.nets=0;S.t=0}");fr().locator('.up').evaluate('b=>b.click()');check('a wider net is paid from your gold',E('()=>slice.K.res.gold')==40 and E('()=>slice.K.wild.gear.net')==1);back()
    check('back on the map, the game goes on',E('()=>!WildsUI.on&&!WildsUI.covered&&slice.S.speed>0') and pg.locator('#wildgame').count()==0);check('no other button is left hidden',E("()=>!document.body.classList.contains('wilding')"))
    put(*wood);begin('Fly your falcon');shot('falcon');round("()=>{const S=Wild3.G.S;S.n=9;S.gold=60;S.rare=1;S.t=0}");t=fr().inner_text('#sheet');print(t.replace('\n',' | '));shot('falcon_end');check('the hounds bring something bigger','Your hounds brought down' in t);back();check('birds are in the book',E('()=>!!slice.K.wild.book.duck&&!!slice.K.wild.book.goldbird&&slice.K.wild.hunted===1'))
    # the cross in the middle of a round ends it, and nothing is lost
    put(*shore);begin('Throw the net');fr().evaluate("()=>{const S=Wild3.G.S;S.kept={perch:3};S.fish=3}");n0=E('()=>slice.K.wild.fished');fr().locator('#x').evaluate('b=>b.click()');fr().wait_for_selector('#sheet');check('the cross keeps what you caught',E('()=>slice.K.wild.fished')==n0+3);back()
    # the great beast
    put(*wood);b0=E("()=>{const p=WildsUI.lair();return p&&(slice.K.wild.beast={x:p.x,y:p.y,town:p.town,until:1e9,meal:1e9})}");check('the beast finds a place in open country',bool(b0) and len(b0['town'])>1);put(b0['x']+2,b0['y']+1);w(400);shot('beast_map');g=E('()=>slice.K.res.gold');begin('Slay the beast');w(1500);shot('beast');round("()=>{const S=Wild3.G.S;S.hp=.1;S.ar=0;S.st='walk';S.w=9;S.p.set(S.b.x,0,S.b.z+6)}");t=fr().inner_text('#sheet');print(t.replace('\n',' | '));shot('beast_end');check('the cloak is won','Bearskin cloak' in t and E('()=>slice.K.wild.cloak')==1 and E('()=>slice.K.res.gold')>g);check('the beast is gone',E('()=>!slice.K.wild.beast'));back()
    put(*wood);E('()=>{slice.K.wild.rest={};slice.K.wild.book={};slice.K.wild.prizes=0}');pg.set_viewport_size({'width':844,'height':390});w(700);E('()=>WildsUI.hunt(slice.myArmies()[0])');pg.wait_for_function("()=>WildsUI.covered");w(500);round("()=>{const S=Wild3.G.S;S.n=9;S.rare=1;S.t=0}");check('sideways: the end sheet fits, with everything on it',fr().evaluate("()=>{const s=document.querySelector('#sheet'),r=s.getBoundingClientRect();return r.top>=0&&s.scrollHeight<=s.clientHeight+2&&[...s.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=43)}"));shot('side_end');back();pg.set_viewport_size({'width':390,'height':844});w(700)
    put(*shore);k0=E('()=>Wilds.known(slice.K)')
    # ---- the market, from the Economy tab
    E("()=>{slice.enterPlace(slice.S.places[0]);slice.skipIntro();slice.cityTab('economy')}");w(500);g=E('()=>slice.K.res.gold');check('the Economy tab has the section',pg.locator('#wildsec').count()==1);pg.locator('#wildsec button',has_text='Sell at').tap();w(500);check('the market fits the screen',E(inside));shot('market');press('Sell all');w(400);check('selling pays',E('()=>slice.K.res.gold')>g and E('()=>Wilds.count(slice.K)')==0)
    E("()=>WildsUI.book()");w(300);check('the book shows all nineteen',pg.locator('#wild .card').count()==19 and pg.locator('#wild .card:not(.no)').count()==k0);shot('book');press('Close');w(200)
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
    pg.set_viewport_size({'width':844,'height':390});w(900);E("()=>{document.querySelectorAll('#letter button').forEach(b=>b.click());slice.K.wild.rest={};slice.K.wild.met=null;WildsUI.menu()}");w(500);check('sideways: the menu fits',E(inside));shot('land1');E("()=>{WildsUI.shut();WildsUI.market(slice.S.places[0])}");w(300);check('sideways: the market fits',E(inside));shot('land2');E('()=>WildsUI.shut()')
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED %s'%fails);sys.exit(bool(fails))
