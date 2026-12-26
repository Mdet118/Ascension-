# Minimap at desktop, phone landscape and phone portrait: shown on the map, hidden in a town, fog respected, real tap/drag jumps the view,
# the switch in the settings (off unless you want it), territory/places painted, does not cover the info bar or the top bar. Screenshots to $MM_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8798'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('MM_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1,has_touch=(vw<900));ctx.add_init_script("try{localStorage.getItem('ascension-corner-map')===null&&localStorage.setItem('ascension-corner-map','1')}catch(e){}");pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8798/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1500)
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=true}");pg.wait_for_timeout(600)
      box=E("()=>{const r=slice.miniBox.getBoundingClientRect(),t=document.getElementById('top').getBoundingClientRect(),i=document.getElementById('info').getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,vis:getComputedStyle(slice.miniBox).display!=='none',topB:t.bottom,infoT:i.top,vw:innerWidth}}")
      check(label+': minimap visible on the map (%dx%d)'%(box['w'],box['h']),box['vis'] and box['w']>=90)
      check(label+': it sits under the top bar, inside the screen, above the info bar',box['y']>=box['topB'] and box['x']+box['w']<=box['vw'] and box['y']+box['h']<=box['infoT']+1)
      px=E("()=>{const c=slice.miniCv.getContext('2d'),W=c.canvas.width,d=c.getImageData(0,0,W,W).data;let dark=0,col=new Set();for(let i=0;i<d.length;i+=16){if(d[i]+d[i+1]+d[i+2]<90)dark++;col.add((d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4))}return{dark:dark/(d.length/16),colours:col.size}}")
      check(label+': at the start most of it is fogged (dark %.0f%%) but some is lit'%(px['dark']*100),0.35<px['dark']<0.98 and px['colours']>12)
      # reveal everything: it brightens and shows many colours
      E("()=>{slice.Fog.revealAll(slice.FG)}");pg.wait_for_timeout(700)
      px2=E("()=>{const c=slice.miniCv.getContext('2d'),W=c.canvas.width,d=c.getImageData(0,0,W,W).data;let dark=0,col=new Set();for(let i=0;i<d.length;i+=16){if(d[i]+d[i+1]+d[i+2]<90)dark++;col.add((d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4))}return{dark:dark/(d.length/16),colours:col.size}}")
      check(label+': revealing the map lights it up (dark %.0f%%, %d colours)'%(px2['dark']*100,px2['colours']),px2['dark']<px['dark']-.2 and px2['colours']>40)
      E("()=>{slice.Fog.state&&0}")
      tt=E("()=>{const c=slice.S.places[0],N=slice.w.N,m=slice.miniBase.getContext('2d'),px=(x,y)=>Array.from(m.getImageData(Math.round(x),Math.round(y),1,1).data);const near=px(c.x+3,c.y),far=px(Math.min(N-2,c.x+80),Math.min(N-2,c.y+80));return{near,far,cx:c.x,cy:c.y,N}}")
      check(label+': the territory tint is on the right cells (blue near your castle: %s)'%tt['near'][:3],tt['near'][2]>tt['near'][0]+15)
      check(label+': the minimap is one pixel per cell of the %d map'%tt['N'],E("()=>slice.miniBase.width===slice.w.N"))
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'mm-revealed-'+label.replace(' ','-')+'.png'))
      # real tap in the NE corner of the minimap centres the view there
      cx=E("()=>{const r=slice.miniBox.getBoundingClientRect();return[r.x,r.y,r.width,r.height]}")
      c0=E("()=>({x:slice.cam.x,y:slice.cam.y})")
      pg.mouse.click(cx[0]+cx[2]*.9,cx[1]+cx[3]*.1);pg.wait_for_timeout(300)
      c1=E("()=>({x:slice.cam.x,y:slice.cam.y,s:slice.cam.s})")
      check(label+': tapping the minimap corner moves the view east and north',c1['x']>c0['x'] and c1['y']<c0['y'])
      pg.mouse.click(cx[0]+cx[2]*.1,cx[1]+cx[3]*.9);pg.wait_for_timeout(300)
      c2=E("()=>({x:slice.cam.x,y:slice.cam.y})")
      check(label+': tapping the other corner moves it west and south',c2['x']<c1['x'] and c2['y']>c1['y'])
      # drag across the minimap
      pg.mouse.move(cx[0]+cx[2]*.2,cx[1]+cx[3]*.5);pg.mouse.down();pg.mouse.move(cx[0]+cx[2]*.7,cx[1]+cx[3]*.5,steps=6);pg.mouse.up();pg.wait_for_timeout(200)
      c3=E("()=>({x:slice.cam.x})")
      check(label+': dragging along the minimap pans the view',c3['x']>c2['x']+20)
      check(label+': the tap did not order an army (nothing selected, map not changed by it)',E("()=>!slice.S.sel"))
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'mm-moved-'+label.replace(' ','-')+'.png'))
      # off and on again, in the settings
      E("()=>slice.gameMenu()");pg.click('[data-life=minimap]');pg.wait_for_timeout(300)
      check(label+': the switch in the settings takes it away',E("()=>getComputedStyle(slice.miniBox).display==='none'&&localStorage.getItem('ascension-corner-map')==='0'"))
      pg.click('[data-life=minimap]');pg.wait_for_timeout(300)
      check(label+': the switch brings the minimap back',E("()=>getComputedStyle(slice.miniBox).display!=='none'"));E("()=>{slice.panel.style.display='none'}")
      # hidden inside a town
      E("()=>{slice.S.coolUntil=1e9}")
      E("()=>{const c=slice.S.places[0];slice.enterPlace?slice.enterPlace(c):0}")
      inside=E("()=>!!slice.inside||!!document.querySelector('#cityMapBtn')")
      pg.wait_for_timeout(400)
      hid=E("()=>getComputedStyle(slice.miniBox).display==='none'")
      check(label+': hidden while in a town (entered=%s)'%inside,hid or not inside)
      check(label+': no page errors',len(errs)==0)
      if errs:print(errs[:3])
      ctx.close()
finally:
  srv.terminate()
print('FAILED: '+', '.join(fails) if fails else 'ALL PASSED');sys.exit(1 if fails else 0)
