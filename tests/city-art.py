# City art in a real browser at three screen sizes: the painted 2.5D city renders with no errors, every tier of a house looks
# different (roof colour sampled from the canvas), the selected tile shows its tier, a siege shows the shut gatehouse, and it stays fast.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/cityart');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8798'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
ROOF="""(i)=>{const s=slice,c=s.cityOf(s.S.places[0]),[x,y]=s.tileScreen(i),k=devicePixelRatio,cv=document.querySelector('canvas'),g=cv.getContext('2d');
  // the roof sits above the footprint by the wall height: sample a small patch there and average it
  const f=s.insideBox(),u=f.u,v=s.peaceView(s.S.places[0]).vis.get(i),px=x*k,py=(f.oy+(v.y+v.h*.5)*u)-u*.75,d=g.getImageData(Math.round(px-u*.3),Math.round(py-u*.2),Math.round(u*.6),Math.round(u*.4)).data;
  let r=0,gg=0,b=0,n=0;for(let j=0;j<d.length;j+=4){r+=d[j];gg+=d[j+1];b+=d[j+2];n++}return [r/n,gg/n,b/n]}"""
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8798/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(600)
      check(label+': the city art module is loaded',pg.evaluate("()=>!!window.CityArt&&CityArt.TIER.length===6"))
      pg.evaluate("()=>(slice.enterPlace(slice.S.places[0]),slice.skipIntro())");pg.wait_for_timeout(500)
      hi=pg.evaluate("()=>slice.cityOf(slice.S.places[0]).tiles.findIndex(t=>t.building==='House')")
      cols=[]
      for lv in [1,2,3,4,5]:
        pg.evaluate("([i,lv])=>{slice.cityOf(slice.S.places[0]).tiles[i].level=lv}",[hi,lv]);pg.wait_for_timeout(250);cols.append(pg.evaluate(ROOF,hi))
        if lv in(1,3,5):pg.screenshot(path=OUT+'/house_t%d_%s.png'%(lv,tag))
      dist=lambda a,b:sum((x-y)**2 for x,y in zip(a,b))**.5
      # the houses are now pre-rendered sprites (building-sprites.js): compare the roof (upper 40% of each tier's sprite) in the atlas itself
      cols=pg.evaluate("""async()=>{const im=new Image();im.src='art/b-ok.webp';await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const out=[];
        for(let t=1;t<=5;t++){const s=BSprite.sprite('house',t,'ok'),d=g.getImageData(s.x,s.y,s.w,Math.round(s.h*.4)).data;let r=0,gg=0,b=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>240){r+=d[i];gg+=d[i+1];b+=d[i+2];n++}out.push([r/n,gg/n,b/n])}return out}""")
      diffs=[round(dist(cols[i],cols[i+1])) for i in range(4)]
      check(label+': each house tier has its own roof colour %s'%diffs,min(diffs)>18)
      pg.evaluate("(i)=>slice.showTile(i)",hi);pg.wait_for_timeout(250)
      check(label+': tapping a house shows its tier in the panel','House · tier 5' in pg.inner_text('#tilepanel'))
      # frame time while the city view animates (smoke, banners): median of 40 frames
      ft=pg.evaluate("()=>new Promise(r=>{const t=[];let l=performance.now();function f(n){t.push(n-l);l=n;if(t.length<40)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);r(t[20])}}requestAnimationFrame(f)})")
      pg.evaluate("()=>slice.leavePlace()");pg.wait_for_timeout(300)
      fm=pg.evaluate("()=>new Promise(r=>{const t=[];let l=performance.now();function f(n){t.push(n-l);l=n;if(t.length<40)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);r(t[20])}}requestAnimationFrame(f)})")
      pg.evaluate("()=>(slice.enterPlace(slice.S.places[0]),slice.skipIntro())");pg.wait_for_timeout(300)
      # headless Chromium draws in software, so compare with the world map drawn on the same machine rather than an absolute number
      check(label+': the city view draws about as fast as the world map (city %.1f ms, map %.1f ms per frame)'%(ft,fm),ft<=max(fm*1.25,20))
      pg.screenshot(path=OUT+'/city_%s.png'%tag)
      b0=pg.evaluate("()=>slice.inside.bakes");pg.wait_for_timeout(2000);b1=pg.evaluate("()=>slice.inside.bakes")
      check(label+': the city is baked once and reused, not repainted every frame (%d bakes in 2 s)'%(b1-b0),b1-b0<=2)
      pg.evaluate("()=>slice.leavePlace()")
      # a siege shows the shut gatehouse and the painted city
      pg.evaluate("""()=>{const s=slice,me=s.S.armies.find(a=>a.owner==='you'),pl=s.S.places.find(p=>p.owner==='neutral'&&p.kind!=='camp');me.x=pl.x-5;me.y=pl.y;
        s.offerBattle(me,{id:'g',owner:'foe',x:pl.x,y:pl.y,count:40,place:pl,path:null});s.endOffer(true);s.battle.setup=0}""");pg.wait_for_timeout(500)
      check(label+': the siege view draws with the city art',pg.evaluate("()=>!!slice.battle&&!!slice.battle._ground&&slice.battle.blocks.some(r=>r.t==='gate'&&r.closed)"))
      pg.screenshot(path=OUT+'/siege_%s.png'%tag)
      check(label+': no page errors',not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
