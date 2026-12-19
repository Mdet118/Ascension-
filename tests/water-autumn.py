# 7z-7 water glints and autumn accents: sparkles twinkle on the sea, lakes and rivers (they change between frames, sit on water,
# hide under the mist), and forests carry red, orange and pink crowns among the greens. Screenshots to $WA_SHOTS at 3 sizes.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8792'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('WA_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8792/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1500)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=false;slice.miniOpen=false}")
      g=E("()=>({n:slice.GLINTS.length,river:slice.GLINTS.filter(g=>g.h>0).length})")
      check(label+': glints were sampled (%d, %d on rivers)'%(g['n'],g['river']),g['n']>1500 and g['river']>20)
      E("()=>{const c=document.getElementById('c'),m=slice.cam,L=slice.w.lakes[2];m.s=%d*devicePixelRatio;m.x=L.x-c.width/m.s/2;m.y=L.y*.66-c.height/m.s/2}"%(30 if vw>800 else 24))
      pg.wait_for_timeout(500)
      grab="()=>{const c=document.getElementById('c'),L=slice.w.lakes[2],q=slice.toScreen(L.x,L.y),u=slice.cam.s,r=Math.round(u*L.r*.8);return Array.from(c.getContext('2d').getImageData(Math.round(q[0])-r,Math.round(q[1])-Math.round(r*.6),2*r,Math.round(r*1.2)).data)}"
      a1=E(grab);pg.wait_for_timeout(700);a2=E(grab)
      diff=sum(1 for i in range(0,len(a1),4) if abs(a1[i]-a2[i])+abs(a1[i+1]-a2[i+1])+abs(a1[i+2]-a2[i+2])>60)
      white=0
      for k in range(5):
        a3=E(grab);white=max(white,sum(1 for i in range(0,len(a3),4) if a3[i]>235 and a3[i+1]>235 and a3[i+2]>230));pg.wait_for_timeout(250)
      check(label+': the lake twinkles between frames (%d pixels changed, %d bright at best of 5 looks)'%(diff,white),diff>=4 and white>=2)
      bad=E("()=>{let n=0;const T=Terrain,w=slice.w;for(const g of slice.GLINTS)if(g.h===0){const k=Math.min(w.N-1,Math.floor(g.y))*w.N+Math.min(w.N-1,Math.floor(g.x));if(T.NAMES[w.biome[k]]!=='ocean'&&T.NAMES[w.biome[k]]!=='coast')n++}return n/slice.GLINTS.length}")
      check(label+': sea glints sit on water (%.1f%% off)'%(bad*100),bad<.03)
      au=E("()=>{const b=slice.deco.filter(d=>d.t==='bush');return b.filter(d=>d.v<.07).length/b.length}")
      check(label+': about 7%% of forest crowns are autumn colours (%.1f%%)'%(au*100),.05<au<.09)
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'wa-lake-%s.png'%label.replace(' ','-')))
      E("()=>{const c=document.getElementById('c'),m=slice.cam,p=slice.S.places[0];m.s=%d*devicePixelRatio;m.x=p.x+12-c.width/m.s/2;m.y=p.y*.66-c.height/m.s/2}"%(26 if vw>800 else 20))
      pg.wait_for_timeout(400)
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'wa-forest-%s.png'%label.replace(' ','-')))
      check(label+': no console errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
