# Building by hand on a phone: the shop, dragging a building over the town, drawing walls with a finger, designs, undo, the test attack.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8784';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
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
      shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'build_%s_%d.png'%(n,vw)))
      E("()=>{for(const r in slice.K.res)slice.K.res[r]=9000;Deeds.tales(slice.K).next=1e9;Lands.favours(slice.K).next=1e9;slice.K.court.next=1e9;slice.S.coolUntil=1e9;slice.enterPlace(slice.S.places[0])}");pg.wait_for_function("()=>slice.D3()&&Town3D.stats().tris>5000");pg.wait_for_timeout(1200)
      C="slice.cityOf(slice.S.places[0])";n=lambda b:E("b=>%s.tiles.filter(t=>t.building===b).length"%C,b);at=lambda i:E("i=>slice.spotAt(i).map(v=>v/devicePixelRatio)",i)
      # the shop: the building turns in front of you, cards, information, tiers
      pg.click('#citytabs [data-tab=build]');pg.wait_for_timeout(900);check(L+'the shop opens on a card',pg.inner_text('#bname')=='House' and E("()=>Builder.mode")=='shop');shot('shop');check(L+'one building is shown in 3D',E("()=>Town3D.stats().tris")>50)
      w=E("()=>[...document.querySelectorAll('#builder button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&(r.width<43||r.height<43||r.right>innerWidth+400)}).length");check(L+'buttons are big enough',w==0)
      pg.click('#btabs [data-tab=work]');pg.click('[data-card=Lumbermill]');pg.click('#binfo .bx');check(L+'the i shows every tier',pg.inner_text('#binfo').count('Tier')==5);shot('info');pg.click('#btabs [data-tab=war]');pg.wait_for_timeout(500);shot('defence');pg.click('#btabs [data-tab=work]');pg.click('[data-card=Lumbermill]')
      # drag it over the town, with a live answer, and build
      a=n('Lumbermill');pg.click('[data-do=build]');pg.wait_for_timeout(900);check(L+'it starts on the best spot',E("()=>Builder.ghost.ok&&Builder.ghost.bonus.bonus>0"));g=E("()=>Builder.ghost.i");x,y=at(g);m=pg.mouse;m.move(x,y);m.down();m.move(x+30,y-40,steps=5);m.up();check(L+'dragging moves it',E("()=>Builder.ghost.i")!=g);shot('place');pg.locator('#binfo .alt').click();pg.wait_for_timeout(500);pg.click('[data-do=drop]');pg.wait_for_timeout(300);check(L+'it is built with its bonus',n('Lumbermill')==a+1 and E("()=>Builder.mode")=='shop');pg.click('#bhead .bx');check(L+'closing goes back to the town',E("()=>!Builder.mode&&!document.body.classList.contains('building')"))
      # the wall designer
      E("()=>{const c=%s;c.tiles.forEach((t,i)=>{if(Fort.isDef(t))c.tiles[i]={terrain:t.terrain}});slice.refreshTown();Builder.walls('Wall')}"%C);pg.wait_for_timeout(1100);check(L+'no walls, no stars',E("()=>document.getElementById('bstars').getAttribute('aria-label')").startswith('0'));shot('bare')
      T=lambda r,q:at((r+45)*102+q+45);p=[T(2,2),T(2,10),T(6,10)];m.move(*p[0]);m.down();m.move(*p[1],steps=6);m.move(*p[2],steps=5);shot('draw');live=pg.inner_text('#blive');m.up();pg.wait_for_timeout(300);check(L+'one stroke draws wall, corner tower and gate: '+live,n('Wall')>=9 and n('Watchtower')==1)
      s0=E("()=>slice.K.res.stone");k=n('Wall');pg.click('[data-tool=undo]');check(L+'undo gives it back',n('Wall')==0 and E("()=>slice.K.res.stone")>s0);
      pg.click('[data-tool=designs]');pg.wait_for_timeout(200);shot('designs');check(L+'six designs with stars and price',pg.locator('[data-design]').count()==6);pg.click('[data-design=star]');pg.wait_for_timeout(600);shot('plan');check(L+'it is only shown first',n('Wall')==0);pg.click('[data-do=raise]');pg.wait_for_timeout(500);check(L+'then it stands, closed',E("()=>Fort.rate(%s).closed&&Fort.rate(%s).stars>=3"%(C,C)));shot('star')
      pg.click('[data-tool=erase]');q=T(2,3);m.move(*q);m.down();m.move(*T(2,4),steps=3);m.up();pg.wait_for_timeout(300);check(L+'wiping takes pieces down and the hole is named','north' in pg.inner_text('#bhint'));pg.click('[data-tool=undo]')
      if vw==390:
        pg.click('[data-tool=test]');pg.wait_for_function("()=>/hold|get in|cannot/.test(document.getElementById('bhint').textContent)",timeout=60000);t=pg.inner_text('#bhint');check(L+'the test attack answers: '+t,('hold' in t or 'get in' in t) and ('Weakest' in t or 'from the' in t));check(L+'and hurts nobody',E("()=>slice.S.armies.filter(a=>a.owner==='you').length===1&&slice.S.places[0].owner==='you'&&!slice.battle"));shot('test')
        pg.click('[data-tool=designs]');pg.locator('#binfo .alt').last.click();check(L+'your own design is saved',E("()=>slice.K.forts.length===1"));pg.click('#bhead .bx')
      # bending: pull the south wall out; the ring stays closed. A gap is closed with one tap
      seen=lambda q,r:E("([q,r])=>Town3D.seen(%s,q,r,0)"%C,[q,r]);E("()=>{const c=%s;c.tiles.forEach((t,i)=>{if(Fort.isDef(t))c.tiles[i]={terrain:t.terrain}});const m=Fort.design(c,'ring');for(const i in m)Object.assign(c.tiles[i],{building:m[i],level:1});slice.refreshTown();Builder.walls('bend')}"%C);pg.wait_for_timeout(1200)
      a=seen(53,55);z=seen(53,57.4);k=n('Wall')+n('Watchtower')+n('Gate');m.move(*a);m.down();m.move(*z,steps=8);pg.wait_for_timeout(200);shot('bend');m.up();pg.wait_for_timeout(500);r=E("()=>{const c=%s,o=[];for(const i of slice.Economy.built(c)){const t=c.tiles[i];if(Fort.isDef(t)&&(t.ox||t.oz))o.push(i)}return[o.length,Fort.rate(c).closed,o.some(i=>Math.floor(i/102)>=57)]}"%C);check(L+'a pulled wall bends off the squares and stays closed %s'%r,r[0]>3 and r[1] and r[2] and n('Watchtower')==4 and n('Gate')==2)
      E("()=>{const c=%s;for(const r of[50,51,52])c.tiles[r*102+47]={terrain:'grass'};slice.refreshTown();Builder.walls('Wall')}"%C);pg.wait_for_timeout(700);pg.click('#bfix');pg.wait_for_timeout(300);check(L+'one tap closes the gap',E("()=>Fort.rate(%s).closed"%C))
      pg.click('[data-tool=done]');pg.wait_for_timeout(300)
      # far out on open land, turned, exactly where it was put, and taken back
      E("()=>Builder.place('Warehouse')");pg.wait_for_timeout(500);far=E("()=>{const c=%s;for(let q=90;q<98;q+=.31){const f=CityPlan.free(c,q,20.37,'Warehouse');if(f.ok&&Math.abs(f.q-q)<.01)return[q,20.37]}}"%C);E("([q,r])=>{Town3D.view({x:q-50.5,z:r-50.5,d:26,now:true});Town3D.settle();const g=Builder.ghost;g.q=q;g.r=r}",far);pg.wait_for_timeout(500);pg.mouse.click(*seen(*far));pg.wait_for_timeout(200);pg.click('[aria-label="Turn the building"]');pg.wait_for_timeout(200);shot('far');w=E("()=>slice.K.res.wood");pg.click('[aria-label="Put it here"]');pg.wait_for_timeout(300)
      t=E("()=>{const c=%s,i=c.tiles.findIndex((t,i)=>t.building==='Warehouse'&&i%%102>85);return i<0?null:[i%%102+(c.tiles[i].ox||0),Math.floor(i/102)+(c.tiles[i].oz||0),c.tiles[i].rot||0]}"%C);check(L+'built far out, off the squares and turned %s'%t,bool(t) and abs(t[0]-far[0])<.4 and abs(t[1]-far[1])<.4 and t[2]!=0);pg.click('#bundo');pg.wait_for_timeout(200);check(L+'and taken back for the full price',E("()=>slice.K.res.wood")>=w and not E("()=>%s.tiles.some((t,i)=>t.building==='Warehouse'&&i%%102>85)"%C));E("()=>{if(Builder.mode)Builder.close()}");pg.wait_for_timeout(400)
      # holding a building picks it up
      E("()=>{Town3D.fit();Town3D.settle()}");pg.wait_for_timeout(400);i=E("()=>%s.tiles.findIndex(t=>t.building==='Barracks')"%C);x,y=E("i=>slice.tileScreen(i)",i);pg.wait_for_timeout(300);m.move(x,y);m.down();pg.wait_for_timeout(800);check(L+'a long press picks a building up',E("()=>Builder.mode==='place'&&Builder.ghost.from===%d"%i));m.up();pg.wait_for_timeout(200);pg.click('[aria-label=Cancel]');pg.wait_for_timeout(300)
      # moving a building uses the same hand
      i=E("()=>%s.tiles.findIndex(t=>t.building==='House'&&!(t.remaining>0))"%C);E("i=>slice.showTile(i)",i);pg.get_by_role('button',name='Move (free)').click();pg.wait_for_timeout(300);pg.locator('#binfo .alt').click();pg.click('[data-do=drop]');pg.wait_for_timeout(200);check(L+'a building is moved',E("i=>!%s.tiles[i].building"%C,i));check(L+'no errors %s'%errs[:2],not errs);cx.close()
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
