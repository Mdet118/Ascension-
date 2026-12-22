# Dens and ruins in the real game at desktop, phone landscape and phone portrait: hidden in the fog, found by scouting,
# tap for details, fight a den for loot, it empties and refills, search a ruin once, saves (incl. a destroyed camp and an older save).
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8797'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
# a walkable spot about r cells west/around a site (an army put in water is nudged to land, which could put it right on top of the site)
SPOT="(o,r)=>{for(let k=0;k<64;k++){const an=Math.PI+k*0.4*(k%2?1:-1),x=Math.round(o.x+Math.cos(an)*r),y=Math.round(o.y+Math.sin(an)*r);if(slice.T.cellSpeed(slice.w,x,y)>0&&Math.hypot(x-o.x,y-o.y)>=r-.6)return{x,y}}return{x:o.x-r,y:o.y}}"
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('DISC_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8797/game/index.html?fog=1');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      nd=E("()=>slice.S.places.filter(p=>p.kind==='den').length");nr=E("()=>slice.S.sites.length")
      check(label+': the world has dens and ruins ('+str(nd)+' dens, '+str(nr)+' ruins)',nd>=5 and nr>=5)
      check(label+': none of them is seen at the start (fog)',E("()=>slice.S.places.filter(p=>p.kind==='den').every(d=>!slice.seePlace(d))&&slice.S.sites.every(r=>!slice.Fog.explored(slice.FG,r.x,r.y))"))
      check(label+': dens start at full strength with loot and a tier',E("()=>slice.S.places.filter(p=>p.kind==='den').every(d=>d.garrison===d.max&&d.max>=50&&d.tier>=1&&d.loot.gold>0)"))
      den=E("()=>{const c=slice.S.places[0];return slice.S.places.filter(p=>p.kind==='den').sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0]}")
      ruin=E("()=>{const c=slice.S.places[0];return slice.S.sites.slice().sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0]}")
      # scouting reveals them
      E("""(d)=>{const a=slice.S.armies.find(a=>a.owner==='you');a.x=d.x-4;a.y=d.y;a.path=null;a.prog=null;slice.fogTick(0,true)}""",den)
      check(label+': an army that comes near sees the den',E("(id)=>slice.seePlace(slice.S.places.find(p=>p.id===id))",den['id']))
      # tap for details (no army selected)
      txt=E("""(d)=>{slice.S.selected=null;slice.tap({x:d.x,y:d.y});return document.getElementById('info').textContent}""",den)
      check(label+': tapping a seen den explains it (tier, pack, loot, refill)','danger tier' in txt and 'pack' in txt and 'Beating it pays' in txt)
      # fight it
      g0=E("()=>({gold:slice.K.res.gold,iron:slice.K.res.iron})")
      E("""(id)=>{const s=slice,d=s.S.places.find(p=>p.id===id),me=s.S.armies.find(a=>a.owner==='you');me.x=d.x-2;me.y=d.y;me.path=null;me.prog=null;s.S.time=Math.max(s.S.time,5);s.S.coolUntil=0}""",den['id'])
      pg.wait_for_function("()=>!!slice.offer||!!slice.battle",timeout=8000)
      check(label+': stopping beside a den offers the fight',E("()=>!!slice.offer&&slice.offer.foe.place.kind==='den'"))
      E("()=>slice.endOffer(true)");pg.wait_for_timeout(300)
      check(label+': the den battle is an open fight (no siege, rocks only)',E("()=>!!slice.battle&&!slice.battle.siege&&slice.battle.site==='den'&&slice.battle.blocks.every(r=>r.t==='rock')"))
      E("()=>{const b=slice.battle;for(let i=0;i<6000&&!b.over;i++)slice.Squads.step(b,.1)}");pg.wait_for_function("()=>!slice.battle",timeout=8000)
      d1=E("(id)=>{const d=slice.S.places.find(p=>p.id===id);return{g:d.garrison,c:d.cleared,at:d.clearedAt}}",den['id']);g1=E("()=>({gold:slice.K.res.gold,iron:slice.K.res.iron})")
      check(label+': beating the den empties it and counts the clearing',d1['g']<1 and d1['c']==1)
      check(label+': the loot went into the stores (gold '+str(round(g0['gold']))+' -> '+str(round(g1['gold']))+')',g1['gold']>g0['gold']+den['loot']['gold']*0.9 and g1['iron']>g0['iron'])
      check(label+': the result is told to the player',('cleared' in E("()=>document.getElementById('info').textContent")) and any('Loot' in t['text'] for t in E("()=>slice.toastLog")))
      # cleared den: no fight, refill timer, then regrows
      E("(id)=>{const s=slice,d=s.S.places.find(p=>p.id===id),me=s.S.armies.find(a=>a.owner==='you');me.x=d.x-2;me.y=d.y;me.path=null;me.prog=null}",den['id']);pg.wait_for_timeout(1500)
      check(label+': a cleared den does not start another fight',E("()=>!slice.offer&&!slice.battle"))
      E("(d)=>{const sp=("+SPOT+")(d,6),a=slice.S.armies.find(a=>a.owner==='you');a.x=sp.x;a.y=sp.y;a.path=null;a.prog=null}",den)   # step back so a tap reads the den instead of selecting the army
      txt2=E("(d)=>{slice.S.selected=null;slice.tap({x:d.x,y:d.y});return document.getElementById('info').textContent}",den)
      check(label+': a cleared den says it is cleared and when it is ready','It is cleared' in txt2)
      wait=E("(id)=>slice.Discoveries.refillSeconds(slice.S.places.find(p=>p.id===id))",den['id']);check(label+': refill time is shown and slow ('+str(round(wait/60))+' min)',1800<wait<3*3600)
      # ruins: found, tapped, searched once
      E("(r)=>{const sp=("+SPOT+")(r,3.4),a=slice.S.armies.find(a=>a.owner==='you');a.x=sp.x;a.y=sp.y;a.path=null;a.prog=null;slice.fogTick(0,true)}",ruin)
      check(label+': standing near a ruin reveals it and it can be read about',E("(r)=>{slice.S.selected=null;slice.tap({x:r.x,y:r.y});return document.getElementById('info').textContent.includes('unsearched')}",ruin))
      g2=E("()=>slice.K.res.gold")
      E("(r)=>{const sp=("+SPOT+")(r,1.2),a=slice.S.armies.find(a=>a.owner==='you');a.x=sp.x;a.y=sp.y;a.path=null;a.prog=null}",ruin);pg.wait_for_timeout(800)
      g3=E("()=>slice.K.res.gold");check(label+': an army standing beside a ruin searches it for loot (gold '+str(round(g2))+' -> '+str(round(g3))+')',g3>g2+ruin['loot']['gold']*0.9 and E("(id)=>slice.S.sites.find(r=>r.id===id).searched",ruin['id']))
      pg.wait_for_timeout(1500);g4=E("()=>slice.K.res.gold");check(label+': a ruin pays only once',g4<g3+30)
      # screenshot: reveal everything near the den and look at it
      if SHOTS:
        E("()=>{slice.Fog.revealAll(slice.FG);slice.fogSnap=true;slice.cam.s=Math.max(slice.cam.s,22)}")
        E("(d)=>{slice.centerOn({x:d.x,y:d.y})}",den);pg.wait_for_timeout(600);os.makedirs(SHOTS,exist_ok=True);pg.screenshot(path=os.path.join(SHOTS,'den-'+label.replace(' ','-')+'.png'))
        E("(r)=>{slice.centerOn({x:r.x,y:r.y})}",ruin);pg.wait_for_timeout(500);pg.screenshot(path=os.path.join(SHOTS,'ruin-'+label.replace(' ','-')+'.png'))
      # saves keep dens (cleared state) and searched ruins
      E("()=>slice.saveGame('t')");pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1000)
      check(label+': after reload the den is still there with its state',E("(id)=>{const d=slice.S.places.find(p=>p.id===id);return!!d&&d.cleared===1&&d.kind==='den'}",den['id']))
      check(label+': after reload the searched ruin stays searched',E("(id)=>slice.S.sites.find(r=>r.id===id).searched===true",ruin['id']))
      n_after=E("()=>slice.S.places.filter(p=>p.kind==='den').length");check(label+': no den is duplicated by loading',n_after==nd)
      # a destroyed bandit camp must not make the save unreadable
      E("()=>{const s=slice;s.S.places=s.S.places.filter(p=>p.kind!=='camp');s.S.ruins=(s.S.ruins||[]).concat([{x:1,y:1}]);s.saveGame('t')}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1000)
      check(label+': a save made after destroying the bandit camp still loads',E("()=>!slice.S.places.some(p=>p.kind==='camp')&&slice.S.places.filter(p=>p.kind==='den').length>=5")and not E("()=>localStorage.getItem(slice.SAVE_KEY+'-unreadable')"))
      # an older save (no dens, no ruins) loads and gets them
      E("()=>{window.__noSave=true;const d=JSON.parse(localStorage.getItem(slice.SAVE_KEY));d.S.places=d.S.places.filter(p=>p.kind!=='den');delete d.S.sites;localStorage.setItem(slice.SAVE_KEY,JSON.stringify(d))}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1000)
      check(label+': an older save without dens or ruins loads and the world gets them',E("()=>slice.S.places.filter(p=>p.kind==='den').length>=5&&slice.S.sites.length>=5")and not E("()=>localStorage.getItem(slice.SAVE_KEY+'-unreadable')"))
      check(label+': no page errors',not errs)
      ctx.close()
    b.close()
finally: srv.terminate()
print('FAILED: '+', '.join(fails) if fails else 'ALL PASSED');sys.exit(1 if fails else 0)
