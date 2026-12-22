# The city view in a real browser at three screen sizes: no grid (buildings set off their cells, winding roads, yards and fields),
# opens zoomed on the town and covers the screen, drag pans, wheel and two-finger pinch zoom, the city map jumps the view,
# taps still pick the right building after panning and zooming, townsfolk and animals are about, and panning does not repaint the town.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/cityview');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8800'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
def cam(pg):return pg.evaluate("()=>{const c=slice.insideCam;return [c.z,c.cx,c.cy]}")
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8800/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(600)
      # arriving: the view glides down from the sky through clouds onto the town; a tap skips it
      pg.evaluate("()=>slice.enterPlace(slice.S.places[0])");pg.wait_for_timeout(150)
      st=pg.evaluate("()=>{const it=slice.intro;return it?{z:slice.insideCam.z,tz:it.target.z,rot:it.rot}:null}")
      check(label+': entering a town starts the fly-in from high above (%s)'%st,st is not None and st['z']<st['tz']*.75 and abs(st['rot'])>0)
      bright=pg.evaluate("()=>{const cv=document.querySelector('canvas'),g=cv.getContext('2d'),d=g.getImageData(cv.width/2-20,cv.height/2-20,40,40).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s/(d.length/4)/3}")
      check(label+': it starts in the clouds (centre brightness %.0f)'%bright,bright>170)
      pg.wait_for_timeout(int(pg.evaluate("()=>slice.INTRO")*1000)+300)
      check(label+': the fly-in lands exactly on the town view',pg.evaluate("()=>{const a=slice.insideCam,b=slice.fitTown();return !slice.intro&&Math.abs(a.z-b.z)<1e-6&&Math.abs(a.cx-b.cx)<1e-6&&Math.abs(a.cy-b.cy)<1e-6}"))
      pg.evaluate("()=>{slice.leavePlace();slice.enterPlace(slice.S.places[0])}");pg.wait_for_timeout(150);pg.mouse.click(vw/2,vh*.6);pg.wait_for_timeout(100)
      check(label+': a tap during the fly-in skips it (and selects nothing)',pg.evaluate("()=>!slice.intro")and not pg.is_visible('#tilepanel'))
      if label=='desktop':
        pg.emulate_media(reduced_motion='reduce');pg.evaluate("()=>{slice.leavePlace();slice.enterPlace(slice.S.places[0])}");pg.wait_for_timeout(100)
        check('with reduced motion asked for, there is no fly-in',pg.evaluate("()=>!slice.intro"));pg.emulate_media(reduced_motion='no-preference')
      pg.evaluate("()=>{slice.leavePlace();(slice.enterPlace(slice.S.places[0]),slice.skipIntro())}");pg.wait_for_timeout(500)
      # no grid: buildings sit off their cells by varied amounts and are not all one size; roads wind; open ground gets yards/fields/props
      st=pg.evaluate("""()=>{const s=slice,pl=s.S.places[0],c=s.cityOf(pl),pv=s.peaceView(pl),up=s.upright();let off=0,n=0,sizes=new Set();
        for(const[i,v]of pv.vis){if(c.tiles[i].building!=='House')continue;const q=s.City.tileCenter(c,i,{upright:up}),d=Math.hypot(v.x+v.w/2-q.x,v.y+v.h/2-q.y);n++;if(d>.08)off++;sizes.add(v.w.toFixed(2))}
        return {n,off,sizes:sizes.size,roads:pv.roads.length,bends:pv.roads.filter(r=>r.pts.length>2).length,decor:pv.blocks.filter(b=>['yard','field','props'].includes(b.t)).length,walkers:pv.walkers.length,animals:pv.animals.length}}""")
      check(label+': houses are set off their cells and differ in size (%s)'%st,st['n']>=4 and st['off']>=st['n']*.6 and st['sizes']>=3)
      check(label+': roads wind from the gates to the buildings, with yards, fields and props on open ground',st['roads']>=8 and st['bends']>=3 and st['decor']>=4)
      check(label+': townsfolk walk the roads and animals graze outside',st['walkers']>=4 and st['animals']==5)
      # opens on the town and the land covers the screen
      ok=pg.evaluate("""()=>{const B=slice.insideBox(),k=devicePixelRatio;return B.ox<=1&&B.oy<=B.A.top+1&&B.ox+B.VS.w*B.u>=B.A.w-1&&B.oy+B.VS.h*B.u>=B.A.top+B.A.h-1}""")
      check(label+': the land covers the whole screen (no dark border)',ok)
      pg.wait_for_timeout(300);pg.screenshot(path=OUT+'/open_%s.png'%tag)
      # drag pans (a real mouse drag), and the drag is not taken as a tap
      c0=cam(pg);b0=pg.evaluate("()=>slice.inside.bakes");pg.mouse.move(vw*.5,vh*.6);pg.mouse.down();
      for i in range(1,11):pg.mouse.move(vw*.5-i*12,vh*.6-i*8)
      pg.mouse.up();pg.wait_for_timeout(200);c1=cam(pg)
      check(label+': dragging pans the view (%s -> %s)'%([round(x,2) for x in c0],[round(x,2) for x in c1]),abs(c1[1]-c0[1])+abs(c1[2]-c0[2])>.3)
      check(label+': a drag does not select anything',not pg.is_visible('#tilepanel'))
      check(label+': panning does not repaint the town',pg.evaluate("()=>slice.inside.bakes")-b0<=0)
      # wheel zoom in, then a two-finger pinch out (pointer events with two ids)
      z0=cam(pg)[0];pg.mouse.move(vw/2,vh*.55);pg.mouse.wheel(0,-300);pg.wait_for_timeout(150);z1=cam(pg)[0]
      check(label+': the wheel zooms in (%.2f -> %.2f)'%(z0,z1),z1>z0)
      pg.evaluate("""()=>{const cv=document.querySelector('canvas'),ev=(t,id,x,y)=>slice.insidePointer(t,{pointerId:id,clientX:x,clientY:y,target:cv});
        const cx=innerWidth/2,cy=innerHeight*.55;ev('down',1,cx-80,cy);ev('down',2,cx+80,cy);for(let i=1;i<=6;i++){ev('move',1,cx-80+i*10,cy);ev('move',2,cx+80-i*10,cy)}ev('up',1,cx-20,cy);ev('up',2,cx+20,cy)}""")
      z2=cam(pg)[0];check(label+': a two-finger pinch zooms out (%.2f -> %.2f)'%(z1,z2),z2<z1)
      check(label+': zoom never shows past the edge of the land',pg.evaluate("()=>{const B=slice.insideBox();return B.ox<=1&&B.ox+B.VS.w*B.u>=B.A.w-1}"))
      # the small city map (on a phone it shows once you have zoomed in): tapping it moves the view there
      pg.evaluate("()=>{slice.insideCam.z=slice.fitTown().z*1.6;slice.clampCam(slice.insideCam)}");pg.wait_for_timeout(150)
      M=pg.evaluate("()=>{const m=slice.miniRect(),k=devicePixelRatio;return {x:m.x/k,y:m.y/k,w:m.w/k,h:m.h/k}}")
      want=pg.evaluate("(M)=>{const s=slice,VS=s.peaceView(s.S.places[0]).VS,c=Object.assign({},s.insideCam,{cx:.2*VS.w,cy:.85*VS.h});s.clampCam(c);return [c.cx,c.cy]}",M)
      pg.mouse.click(M['x']+M['w']*.2,M['y']+M['h']*.85);pg.wait_for_timeout(200);c3=cam(pg)
      check(label+': tapping the city map centres the view there (%s, expected %s)'%([round(x,2) for x in c3[1:]],[round(x,2) for x in want]),abs(c3[1]-want[0])<.3 and abs(c3[2]-want[1])<.3 and not pg.is_visible('#tilepanel'))
      # after all that, a tap on a building's picture still opens that building
      for name in['Hall','Barracks','Warehouse']:
        pos=pg.evaluate("(n)=>{const c=slice.cityOf(slice.S.places[0]),i=c.tiles.findIndex(t=>t.building===n),p=slice.tileScreen(i);return {x:p[0],y:p[1]}}",name)
        pg.mouse.click(pos['x'],pos['y']);pg.wait_for_timeout(250)
        check(label+': tapping the %s after panning and zooming opens it'%name,pg.is_visible('#tilepanel') and name+' · tier' in pg.inner_text('#tilepanel')[:60])
        pg.get_by_role('button',name='✕').first.click();pg.wait_for_timeout(100)
      # the selected building gets a glow, no square; the Show-town button brings the whole town back
      pg.evaluate("()=>{const c=slice.cityOf(slice.S.places[0]);slice.showTile(c.tiles.findIndex(t=>t.building==='House'))}");pg.wait_for_timeout(300);pg.screenshot(path=OUT+'/selected_%s.png'%tag)
      pg.get_by_role('button',name='Show the whole town').click();pg.wait_for_timeout(200)
      check(label+': the ⤢ button frames the town again',pg.evaluate("()=>{const a=slice.insideCam,b=slice.fitTown();return Math.abs(a.z-b.z)<1e-6&&Math.abs(a.cx-b.cx)<1e-6}"))
      check(label+': no page errors',not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
