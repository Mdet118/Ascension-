# Art pipeline prototype (7y) in a real browser at three screen sizes: the atlas loads, every sprite in the manifest lies inside the image
# and has visible pixels, the town page draws all its pieces at three zoom levels with no errors, and each canvas has varied colour
# (not a blank or flat fill). Screenshots go to $OUT (default /tmp/arttown) so they can be looked at.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/arttown');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8797'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
NEED=['house1','house2','house3','wall','wallv','gate','tower','tent','tentbig','palisade']
SPRITES="""async()=>{const A=window.TOWN_ATLAS,im=new Image();im.src='art/'+A.image;await im.decode();
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const out={size:[im.width,im.height],bad:[],opaque:{}};
  for(const[n,s]of Object.entries(A.sprites)){if(s.x<0||s.y<0||s.x+s.w>im.width||s.y+s.h>im.height)out.bad.push(n+' outside');
    const d=g.getImageData(s.x,s.y,s.w,s.h).data;let k=0;for(let i=3;i<d.length;i+=4)if(d[i]>200)k++;out.opaque[n]=k/(s.w*s.h);
    if(k<s.w*s.h*.1)out.bad.push(n+' mostly empty');if(!(s.ox>=0&&s.ox<=s.w&&s.oy>=0&&s.oy<=s.h))out.bad.push(n+' anchor outside')}return out}"""
VAR="""(id)=>{const cv=document.getElementById(id),g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height).data;const seen=new Set();let n=0;
  for(let i=0;i<d.length;i+=4*37){seen.add((d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4));n++}return [seen.size,cv.width,cv.height,+cv.dataset.drawn]}"""
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(1100,700,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
      pg.goto('http://localhost:8797/game/art-town.html');pg.wait_for_function('()=>window.ARTTOWN_READY||window.ARTTOWN_ERROR',timeout=15000)
      check(label+': atlas image loaded',pg.evaluate("()=>!!window.ARTTOWN_READY"))
      check(label+': manifest has every piece',all(n in pg.evaluate("()=>Object.keys(TOWN_ATLAS.sprites)") for n in NEED))
      r=pg.evaluate(SPRITES);check(label+': sprites inside the image, mostly opaque, anchors inside %s'%r['bad'],not r['bad'])
      for cid,mn in [('c1',60),('c2',60),('c3',60)]:
        v=pg.evaluate(VAR,cid);check(label+': %s paints varied colour (%d tones) %dx%d, %d pieces'%(cid,v[0],v[1],v[2],v[3]),v[0]>=mn and v[3]>=39)
      pg.wait_for_timeout(200)
      pg.screenshot(path=OUT+'/town_%s.png'%tag)
      for cid in ('c1','c2','c3'):pg.locator('#'+cid).screenshot(path=OUT+'/town_%s_%s.png'%(cid,tag))
      check(label+': no page errors %s'%errs,not errs);pg.close()
    br.close()
finally:srv.terminate()
print('FAILED: %s'%fails if fails else 'ALL PASSED');sys.exit(1 if fails else 0)
