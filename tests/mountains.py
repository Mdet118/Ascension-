# 7z-14 mountains: brown-grey rock (not pink, the territory wash fades on high ground) with white-grey snow caps near the peaks.
# Screenshots to $MT_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8795'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('MT_SHOTS')
STATS="""()=>{const c=document.getElementById('c'),x=c.getContext('2d'),d=x.getImageData(0,Math.round(c.height*.12),c.width,Math.round(c.height*.7)).data;let snow=0,rock=0,pink=0,n=0;
 for(let i=0;i<d.length;i+=16){const r=d[i],g=d[i+1],b=d[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);n++;
  if(mn>170&&b>=g-3&&b>=r-16)snow++; else if(r>g+6&&g>=b-4&&r<215&&mx>70)rock++;
  if(mn>140&&r-g>12&&r-b>4)pink++}
 return {snow:snow/n,rock:rock/n,pink:pink/n}}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8795/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1500)
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=false;slice.miniOpen=false}")
      pt=E("""()=>{const w=slice.w,N=w.N,T=Terrain;let best=null,bs=-1;for(let y=8;y<N-8;y+=3)for(let x=8;x<N-8;x+=3){let c=0;for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)if(T.NAMES[w.biome[(y+j)*N+x+i]]==='mountain')c++;if(c>bs){bs=c;best=[x,y]}}return best}""")
      E("(a)=>{const c=document.getElementById('c'),m=slice.cam;m.s=a[2]*devicePixelRatio;m.x=a[0]-c.width/m.s/2;m.y=a[1]*.66-c.height/m.s/2}",[pt[0],pt[1],14]);pg.wait_for_timeout(700)
      st=E(STATS)
      check(label+': mountain view is mostly rock (%.0f%%)'%(st['rock']*100),st['rock']>.2)
      check(label+': snow caps are drawn (%.1f%% of pixels)'%(st['snow']*100),st['snow']>.02)
      check(label+': few washed-pink pixels on the high ground (%.1f%%)'%(st['pink']*100),st['pink']<.2)
      sn=E("()=>{const w=slice.w,N=w.N,T=Terrain;let hi=0,lo=0,nh=0,nl=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(T.NAMES[w.biome[y*N+x]]==='mountain'){const h=slice.hAt(x+.5,y+.5);if(h>1.4){hi++}else{lo++}}return [hi,lo]}")
      check(label+': the range has high peaks and lower shoulders (%d high, %d low cells)'%(sn[0],sn[1]),sn[0]>20 and sn[1]>100)
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'mt-%s.png'%label.replace(' ','-')))
      check(label+': no console errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
