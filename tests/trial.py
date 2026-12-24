# The trial of the new wild games (net, falcon, beast): opened as a visitor does, then every round played to its end by a robot thumb
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8881';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
BOT="""([g,skill,shotAt])=>{const c=document.querySelector('#c'),ev=(t,X,Y,o=window)=>o.dispatchEvent(new PointerEvent(t,{clientX:X,clientY:Y,pointerId:1,bubbles:true}));Trial.start(g);let down=0,n=0,R=TrialRules,H=innerHeight,W=innerWidth,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));const dn=(x,y)=>{ev('pointerdown',x,y,c);down=1},up=(x,y)=>{ev('pointerup',x,y);down=0};let hold=0,log=[];
while(Trial.mode!=='end'&&n<6000){n++;Trial.step(.03);const S=Trial.G&&Trial.G.S;if(!S||Trial.mode==='end')break;
 if(g==='net'){if(!S.fly&&S.nets&&!S.over){if(!down){dn(W/2,H*.6);hold=0}hold++;const L=Trial.sch().filter(s=>s.kind!=='pike'&&s.kind!=='carp');let b=null,bs=-1;for(const s of L){const x=s.x+s.vx*.75*skill,z=s.z+s.vz*.75*skill,k=Trial.fish.filter(f=>f.kind!=='pike'&&Math.hypot(f.x+s.vx*.75*skill-x,f.z+s.vz*.75*skill-z)<3.3).length;if(k>bs){bs=k;b=[x,z]}}const dx=-(b[0])/62*H,dy=(20-b[1])/125*H;ev('pointermove',W/2+dx,H*.6+dy);if(hold>20&&(bs>=8*skill||hold>90))up(W/2+dx,H*.6+dy)}}
 if(g==='falcon'){if(!down&&S.m==='glide'){dn(W/2,H*.7);hold=0}if(down){hold++;let t=S.tg;if(!t){let m=1e9;for(const d of Trial.ducks){const D=S.p.distanceTo(d.p);if(D<m){m=D;t=d}}}const a=wrap(Math.atan2(t.p.z-S.p.z,t.p.x-S.p.x)-S.yaw);ev('pointermove',W/2+Math.max(-90,Math.min(90,a*150)),H*.7);if(S.m==='glide'&&hold>6&&(S.q===2||skill<.5&&S.q===1&&hold>30))up(W/2,H*.7)}}
 if(g==='beast'){if(!down)dn(W/2,H*.75);let mx=0,mz=0;const p=S.p,late=skill<.5?.45:.2;if(S.st==='wind'&&S.w<S.W-late&&R.red(S.at,p)){const a=S.at;if(a.kind==='charge'){const s=Math.sign(-(p.x-a.x)*Math.sin(a.dir)+(p.z-a.z)*Math.cos(a.dir))||1;mx=-Math.sin(a.dir)*s;mz=Math.cos(a.dir)*s}else if(a.kind==='rocks'){const q=a.at.find(q=>Math.hypot(p.x-q.x,p.z-q.z)<=3.2);mx=q&&p.x>q.x?1:-1}else if(a.kind==='swipe'){let t=wrap(Math.atan2(p.z-a.z,p.x-a.x)-a.dir),s=t<0?-1:1;const b=a.dir+t+s*1.57;mx=Math.cos(b);mz=Math.sin(b)}else{mx=p.x-a.x;mz=p.z-a.z}}else if(S.st==='open'&&!S.struck){const a=S.dir+S.side*1.9;mx=S.b.x+Math.cos(a)*3.3-p.x;mz=S.b.z+Math.sin(a)*3.3-p.z}const l=Math.hypot(mx,mz);if(l>.2)ev('pointermove',W/2+mx/l*60,H*.75+mz/l*60);else ev('pointermove',W/2,H*.75);const k=S.st+(S.at?S.at.kind:'');if(!log.includes(k))log.push(k)}
 if(shotAt&&n===shotAt)return ['shot',S.st||S.m,n]}
 if(down)up(0,0);const h=document.querySelector('#sheet');return[g,skill,n*.03|0,h?h.querySelector('h1').textContent+' | '+h.querySelector('p').textContent:'?',log.length]}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    still=lambda:E("()=>Promise.race([Promise.all(document.getElementById('sheet').getAnimations().map(a=>a.finished)),new Promise(r=>setTimeout(r,15000))]).then(()=>0)")   # the sheet slides up; a slow machine needs longer than a fixed wait
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'trial_'+n+'.png'))
    fits="()=>[...document.querySelectorAll('#ui button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height>=43})"
    pg.goto('http://localhost:'+PORT+'/game/trial/');pg.wait_for_function('()=>window.Trial');w(2500);check('three things to do stand on the map',pg.locator('.pin').count()==3 and E(fits));shot('map')
    pg.locator('.pin[data-g=net]').tap();w(1200);check('one tap starts the net',E("()=>Trial.mode")=='net');pg.locator('#x').tap();w(300);check('the cross goes back to the map',E("()=>Trial.mode")=='hub')
    for g in['net','falcon','beast']:
      r=E(BOT,[g,1,0]);print(r);check(g+' plays to its end',r[3]!='?' and 8<r[2]<100);still();check(g+': the end sheet fits',E(fits));shot(g+'_end')
    check('gold is kept',E("()=>JSON.parse(localStorage.getItem('ascension-trial-wild')).gold")>0);check('no saved kingdom is touched',E("()=>Object.keys(localStorage).length")==1)
    E("()=>{Trial.save.gold=60;Trial.save.net=0;Trial.start('net')}");E(BOT,['net',1,0]);pg.locator('.up').evaluate('b=>b.click()');check('an upgrade can be bought',E('()=>Trial.save.net')==1);pg.locator('.go').evaluate('b=>b.click()');check('again starts at once',E('()=>Trial.mode')=='net')
    pg.set_viewport_size({'width':844,'height':390});E("()=>Trial.hub()");w(2500);check('sideways: the map fits',E(fits));shot('side_map')
    for g in['net','falcon','beast']:E(BOT,[g,1,40]);E("()=>{window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1}));for(let i=0;i<40;i++)Trial.step(.03)}");w(150);shot('side_'+g)
    E(BOT,['falcon',1,0]);still();check('sideways: the end sheet fits',E(fits));shot('side_end');check('no page errors',not errs);print(errs) if errs else 0
finally:srv.kill()
sys.exit(1 if fails else 0)
