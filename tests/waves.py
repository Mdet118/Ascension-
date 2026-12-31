# Endless Waves with a thumb: choose, draw and keep a castle, fight, level up, build by day, stop and go on, die, and stand on the board. The shared board is played by this test; the real one is never touched.
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8884';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    pg.add_init_script("window.WavesHold=1;window.WavesOnlineTest='/fake/'");calls=[];up=[True]
    def fake(r):
      n=r.request.url.split('/')[-1];a=json.loads(r.request.post_data or '{}');calls.append((n,a))
      if not up[0]:return r.abort()
      r.fulfill(status=200,content_type='application/json',body=json.dumps({'waves_begin':'11111111-1111-4111-8111-111111111111','waves_submit':'ok','waves_top':[{'rank':1,'name':'Rowan <b>','score':90210,'nights':14,'castle':'The star fort','noble':'bryony','mine':False},{'rank':2,'name':'Matthew','score':700,'nights':3,'castle':'x','noble':'gareth','mine':True}]}[n]))
    pg.route('**/fake/**',fake)
    go=lambda t,q=1:E('([n,q])=>{for(let i=0;i<n;i++)Waves.step(.033,q)}',[int(t/.033),q])
    def shot(n):
      E('()=>{for(let i=0;i<25;i++)Waves.step(.04)}')
      if OUT:w(500);pg.screenshot(path=os.path.join(OUT,'waves_'+n+'.png'))
    seen="s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>=43&&r.height>=43&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&(e===t||e.contains(t))}"
    def see(q):                                                    # a slow machine is still sliding the sheet in
      try:pg.wait_for_function(seen,arg=q,timeout=9000);return True
      except Exception:return False
    U='http://localhost:'+PORT+'/game/waves/';pg.goto(U);pg.wait_for_function('()=>window.Waves');w(500)
    check('six castles, two Lords, and the ways to the champions and the ultimates',pg.locator('.pick:not(.add)').count()==6 and pg.locator('.who button').count()==4 and pg.is_visible('#toHall') and pg.is_visible('#toChamps'));check('Lord Ulric leads whoever has not chosen',pg.get_attribute('#n-ulric','aria-pressed')=='true' and E('()=>Waves.W.noble')=='ulric');shot('menu')
    for vw,vh in [(320,568),(375,667),(844,390),(667,375),(1280,800),(390,844)]:
      pg.set_viewport_size({'width':vw,'height':vh});w(450);bad=[s for s in ['#toHub','#how','#toBoard','#edit','#n-ulric'] if not see(s)];E("()=>document.querySelector('#begin').scrollIntoView()");w(60);bad+=[s for s in ['#begin'] if not see(s)];check('%dx%d the menu fits %s'%(vw,vh,bad or ''),not bad);E("()=>document.querySelector('#menu').scrollTop=0")
    # ---- a castle of your own
    pg.tap('#draw');w(200);r=pg.locator('#plan canvas').bounding_box();u=r['width']/28;P=lambda x,z:(r['x']+(x+.5)*u,r['y']+(z+.5)*u)
    def line(a,c):pg.mouse.move(*P(*a));pg.mouse.down();pg.mouse.move(*P(*c),steps=12);pg.mouse.up()
    line((14,6),(18,6));line((18,6),(22,10));n=E("()=>WavesDesign.items.length");check('one line is drawn on all four sides',n>=20)
    check('a slanting line has no stairs',E("()=>{const S=new Set(WavesDesign.items.map(i=>i[1]+','+i[2]));return !S.has((18+19)+','+(18+6))&&[...S].length<=40}"))
    pg.tap('[data-k=tower]');pg.mouse.click(*P(20,14));pg.tap('[data-k=gate]');pg.mouse.click(*P(14,6));pg.tap('[data-k=archer]');pg.mouse.click(*P(16,6));I=E("()=>WavesDesign.items.map(i=>i[0])");check('towers, gates and archers stand in fours and twos',I.count('archer')==4 and I.count('gate')==4 and I.count('tower')>=2)
    pg.tap('#pUndo');check('undo takes the last step back',E("()=>WavesDesign.items.filter(i=>i[0]==='archer').length")==0);pg.mouse.click(*P(16,6))
    if OUT:pg.screenshot(path=os.path.join(OUT,'waves_plan.png'))
    pg.tap('#pSave');pg.fill('.nm','Dragon hold');pg.tap('#saveIt');check('it is saved and chosen','Dragon hold' in pg.inner_text('.pick[aria-pressed=true]'))
    pg.reload();pg.wait_for_function('()=>window.Waves');w(500);check('and still there the next time','Dragon hold' in pg.inner_text('.pick[aria-pressed=true]'));check('the castle stands in 3D as drawn',E("()=>Waves.W.pieces.filter(p=>p.k==='archer').length")==4)
    # ---- the first night
    pg.tap('#n-ulric');E("()=>document.querySelector('#begin').scrollIntoView()");pg.tap('#begin');w(200);check('the night begins',E('()=>[Waves.mode,Waves.W.phase,Waves.W.night].join()')=='night,night,1');check('a ticket was asked for the board',calls and calls[-1][0]=='waves_begin')
    go(1);go(2,0);a=E('()=>[Waves.W.H.x,Waves.W.H.z]');pg.touchscreen.tap(300,560);go(1.2);c=E('()=>[Waves.W.H.x,Waves.W.H.z]');check('he goes where you tap',c[0]>a[0]+1);check('war cry and pause can be reached',see('#cry') and see('#pause'))
    E("()=>{Waves.W.H.xp=Waves.W.H.next;Waves.W.gems.push({x:Waves.W.H.x,z:Waves.W.H.z,n:1,v:1,id:1})}");go(.6);check('a level does not break into the fight',E('()=>Waves.mode')=='night' and see('#lvup'));t1=E('()=>Waves.W.t');go(.5);check('the fight goes on',E('()=>Waves.W.t')>t1);pg.tap('#lvup');w(900);check('level up: three cards in the middle of the screen',pg.locator('.card').count()==3 and all(see('#card%d'%i) for i in (1,2,3)));t0=E('()=>Waves.W.t');go(1);check('and the fight waits',E('()=>Waves.W.t')==t0);shot('level')
    E('()=>{document.querySelector("#veil").dataset.at=performance.now()+6e4}');pg.tap('#card2');check('a hasty tap chooses nothing',pg.locator('#veil').count()==1);E('()=>{document.querySelector("#veil").dataset.at=0}');k=pg.get_attribute('#card2','data-k');h=E('k=>Waves.W.cards[k]||0',k);pg.tap('#card2');check('the card is yours',E('k=>Waves.W.cards[k]',k)==h+1 and E('()=>Waves.mode')=='night')
    pg.tap('#pause');check('pause',E('()=>Waves.mode')=='pause' and pg.is_visible('#goOn'));pg.tap('#goOn');w(150);check('and on',E('()=>Waves.mode')=='night')
    # two fingers: one steers, the other presses the ultimate
    E("()=>{const c=document.querySelector('#c'),b=document.querySelector('#cry'),f=(e,t,id,x,y)=>e.dispatchEvent(new PointerEvent(t,{pointerId:id,isPrimary:id===1,bubbles:true,cancelable:true,clientX:x,clientY:y,pointerType:'touch'}));Waves.W.H.cry=0;f(c,'pointerdown',1,200,300);f(c,'pointermove',1,205,300);f(b,'pointerdown',2,340,780);window.cryNow=Waves.W.H.cry;f(b,'pointerup',2,340,780);f(c,'pointerup',1,205,300)}");check('the ultimate works while another finger steers',E('()=>cryNow')>5)
    fire=False
    for i in range(40):
      go(1);fire=fire or E("()=>Waves.W.shots.some(s=>s.look==='fire')")
      if i==12:shot('night')
      for _ in range(4):
        if E('()=>Waves.mode==="night"&&Waves.W.picks>0'):pg.tap('#lvup')
        if pg.locator('#veil').count():w(650);pg.locator('#card1').tap()
      if E('()=>Waves.mode') in ('base','dawn'):break
      E("()=>{const W=Waves.W;W.H.hp=W.H.max;let b=null,d=1e9;for(const q of W.zs){const e=Math.hypot(q.x-32,q.z-32);if(e<d){d=e;b=q}}if(b&&d<14)W.move(b.x,b.z)}")
    check('the troops shoot fire arrows',fire);go(3)
    for _ in range(4):
      if E('()=>Waves.mode')=='level':w(650);pg.locator('#card1').tap()
    w(700);check('at sunrise the castle gets its three cards',E('()=>Waves.mode')=='base' and pg.locator('.card').count()==3 and 'survived' in pg.inner_text('#veil h2'))
    E("()=>{const W=Waves.W,o=W.offer;W.offer=()=>['tower','walls','mage']}");pg.tap('#reroll');w(700);pg.tap('#card1');w(500);check('a new tower wants a place',E('()=>Waves.mode')=='place' and see('#here'));shot('place');n=E('()=>Waves.W.pieces.length');pg.tap('#here');check('it is built',E('()=>Waves.W.pieces.length')==n+1 and E('()=>Waves.mode')=='day')
    w(400);check('the next night waits for you',see('#next'));s0=E('()=>Waves.W.score');pg.reload();pg.wait_for_function('()=>window.Waves');w(500);check('a game can be left and gone on with',pg.is_visible('#again'));pg.tap('#again');w(400);check('nothing is lost',E('()=>[Waves.W.score,Waves.W.pieces.length]')==[s0,n+1]);pg.tap('#next');w(100);check('night two',E('()=>Waves.W.night')==2)
    # ---- the end and the board
    go(1);E("()=>{Waves.W.cards.life=0;Waves.W.wound(1e6)}");go(.2);w(2200);check('the end tells how far you came','night 2' in pg.inner_text('#res'));shot('end');pg.fill('#myName','Matthew');pg.tap('#send');w(400);sent=[a for n,a in calls if n=='waves_submit'];check('the score goes to the board with its ticket',len(sent)==1 and sent[0]['p_name']=='Matthew' and sent[0]['p_run'].startswith('1111') and sent[0]['p_nights']==2 and sent[0]['p_board']=='full');check('and your place is told','number 2' in pg.inner_text('#res'))
    pg.tap('#resBoard');w(400);t=pg.inner_text('#rows');check('the leaderboard shows everybody, names as plain text','Rowan <b>' in t and '90,210' in t and '(you)' in t);pg.tap('#seg-here');check('and this phone','Matthew' in pg.inner_text('#rows'))
    if OUT:pg.screenshot(path=os.path.join(OUT,'waves_board.png'))
    up[0]=False;pg.tap('#seg-ever');w(400);check('without internet it says so','cannot be reached' in pg.inner_text('#rows'))
    check('the games of this device are counted',E("()=>WavesBoard.sum().games")==1);check('no errors %s'%errs[:3],not errs);b.close()
finally:srv.kill()
print('FAILED: '+'; '.join(fails) if fails else 'waves OK');sys.exit(bool(fails))
