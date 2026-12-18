# Redesign slice in a real browser: select, order, refused orders, drawn path, contact options, battle.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
srv=subprocess.Popen([sys.executable,'-m','http.server','8768'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(name,ok):
  print(('PASS ' if ok else 'FAIL ')+name)
  if not ok:fails.append(name)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME);pg=b.new_page(viewport={'width':844,'height':390},device_scale_factor=2)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8768/slice/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
    pos=pg.evaluate("()=>{const a=slice.S.armies[0],p=slice.toScreen(a.x+.5,a.y+.5);return [p[0]/devicePixelRatio,p[1]/devicePixelRatio]}")
    pg.mouse.click(pos[0],pos[1]);check('tap selects the army',pg.evaluate("()=>slice.S.selected")=='army-1')
    rt=pg.evaluate("()=>{let worst=0;for(const a of slice.S.armies)for(const[dx,dy]of[[0,0],[3,2],[-3,4]]){const p=slice.toScreen(a.x+dx,a.y+dy),q=slice.toWorld(p[0]/devicePixelRatio,p[1]/devicePixelRatio);worst=Math.max(worst,Math.hypot(q.x-(a.x+dx),q.y-(a.y+dy)))}return worst}")
    check('screen and map positions round-trip on raised ground',rt<.5)
    sea=pg.evaluate("()=>{const w=slice.w;for(let i=0;i<w.N*w.N;i++)if(slice.T.NAMES[w.biome[i]]==='ocean')return [i%w.N,(i/w.N|0)]}")
    pg.evaluate("([x,y])=>slice.order(slice.army(),{x,y})",sea);check('order into the sea is refused at once','refused' in pg.inner_text('#info'))
    v=pg.evaluate("()=>{const p=slice.S.places[1];return [p.x,p.y]}")
    pg.evaluate("([x,y])=>slice.order(slice.army(),{x,y})",v);check('order to the village shows travel time and terrain','terrain' in pg.inner_text('#info'))
    pg.wait_for_timeout(3000);a=pg.evaluate("()=>{const a=slice.S.armies[0];return [a.x,a.y]}")
    check('the army moves',abs(a[0]-pg.evaluate("()=>slice.S.places[0].x"))+abs(a[1]-pg.evaluate("()=>slice.S.places[0].y"))>1.5)
    pg.evaluate("()=>{const [m,f]=slice.S.armies;f.x=m.x+1;f.y=m.y;f.path=null;slice.S.time=5}");pg.wait_for_timeout(500)
    check('contact options appear',pg.evaluate("()=>document.getElementById('contact').style.display")=='block')
    pg.click('#contact button[data-c=attack]');pg.click('#contact button[data-c=enter]');pg.wait_for_timeout(400)
    check('the battle opens with the 12-second setup',pg.evaluate("()=>slice.battle.setup>10"))
    q=pg.evaluate("()=>{const b=slice.battle,s=b.squads[0];return [s.x/b.size.w*innerWidth,96+s.y/b.size.h*(innerHeight-170)]}")
    pg.mouse.move(q[0],q[1]);pg.mouse.down()
    for i in range(1,8):pg.mouse.move(q[0]+i*20,q[1]-i*5)
    pg.mouse.up();check('during setup a dragged squad is placed, not sent',pg.evaluate("()=>!slice.battle.squads[0].path&&slice.battle.squads[0].x>slice.battle.size.w*.15+1"))
    pg.evaluate("()=>{slice.battle.setup=0}");q=pg.evaluate("()=>{const b=slice.battle,s=b.squads[0];return [s.x/b.size.w*innerWidth,96+s.y/b.size.h*(innerHeight-170)]}")
    pg.mouse.move(q[0],q[1]);pg.mouse.down()
    for i in range(1,8):pg.mouse.move(q[0]+i*20,q[1]-i*5)
    pg.mouse.up();check('a squad can be given a finger-drawn path',pg.evaluate("()=>!!slice.battle.squads[0].path"))
    for _ in range(80):
      if pg.evaluate("()=>!slice.battle"):break
      pg.wait_for_timeout(1000)
    check('the battle ends and returns to the map','Victory' in pg.inner_text('#info') or 'Defeat' in pg.inner_text('#info'))
    # the beaten side's survivors fall back to their garrison; the winner stays on the field
    pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
    r=pg.evaluate("""()=>{const [m,f]=slice.S.armies;m.x=f.x-6;m.y=f.y;slice.offerBattle(m,f);slice.endOffer(true);return 1}""");pg.wait_for_timeout(300)
    r=pg.evaluate("""()=>{const b=slice.battle;if(!b)return 'nobattle';b.setup=0;const foe=b.squads.filter(q=>q.side==='foe');foe.forEach((q,i)=>{q.routed=true;q.count=20});b.over={winner:'you'};const f=slice.S.armies.find(a=>a.owner==='foe');slice.finishBattle();const lf=slice.S.armies.find(a=>a.owner==='foe');return {rush:lf&&lf.rush,path:lf&&!!lf.path,count:lf&&lf.count}}""")
    check('the beaten enemy survivors retreat home fast',r!='nobattle' and r['rush'] and r['path'])
    # both armies hold still while they are interacting
    pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
    pg.evaluate("()=>{const [m,f]=slice.S.armies;f.x=m.x+1;f.y=m.y;f.path=null;slice.S.time=5}")
    for _ in range(20):
      if pg.evaluate("()=>document.getElementById('contact').style.display")=='block':break
      pg.wait_for_timeout(100)
    st=pg.evaluate("()=>slice.S.armies.map(a=>[a.x,a.y])")
    pg.evaluate("()=>{const [m,f]=slice.S.armies;const to={x:Math.round(m.x)+6,y:Math.round(m.y)};slice.order(m,to);f.path=m.path&&m.path.slice();f.prog={seg:0,f:0}}");pg.wait_for_timeout(1500)
    check('both armies hold still while the contact options are open',pg.evaluate("()=>slice.S.armies.map(a=>[a.x,a.y])")==st)
    # an army chasing one at the edge of a river is never stuck in the water
    pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
    ok=pg.evaluate("""()=>{const w=slice.w,T=slice.T;let rv=null;for(let i=0;i<w.N*w.N&&!rv;i++)if(T.NAMES[w.biome[i]]==='river'&&!w.ford[i])rv={x:i%w.N,y:(i/w.N|0)};
      if(!rv)return true;const[m,f]=slice.S.armies;f.x=rv.x;f.y=rv.y;f.path=null;slice.S.selected=m.id;slice.S.time=5;
      const p=slice.T.findPath(w,{x:m.x,y:m.y},{x:f.x,y:f.y},undefined,{snapTo:true});return !!p}""")
    check('a chase aimed at the water\'s edge still finds a route',ok)
    # attack by tapping the enemy: own army then enemy army
    pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
    pg.evaluate("()=>{const [m,f]=slice.S.armies;f.x=m.x+7;f.y=m.y;f.path=null;slice.S.selected=m.id}")
    pos=pg.evaluate("()=>{const f=slice.S.armies[1],p=slice.toScreen(f.x+.5,f.y+.5);return [p[0]/devicePixelRatio,p[1]/devicePixelRatio]}")
    pg.mouse.click(pos[0],pos[1]);check('tapping an enemy army gives an attack order',pg.evaluate("()=>slice.S.armies[0].attack")=='army-2')
    for _ in range(60):
      if pg.evaluate("()=>!!slice.offer"):break
      pg.wait_for_timeout(500)
    check('the chase ends in a battle with no contact dialog',pg.evaluate("()=>!!slice.offer")and pg.evaluate("()=>document.getElementById('contact').querySelector('[data-c=attack]').style.display")=='none')
    pg.click('#contact button[data-c=enter]');pg.wait_for_timeout(300)
    def sq(i):return pg.evaluate("(i)=>{const b=slice.battle,s=b.squads[i];return [s.x/b.size.w*innerWidth,96+s.y/b.size.h*(innerHeight-170)]}",i)
    a=sq(0);pg.mouse.click(a[0],a[1]);e=sq(3);pg.mouse.click(e[0],e[1])
    check('tapping an enemy squad orders it to attack',pg.evaluate("()=>slice.battle.squads[0].attack")=='foe-1')
    pg.evaluate("()=>{const b=slice.battle;b.setup=0}");pg.wait_for_timeout(300)
    pg.evaluate("()=>{const b=slice.battle,q=b.squads[0],o=b.squads[3];q.x=o.x-1;q.y=o.y;b.t=1;slice.Squads.setPath(b,q.id,[{x:2,y:2}])}")
    check('walking away from a fight slows the squad',pg.evaluate("()=>slice.battle.squads[0].slow>0"))
    # stage 3: places — arriving at an owned-by-others place offers a fight; winning captures it
    pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
    pg.evaluate("()=>{const s=slice,m=s.S.armies[0],f=s.S.armies[1];f.x=2;f.y=2;f.path=null;const pl=s.S.places[1];m.x=pl.x-1.5;m.y=pl.y;m.path=null;m.attack=null;s.S.time=5;s.S.coolUntil=0}");pg.wait_for_timeout(900)
    check('arriving at a village offers a battle for it',pg.evaluate("()=>!!slice.offer&&slice.offer.foe.place===slice.S.places[1]"))
    r=pg.evaluate("()=>{const s=slice,pl=s.S.places[1],o=s.S.places[1].owner;s.Places.capture(pl,'you');s.rebake();return [o,pl.owner,s.Places.ownerAt(s.S.places,pl.x,pl.y)]}")
    check('capturing a place flips owner and territory',r[0]!='you' and r[1]=='you' and r[2]=='you')
    g=pg.evaluate("()=>{const pl=slice.S.places[1];const a=pl.garrison;slice.S.time+=30;return a}");pg.wait_for_timeout(1500)
    check('a captured place garrison regrows',pg.evaluate("()=>slice.S.places[1].garrison")>g)
    # sites: the fight is inside the place; a bandit camp is destroyed, not captured
    pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
    pg.evaluate("()=>{const s=slice,pl=s.S.places[1];s.offerBattle(s.S.armies[0],{id:'g',owner:'foe',x:pl.x,y:pl.y,count:40,place:pl,path:null});s.endOffer(true)}")
    check('a battle at a village is fought inside it',pg.evaluate("()=>slice.battle.site==='village'"));check('the village battle uses its real city (hall, towers, gates)',pg.evaluate("()=>{const b=slice.battle.blocks;return b.some(r=>r.t==='keep')&&b.filter(r=>r.t==='tower').length===4&&b.filter(r=>r.t==='gate').length===2}"));pg.wait_for_timeout(600)
    pg.evaluate("()=>slice.finishBattle()")
    pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(500)
    r=pg.evaluate("()=>{const s=slice,pl=s.S.places.find(p=>p.kind==='camp');s.offerBattle(s.S.armies[0],{id:'g',owner:'foe',x:pl.x,y:pl.y,count:10,place:pl,path:null});s.endOffer(false);return [s.S.places.some(p=>p.kind==='camp'),s.S.ruins&&s.S.ruins.length,s.battle]}")
    check('a beaten bandit camp is destroyed, not captured',r[0] is False and r[1]==1)
    # spacing and entering an owned place
    sp=pg.evaluate("()=>{const P=slice.S.places;let m=1e9,cm=1e9;for(const a of P)for(const b of P)if(a!==b){const d=Math.hypot(a.x-b.x,a.y-b.y);m=Math.min(m,d);if(a.kind==='camp'||b.kind==='camp')cm=Math.min(cm,d)}return [m,cm]}")
    check('places keep their distance (camp furthest)',sp[0]>=12 and sp[1]>=18)
    pg.evaluate("()=>{const pl=slice.S.places[1];slice.Places.capture(pl,'you');slice.S.selected=null}")
    pg.evaluate("()=>{const pl=slice.S.places[1];slice.tap({x:pl.x+.3,y:pl.y})}");pg.wait_for_timeout(300)
    check('tapping a place you own enters it',pg.evaluate("()=>!!slice.inside&&slice.inside.pl===slice.S.places[1]"))
    pg.evaluate("()=>slice.leavePlace()");check('leaving returns to the map',pg.evaluate("()=>!slice.inside"))
    # walls are real: melee cannot hit through the wall, archers can
    w2=pg.evaluate("()=>{const s=slice,pl=s.S.places.find(p=>p.kind==='town'),L=s.layoutOf(pl),b=s.Squads.create([{type:'infantry',count:10}],[{type:'infantry',count:10}],undefined,L);const g=L.find(r=>r.t==='gate'),wl=L.find(r=>r.t==='wall'&&r.h>3);return [s.Squads.clearLine(b,wl.x-2,wl.y+wl.h/2,wl.x+3,wl.y+wl.h/2),s.Squads.clearLine(b,g.x-2,g.y+g.h/2,g.x+3,g.y+g.h/2)]}")
    check('walls block a straight line but the gate is open',w2[0] is False and w2[1] is True)
    check('no page errors',not errs)
    if errs:print(errs)
finally: srv.terminate()
sys.exit(1 if fails else 0)
