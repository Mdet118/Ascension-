# 7z-5 volcano: a smoking volcano stands in the mountains, clear of every place; its cone rises above its foot in the drawn height,
# the crater is drawn hot (orange) and smoke animates. Movement is untouched (cells keep their speed). Screenshots to $VO_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8796'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('VO_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8796/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1500)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=false;slice.miniOpen=false}")
      v=E("()=>slice.VOLC")
      check(label+': a volcano exists',bool(v))
      if not v:continue
      clear=E("()=>{const v=slice.VOLC,S=slice.S;return Math.min(...S.places.concat(S.nodes||[],S.sites||[]).map(p=>Math.hypot(p.x+.5-v.x,p.y+.5-v.y)))}")
      check(label+': its foot keeps 3 cells clear of every place, site and ruin (nearest %.1f, radius %.1f)'%(clear,v['r']),clear>=v['r']+2.99)
      hh=E("()=>{const v=slice.VOLC;let s=0;for(let a=0;a<12;a++)s+=slice.hAt(v.x+Math.cos(a*.52)*v.r*1.3,v.y+Math.sin(a*.52)*v.r*1.3);return[slice.hAt(v.x+.3*v.r,v.y),s/12]}")
      check(label+': the cone stands above its foot (upper slope %.2f vs foot %.2f)'%(hh[0],hh[1]),hh[0]>hh[1]+.15)
      sp=E("()=>{const v=slice.VOLC,T=Terrain,w=slice.w;let k=Math.floor(v.y)*w.N+Math.floor(v.x);return T.cellSpeed(w,Math.floor(v.x),Math.floor(v.y),false)===T.SPEED[T.NAMES[w.biome[k]]]}")
      check(label+': movement is unchanged at the crater',sp)
      E("()=>{const c=document.getElementById('c'),m=slice.cam,v=slice.VOLC;m.s=%d*devicePixelRatio;m.x=v.x-c.width/m.s/2;m.y=v.y*.66-c.height/m.s/2;const q=slice.toScreen(v.x,v.y);m.y+=(q[1]-c.height/2)/m.s+2}"%(26 if vw>800 else 20))
      pg.wait_for_timeout(600)
      hot=E("()=>{const c=document.getElementById('c'),x=c.getContext('2d'),v=slice.VOLC,q=slice.toScreen(v.x,v.y);const d=x.getImageData(Math.round(q[0])-6,Math.round(q[1])-6,12,12).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>200&&d[i+1]<200&&d[i+2]<140)n++;return n}")
      check(label+': the crater is drawn hot (%d orange pixels of 144)'%hot,hot>=20)
      a1=E("()=>{const c=document.getElementById('c'),q=slice.toScreen(slice.VOLC.x,slice.VOLC.y),u=slice.cam.s;return Array.from(c.getContext('2d').getImageData(Math.round(q[0]),Math.round(q[1]-u*3),4,40).data).join(',')}")
      pg.wait_for_timeout(1500)
      a2=E("()=>{const c=document.getElementById('c'),q=slice.toScreen(slice.VOLC.x,slice.VOLC.y),u=slice.cam.s;return Array.from(c.getContext('2d').getImageData(Math.round(q[0]),Math.round(q[1]-u*3),4,40).data).join(',')}")
      check(label+': the smoke moves',a1!=a2)
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'vo-%s.png'%label.replace(' ','-')))
      check(label+': no console errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
