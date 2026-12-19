# 7z-6 canyons: winding gorges in the dry country, clear of places; floor below the rim in the drawn height, banded red walls,
# movement untouched. Screenshots to $CY_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8794'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('CY_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8794/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1500)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=false;slice.miniOpen=false}")
      n=E("()=>slice.CANY.length")
      check(label+': canyons exist (%d)'%n,n>=1)
      if not n:continue
      clear=E("()=>{const S=slice.S,all=S.places.concat(S.nodes||[],S.sites||[]);let m=99;for(const c of slice.CANY)for(const p of c.pts)for(const q of all)m=Math.min(m,Math.hypot(q.x+.5-p[0],q.y+.5-p[1]));return m}")
      check(label+': canyons keep 4 cells from every place, site and ruin (nearest %.1f)'%clear,clear>=4)
      dep=E("()=>{const c=slice.CANY[0],i=c.pts.length>>1,p=c.pts[i],q=c.pts[i+2],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy),sg=dx>0?-1:1,nx=-dy/L*sg,ny=dx/L*sg,f=slice.hAt(p[0],p[1]),r=slice.hAt(p[0]+nx*c.w*1.4,p[1]+ny*c.w*1.4);return[f,r]}")
      check(label+': the canyon floor lies below its rim (floor %.2f, rim %.2f)'%(dep[0],dep[1]),dep[0]<dep[1]-.25)
      sp=E("()=>{const T=Terrain,w=slice.w;return slice.CANY.every(c=>c.pts.every(p=>{const x=Math.floor(p[0]),y=Math.floor(p[1]);return T.cellSpeed(w,x,y,false)===T.SPEED[T.NAMES[w.biome[y*w.N+x]]]}))}")
      check(label+': movement is unchanged in the canyons',sp)
      E("()=>{const c=document.getElementById('c'),m=slice.cam,p=slice.CANY[0].pts[slice.CANY[0].pts.length>>1];m.s=%d*devicePixelRatio;m.x=p[0]-c.width/m.s/2;m.y=p[1]*.66-c.height/m.s/2;const q=slice.toScreen(p[0],p[1]);m.y+=(q[1]-c.height/2)/m.s}"%(26 if vw>800 else 20))
      pg.wait_for_timeout(600)
      red=E("()=>{const c=document.getElementById('c'),x=c.getContext('2d'),p=slice.CANY[0].pts[slice.CANY[0].pts.length>>1],q=slice.toScreen(p[0],p[1]),u=slice.cam.s;const d=x.getImageData(Math.round(q[0]-u*2),Math.round(q[1]-u*2),Math.round(u*4),Math.round(u*4)).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>130&&d[i]-d[i+2]>60&&d[i+1]<130)n++;return n/(d.length/4)}")
      check(label+': red rock walls are drawn around the canyon (%.0f%% of pixels)'%(red*100),red>.05)
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'cy-%s.png'%label.replace(' ','-')))
      check(label+': no console errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
