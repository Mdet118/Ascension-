# Map expansion step 2: the ground is painted in tiles near the camera (game/ground.js). At desktop, 844x390 and 390x844: quick start, no gaps on screen,
# no seams where tiles meet, a bounded number of tiles however far you travel, short work slices, and a captured place repaints only the tiles near it.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8816'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('GT_SHOTS')
MISS="slice.GR.missing(slice.cam,document.getElementById('c').width,document.getElementById('c').height)"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      t=time.time();pg.goto('http://localhost:8816/game/index.html');pg.wait_for_function('()=>window.slice',timeout=60000);ready=time.time()-t
      pg.wait_for_function('()=>'+MISS+'===0',timeout=60000);full=time.time()-t
      check(label+': playable in %.1f s, whole view painted in %.1f s (limits 6 and 15; the single big picture took 9-13 s here)'%(ready,full),ready<6 and full<15)
      E("()=>{window.__noSave=true;slice.S.speed=0}")
      # seams: along every tile border on screen the step between neighbouring pixels is no bigger than just beside it
      seam=E("""()=>{const G=slice.GR,cv=document.getElementById('c');slice.S.armies.length=0;const o=document.createElement('canvas');o.width=1200;o.height=900;const c=o.getContext('2d',{willReadFrequently:true});let bad=0,n=0,worst=0;
        for(const[x,y]of[[40,30],[96,64],[128,96],[150,128],[64,160]]){const cam={s:8,x:x-75,y:y*G.TILT-56};cam.x=Math.max(0,Math.min(slice.w.N-150,cam.x));G.flush(cam,1200,900);c.clearRect(0,0,1200,900);G.compose(c,cam,1200,900);const d=c.getImageData(0,0,1200,900).data,at=(X,Y)=>{const i=(Y*1200+X)*4;return[d[i],d[i+1],d[i+2]]},step=(X)=>{let s=0;for(let Y=100;Y<800;Y++){const a=at(X,Y),b=at(X+1,Y);s+=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])}return s/700};
          for(let tx=1;tx<G.NT;tx++){const X=Math.round((tx*G.TS-cam.x)*8);if(X<12||X>1185)continue;n++;let around=0;for(const k of[-9,-7,-5,5,7,9])around=Math.max(around,step(X+k));const here=Math.max(step(X-2),step(X-1),step(X),step(X+1));worst=Math.max(worst,here/around);if(here>around*1.35+3)bad++}}
        return{bad,n,worst}}""")
      check(label+': no seam at %d vertical tile borders (worst ratio %.2f)'%(seam['n'],seam['worst']),seam['n']>=10 and seam['bad']==0)
      holes=E("""()=>{const G=slice.GR,o=document.createElement('canvas');o.width=1200;o.height=900;const c=o.getContext('2d',{willReadFrequently:true});let n=0;const cam={s:16,x:20,y:20};G.flush(cam,1200,900);c.clearRect(0,0,1200,900);G.compose(c,cam,1200,900);const d=c.getImageData(0,0,1200,900).data;for(let i=3;i<d.length;i+=4)if(d[i]<250)n++;return n}""")
      check(label+': no see-through holes in the ground ('+str(holes)+')',holes==0)
      # travel over the whole world: the pool stays bounded
      st=E("""()=>{const G=slice.GR,N=slice.w.N;for(let y=0;y<N;y+=48)for(let x=0;x<N;x+=48)G.flush({s:20,x:Math.min(x,N-60),y:Math.min(y,N-60)*G.TILT},1200,900);return Object.assign(G.stats(),{POOL:G.POOL})}""")
      check(label+': at most %d tiles kept (%d now, %.0f MB of pictures)'%(st['POOL'],st['tiles'],st['bytes']/1e6),st['tiles']<=st['POOL'] and st['bytes']<40e6)
      E("()=>{const c=slice.S.places[0];slice.cam.s=20;slice.centerOn(c);slice.groundFlush()}")
      # capture: only the tiles around the place are repainted, and the ground there takes the new colour
      cap=E("""()=>{const G=slice.GR,p=slice.S.places.find(p=>p.owner==='neutral'&&p.kind==='village');slice.centerOn(p);slice.groundFlush();const px=()=>{const c=document.createElement('canvas');c.width=c.height=60;const x=c.getContext('2d');G.compose(x,{s:8,x:p.x-4,y:(p.y+4)*G.TILT-G.hAt(p.x,p.y+4)*G.HGT-4},60,60);const d=x.getImageData(0,0,60,60).data;let r=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];b+=d[i+2]}return[r/3600,b/3600]};
        const a=px(),b0=G.stats().painted;slice.Places.capture(p,'you');slice.rebake();const stale=G.stats().stale;slice.groundFlush();for(let i=0;i<400&&G.stats().stale;i++)G.step(slice.cam,1200,900,20);const z=px();return{a,z,stale,painted:G.stats().painted-b0,NT:G.NT}}""")
      check(label+': a captured village turns the land blue (%.0f to %.0f) and marks %d tiles, not the whole map'%(cap['a'][1]-cap['a'][0],cap['z'][1]-cap['z'][0],cap['stale']),cap['z'][1]-cap['z'][0]>cap['a'][1]-cap['a'][0]+6 and 0<cap['stale']<=12)
      # heights: before a tile is painted the stand-in height is close to the painted one
      dh=E("""()=>{const G=slice.GR,N=slice.w.N;let s=0,m=0;for(let i=0;i<4000;i++){const x=(i*37.3)%N,y=(i*91.7)%N,d=Math.abs(G.coarseH(x,y)-G.hAt(x,y));s+=d;m=Math.max(m,d)}return[s/4000,m]}""")
      check(label+': stand-in heights are close to the painted ones (average %.3f)'%dh[0],dh[0]<.08)
      # longest slice of work inside one frame
      sl=E("""()=>{const G=slice.GR,cam={s:20,x:110,y:20};const a=[];for(let i=0;i<3000;i++){const t=performance.now();const m=G.step(cam,1000,700,4,4);a.push(performance.now()-t);if(!m&&i>3)break}a.sort((x,y)=>y-x);return a[Math.floor(a.length*.05)]}""")
      check(label+': painting works in short slices (95%% under %.0f ms)'%sl,sl<30)
      E("()=>{slice.cam.s=30;slice.centerOn(slice.S.places[0]);slice.groundFlush()}");pg.wait_for_timeout(500)
      if SHOTS:pg.screenshot(path=SHOTS+'/tiles-'+label.replace(' ','-')+'.png')
      check(label+': no page errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails) if fails else print('ALL PASS')
sys.exit(1 if fails else 0)
