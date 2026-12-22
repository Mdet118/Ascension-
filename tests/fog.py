# Fog of war in the real game, at desktop, phone landscape and phone portrait: sight, memory, hidden enemies, held places,
# Scout skill, saves, pixels of the mist, and the cost of redrawing it. Screenshots go to $FOG_SHOTS if set.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8792'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('FOG_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8792/game/index.html?fog=1');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      st=lambda x,y:pg.evaluate("([x,y])=>slice.Fog.state(slice.FG,x,y)",[x,y])
      cx,cy=pg.evaluate("()=>[slice.S.places[0].x,slice.S.places[0].y]")
      check(label+': your castle and its surroundings are in sight at the start',st(cx,cy)==2 and st(cx+8,cy)==2)
      check(label+': far land is hidden at the start',st(cx+40,cy)==0 and st(10,10)==0)
      n0=pg.evaluate("()=>slice.Fog.exploredCount(slice.FG)");check(label+': only a small part of the map is explored at the start ('+str(n0)+' of 147456)',200<n0<2000)
      check(label+': the villages and the camp are not seen yet',pg.evaluate("()=>slice.S.places.filter(p=>p.owner!=='you'&&(p.kind==='village'||p.kind==='camp')).every(p=>!slice.seePlace(p))"))
      # enemy armies
      foes=pg.evaluate("()=>slice.S.armies.filter(a=>a.owner==='foe').length")
      pg.evaluate("()=>{const a=slice.S.armies.find(a=>a.owner==='foe');if(a){a.x=slice.S.places[0].x+30;a.y=slice.S.places[0].y;a.path=null;a.prog=null}}")
      check(label+': an enemy army far away is hidden',foes==0 or pg.evaluate("()=>slice.seeFoe(slice.S.armies.find(a=>a.owner==='foe'))")==False)
      pg.evaluate("()=>{const f=slice.S.armies.find(a=>a.owner==='foe');if(f)f.__id=f.id;slice.S.selected=slice.S.armies.find(a=>a.owner==='you').id}")
      if foes:
        w0=pg.evaluate("()=>{const f=slice.S.armies.find(a=>a.owner==='foe');return slice.tap({x:f.x,y:f.y}),slice.S.armies.find(a=>a.owner==='you').attack||null}")
        check(label+': tapping where a hidden enemy stands does not attack it',w0 is None)
        check(label+': an enemy that comes into sight can be seen',pg.evaluate("()=>{const a=slice.S.armies.find(a=>a.owner==='foe');a.path=null;a.prog=null;a.x=slice.S.places[0].x+3;a.y=slice.S.places[0].y+3;slice.fogTick(0,true);const seen=slice.seeFoe(a);a.x=slice.S.places[0].x+30;a.y=slice.S.places[0].y;a.path=null;a.prog=null;slice.fogTick(0,true);return seen&&!slice.seeFoe(a)}"))
      # exploring: move your army away and back
      pg.evaluate("()=>{const a=slice.S.armies.find(a=>a.owner==='you');a.x=slice.S.places[0].x+18;a.y=slice.S.places[0].y-4;a.path=null;a.prog=null;slice.fogTick(0,true)}")
      n1=pg.evaluate("()=>slice.Fog.exploredCount(slice.FG)")
      check(label+': moving the army explores new land ('+str(n0)+' -> '+str(n1)+')',n1>n0+100)
      check(label+': the new spot is in sight',st(cx+18,cy-4)==2)
      pg.evaluate("()=>{const a=slice.S.armies.find(a=>a.owner==='you');a.x=slice.S.places[0].x+2;a.y=slice.S.places[0].y+2;a.path=null;a.prog=null;slice.fogTick(0,true)}")
      check(label+': land you left is remembered, not forgotten',st(cx+18,cy-4)==1)
      check(label+': remembered land has no live units (enemy there is hidden)',pg.evaluate("()=>!slice.seeFoe({x:slice.S.places[0].x+18,y:slice.S.places[0].y-4})"))
      # held place gives sight
      far=pg.evaluate("()=>{const p=slice.S.places.find(q=>q.kind==='village');return{x:p.x,y:p.y,id:p.id}}")
      check(label+': a village you do not hold is hidden',st(far['x'],far['y'])==0)
      pg.evaluate("(id)=>{const p=slice.S.places.find(q=>q.id===id);p.owner='you';slice.fogTick(0,true)}",far['id'])
      check(label+': a village you capture gives sight around it',st(far['x'],far['y'])==2 and st(far['x']+6,far['y'])==2)
      check(label+': a captured village is drawn (known)',pg.evaluate("(id)=>slice.seePlace(slice.S.places.find(q=>q.id===id))",far['id']))
      # scout skill: a commander with Scout sees further
      myArmy="()=>slice.S.armies.find(a=>a.owner==='you')"
      r0=pg.evaluate("()=>{const a=slice.S.armies.find(a=>a.owner==='you');return slice.fogSources().find(s=>s.x===a.x&&s.y===a.y).r}")
      pg.evaluate("()=>{const a=slice.S.armies.find(a=>a.owner==='you'),c=slice.K.commanders.find(c=>c.army===a.id);window.__sk=c.skills;c.skills=['Scout']}")
      r1=pg.evaluate("()=>{const a=slice.S.armies.find(a=>a.owner==='you');return slice.fogSources().find(s=>s.x===a.x&&s.y===a.y).r}")
      check(label+': a commander with the Scout skill widens army sight ('+str(round(r0,1))+' -> '+str(round(r1,1))+')',r1>r0*1.15)
      pg.evaluate("()=>{const a=slice.S.armies.find(a=>a.owner==='you');slice.K.commanders.find(c=>c.army===a.id).skills=window.__sk}")
      # high ground sees further than low ground
      hi=pg.evaluate("()=>{let hi=null,lo=null;for(let i=0;i<slice.w.elev.length;i++){const b=slice.T.NAMES[slice.w.biome[i]];if(!hi&&b==='mountain')hi=i;if(!lo&&b==='plains')lo=i}const e=i=>slice.w.elev[i];return[slice.Fog.radiusOf(7,e(hi)),slice.Fog.radiusOf(7,e(lo))]}")
      check(label+': mountains see further than plains ('+str([round(v,1) for v in hi])+')',hi[0]>hi[1]*1.2)
      # the mist canvas: alpha over hidden land vs land in sight (read straight from the projected mist picture)
      pg.evaluate("()=>{slice.S.armies.filter(a=>a.owner==='you').forEach(a=>{a.x=slice.S.places[0].x+3;a.y=slice.S.places[0].y+3});slice.fogSnap=true;slice.fogTick(0,true)}")
      al=pg.evaluate("""()=>{const c=slice.fgC.getContext('2d'),W=c.canvas.width,H=c.canvas.height,d=c.getImageData(0,0,W,H).data;let opaque=0,clear=0,half=0;for(let i=3;i<d.length;i+=4){const a=d[i];if(a>200)opaque++;else if(a<8)clear++;else half++}return{opaque,clear,half,tot:W*H}}""")
      check(label+': the mist picture has hidden, remembered and clear areas ('+str(al)+')',al['opaque']>al['tot']*.3 and al['clear']>al['tot']*.005 and al['half']>al['tot']*.002)
      # cost of redrawing the mist, and of a frame with the mist on the map
      ms=pg.evaluate("()=>{const t=performance.now();for(let i=0;i<20;i++)slice.fogBuild();return(performance.now()-t)/20}")
      check(label+': redrawing the mist is cheap ('+str(round(ms,1))+' ms)',ms<25)
      # real animation frames with the mist off and on, same page and view (software rendering here, so the limit is generous)
      raf="()=>new Promise(res=>{let n=0,t0=performance.now();const f=()=>{n++;if(n<40)requestAnimationFrame(f);else res((performance.now()-t0)/40)};requestAnimationFrame(f)})"
      # headless software frames are noisy (55-90 ms on the 192 map and they drift with machine load), so alternate off/on four times
      # and compare the best (least disturbed) frame time of each; the mist must stay a small share of a frame, not under a fixed ms
      offs=[];ons=[]
      for _ in range(4):
        pg.evaluate("()=>{slice.fogOn=false}");offs.append(pg.evaluate(raf));pg.evaluate("()=>{slice.fogOn=true}");ons.append(pg.evaluate(raf))
      off=min(offs);on=min(ons)
      check(label+': the mist adds little to a frame (best of 4: without '+str(round(off,1))+' ms, with '+str(round(on,1))+' ms)',on-off<max(25,off*.5))
      # saves: explored land comes back, sight is recomputed
      ex=pg.evaluate("()=>slice.Fog.exploredCount(slice.FG)");pg.evaluate("()=>slice.saveGame('test')")
      saved=pg.evaluate("()=>JSON.parse(localStorage.getItem(slice.SAVE_KEY)).fog")
      check(label+': the save holds the explored map as a short list ('+str(len(saved))+' numbers)',isinstance(saved,list) and 2<len(saved)<3000)
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      ex2=pg.evaluate("()=>slice.Fog.exploredCount(slice.FG)")
      check(label+': after reload the explored map is back ('+str(ex)+' -> '+str(ex2)+')',ex2>=ex)
      check(label+': after reload remembered land is still remembered',pg.evaluate("([x,y])=>slice.Fog.state(slice.FG,x,y)",[cx+18,cy-4])>=1)
      # an old save without fog data still loads (starts unexplored apart from what you can see)
      pg.evaluate("()=>{window.__noSave=true;const d=JSON.parse(localStorage.getItem(slice.SAVE_KEY));delete d.fog;localStorage.setItem(slice.SAVE_KEY,JSON.stringify(d))}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      check(label+': a save without fog data still loads and shows your surroundings',pg.evaluate("()=>slice.Fog.exploredCount(slice.FG)")>100 and pg.evaluate("()=>slice.Fog.state(slice.FG,slice.S.places[0].x,slice.S.places[0].y)")==2)
      # the map stays usable: drag pans, wheel zoom still works, a tap on your army selects it
      pg.evaluate("()=>{window.__noSave=false;slice.cam.s=Math.max(slice.cam.s,12)}");pg.wait_for_timeout(200)
      a=pg.evaluate("()=>{const a=slice.S.armies.find(a=>a.owner==='you'),s=slice.toScreen(a.x+.5,a.y+.5);return{x:s[0]/devicePixelRatio,y:s[1]/devicePixelRatio}}")
      pg.mouse.click(a['x'],a['y'])
      try:pg.wait_for_function("()=>!!slice.S.selected",timeout=4000)   # slow software frames: wait for the tap to land instead of a fixed 150 ms
      except Exception:pass
      check(label+': tapping your army through the mist view still selects it',pg.evaluate("()=>!!slice.S.selected"))
      if SHOTS:
        os.makedirs(SHOTS,exist_ok=True);pg.screenshot(path=os.path.join(SHOTS,'fog-'+label.replace(' ','-')+'.png'))
      check(label+': no page errors',not errs)
      ctx.close()
    b.close()
finally: srv.terminate()
print('FAILED: '+', '.join(fails) if fails else 'ALL PASSED');sys.exit(1 if fails else 0)
