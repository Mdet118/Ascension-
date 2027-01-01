# The 3D town through the real title screen: it opens, every building can be tapped, gold spots and walls are placed by touch, dragging and pinching
# move the view, the painted town takes over when 3D is lost or switched off, and a battle or leaving hands the memory back.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8797';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def soon(pg,js,arg=None):
  try:pg.wait_for_function(js,arg=arg,timeout=20000);return True
  except Exception:return False
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for vw,vh in [(390,844),(844,390)]:
      L='%dx%d: '%(vw,vh);cx=b.new_context(viewport={'width':vw,'height':vh},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
      pg.goto('http://localhost:'+PORT+'/game/')
      for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
      pg.wait_for_function('()=>window.slice&&window.Town3D&&window.QuestUI&&!document.querySelector("#hall")')
      for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
      E("()=>slice.enterPlace(slice.S.places[0])");pg.wait_for_function("()=>slice.D3()&&Town3D.stats().tris>5000");pg.wait_for_timeout(2500);st=E("()=>Town3D.stats()");check(L+'the town is drawn in 3D, light enough for a phone %s'%st,st['calls']<=40 and st['tris']<150000)  # with your Lord (about 12 calls) and the guards on the walls; a battle draws 88 calls and 202,000 triangles
      bad=E("()=>{const c=slice.cityOf(slice.S.places[0]),bad=[];c.tiles.forEach((t,i)=>{if(!t.building)return;const[x,y]=slice.tileScreen(i);if(Town3D.pick(c,x,y)!==i)bad.push(t.building+i)});return bad}");check(L+'buildings can be tapped, apart from up to three hidden behind others %s'%bad[:6],len(bad)<=3)
      E("()=>{Town3D.fit();Town3D.settle()}");pg.wait_for_timeout(300);i=E("()=>slice.cityOf(slice.S.places[0]).tiles.findIndex(t=>t.building==='Barracks')");x,y=E("i=>slice.tileScreen(i)",i);pg.touchscreen.tap(x,y);pg.wait_for_timeout(300);check(L+'a tap opens the building','Barracks' in pg.inner_text('#tilepanel'))
      E("()=>{slice.panel.style.display='none';Town3D.fit();Town3D.settle()}");v=E("()=>[Town3D.V.x,Town3D.V.z]");pg.mouse.move(vw/2,vh/2);pg.mouse.down();pg.mouse.move(vw/2+60,vh/2+40,steps=5);pg.mouse.up();w=E("()=>[Town3D.V.x,Town3D.V.z]");check(L+'dragging moves the view',abs(v[0]-w[0])+abs(v[1]-w[1])>.4);d=E("()=>Town3D.W.d");pg.mouse.wheel(0,-300)
      # the wheel does not wait for the page. On a slow machine it used to arrive during the next steps and move the town under the finger
      check(L+'the wheel zooms in',soon(pg,"d=>Town3D.W.d<d",d));E("()=>Town3D.settle()")
      # a gold spot
      E("()=>{for(const r in slice.K.res)slice.K.res[r]=5000;slice.startPlace('Lumbermill');Town3D.settle()}");pg.wait_for_timeout(400)
      q=E("()=>{for(const s of slice.place.spots.filter(s=>s.bonus>0)){const[x,y]=slice.spotAt(s.i).map(v=>v/devicePixelRatio);if(document.elementFromPoint(x,y)===document.getElementById('c'))return[x,y]}}");check(L+'a gold spot is free to tap',bool(q));q and pg.touchscreen.tap(*q);pg.wait_for_timeout(300);check(L+'the building goes up on a gold spot',E("()=>slice.cityOf(slice.S.places[0]).tiles.some(t=>t.building==='Lumbermill'&&t.bonus>0)"))
      # a wall with two taps, then a platform on it, then one piece taken down
      E("()=>{slice.panel.style.display='none';slice.startPlace('Wall');Town3D.settle()}");pg.wait_for_timeout(300);tap=lambda r,c:(pg.touchscreen.tap(*E("([r,c])=>slice.spotAt((r+45)*102+c+45).map(v=>v/devicePixelRatio)",[r,c])),pg.wait_for_timeout(200));T=lambda r,c:E("([r,c])=>slice.cityOf(slice.S.places[0]).tiles[(r+45)*102+c+45].building||''",[r,c])
      row=E("()=>{const c=slice.cityOf(slice.S.places[0]);for(let r=-4;r<11;r++)for(let q=-2;q<11;q++)if([0,1,2].every(k=>{const i=(r+45)*102+q+45+k,p=slice.spotAt(i).map(v=>v/devicePixelRatio);return !c.tiles[i].building&&c.tiles[i].terrain==='grass'&&document.elementFromPoint(...p)===document.getElementById('c')}))return[r,q]}");check(L+'there is room for a wall',bool(row))
      if row:
        r,c=row;tap(r,c);tap(r,c+2);check(L+'two taps draw the wall between',[T(r,c+k) for k in range(3)]==['Wall']*3);pg.locator('#placepanel button',has_text='Platform').click();E("()=>Town3D.settle()");pg.wait_for_timeout(200);tap(r,c+1);check(L+'a platform replaces a wall piece',T(r,c+1)=='Platform');pg.locator('#placepanel button',has_text='Remove').click();pg.wait_for_timeout(200);tap(r,c);check(L+'Remove takes a piece down',T(r,c)=='')
      if OUT:pg.screenshot(path=os.path.join(OUT,'town3d_%d.png'%vw))
      pg.get_by_role('button',name='Done').click()
      # losing the 3D picture: it is built again, and nothing is lost
      E("()=>document.getElementById('town3d').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()");pg.wait_for_timeout(300);pg.wait_for_function('()=>slice.D3()&&GL3.losses===1');pg.wait_for_timeout(1200);check(L+'if 3D is lost it is built again and you are still in town',E("()=>!!slice.inside&&Town3D.stats().tris>5000") and pg.locator('#town3d').count()==1)
      E("()=>{slice.leavePlace();slice.enterPlace(slice.S.places[0])}");pg.wait_for_function("()=>slice.D3()");check(L+'and 3D comes back when the town is opened again',True);E("()=>slice.leavePlace()");pg.wait_for_timeout(200);check(L+'leaving hides it',E("()=>document.getElementById('town3d').style.display")=='none')
      E("()=>slice.gameMenu()");pg.locator('#tilepanel button',has_text='Town: 3D').click();E("()=>slice.enterPlace(slice.S.places[0])");pg.wait_for_timeout(500);check(L+'the menu switches to the painted town',not E("()=>slice.D3()"));check(L+'no errors %s'%errs[:2],not errs);cx.close()
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
