# Scouts and longer sight (owner request 2026-12-19) in the real game at desktop, phone landscape and phone portrait:
# select your army with a real tap, the Scout button appears, tap it and tap the map; 5 riders leave, ride out, see through the
# mist, ride back and rejoin; a hostile army in their way kills them; the save carries a scout that is out. Screenshots to $SC_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8793'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('SC_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1,has_touch=False);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8793/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1500)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.S.coolUntil=1e9;slice.miniOpen=false}")
      check(label+': sight radii were raised (army %s, castle %s)'%(E("()=>Fog.SIGHT.army"),E("()=>Fog.SIGHT.castle")),E("()=>Fog.SIGHT.army>=10&&Fog.SIGHT.castle>=15"))
      check(label+': no Scout button before an army is selected',E("()=>getComputedStyle(slice.scoutBtn).display==='none'"))
      a=E("()=>{const a=slice.S.armies.find(a=>a.owner==='you'),q=slice.toScreen(a.x+.5,a.y+.5);return{x:q[0]/devicePixelRatio,y:q[1]/devicePixelRatio,c:a.count,id:a.id}}")
      pg.mouse.click(a['x'],a['y']);pg.wait_for_timeout(300)
      check(label+': a real tap selects the army',E("()=>slice.S.selected")==a['id'])
      check(label+': the Scout button shows and is inside the screen',E("()=>{const r=slice.scoutBtn.getBoundingClientRect();return getComputedStyle(slice.scoutBtn).display!=='none'&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height>=40}"))
      check(label+': the Scout button does not cover the info bar',E("()=>{const r=slice.scoutBtn.getBoundingClientRect(),i=document.getElementById('info').getBoundingClientRect();return r.bottom<=i.top}"))
      seen0=E("()=>Fog.exploredCount(slice.FG)")
      bb=E("()=>{const r=slice.scoutBtn.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]}");pg.mouse.click(bb[0],bb[1]);pg.wait_for_timeout(200)
      check(label+': tapping Scout arms scout mode',E("()=>slice.scoutMode"))
      # a target ~18 cells east-north-east of the army, on land, on screen: zoom out so it fits, then tap it for real
      tgt=E("()=>{const a=slice.S.armies.find(a=>a.owner==='you'),T=Terrain,w=slice.w;for(let d=18;d>8;d--)for(const[dx,dy]of[[1,-.4],[1,0],[1,.4],[-1,0],[0,1],[0,-1]]){const x=Math.round(a.x+dx*d),y=Math.round(a.y+dy*d);if(T.cellSpeed(w,x,y)>0){const c=document.getElementById('c'),m=slice.cam;m.s=Math.max(c.width,c.height)/50;m.x=(a.x+x)/2-c.width/m.s/2;m.y=(a.y+y)/2*.66-c.height/m.s/2;const q=slice.toScreen(x+.5,y+.5);return{x,y,sx:q[0]/devicePixelRatio,sy:q[1]/devicePixelRatio}}}return null}")
      pg.wait_for_timeout(200);tgt=E("()=>{return null}") or tgt
      q=E("(t)=>{const q=slice.toScreen(t.x+.5,t.y+.5);return[q[0]/devicePixelRatio,q[1]/devicePixelRatio]}".replace('(t)','()').replace('t.x',str(tgt['x'])).replace('t.y',str(tgt['y'])))
      pg.mouse.click(q[0],q[1]);pg.wait_for_timeout(200)
      st=E("()=>({n:slice.S.scouts.list.length,c:slice.S.armies.find(a=>a.owner==='you').count,mode:slice.scoutMode})")
      check(label+': a real map tap sends 5 riders (scouts %d, army %d -> %d)'%(st['n'],a['c'],st['c']),st['n']==1 and st['c']==a['c']-5 and not st['mode'])
      check(label+': the army did not march (the tap went to the scouts)',E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');return !a.path||a.prog.done}"))
      check(label+': save data carries the scout',E("()=>{const d=JSON.parse(JSON.stringify(slice.saveData()));return d.S.scouts&&d.S.scouts.list.length===1&&slice.Scouts.restore(d.S.scouts).list.length===1}"))
      E("()=>{slice.S.speed=6}");pg.wait_for_function("()=>slice.S.scouts.list.length&&slice.S.scouts.list[0].phase==='back'",timeout=30000);E("()=>{slice.S.speed=1}");pg.wait_for_timeout(300)
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'sc-%s.png'%label.replace(' ','-')))
      E("()=>{slice.S.speed=6}");pg.wait_for_function("()=>slice.S.scouts.list.length===0",timeout=30000);E("()=>{slice.S.speed=1}")
      seen1=E("()=>Fog.exploredCount(slice.FG)")
      check(label+': riders rejoin the army',E("()=>slice.S.armies.find(a=>a.owner==='you').count")==a['c'])
      check(label+': the trip uncovered more of the map (%d -> %d cells)'%(seen0,seen1),seen1>seen0+60)
      # caught: a bandit army sits on the scouts' way
      E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');slice.sendScout(a,{x:%d,y:%d});const s=slice.S.scouts.list[0];slice.S.armies.push({id:'test-foe',owner:'foe',role:'patrol',x:s.x+.3,y:s.y,count:20,troops:{infantry:20,archers:0,cavalry:0},path:null,prog:null})}"%(tgt['x'],tgt['y']))
      pg.wait_for_timeout(600)
      check(label+': a hostile army kills the scouts',E("()=>slice.S.scouts.list.length===0&&slice.S.armies.find(a=>a.owner==='you').count===%d"%(a['c']-5)))
      check(label+': no console errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
