# 7z-8 ground grain and rock faces: grass carries visible grain (blade strokes, flecks, patches), steep mountain faces no longer show a 1 px
# comb of dashes (alternating dark/bright rows), and every screen size loads without console errors. Screenshots to $GG_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8798'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('GG_SHOTS')
# luminance stats of a canvas block: grain = mean abs difference to the right/lower neighbour; comb = share of rows where brightness flips up/down every row
STAT="""([x,y,w,h])=>{const c=document.getElementById('c'),d=c.getContext('2d').getImageData(x,y,w,h).data,L=(i)=>d[i]*.3+d[i+1]*.59+d[i+2]*.11;let g=0,n=0,flip=0,fl=0;
 for(let j=0;j<h-2;j++)for(let i=0;i<w-1;i++){const k=(j*w+i)*4,a=L(k),b=L(k+w*4),c2=L(k+8*w);g+=Math.abs(a-L(k+4));n++;const u=b-a,v=L(k+w*8)-b;if(Math.abs(u)>9&&Math.abs(v)>9){fl++;if(u*v<0)flip++}}
 let vg=0,vn=0;for(let j=0;j<h-1;j++)for(let i=0;i<w;i++){vg+=Math.abs(L((j*w+i)*4)-L(((j+1)*w+i)*4));vn++}return{grain:g/n,comb:fl?flip/fl:0,flips:flip,vert:vg/vn}}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8798/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1500)
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=false;slice.miniOpen=false}")
      sh=lambda name:pg.screenshot(path=os.path.join(SHOTS,'gg-%s-%s.png'%(name,label.replace(' ','-')))) if SHOTS else None
      # open plains: a meadow cell far from trees, castle and water
      m=E("""()=>{const w=slice.w,N=w.N,T=Terrain;let best=null;for(let y=8;y<N-8;y+=2)for(let x=8;x<N-8;x+=2){let ok=1;for(let j=-4;j<=4&&ok;j++)for(let i=-4;i<=4;i++)if(T.NAMES[w.biome[(y+j)*N+x+i]]!=='plains'||w.river[(y+j)*N+x+i]){ok=0;break}if(ok){const d=Math.hypot(x-slice.S.places[0].x,y-slice.S.places[0].y);if(!best||d<best.d)best={x,y,d}}}return best}""")
      check(label+': found an open meadow',m is not None)
      if m:
        E("([x,y,s])=>{const c=document.getElementById('c'),q=slice.cam;q.s=s*devicePixelRatio;q.x=x-c.width/q.s/2;q.y=y*.66-c.height/q.s/2}",[m['x'],m['y'],34])
        pg.wait_for_timeout(500);sh('meadow')
        st=E(STAT,[int(vw*.3),int(vh*.4),int(vw*.4),int(vh*.3)])
        check(label+': meadow grass has grain (mean neighbour difference %.2f)'%st['grain'],st['grain']>1.2)
      mt=E("""()=>{const w=slice.w,N=w.N,T=Terrain;for(let y=4;y<N-4;y++)for(let x=4;x<N-4;x++){if(T.NAMES[w.biome[y*N+x]]==='mountain'){let c=0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(T.NAMES[w.biome[(y+j)*N+x+i]]==='mountain')c++;if(c>40&&x>20)return{x,y}}}return null}""")
      check(label+': found mountains',mt is not None)
      if mt:
        E("([x,y,s])=>{const c=document.getElementById('c'),q=slice.cam;q.s=s*devicePixelRatio;q.x=x-c.width/q.s/2;q.y=y*.66-c.height/q.s/2}",[mt['x'],mt['y'],30])
        pg.wait_for_timeout(500);sh('mountain')
        st=E(STAT,[int(vw*.2),int(vh*.3),int(vw*.6),int(vh*.4)])
        print('   mountain vertical contrast %.2f'%st['vert'])
        check(label+': mountain faces show no 1 px comb (%.1f%% of steep rows flip, vertical contrast %.2f)'%(st['comb']*100,st['vert']),st['comb']<.33)
      # plateau walls: grey layered rock (low colour spread, mid brightness) must appear on the grassland around the castle
      E("()=>{const c=document.getElementById('c'),m=slice.cam,p=slice.S.places[0];m.s=14*devicePixelRatio;m.x=p.x+30-c.width/m.s/2;m.y=(p.y+10)*.66-c.height/m.s/2}");pg.wait_for_timeout(500);sh('plateau')
      gp=E("()=>{const c=document.getElementById('c'),d=c.getContext('2d').getImageData(0,Math.round(c.height*.12),c.width,Math.round(c.height*.78)).data;let n=0,t=0;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],l=(r+g+b)/3;t++;if(Math.max(r,g,b)-Math.min(r,g,b)<30&&l>85&&l<185&&r>=b-4)n++}return n/t}")
      print('   grey rock share %.2f%%'%(gp*100));check(label+': plateau walls show grey rock (%.2f%% of the view; was 2-4%% before the walls)'%(gp*100),gp>.055)
      fl=E("()=>{const F=slice.FALLS,pl=slice.S.places.concat(slice.S.sites||[]);const bad=F.F.filter(c=>pl.some(p=>Math.hypot(p.x-c.x,p.y-c.foot)<4)).length+F.ST.filter(c=>pl.some(p=>Math.hypot(p.x-c.x,p.y-c.foot)<2.2)).length;return{f:F.F.length,s:F.ST.length,bad,fed:F.F.filter(c=>c.wd<10).length}}")
      check(label+': waterfalls (%d, all fed by water within 10 cells) and rock stairs (%d) were placed, none on a place (%d)'%(fl['f'],fl['s'],fl['bad']),fl['f']>=3 and fl['s']>=3 and fl['bad']==0 and fl['fed']==fl['f'])
      F0=E("()=>slice.FALLS.F[0]")
      if F0:
        E("([x,y])=>{const c=document.getElementById('c'),m=slice.cam;m.s=34*devicePixelRatio;m.x=x-c.width/m.s/2;m.y=y*.66-c.height/m.s/2}",[F0['x'],F0['rim']+.8]);pg.wait_for_timeout(300);sh('fall')
        a1=E("()=>Array.from(document.getElementById('c').getContext('2d').getImageData(0,0,document.getElementById('c').width,document.getElementById('c').height).data)");pg.wait_for_timeout(450)
        a2=E("()=>Array.from(document.getElementById('c').getContext('2d').getImageData(0,0,document.getElementById('c').width,document.getElementById('c').height).data)")
        ch=sum(1 for i in range(0,len(a1),16) if abs(a1[i]-a2[i])+abs(a1[i+1]-a2[i+1])>40)
        check(label+': the waterfall animates (%d sampled pixels changed)'%ch,ch>=10)
      pr=E("()=>{const c={};for(const d of slice.deco)c[d.t]=(c[d.t]||0)+1;const pl=slice.S.places.concat(slice.S.sites||[]);const near=slice.RINGS.filter(r=>pl.some(p=>Math.hypot(p.x-r.x,p.y-r.y)<9)).length;const wet=slice.deco.filter(d=>['shroom','pebbles','boulder','log','menhir'].includes(d.t)&&slice.w.river[Math.min(slice.w.N-1,Math.floor(d.y))*slice.w.N+Math.min(slice.w.N-1,Math.floor(d.x))]).length;return{c,rings:slice.RINGS.length,near,wet}}")
      check(label+': ground props placed (shroom %d, pebbles %d, boulder %d, log %d, menhir %d; %d stone rings, %d near a place, %d on a river)'%(pr['c'].get('shroom',0),pr['c'].get('pebbles',0),pr['c'].get('boulder',0),pr['c'].get('log',0),pr['c'].get('menhir',0),pr['rings'],pr['near'],pr['wet']),all(pr['c'].get(k,0)>20 for k in['shroom','pebbles','boulder','log'])and pr['rings']>=3 and pr['c'].get('menhir',0)>=18 and pr['near']==0 and pr['wet']==0)
      rg=E("()=>slice.RINGS[0]")
      E("([x,y])=>{const c=document.getElementById('c'),m=slice.cam;m.s=40*devicePixelRatio;m.x=x-c.width/m.s/2;m.y=y*.66-c.height/m.s/2}",[rg['x'],rg['y']]);pg.wait_for_timeout(400);sh('ring')
      # fog is off by default (owner request); the menu button turns it on and remembers; ?fog=0 / ?fog=1 override
      def fresh(q=''):
        q2=ctx.new_page();q2.goto('http://localhost:8798/game/index.html'+q);q2.wait_for_function('()=>window.slice');q2.wait_for_timeout(600);return q2
      q2=fresh();check(label+': fog of war is off by default',q2.evaluate("()=>slice.fogOn")is False)
      q2.evaluate("()=>{window.__noSave=true}");q2.click('#gbtn');q2.click('text=Fog of war')
      check(label+': the menu button turns the mist on and saves the choice',q2.evaluate("()=>slice.fogOn")is True and q2.evaluate("()=>localStorage.getItem('ascension-fog')")=='1');q2.close()
      q3=fresh();check(label+': the choice is remembered on the next visit',q3.evaluate("()=>slice.fogOn")is True);q3.close()
      q4=fresh('?fog=0');check(label+': ?fog=0 overrides the saved choice',q4.evaluate("()=>slice.fogOn")is False);q4.evaluate("()=>localStorage.removeItem('ascension-fog')");q4.close()
      check(label+': no console errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
