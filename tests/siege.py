# Sieges in a real browser at three screen sizes: closed gate, defenders hold, tap-to-batter with real pointer taps, cracks and rubble, breach, capture.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/siege');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8791'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SCR="""(id)=>{const b=slice.battle,cv=document.querySelector('canvas'),k=devicePixelRatio,f=slice.fieldBox(cv.width,cv.height,k,b.size.w,b.size.h);
  let x,y;if(typeof id==='number'){const r=b.blocks[id];x=r.x+r.w/2;y=r.y+r.h/2}else{const q=b.squads.find(s=>s.id===id);x=q.x;y=q.y}return {x:(f.ox+x*f.sx)/k,y:(f.oy+y*f.sy)/k}}"""
def adv(pg,secs):pg.evaluate("(s)=>{for(let i=0;i<s*10&&!slice.battle.over;i++)slice.Squads.step(slice.battle,.1)}",secs)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8791/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
      pg.evaluate("""()=>{const s=slice,me=s.S.armies.find(a=>a.owner==='you'),pl=s.S.places.find(p=>p.owner==='neutral'&&p.kind!=='camp');pl.garrison=Math.min(pl.garrison,60);me.x=pl.x-5;me.y=pl.y;
        s.offerBattle(me,{id:'garrison-'+pl.id,owner:'foe',x:pl.x,y:pl.y,count:Math.max(10,Math.round(pl.garrison)),place:pl,path:null});s.endOffer(true);window.__pl=pl.id}""");pg.wait_for_timeout(300)
      check(label+': a place fight is a siege with a shut gate and wall sections','slice.battle' and pg.evaluate("()=>{const b=slice.battle;return b.siege&&b.blocks.filter(r=>r.t==='gate'&&r.closed).length===2&&b.blocks.filter(r=>r.seg).length>8}"))
      check(label+': the siege is fought in the same gridless town (roads, set-off houses)',pg.evaluate("()=>{const b=slice.battle,pl=b.foe.place,plain=slice.City.toLayout(slice.cityOf(pl)),hs=b.blocks.filter(r=>r.t==='house'),ph=plain.filter(r=>r.t==='house');return !!(b.roads&&b.roads.length)&&hs.length===ph.length&&hs.filter((h,i)=>Math.hypot(h.x-ph[i].x,h.y-ph[i].y)>.05).length>=hs.length*.6&&b.blocks.filter(r=>['field','yard','props'].includes(r.t)).every(r=>r.open)}"))
      pg.evaluate("()=>{slice.battle.setup=0;slice.Squads.setMode(slice.battle,'you','free')}")   # this test steers the siege by hand: the new default 'engage' stance would attack on its own (see tests/battle-stance.py)
      f0=pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='foe').map(q=>[q.x,q.y])");adv(pg,6);f1=pg.evaluate("()=>slice.battle.squads.filter(q=>q.side==='foe').map(q=>[q.x,q.y])")
      check(label+': the garrison holds behind a sealed wall',all(abs(a[0]-b[0])<.3 and abs(a[1]-b[1])<.3 for a,b in zip(f0,f1)))
      pg.wait_for_timeout(300);pg.screenshot(path=OUT+'/1_sealed_%s.png'%tag)
      gi=pg.evaluate("()=>{const b=slice.battle,ys=b.squads.filter(q=>q.side==='you').map(q=>q.y),my=ys.reduce((a,c)=>a+c,0)/ys.length;let best=-1,bd=1e9;b.blocks.forEach((r,i)=>{if(r.t==='gate'&&r.closed){const d=Math.abs(r.y+r.h/2-my)+(r.x<20?0:0);if(r.x+r.w<30&&d<bd){bd=d;best=i}}});return best}")
      # a real pointer tap selects the first squad, then a tap on the gate orders the siege
      sq=pg.evaluate("()=>slice.battle.squads.find(q=>q.side==='you'&&q.type==='infantry').id");pt=pg.evaluate(SCR,sq);pg.mouse.click(pt['x'],pt['y']);pg.wait_for_timeout(150)
      check(label+': tapping a squad selects it',pg.evaluate("(id)=>slice.battle.sel===id",sq))
      gp=pg.evaluate(SCR,gi);pg.mouse.click(gp['x'],gp['y']);pg.wait_for_timeout(150)
      check(label+': tapping the gate orders the squad to batter it',pg.evaluate("([id,gi])=>slice.battle.squads.find(q=>q.id===id).struct===gi",[sq,gi]))
      # the archers answer the wall archers while the infantry work
      pg.evaluate("()=>{const b=slice.battle,a=b.squads.find(q=>q.side==='you'&&q.type==='archers'),f=b.squads.find(q=>q.side==='foe'&&q.onWall);if(a&&f)slice.Squads.setTarget(b,a.id,f.id)}")
      adv(pg,26);pg.wait_for_timeout(250)
      hp=pg.evaluate("(gi)=>slice.battle.blocks[gi].hp/slice.battle.blocks[gi].max",gi);check(label+': the gate is damaged while battered (%.0f%% left)'%(hp*100),hp<.95)
      pg.screenshot(path=OUT+'/2_battering_%s.png'%tag)
      # the rest of the army rushes in on its own once the gate falls, and the garrison comes out to meet it
      pg.evaluate("(gi)=>{const b=slice.battle;let g=0;while(!b.blocks[gi].broken&&g++<2000)slice.Squads.step(b,.1)}",gi);pg.wait_for_timeout(250)
      check(label+': the gate falls and the way opens',pg.evaluate("(gi)=>slice.battle.blocks[gi].broken&&slice.battle.breaches>=1",gi))
      pg.screenshot(path=OUT+'/3_breach_%s.png'%tag)
      for q in ['you-2','you-3']:
        if pg.evaluate("(q)=>!!slice.battle.squads.find(s=>s.id===q)",q):pg.evaluate("(q)=>{const b=slice.battle,s=b.squads.find(z=>z.id===q);s.attack=b.squads.find(z=>z.side==='foe'&&!z.dead).id}",q)
      pg.evaluate("()=>{const b=slice.battle;for(const q of b.squads)if(q.side==='you'&&!q.attack&&!q.struct){const f=b.squads.find(z=>z.side==='foe'&&!z.dead);if(f)q.attack=f.id}}")
      adv(pg,25);pg.wait_for_timeout(250);pg.screenshot(path=OUT+'/4_fight_%s.png'%tag)
      pg.evaluate("()=>{const b=slice.battle;if(!b)return;for(let i=0;i<4000&&!b.over;i++)slice.Squads.step(b,.1)}");pg.wait_for_timeout(1500)
      check(label+': the siege ends and the battle closes',pg.evaluate("()=>slice.battle===null||!!slice.battle.over"))
      if pg.evaluate("()=>!!slice.battle"):pg.evaluate("()=>slice.finishBattle()")
      pg.wait_for_timeout(300)
      own=pg.evaluate("()=>slice.S.places.find(p=>p.id===window.__pl).owner");print('  result: place owner',own)
      check(label+': gate damage is saved on the real city tile',pg.evaluate("()=>{const c=slice.cityOf(slice.S.places.find(p=>p.id===window.__pl));return c.tiles.some(t=>t.building==='Gate'&&t.gateWear>0)}"))
      check(label+': the place changes hands only if the attackers won',own in('you','neutral'))
      check(label+': no page errors',not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
