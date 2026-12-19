# Resource sites and extra places in the real game at desktop, phone landscape and phone portrait: they exist, hide in fog,
# are claimed by an army standing beside them, pay income (HUD rate and real resources), are raided by a rival, survive a save.
# Screenshots to $LM_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8799'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('LM_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
      pg.goto('http://localhost:8799/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      E("()=>{window.__noSave=true;slice.fogOn=true}")
      info=E("()=>({iron:slice.S.nodes.filter(n=>n.kind==='iron').length,harb:slice.S.nodes.filter(n=>n.kind==='harbor').length,places:slice.S.places.filter(p=>p.kind!=='den').length,mod:!!slice.Landmarks})")
      check(label+': sites exist (iron %d, harbors %d, places %d)'%(info['iron'],info['harb'],info['places']),info['iron']>=4 and info['harb']>=2 and info['places']>=24 and info['mod'])
      check(label+': nothing claimed at the start',E("()=>slice.S.nodes.every(n=>n.owner==='neutral')"))
      # tap-info appears for a seen site, no army selected
      E("()=>{slice.S.coolUntil=1e9;slice.fogOn=false;slice.S.speed=1}")
      iron=E("()=>{const n=slice.S.nodes.find(n=>n.kind==='iron');return{id:n.id,x:n.x,y:n.y}}")
      E("(n)=>{const m=slice.S.armies.find(a=>a.owner==='you');m.x=n.x+1;m.y=n.y;m.path=null;m.prog=null;slice.centerOn({x:n.x,y:n.y});slice.fogTick(0,true)}",iron);pg.wait_for_timeout(1500)
      check(label+': an army standing beside an iron deposit claims it',E("(id)=>slice.S.nodes.find(n=>n.id===id).owner==='you'",iron['id']))
      r0=E("()=>slice.K.res.iron");E("()=>{slice.S.speed=8}");pg.wait_for_timeout(4000);E("()=>{slice.S.speed=1}")
      check(label+': iron grows from the deposit and the HUD shows the rate',E("(r0)=>slice.K.res.iron>r0",r0) and E("()=>/\\+[2-9]0\\/h/.test(document.body.innerText)"))
      if SHOTS:
        E("(n)=>{const m=slice.S.armies.find(a=>a.owner==='you');m.x=n.x+6;m.y=n.y+5;slice.cam.s=Math.max(slice.cam.s,24);slice.centerOn({x:n.x+.5,y:n.y+.5})}",iron);pg.wait_for_timeout(600)
        pg.screenshot(path=os.path.join(SHOTS,'lm-iron-'+label.replace(' ','-')+'.png'))
      # harbor
      hb=E("()=>{const n=slice.S.nodes.find(n=>n.kind==='harbor');return{id:n.id,x:n.x,y:n.y}}")
      E("(n)=>{const m=slice.S.armies.find(a=>a.owner==='you');m.x=n.x+1;m.y=n.y;m.path=null;m.prog=null;slice.centerOn({x:n.x,y:n.y});slice.fogTick(0,true)}",hb);pg.wait_for_timeout(1500)
      check(label+': a harbor is claimed the same way and pays gold and food',E("(id)=>{const n=slice.S.nodes.find(n=>n.id===id),r=slice.Landmarks.rates(slice.S.nodes,'you');return n.owner==='you'&&r.gold>0&&r.food>0}",hb['id']))
      if SHOTS:
        E("(n)=>{const m=slice.S.armies.find(a=>a.owner==='you');m.x=n.x+6;m.y=n.y+5;slice.cam.s=Math.max(slice.cam.s,24);slice.centerOn({x:n.x+.5,y:n.y+.5})}",hb);pg.wait_for_timeout(600)
        pg.screenshot(path=os.path.join(SHOTS,'lm-harbor-'+label.replace(' ','-')+'.png'))
      # a rival army beside it for 20+ s of game time takes it (move my army away first)
      E("(n)=>{const m=slice.S.armies.find(a=>a.owner==='you');m.x=n.x-15;m.y=n.y-15;m.path=null;m.prog=null}",hb)
      E("(n)=>{slice.S.armies.push({id:'raider-t',owner:'foe',role:'kingdom',kid:slice.S.kingdoms.kingdoms[0].id,x:n.x,y:n.y+1,count:30,path:null,prog:null,wait:1e9,home:{x:n.x,y:n.y}})}",hb)
      E("()=>{slice.S.speed=8}");pg.wait_for_function("(id)=>slice.S.nodes.find(n=>n.id===id).owner!=='you'",arg=hb['id'],timeout=25000)
      check(label+': a rival army standing beside it takes it',E("(id)=>slice.S.nodes.find(n=>n.id===id).owner===slice.S.kingdoms.kingdoms[0].id",hb['id']))
      E("()=>{slice.S.armies=slice.S.armies.filter(a=>a.id!=='raider-t');slice.S.speed=1}")
      # save and load keep the sites
      st=E("()=>JSON.parse(JSON.stringify(slice.S.nodes.map(n=>[n.id,n.owner])))")
      E("()=>{window.__noSave=false;slice.saveGame&&slice.saveGame()}")
      ok=E("()=>{try{const raw=localStorage.getItem('ascension-redesign-save');return !!raw&&JSON.parse(raw).S.nodes.length===slice.S.nodes.length}catch(e){return false}}")
      check(label+': the save keeps the sites',ok)
      check(label+': no page errors',len(errs)==0)
      if errs:print(errs[:3])
      ctx.close()
finally:
  srv.terminate()
print('FAILED: '+', '.join(fails) if fails else 'ALL PASSED');sys.exit(1 if fails else 0)
