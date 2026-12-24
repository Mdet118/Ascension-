# Leading a battle (2026-12-24): time slows while you decide, the hit from behind is shown before and when it lands, a rally waits for its moment
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8851';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);c.add_init_script('window.__lessons=1');pg=c.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));w=pg.wait_for_timeout
    src=open('game/siege/view.js').read();k=src.rindex('})');c.route('**/siege/view.js*',lambda r:r.fulfill(body=src[:k]+';window.__v={state:()=>state,toScreen,setPace,refresh,think,decide:()=>decide(performance.now()),look:()=>[tx,tz,dist],coachAt:()=>coachAt};'+src[k:],content_type='text/javascript'))
    pg.goto('http://localhost:'+PORT+'/game/');pg.tap('#guest');pg.tap('#playNow');pg.wait_for_selector('#letter button');pg.locator('#letter button').tap();pg.wait_for_function('()=>window.slice&&window.KeepSafe&&!document.querySelector("#hall")')
    pg.evaluate("()=>{window.__noSave=true;slice.K.court.next=1e9;slice.S.coolUntil=1e9;slice.K.story.rival=null;slice.K.led=3;const s=slice,m=s.myArmies()[0];m.count=200;m.troops={infantry:84,archers:66,cavalry:50};const f=s.S.armies.find(a=>a.owner!=='you'&&!a.lord);f.count=170;f.troops=null;f.x=m.x+1.5;f.y=m.y;s.offerBattle(m,f);document.querySelector('#contact [data-c=enter]').click()}")
    f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_function("()=>window.__v&&__v.state().lines&&document.querySelector('#allGo').offsetParent");F=f.evaluate
    check('your men have good sense when you lead',F("()=>__v.state().sense===true"))
    F("()=>{for(const q in __v.state().lines)if(!__v.state().lines[q].team)Siege.stance(__v.state(),+q,true)}");L=F("()=>{const s=__v.state();return Object.keys(s.lines).map(q=>[+q,s.lines[q].team,Siege.kind(+q)])}");horse=[q for q,t,k in L if not t and k==2][0];bows=[q for q,t,k in L if t and k==3][0]
    f.wait_for_function("()=>!__v.decide()");F("()=>document.querySelectorAll('#cards button')[2].click()");check('a squad card: time slows',F("()=>__v.decide()"));f.wait_for_function("()=>document.body.classList.contains('think')");check('and you see it',True);f.wait_for_function("()=>!__v.decide()");check('it does not last for ever',True)
    # a drawn ride round their archers. The camera must not move for it
    pos=lambda q,dx=0,dz=0:F("([q,x,z])=>{const l=__v.state().lines[q];return __v.toScreen(l.x+x,l.z+z)}",[q,dx,dz])
    F("()=>__v.setPace(0)")
    for _ in range(60):   # the camera first finds both armies
      c0=F("()=>__v.look()");w(500)
      if all(abs(x-y)<.15 for x,y in zip(c0,F("()=>__v.look()"))):break
    h=pos(horse);e=pos(bows);pg.mouse.move(h[0],h[1]-6);pg.mouse.down();cam=F("()=>__v.look()");check('a finger on a squad: time slows',F("()=>__v.decide()"))
    for x,y in [(h[0]+12,h[1]-60),(372,h[1]-190),(372,max(78,e[1]-60)),(e[0]+30,max(78,e[1]-62)),(e[0],e[1]-4)]:pg.mouse.move(x,y,steps=6);w(40)
    f.wait_for_function("()=>!document.querySelector('#ordersay').hidden");t=f.inner_text('#ordersay');check('the arrow says what it will do','From behind' in t and 'Strong against' in t);r=F("()=>{const r=document.querySelector('#ordersay').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth}");check('inside the screen',r)
    c1=F("()=>__v.look()");check('the camera stays still',all(abs(a-b)<.01 for a,b in zip(cam,c1)));pg.mouse.up();w(100);check('the order is given and the words are gone',F("q=>!!(__v.state().ways&&__v.state().ways[q])",horse) and F("()=>document.querySelector('#ordersay').hidden"))
    # straight at spearmen: a warning
    foot=[q for q,t,k in L if t and k==0][0];h=pos(horse);e=pos(foot);pg.mouse.move(h[0],h[1]-6);pg.mouse.down();pg.mouse.move((h[0]+e[0])/2,(h[1]+e[1])/2,steps=5);w(60);pg.mouse.move(e[0],e[1]-4,steps=5);f.wait_for_function("()=>!document.querySelector('#ordersay').hidden");t=f.inner_text('#ordersay');check('horses at guards: weak, and not from behind','Weak against' in t and 'behind' not in t);pg.mouse.move(h[0],h[1]-6,steps=5);pg.mouse.up()
    # it lands: said on the field
    F("()=>{const s=__v.state(),l=Object.values(s.lines).find(l=>l.team);__v.setPace(1);s.fx.push({n:s.fxn++,kind:'behind',team:0,q:%d,on:%d,x:0,z:0,t:s.time})}"%(horse,bows));f.wait_for_selector('.fieldpop',state='attached');check('From behind! stands on the field',f.locator('.fieldpop').first.text_content()=='From behind!');check('the lesson is learned once',F("()=>localStorage.getItem('ascension-behind')")=='1')
    # the rally
    F("()=>{const s=__v.state();s.lords[0]='rally';__v.refresh()}");F("()=>document.querySelector('#ability').click()");check('a rally before anybody runs is kept',not F("()=>__v.state().spent[0]") and F("()=>document.querySelector('#ability').classList.contains('wait')"))
    F("()=>{__v.setPace(0);const s=__v.state();for(const q in s.lines)if(!s.lines[q].team)s.morale[q]=40;__v.refresh()}");check('when the line breaks it calls you','now' in f.inner_text('#ability'));F("()=>document.querySelector('#ability').click()");check('and then it counts',F("()=>__v.state().spent[0]"))
    check('nothing broke',not errs or print(errs[:3]))
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
