# Building art set (stage 8a) in a real browser at three screen sizes: all 16 kinds x 5 tiers exist in all three state atlases (intact, damaged,
# ruin), every sprite is inside its atlas and mostly painted, anchors are inside the crop, intact tiers 2+ of houses have chimney smoke
# anchors, every gallery cell actually draws pixels in every state, damaged differs from intact and a ruin is lower than the intact piece,
# no console errors. Screenshots to $OUT (default /tmp/artb).
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/artb');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8796'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
KINDS=['house','hall','farm','lumbermill','quarry','mine','warehouse','well','garden','barracks','academy','tavern','watchtower','wall','wallv','gate','gatev']
ATLAS="""async(KINDS)=>{const A=window.B_ATLAS,out={bad:[],missing:[],sizes:{}};
 for(const st of['ok','dmg','ruin']){const im=new Image();im.src='art/'+A[st].image;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);
  let n=0;for(const k of KINDS)for(let t=1;t<=5;t++){const nm=k+'_t'+t,s=A[st].sprites[nm];if(!s){out.missing.push(st+':'+nm);continue}n++;
   if(s.x<0||s.y<0||s.x+s.w>im.width||s.y+s.h>im.height)out.bad.push(st+':'+nm+' outside');
   const d=g.getImageData(s.x,s.y,s.w,s.h).data;let k2=0;for(let i=3;i<d.length;i+=4)if(d[i]>200)k2++;if(k2<s.w*s.h*.05)out.bad.push(st+':'+nm+' mostly empty');
   if(!(s.ox>=0&&s.ox<=s.w&&s.oy>=0&&s.oy<=s.h))out.bad.push(st+':'+nm+' anchor outside');
   out.sizes[st+':'+nm]=[s.w,s.h,s.oy]}
  out[st]=n}
 const sm=[2,3,4,5].map(t=>A.ok.sprites['house_t'+t].smoke.length);out.smoke=sm;out.kb=0;return out}"""
CELLS="""async(st)=>{await window.GALLERY_SET(st);await new Promise(r=>setTimeout(r,250));const cs=[...document.querySelectorAll('.cell canvas')];let empty=[];
 cs.forEach((cv,i)=>{const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let k=0;for(let j=3;j<d.length;j+=4*7)if(d[j]>60)k++;if(k<30)empty.push(i)});return {n:cs.length,empty}}"""
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(1100,760,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
      pg.goto('http://localhost:8796/game/art-gallery.html');pg.wait_for_function('()=>window.GALLERY_READY',timeout=20000)
      r=pg.evaluate(ATLAS,KINDS)
      check(label+': all 85 sprites present in each state %s'%r['missing'][:4],not r['missing'] and r['ok']==r['dmg']==r['ruin']==85)
      check(label+': sprites inside atlas, painted, anchored %s'%r['bad'][:4],not r['bad'])
      check(label+': chimney smoke anchors on house tiers 2-5 %s'%r['smoke'],all(n>=1 for n in r['smoke']))
      sz=r['sizes'];lower=sum(1 for k in KINDS for t in range(1,6) if sz['ruin:%s_t%d'%(k,t)][2]<sz['ok:%s_t%d'%(k,t)][2]*.95)
      check(label+': ruins stand lower than the intact piece (%d of 85)'%lower,lower>=75)
      for st in ('ok','dmg','ruin'):
        c=pg.evaluate(CELLS,st);check(label+': every gallery cell draws in state %s (empty %s)'%(st,c['empty']),c['n']==85 and not c['empty'])
        pg.evaluate("()=>window.scrollTo(0,0)");pg.screenshot(path=OUT+'/gallery_%s_%s.png'%(st,tag))
      # damaged differs from intact: compare canvases of the same cell
      pg.evaluate("async()=>{await GALLERY_SET('ok')}");a=pg.evaluate("()=>document.querySelectorAll('.cell canvas')[12].toDataURL()")
      pg.evaluate("async()=>{await GALLERY_SET('dmg')}");b=pg.evaluate("()=>document.querySelectorAll('.cell canvas')[12].toDataURL()")
      check(label+': damaged picture differs from intact',a!=b)
      check(label+': no page errors %s'%errs,not errs);pg.close()
    br.close()
finally:srv.terminate()
print('FAILED: %s'%fails if fails else 'ALL PASSED');sys.exit(1 if fails else 0)
