# Diplomacy with the rival kingdoms at desktop, phone landscape and phone portrait: the Realms button and panel, unknown until met,
# envoy (gold for relations, peace and alliance), trade (food for gold, only from 20), declare war (two taps), allies pay gold and
# pass your armies without a contact prompt, attacking a rival hurts relations, relations are saved. Screenshots to $REALM_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8811'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('REALM_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8811/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js,a=None:pg.evaluate(js,a) if a is not None else pg.evaluate(js)
      E("()=>{window.__noSave=true;window.__autoRaids=true;slice.fogOn=true}")   # with the fog off every realm is known from the start (tests/home-start.py)
      bb=E("()=>{const r=document.getElementById('rbtn').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}")
      check(label+': the Realms button is on screen and big enough to tap',bb[0]>=0 and bb[2]<=vw and bb[3]-bb[1]>=38 and bb[2]-bb[0]>=40)
      pg.click('#rbtn');pg.wait_for_timeout(300)
      txt=E("()=>document.getElementById('panel')?document.getElementById('panel').textContent:''") or E("()=>[...document.querySelectorAll('div')].find(d=>d.querySelector&&d.querySelector('[data-realm]')).textContent")
      check(label+': the panel opens and lists kingdoms you have not met as unknown',txt.count('An unknown kingdom')==E("()=>slice.S.kingdoms.kingdoms.length"))
      E("()=>{slice.Fog.revealAll(slice.FG);slice.fogSnap=true;for(const k of slice.S.kingdoms.kingdoms)slice.metKingdom(k);slice.realmPanel()}")
      txt=E("()=>document.querySelector('[data-realm]').parentElement.parentElement.textContent")
      check(label+': met kingdoms show name, style, alignment and relations',E("()=>slice.S.kingdoms.kingdoms[0].name") in txt and 'Aggressive ruler' in txt and 'Relations 0' in txt)
      check(label+': meeting them is announced',sum('You have met' in t['text'] for t in E("()=>slice.toastLog"))>=3)
      check(label+': good and evil rivals are shown at war with each other','at war with' in txt)
      card=E("()=>document.querySelector('[data-realm]').parentElement.parentElement.textContent")
      check(label+': cards show strength, treasury, what an envoy buys and why trade is shut','soldiers in the field' in card and 'treasury' in card and 'would make them an ally' in card and 'Trade: Needs relations 20' in card)
      check(label+': the header counts allies and wars','ally' in card and 'at war' in card)
      ov=E("()=>{const pn=document.getElementById('tilepanel');return pn.scrollWidth<=pn.clientWidth+1}")
      check(label+': the panel does not scroll sideways',ov)
      # envoy until allied
      g0=E("()=>{slice.K.res.gold=1000;return slice.K.res.gold}")
      for i in range(6):
        E("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith('Envoy'));b.click()}");pg.wait_for_timeout(80)
      k=E("()=>({r:slice.S.kingdoms.kingdoms[0].relation,g:slice.K.res.gold,st:slice.Kingdoms.statusOf(slice.S.kingdoms.kingdoms[0])})")
      check(label+': six envoys (40 gold each) raise relations to 60 and make an ally',k['r']==60 and abs(k['g']-(1000-240))<2 and k['st']=='Ally')
      check(label+': the alliance is announced',any('is now your ally' in t['text'] for t in E("()=>slice.toastLog")))
      if SHOTS:
        os.makedirs(SHOTS,exist_ok=True);pg.screenshot(path=os.path.join(SHOTS,'realms-'+label.replace(' ','-')+'.png'))
      # trade
      dis=E("()=>{for(const k of slice.S.kingdoms.kingdoms)k.gold=500;slice.realmPanel();return [...document.querySelectorAll('button')].filter(b=>(b.textContent.startsWith('Trade')&&!b.textContent.startsWith('Trade pact'))).map(b=>b.disabled)}")
      check(label+': trade is open with the ally and closed with rivals below 20',dis[0]==False and all(dis[1:]))
      f0=E("()=>{slice.K.res.food=500;return slice.K.res.gold}")
      t=E("()=>{const k=slice.S.kingdoms.kingdoms[0];k.gold=500;const b=[...document.querySelectorAll('button')].find(b=>(b.textContent.startsWith('Trade')&&!b.textContent.startsWith('Trade pact'))&&!b.disabled);b.click();return {f:slice.K.res.food,g:slice.K.res.gold,kg:k.gold}}")
      check(label+': trade sells 60 food for 40 gold from their treasury',abs(t['f']-440)<2 and abs(t['g']-(f0+40))<2 and abs(t['kg']-460)<1)
      # ally income
      g1=E("()=>slice.K.res.gold");pg.wait_for_timeout(2000);E("()=>{slice.S.coolUntil=1e12;slice.S.speed=20}");pg.wait_for_timeout(2000);E("()=>{slice.S.speed=1}")
      check(label+': an ally pays gold over time',E("()=>slice.K.res.gold")>g1)
      # allied army passes without a contact prompt
      E("""()=>{const s=slice,m=s.S.armies.find(a=>a.owner==='you'),k=s.S.kingdoms.kingdoms[0];k.relation=80;if(s.contact)document.querySelector('#contact button[data-c=hold]').click();s.S.armies=s.S.armies.filter(a=>a.owner==='you');s.S.armies.push({id:'ally1',owner:'foe',role:'kingdom',kid:k.id,x:m.x+1.5,y:m.y,count:80,troops:s.Kingdoms.troopsFor(80,k.style),path:null,prog:null,held:'x'});s.S.coolUntil=0;s.S.time=Math.max(s.S.time,5)}""");pg.wait_for_timeout(800)
      check(label+': an allied army passes your army without a contact prompt',E("()=>!slice.contact&&!slice.offer"))
      # attacking a rival hurts relations
      E("()=>{const s=slice,k=s.S.kingdoms.kingdoms[1];window.__r1=k.relation;const m=s.S.armies.find(a=>a.owner==='you');s.S.armies.push({id:'riv1',owner:'foe',role:'kingdom',kid:k.id,x:m.x+3,y:m.y,count:60,troops:s.Kingdoms.troopsFor(60,k.style),path:null,prog:null,held:'x'});s.offerBattle(m,s.S.armies.find(a=>a.id==='riv1'))}")
      r=E("()=>slice.S.kingdoms.kingdoms[1].relation");check(label+': attacking a rival lowers relations by 30 ('+str(r)+')',r==E("()=>window.__r1")-30)
      E("()=>{slice.endOffer(false)}");pg.wait_for_timeout(300)
      # declare war needs two taps
      E("()=>slice.realmPanel()")
      E("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent==='Declare war');b.click()}")
      r1=E("()=>slice.Kingdoms.statusOf(slice.S.kingdoms.kingdoms[0])")
      E("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith('Tap again'));b.click()}")
      r2=E("()=>({st:slice.Kingdoms.statusOf(slice.S.kingdoms.kingdoms[0]),r:slice.S.kingdoms.kingdoms[0].relation})")
      check(label+': declaring war asks for a second tap, then sets war',r1=='Ally' and r2['st']=='War' and r2['r']==-50)
      # save keeps relations
      E("()=>{window.__noSave=false;slice.S.armies=slice.S.armies.filter(a=>a.role!=='kingdom');localStorage.setItem(slice.SAVE_KEY,JSON.stringify(slice.saveData()))}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
      check(label+': relations and meetings are saved',E("()=>slice.S.kingdoms.kingdoms[0].relation===-50&&slice.S.kingdoms.kingdoms.every(k=>k.met)&&slice.S.kingdoms.kingdoms[0].rel&&slice.S.kingdoms.kingdoms[0].rel[slice.S.kingdoms.kingdoms.find(k=>k.empire==='thornwood').id]===-40"))
      check(label+': no page errors',len(errs)==0)
      if errs:print(errs)
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails) if fails else print('all pass')
sys.exit(1 if fails else 0)
