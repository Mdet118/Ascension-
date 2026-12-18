# Big open field battles in a real browser at desktop, phone landscape and phone portrait:
# a 96 x 56 field over a real stretch of map, a battle camera (drag to look, pinch/wheel zoom, whole-field button), edge arrows, orders still work.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('SHOTS','/tmp')
srv=subprocess.Popen([sys.executable,'-m','http.server','8792'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
START="()=>{const s=slice,[m,f]=s.S.armies;f.x=m.x+1.5;f.y=m.y;const t0=performance.now();s.offerBattle(m,f);s.endOffer(true);return performance.now()-t0}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_')
      pg=b.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2,has_touch=(label!='desktop'));errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8792/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
      ms=pg.evaluate(START);pg.wait_for_timeout(500)
      st=pg.evaluate("()=>{const b=slice.battle;return{w:b.size.w,h:b.size.h,bg:b.bg.width,z:b.cam.z,you:b.squads.filter(q=>q.side==='you').map(q=>q.x),foe:b.squads.filter(q=>q.side==='foe').map(q=>q.x),decor:b.decor.length}}")
      check(label+': a field battle is fought on the big 96 x 56 field (%s)'%{k:st[k] for k in ['w','h','bg','decor']},st['w']==96 and st['h']==56 and st['bg']==96*14)
      check(label+': the armies deploy in the middle with room all around',all(30<x<40 for x in st['you']) and all(58<x<66 for x in st['foe']))
      check(label+': the field is built fast enough (%d ms)'%ms,ms<2500)
      check(label+': the camera starts close enough to read the squads but shows both armies (zoom %.2f)'%st['z'],1.5<st['z']<=2.9)
      hs=pg.evaluate("()=>{const b=slice.battle;let lo=1e9,hi=-1e9;for(let y=0;y<56;y+=4)for(let x=0;x<96;x+=4){const h=b.hfn(x,y);lo=Math.min(lo,h);hi=Math.max(hi,h)}return hi-lo}")
      check(label+': the ground follows the real map over the whole field (relief %.2f)'%hs,hs>0)
      pg.screenshot(path=OUT+'/field_start_%s.png'%tag)
      # the whole-field button
      check(label+': the whole-field button shows',pg.is_visible('#bfit') and 'Whole field' in pg.inner_text('#bfit'))
      pg.click('#bfit');pg.wait_for_timeout(250)
      check(label+': whole field zooms all the way out',abs(pg.evaluate("()=>slice.battle.cam.z")-1)<.01 and 'Close up' in pg.inner_text('#bfit'))
      pg.screenshot(path=OUT+'/field_whole_%s.png'%tag)
      pg.click('#bfit');pg.wait_for_timeout(250)
      # drag empty ground: the view moves, no order is given
      pg.evaluate("()=>{slice.battle.sel=slice.battle.squads.find(q=>q.side==='you').id}")
      ground=pg.evaluate("()=>{const b=slice.battle,f=slice.battleBox(b),k=devicePixelRatio;const x=48,y=6;return{x:(f.ox+x*f.sx)/k,y:(f.oy+y*f.sy)/k}}")
      c0=pg.evaluate("()=>[slice.battle.cam.x,slice.battle.cam.y]")
      cy=min(max(ground['y'],130),vh-200) if vh>500 else 110
      pg.mouse.move(vw*.5,cy);pg.mouse.down();
      for i in range(1,9):pg.mouse.move(vw*.5+i*25,cy+i*20)
      pg.mouse.up();pg.wait_for_timeout(200)
      c1=pg.evaluate("()=>[slice.battle.cam.x,slice.battle.cam.y]");path=pg.evaluate("()=>{const b=slice.battle;return b.squads.find(q=>q.id===b.sel).path}")
      check(label+': dragging empty ground looks around (cam %s -> %s, clamped to the field edges)'%([round(v,1) for v in c0],[round(v,1) for v in c1]),abs(c1[0]-c0[0])+abs(c1[1]-c0[1])>4 and c1[0]<=c0[0] and c1[1]<=c0[1])
      check(label+': the look-around drag does not order the squad',path is None)
      pg.screenshot(path=OUT+'/field_pan_%s.png'%tag)
      ed=pg.evaluate("()=>{const b=slice.battle,f=slice.battleBox(b),k=devicePixelRatio;return b.squads.filter(q=>{const x=(f.ox+q.x*f.sx)/k,y=(f.oy+q.y*f.sy)/k;return x<0||x>innerWidth||y<96||y>innerHeight-80}).length}")
      check(label+': after looking away some squads are off screen (edge arrows drawn for %d)'%ed,ed>=1 or label=='desktop')
      pg.evaluate("()=>slice.fitBattle(slice.battle,false)")
      # a tap that does not move gives the order (after the 12 s setup)
      pg.evaluate("()=>{slice.battle.setup=0}")
      tgt=pg.evaluate("()=>{const b=slice.battle,q=b.squads.find(z=>z.id===b.sel),f=slice.battleBox(b),k=devicePixelRatio;return{x:(f.ox+(q.x-3)*f.sx)/k,y:(f.oy+(q.y-5)*f.sy)/k,want:[q.x-3,q.y-5]}}")
      pg.mouse.click(tgt['x'],tgt['y']);pg.wait_for_timeout(150)
      pt=pg.evaluate("()=>{const b=slice.battle,q=b.squads.find(z=>z.id===b.sel);return q.path&&q.path[q.path.length-1]}")
      check(label+': a still tap on the ground orders the selected squad there',pt is not None and abs(pt['x']-tgt['want'][0])<1 and abs(pt['y']-tgt['want'][1])<1)
      if label=='desktop':
        z0=pg.evaluate("()=>slice.battle.cam.z");pg.mouse.move(vw/2,vh/2);pg.mouse.wheel(0,-300);pg.wait_for_timeout(200)
        check('the wheel zooms the battle view',pg.evaluate("()=>slice.battle.cam.z")>z0)
        for _ in range(30):pg.mouse.wheel(0,400)
        pg.wait_for_timeout(200);check('zoom out stops at the whole field',abs(pg.evaluate("()=>slice.battle.cam.z")-1)<.01)
      else:
        # two-finger pinch through CDP touch events
        cdp=pg.context.new_cdp_session(pg);z0=pg.evaluate("()=>slice.battle.cam.z");cx,cyy=vw/2,vh/2
        def touch(t,pts):cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
        touch('touchStart',[(cx-40,cyy),(cx+40,cyy)])
        for d in range(40,121,10):touch('touchMove',[(cx-d,cyy),(cx+d,cyy)])
        touch('touchEnd',[]);pg.wait_for_timeout(200)
        z1=pg.evaluate("()=>slice.battle.cam.z");check(label+': pinch out zooms in (%.2f -> %.2f)'%(z0,z1),z1>z0*1.3)
        pg.screenshot(path=OUT+'/field_zoom_%s.png'%tag)
      # the battle still resolves on the bigger field
      r=pg.evaluate("()=>{const b=slice.battle;b.view=false;while(!b.over&&b.t<900)slice.Squads.step(b,.1);const t=b.t,w=b.over&&b.over.winner;slice.finishBattle();return{t,w}}")
      check(label+': the fight closes and ends on the big field (%s s, winner %s)'%(round(r['t']),r['w']),r['w'] is not None and r['t']<600)
      check(label+': the whole-field button hides after the battle',not pg.is_visible('#bfit'))
      check(label+': no page errors',not errs);pg.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(1 if fails else 0)
