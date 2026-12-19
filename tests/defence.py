# Playable defence against rival armies (stage 7c-2b) at desktop, phone landscape and phone portrait: the offer with two choices,
# entering puts your squads inside the walls (archers on the wall, nobody stuck in a building) and the enemy outside the gate,
# a strong defence holds (rival army destroyed, losses shared), a weak one loses the village to the rival, a lost castle falls to the rival and can be retaken,
# the 12 s timeout plays it out, a hidden page settles it at once, a reload releases a held army. Screenshots to $DEF_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8806'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('DEF_SHOTS')
SETUP="""(o)=>{const s=slice;window.__noSave=true;s.S.coolUntil=1e9;let v=s.S.places.find(p=>p.id===window.__v);if(!v){v=s.S.places.find(p=>p.kind==='village'&&!p.kingdom);window.__v=v.id}
  v.owner='you';v.kingdom=undefined;v.garrison=o.g;v.troops=null;s.S.armies=s.S.armies.filter(a=>a.role!=='kingdom'&&a.id!=='helper');
  if(o.helper)s.S.armies.push({id:'helper',owner:'you',x:v.x+1,y:v.y+1,count:o.helper,troops:{infantry:Math.round(o.helper*.5),archers:Math.round(o.helper*.3),cavalry:o.helper-Math.round(o.helper*.5)-Math.round(o.helper*.3)},path:null,prog:null});
  const k=s.S.kingdoms.kingdoms[0],arm={id:'raid',owner:'foe',role:'kingdom',kid:k.id,x:v.x-2,y:v.y,count:o.n,troops:s.Kingdoms.troopsFor(o.n,k.style),path:null,prog:null};s.S.armies.push(arm);
  const r=s.kingEnv().attackYou(arm,v);if(r===null)arm.held=v.id;return {r,offer:!!s.offer}}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8806/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      r=E(SETUP,{'g':40,'n':90})
      check(label+': a rival at your village opens a defence offer (no instant result)',r['r'] is None and r['offer'])
      btn=E("()=>[...document.querySelectorAll('#contact button')].filter(b=>getComputedStyle(b).display!=='none').map(b=>b.textContent)")
      check(label+': the offer has exactly two choices ('+', '.join(btn)+')',btn==['Defend it','Let them fight'])
      check(label+': the offer names the kingdom and the defenders','attacks' in E("()=>document.getElementById('cmsg').textContent") and 'defenders' in E("()=>document.getElementById('cmsg').textContent"))
      box=E("()=>{const r=document.getElementById('contact').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}")
      check(label+': the offer fits on screen',box[0]>=0 and box[1]>=0 and box[2]<=vw and box[3]<=vh)
      pg.click('#contact button[data-c=enter]');pg.wait_for_timeout(500)
      st=E("()=>{const b=slice.battle;return b&&{def:b.defender,view:b.view,you:b.squads.filter(q=>q.side==='you').map(q=>({x:q.x,y:q.y,wall:!!q.onWall,stuck:slice.Squads.blocked(b,q.x,q.y)&&!q.onWall,type:q.type})),foe:b.squads.filter(q=>q.side==='foe').map(q=>q.x),gate:b.blocks.filter(r=>r.t==='gate'&&r.max>0).map(r=>r.x)}}")
      check(label+': entering starts a siege where you defend',st and st['def']=='you' and st['view'])
      check(label+': your archers start on the wall',any(q['wall'] for q in st['you'] if q['type']=='archers'))
      check(label+': none of your squads starts inside a building',not any(q['stuck'] for q in st['you']))
      gx=min(st['gate']) if st['gate'] else 15
      check(label+': your squads start inside the walls, the enemy outside the gate',all(q['x']>gx for q in st['you']) and all(x<gx for x in st['foe']))
      hud=E("()=>document.getElementById('info').textContent");check(label+': the info line explains the defence','Defend' in hud)
      if SHOTS:
        os.makedirs(SHOTS,exist_ok=True);pg.wait_for_timeout(300);pg.screenshot(path=os.path.join(SHOTS,'defence-'+label.replace(' ','-')+'.png'))
      E("()=>{const b=slice.battle;b.setup=0;for(let i=0;i<6000&&!b.over;i++)slice.Squads.step(b,.1)}");pg.wait_for_function("()=>!slice.battle",timeout=8000)
      o=E("()=>{const v=slice.S.places.find(p=>p.id===window.__v);return {owner:v.owner,k:v.kingdom,raid:slice.S.armies.filter(a=>a.id==='raid').map(a=>({n:a.count,held:a.held,t:a.target}))}}")
      check(label+': a weak defence loses the village to the rival',o['owner'].startswith('k') and o['k']==o['owner'])
      check(label+': the lost village leaves your economy',E("()=>{const v=slice.S.places.find(p=>p.id===window.__v);return !slice.K.cities.includes(slice.S.cities[v.id])}"))
      check(label+': the winning rival is released and heads home',len(o['raid'])==1 and not o['raid'][0]['held'] and o['raid'][0]['t']=='home')
      # strong defence with a helper army, auto-played
      r=E(SETUP,{'g':60,'n':80,'helper':180});E("()=>window.__h0=slice.S.armies.find(a=>a.id==='helper').count")
      pg.click('#contact button[data-c=auto]');pg.wait_for_timeout(500)
      o=E("()=>{const v=slice.S.places.find(p=>p.id===window.__v),h=slice.S.armies.find(a=>a.id==='helper');return {owner:v.owner,g:v.garrison,raid:slice.S.armies.some(a=>a.id==='raid'),h:h?h.count:0,battle:!!slice.battle}}")
      check(label+': "let them fight" plays it out at once',not o['battle'])
      check(label+': a strong defence holds and destroys the raiders',o['owner']=='you' and not o['raid'])
      check(label+': the army standing there shares the losses ('+str(E("()=>window.__h0"))+' -> '+str(o['h'])+')',0<o['h']<=E("()=>window.__h0"))
      check(label+': the result is told',any('held' in t['text'] for t in E("()=>slice.toastLog")))
      # castle: lost defence -> the castle falls; then retake it
      E("""()=>{const s=slice,c=s.S.places[0];s.S.armies=s.S.armies.filter(a=>a.role!=='kingdom');c.garrison=10;s.K.reserve={infantry:5,archers:5,cavalry:0};window.__mine=s.S.armies.filter(a=>a.owner==='you'&&Math.hypot(a.x-c.x,a.y-c.y)<=4).map(a=>a.id);s.S.armies=s.S.armies.filter(a=>a.owner!=='you'||Math.hypot(a.x-c.x,a.y-c.y)>4);
        const k=s.S.kingdoms.kingdoms[0],arm={id:'raid2',owner:'foe',role:'kingdom',kid:k.id,x:c.x-2,y:c.y,count:300,troops:s.Kingdoms.troopsFor(300,k.style),path:null,prog:null};s.S.armies.push(arm);s.kingEnv().attackYou(arm,c);arm.held=c.id}""")
      pg.click('#contact button[data-c=auto]');pg.wait_for_timeout(400)
      o=E("()=>{const s=slice,c=s.S.places[0];return {owner:c.owner,name:c.name,inEcon:s.K.cities.includes(s.S.cities[c.id]),reserve:s.K.reserve.infantry+s.K.reserve.archers,info:document.getElementById('info').textContent}}")
      check(label+': losing the castle battle loses the castle ('+o['owner']+')',o['owner'].startswith('k') and o['name']=='Fallen castle')
      check(label+': the fallen castle leaves your economy and its keep soldiers are lost',not o['inEcon'] and o['reserve']==0)
      check(label+': the player is told and pointed at retaking it','castle has fallen' in o['info'])
      E("""()=>{const s=slice,c=s.S.places[0];s.S.armies=s.S.armies.filter(a=>a.role!=='kingdom');c.garrison=5;const m={id:'retake',owner:'you',x:c.x-2,y:c.y,count:150,troops:{infantry:80,archers:40,cavalry:30},path:null,prog:null};s.S.armies.push(m);s.S.coolUntil=0;s.S.time=Math.max(s.S.time,5)}""")
      pg.wait_for_function("()=>!!slice.offer",timeout=8000);E("()=>slice.endOffer(false)");pg.wait_for_timeout(400)
      o=E("()=>{const s=slice,c=s.S.places[0];return {owner:c.owner,name:c.name,inEcon:s.K.cities.includes(s.S.cities[c.id])}}")
      check(label+': an army can retake the castle, and it works for you again',o['owner']=='you' and o['name']=='Your castle' and o['inEcon'])
      E("()=>{slice.S.armies=slice.S.armies.filter(a=>a.id!=='retake');slice.S.coolUntil=1e9}")
      # timeout: nobody answers -> it plays out
      r=E(SETUP,{'g':40,'n':70});pg.wait_for_function("()=>!slice.offer&&!slice.battle",timeout=20000)
      check(label+': unanswered, the defence plays out after the timer',E("()=>!slice.S.armies.some(a=>a.id==='raid'&&a.held)"))
      # hidden page / another fight open: settled at once
      E("()=>{window.__autoRaids=true}");r=E(SETUP,{'g':40,'n':70});E("()=>{window.__autoRaids=false}")
      check(label+': with nobody at the screen a raid is settled at once',r['r'] is not None and not r['offer'])
      # a reload while an army is held releases it to come again
      r=E(SETUP,{'g':40,'n':70});E("()=>{slice.offer=null;document.getElementById('contact').style.display='none';window.__noSave=false;localStorage.setItem(slice.SAVE_KEY,JSON.stringify(slice.saveData()))}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
      o=E("()=>({a:slice.S.armies.filter(a=>a.id==='raid').map(a=>({held:a.held,t:a.target})),offer:!!slice.offer})");print(o)
      check(label+': after a reload the held rival army is back and attacks again (a new defence offer)',len(o['a'])==1 and (o['offer'] or (not o['a'][0]['held'] and o['a'][0]['t'])))
      check(label+': no page errors',len(errs)==0)
      if errs:print(errs)
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails) if fails else print('all pass')
sys.exit(1 if fails else 0)
