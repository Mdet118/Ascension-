# World atlas (owner, 2026-12-19: keep the live game's zoom-out to the world view). Real wheel zoom-out at 3 sizes: the map turns
# into the political chart, the legend shows inside the screen and clear of the info bar, the minimap hides, your castle has a
# banner you can tap, Fit World shows the whole chart, Locate and zooming back in return to the map. Screenshots to $AT_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8786'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('AT_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8786/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true}")
      check(label+': starts on the painted map',E("()=>!slice.atlas"))
      pg.mouse.move(vw/2,vh/2)
      for i in range(14):pg.mouse.wheel(0,300);pg.wait_for_timeout(60)
      pg.wait_for_timeout(400)
      check(label+': zooming out past the map opens the world atlas',E("()=>!!slice.atlas"))
      for i in range(10):pg.mouse.wheel(0,300);pg.wait_for_timeout(40)
      pg.wait_for_timeout(300)
      ui=E("()=>{const r=document.getElementById('atlasUI').getBoundingClientRect(),i=document.getElementById('info').getBoundingClientRect();return{vis:getComputedStyle(document.getElementById('atlasUI')).display!=='none',in:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,clear:r.bottom<=i.top||r.top>=i.bottom,mini:getComputedStyle(slice.miniBox).display==='none'&&getComputedStyle(slice.miniBtn).display==='none'}}")
      check(label+': the legend shows, inside the screen and clear of the info bar',ui['vis'] and ui['in'] and ui['clear'])
      check(label+': the minimap and its button hide in the atlas',ui['mini'])
      E("()=>document.getElementById('atlasFit').click()");pg.wait_for_timeout(200)
      fit=E("()=>{const a=slice.atlas,c=document.getElementById('c'),t=slice.atlasToScreen(0,0),b2=slice.atlasToScreen(slice.w.N,slice.w.N),top=document.getElementById('top').getBoundingClientRect().bottom*devicePixelRatio,i=document.getElementById('info').getBoundingClientRect().top*devicePixelRatio,u=document.getElementById('atlasUI').getBoundingClientRect();return{l:t[0],t:t[1],r:b2[0],b:b2[1],W:c.width,top,ib:i,k:a.k,min:slice.atlasMinK(),ul:u.left*devicePixelRatio,ut:u.top*devicePixelRatio,ub:u.bottom*devicePixelRatio}}")
      check(label+': Fit World shows the whole chart below the top bar and above the info bar',fit['l']>=0 and fit['r']<=fit['W'] and fit['t']>=fit['top'] and fit['b']<=fit['ib'] and abs(fit['k']-fit['min'])<1e-6)
      check(label+': the fitted chart does not sit under the legend',fit['r']<=fit['ul']+1 or fit['b']<=fit['ut']+1 or fit['t']>=fit['ub']-1)
      px=E("()=>{const c=document.getElementById('c'),q=slice.atlasToScreen(slice.w.N/2,slice.w.N/2),d=c.getContext('2d').getImageData(Math.round(q[0]),Math.round(q[1]),1,1).data;return[d[0],d[1],d[2]]}")
      check(label+': the chart is painted (centre colour %s)'%px,sum(px)>60)
      if SHOTS:pg.screenshot(path=os.path.join(SHOTS,'at-%s.png'%label.replace(' ','-')))
      if SHOTS:E("()=>{Fog.revealAll(slice.FG);slice.S.kingdoms.kingdoms.forEach(k=>k.met=true)}");pg.wait_for_timeout(400);pg.screenshot(path=os.path.join(SHOTS,'at-all-%s.png'%label.replace(' ','-')))
      m=E("()=>{const c=slice.atlasMarks().find(m=>m.p===slice.S.places[0]),q=slice.atlasToScreen(c.p.x+.5,c.p.y+.5);return{label:c.label,x:q[0]/devicePixelRatio,y:q[1]/devicePixelRatio}}")
      check(label+': your castle has a realm banner (%s)'%m['label'],m['label']=='Your realm')
      pg.mouse.click(m['x'],m['y']);pg.wait_for_timeout(200)
      check(label+': tapping the banner selects it and says whose it is',E("()=>document.getElementById('atlasRealm').value===slice.S.places[0].id&&document.getElementById('info').textContent.includes('Your realm')"))
      E("()=>document.getElementById('atlasLocate').click()");pg.wait_for_timeout(300)
      loc=E("()=>{const c=slice.S.places[0],q=slice.toScreen(c.x+.5,c.y+.5),cv=document.getElementById('c');return{atlas:!!slice.atlas,dx:Math.abs(q[0]-cv.width/2)/cv.width,dy:Math.abs(q[1]-cv.height/2)/cv.height}}")
      check(label+': Locate returns to the map centred on it (off by %.0f%%, %.0f%%)'%(loc['dx']*100,loc['dy']*100),not loc['atlas'] and loc['dx']<.2 and loc['dy']<.25)
      for i in range(14):pg.mouse.wheel(0,300);pg.wait_for_timeout(50)
      for i in range(12):pg.mouse.wheel(0,-300);pg.wait_for_timeout(50)
      pg.wait_for_timeout(300)
      check(label+': zooming back in leaves the atlas for the map',E("()=>!slice.atlas"))
      check(label+': no console errors',not errs)
      if errs:print(errs[:3])
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
