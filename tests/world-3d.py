# The 3D world map through the real title screen: it takes over by itself, taps land where they should even in the hills, armies are chosen and sent by touch,
# a route can be drawn, zooming reaches the atlas and comes back, fog hides, town and battle share the one 3D picture, and the painted map is one tap away.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8796';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
GO="([x,y,d])=>{const c=slice.cam,k=devicePixelRatio;c.s=World3D.smax(innerHeight*k)*13/d;c.x=x+.5-innerWidth*k/c.s/2;c.y=(y+.5)*.66-innerHeight*k/c.s/2}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for vw,vh in [(390,844),(844,390)]:
      L='%dx%d: '%(vw,vh);cx=b.new_context(viewport={'width':vw,'height':vh},has_touch=True);pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
      pg.goto('http://localhost:'+PORT+'/game/')
      for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
      pg.wait_for_function('()=>window.slice&&window.World3D&&window.QuestUI&&!document.querySelector("#hall")')
      for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
      pg.wait_for_function("()=>slice.W3()||World3D.state()==='no'");check(L+'the 3D map takes over by itself',E("()=>slice.W3()"));pg.wait_for_timeout(1500);st=E("()=>World3D.stats()");check(L+'it is light enough for a phone %s'%st,st['calls']<=170 and st['tris']<420000)
      home=E("()=>[slice.S.places[0].x,slice.S.places[0].y]")
      E(GO,[home[0],home[1]+4,45])
      try:pg.wait_for_function("()=>World3D.champion&&World3D.champion.shown",timeout=40000);u=E("()=>World3D.champion")
      except Exception:u=None
      check(L+'Lord Ulric stands near the home castle %s'%u,bool(u) and 4<((u['x']-home[0])**2+(u['y']-home[1])**2)**.5<11 and u['tris']<30000);check(L+'and not among the soldiers',bool(u) and E("()=>{const u=World3D.champion;return slice.S.armies.every(a=>Math.hypot(a.x-u.x,a.y-u.y)>2.5)}"))
      # screen -> ground -> screen, at several zooms and spots
      worst=E("""go=>{const f=eval(go);let w=0;for(const[dx,dy,d]of[[0,0,24],[12,-9,60],[-20,14,110],[60,-50,60],[0,0,200]]){const h=slice.S.places[0];f([h.x+dx,h.y+dy,d]);for(const u of[.2,.5,.8])for(const v of[.25,.5,.75]){const X=innerWidth*u,Y=innerHeight*v,g=slice.toWorld(X,Y),q=slice.toScreen(g.x+.5,g.y+.5).map(z=>z/devicePixelRatio);w=Math.max(w,Math.hypot(q[0]-X,q[1]-Y))}}return w}""",GO);check(L+'a tap lands where the finger is (off by %.1f px at most)'%worst,worst<6)
      E(GO,home+[45]);pg.wait_for_timeout(200)
      clear="([x,y])=>{const q=slice.toScreen(x+.5,y+.5).map(v=>v/devicePixelRatio);return document.elementFromPoint(q[0],q[1])===document.getElementById('c')?q:null}"
      E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');slice.S.selected=null;slice.centerOn(a)}");pg.wait_for_timeout(200);a=E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');return [a.x,a.y]}");q=E(clear,a);check(L+'the army is on the screen',bool(q));pg.touchscreen.tap(*q);pg.wait_for_timeout(200);check(L+'a tap chooses the army',E("()=>slice.S.selected===slice.S.armies.find(a=>a.owner==='you').id"))
      to=E("""()=>{const a=slice.S.armies.find(a=>a.owner==='you');for(let r=5;r<11;r++)for(let k=0;k<16;k++){const x=Math.round(a.x+Math.cos(k*.393)*r),y=Math.round(a.y+Math.sin(k*.393)*r),q=slice.toScreen(x+.5,y+.5).map(v=>v/devicePixelRatio);if(Terrain.cellSpeed(slice.w,x,y)>.6&&document.elementFromPoint(q[0],q[1])===document.getElementById('c')&&!slice.S.places.some(p=>Math.hypot(p.x-x,p.y-y)<4)&&!(slice.S.sites||[]).concat(slice.S.nodes||[]).some(p=>Math.hypot(p.x-x,p.y-y)<4))return[x,y,q[0],q[1]]}}""");pg.touchscreen.tap(to[2],to[3]);pg.wait_for_timeout(200);e=E("()=>{const a=slice.S.armies.find(a=>a.owner==='you'),p=a.path&&a.path[a.path.length-1];return p&&[p.x,p.y]}");check(L+'a tap on the ground sends it there %s'%[to[:2],e],bool(e) and abs(e[0]-to[0])<=1.5 and abs(e[1]-to[1])<=1.5)
      E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');a.path=null;a.prog=null}");q=E(clear,E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');return [a.x,a.y]}"));pg.mouse.move(*q);pg.mouse.down()
      for i in range(1,8):pg.mouse.move(q[0]+(to[2]-q[0])*i/7,q[1]+(to[3]-q[1])*i/7)
      pg.mouse.up();pg.wait_for_timeout(200);check(L+'dragging from the army draws its route',E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');return !!a.path&&a.path.length>1}"))
      # moving about; the view follows a marching army until a finger is down, so measure from there
      sx,sy=(vw*.45,vh*.62);E("()=>{slice.S.selected=null}");pg.mouse.move(sx,sy);pg.mouse.down();c0=E("()=>[slice.cam.x,slice.cam.y]");pg.mouse.move(sx+50,sy-30,steps=4);pg.mouse.up();c1=E("()=>[slice.cam.x,slice.cam.y]");check(L+'dragging the land moves the view',c1[0]<c0[0]-.5 and c1[1]>c0[1]+.3)
      s0=E("()=>slice.cam.s");pg.mouse.wheel(0,-300);pg.wait_for_timeout(100);check(L+'the wheel zooms in',E("()=>slice.cam.s")>s0)
      for _ in range(40):
        pg.mouse.wheel(0,300)
        if E("()=>!!slice.atlas"):break
      pg.wait_for_timeout(300);check(L+'zooming out reaches the atlas, with the 3D picture put away',E("()=>!!slice.atlas&&document.getElementById('town3d').style.display==='none'"))
      for _ in range(30):
        pg.mouse.wheel(0,-300)
        if E("()=>!slice.atlas"):break
      pg.wait_for_timeout(500);check(L+'and back into 3D',E("()=>slice.W3()&&document.getElementById('town3d').style.display==='block'"))
      # land nobody has seen is a pencil drawing (no colour in it), home is painted
      px="([x,y])=>{const q=slice.toScreen(x+.5,y+.5),c=document.getElementById('town3d'),r=c.width/innerWidth/devicePixelRatio,t=document.createElement('canvas');t.width=t.height=1;const g=t.getContext('2d');return new Promise(z=>requestAnimationFrame(()=>{World3D.draw(window.__lastDraw);g.drawImage(c,q[0]*r-8,q[1]*r-8,16,16,0,0,1,1);const d=g.getImageData(0,0,1,1).data;z(Math.max(d[0],d[1],d[2])-Math.min(d[0],d[1],d[2]))}))}"
      E("()=>{const f=World3D.draw;World3D.draw=o=>{window.__lastDraw=o;return f(o)}}");E(GO,[home[0]+45,home[1],60]);pg.wait_for_timeout(1500);bare=E(px,[home[0]+45,home[1]+3]);E(GO,home+[60]);pg.wait_for_timeout(600);lit=E(px,[home[0]+4,home[1]+4]);check(L+'unexplored land is a drawing and home is in colour (%d, %d)'%(bare,lit),bare<40 and lit>70)
      E("()=>slice.gameMenu()");pg.locator('#tilepanel button',has_text='Unexplored land').click();pg.wait_for_timeout(300);check(L+'the sketch can be switched off',E("()=>!slice.fogOn"));E("()=>{slice.gameMenu()}");pg.locator('#tilepanel button',has_text='Unexplored land').click();E("()=>{slice.panel.style.display='none'}")
      # little creatures run from an army
      E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');slice.centerOn(a)}");E(GO,E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');return [a.x,a.y,24]}"));pg.wait_for_timeout(1500)
      far=E("""async()=>{const a=slice.S.armies.find(a=>a.owner==='you');let p=null;for(const G of World3D.pets.values())for(const q of G)if(!q.baby&&World3D.seen(q.x,q.y)>.6)p=p||q;if(!p)return -1;const x=a.x,y=a.y;a.x=p.x-1.2;a.y=p.y-.5;const x0=p.x,y0=p.y;let d=0;for(let i=0;i<40&&d<=.8;i++){await new Promise(r=>setTimeout(r,200));d=Math.hypot(p.x-x0,p.y-y0)}a.x=x;a.y=y;return d}""");check(L+'a creature runs when an army comes close (%.1f cells)'%far,far>.8)
      # town, battle and back
      E("()=>slice.enterPlace(slice.S.places[0])");pg.wait_for_function("()=>slice.D3()&&Town3D.stats().built>0");pg.wait_for_timeout(600);check(L+'the town opens on the same picture',pg.locator('#town3d').count()==1);E("()=>slice.leavePlace()");pg.wait_for_timeout(500);check(L+'leaving it shows the map again',E("()=>slice.W3()&&document.getElementById('town3d').style.display==='block'"))
      E("()=>GL3.close()");pg.wait_for_timeout(1500);check(L+'the map comes back after a battle took the memory',E("()=>slice.W3()&&document.querySelectorAll('#town3d').length===1&&World3D.stats().tris>5000"))
      if OUT:E(GO,home+[70]);pg.wait_for_timeout(700);pg.screenshot(path=os.path.join(OUT,'world3d_%d.png'%vw))
      E("()=>document.getElementById('town3d').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");pg.wait_for_timeout(1500);check(L+'one lost picture is made again',E("()=>slice.W3()"));E("()=>document.getElementById('town3d').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");pg.wait_for_timeout(1500);check(L+'a phone that keeps losing it gets the painted map',E("()=>!slice.W3()&&document.querySelectorAll('#town3d').length===0"))
      check(L+'no errors %s'%errs[:2],not errs);cx.close()
    cx=b.new_context(viewport={'width':390,'height':844});cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(60000);pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.World3D&&!document.querySelector("#hall")');pg.wait_for_timeout(2500);check('a player who chose the painted map keeps it',pg.evaluate("()=>!slice.W3()&&World3D.state()==='none'"));cx.close()
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
