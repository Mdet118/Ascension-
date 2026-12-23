# The 384 x 384 world in the real game at desktop, 844x390 and 390x844: size and contents, load time, what is on the screen, the world view and minimap, forts,
# an old save set aside untouched, a new save that reloads, and rival armies on the move. Screenshots to $BW_SHOTS.
import time,subprocess,os,sys,json
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8817'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('BW_SHOTS')
KEY='ascension-redesign-save'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);ctx.add_init_script("localStorage.setItem('ascension-sketch','0')");pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      shot=lambda n:SHOTS and pg.screenshot(path=SHOTS+'/bw-'+n+'-'+label.replace(' ','-')+'.png')
      # a save from the 192 world is set aside whole and never overwritten
      pg.goto('http://localhost:8817/game/art-gallery.html')
      old=json.dumps({'v':2,'N':192,'savedAt':1,'S':{'places':[{'id':'place-1','kind':'castle'}],'armies':[]},'K':{'res':{'gold':777}}})
      E("([k,v])=>localStorage.setItem(k,v)",[KEY,old])
      t=time.time();pg.goto('http://localhost:8817/game/index.html');pg.wait_for_function('()=>window.slice',timeout=60000);dt=time.time()-t;pg.wait_for_timeout(300)
      check(label+': the 384 x 384 world opens in %.1f s (limit 12 here)'%dt,E("()=>slice.w.N")==384 and dt<12)
      check(label+': the old 192 save is kept word for word under its own key',E("k=>localStorage.getItem(k+'-192')",KEY)==old)
      check(label+': the player is told why a new game started',E("()=>document.getElementById('info').textContent.includes('Your old kingdom is kept safe')"))
      c=E("()=>{const S=slice.S,o={};for(const p of S.places)o[p.kind]=(o[p.kind]||0)+1;return Object.assign(o,{ruins:S.sites.length,nodes:S.nodes.length,realms:S.kingdoms.kingdoms.length,trails:slice.w.trailCount})}")
      check(label+': eight empires, '+json.dumps(c),c['realms']==8 and c['town']>=24 and c['fort']==32 and c['village']>=96 and c['hub']>=5 and c['den']>=35 and c['ruins']>=40 and c['nodes']>=30 and c['trails']>=120)
      check(label+': names are unique',E("()=>{const n=slice.S.places.filter(p=>p.kind!=='den').map(p=>p.name);return n.filter((x,i)=>n.indexOf(x)!==i)}")==[])
      check(label+': everything stands on dry land and can be reached',E("()=>{const T=Terrain,w=slice.w,c=slice.S.places[0];return slice.S.places.concat(slice.S.sites).filter(p=>!T.reachable(w,c,p)).map(p=>p.name)}")==[])
      E("()=>{window.__noSave=true;slice.groundFlush()}");pg.wait_for_timeout(400);shot('start')
      near=E("()=>{const c=slice.S.places[0];return slice.S.places.filter(p=>p.owner==='neutral'&&p.kind!=='den'&&Math.hypot(p.x-c.x,p.y-c.y)<45).length}")
      check(label+': %d free places within a short march of your castle'%near,near>=5)
      check(label+': with the fog off rival towns show on the map',E("()=>slice.fogOn===false&&slice.poiAt({x:0,y:0})===null&&slice.atlasMarks().filter(m=>m.seat).length===9"))
      # a lore castle: drawn as a fort, tap explains it, and it has a walled layout for a siege
      E("()=>{const c=slice.S.places[0],f=slice.S.places.filter(p=>p.kind==='fort').sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];window.__f=f;slice.cam.s=34;slice.centerOn(f);slice.S.speed=0;slice.groundFlush()}");pg.wait_for_timeout(400);shot('fort')
      check(label+': a castle has walls and a gate to storm',E("()=>{const L=slice.layoutOf(window.__f);return L.some(r=>r.t==='gate')&&L.some(r=>r.t==='wall')}"))
      # minimap is square and sharp
      check(label+': the minimap is square',E("()=>{const c=slice.miniCv;return c.width===c.height&&c.width>=96}"))
      # world view: seats named, names never on top of each other
      E("()=>{slice.enterAtlas(192,192,.01);slice.atlasFit()}");pg.wait_for_timeout(900);shot('atlas')
      ov=E("()=>{const P=window.__plates||[];let n=0;for(let i=0;i<P.length;i++)for(let j=0;j<i;j++){const a=P[i],b=P[j];if(a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1])n++}return[P.length,n]}")
      check(label+': the world view names %d realms, %d names overlap'%tuple(ov),ov[0]>=8 and ov[1]==0)
      bt=E("()=>{const t=performance.now();slice.S.places[5].owner=slice.S.places[5].owner;slice.atlasBuild();return performance.now()-t}")
      check(label+': the world picture is made in %.0f ms (limit 1500 here)'%bt,bt<1500)
      E("()=>{const c=slice.S.places[0];slice.leaveAtlas(c.x,c.y,null)}")
      # play on: rivals muster and march, frames keep coming
      E("()=>{slice.S.speed=20;slice.S.coolUntil=1e9;window.__autoRaids=true}");pg.wait_for_timeout(9000)
      r=E("()=>({t:slice.S.time,armies:slice.S.armies.filter(a=>a.role==='kingdom').length,moving:slice.S.armies.filter(a=>a.path&&a.prog&&!a.prog.done).length})")
      check(label+': rival armies march (%d in the field, %d moving, game time %.0f s)'%(r['armies'],r['moving'],r['t']),r['armies']>=6 and r['moving']>=3)
      E("()=>{slice.S.speed=1;window.__noSave=false}")
      # save and come back
      own=E("()=>{slice.S.speed=0;const ok=slice.saveGame();return[ok,slice.S.places.map(p=>p.id+p.owner).join(),localStorage.getItem('ascension-redesign-save').length]}")
      check(label+': the game saves (%d KB)'%(own[2]//1024),own[0] and own[2]<900000)
      pg.reload();pg.wait_for_function('()=>window.slice',timeout=60000)
      check(label+': the save comes back with the same owners',E("()=>slice.S.places.map(p=>p.id+p.owner).join()")==own[1])
      check(label+': the old save is still there',E("k=>localStorage.getItem(k+'-192')",KEY)==old)
      check(label+': no page errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails) if fails else print('ALL PASS')
sys.exit(1 if fails else 0)
