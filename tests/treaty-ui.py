# Treaties in the Realms panel at desktop, phone landscape and phone portrait: truce at war, peace pact, trade pact bonus,
# refusal reasons, a treaty holds back raids, attacking a partner breaks it, expiry, save/reload. Screenshots to $TREATY_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8813'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
CARD="[...document.querySelectorAll('#tilepanel>div')].filter(d=>d.style.borderLeft)"
SHOTS=os.environ.get('TREATY_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8813/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200)
      E=lambda js:pg.evaluate(js)
      E("()=>{window.__noSave=true;window.__autoRaids=true;slice.Fog.revealAll(slice.FG);slice.fogSnap=true;for(const k of slice.S.kingdoms.kingdoms)slice.metKingdom(k);slice.K.res.gold=2000;slice.K.res.food=2000}")
      check(label+': the treaty scripts loaded',E("()=>typeof AdaptTreaties==='object'&&typeof Treaties==='object'"))
      # at war: only a truce is offered
      E("()=>{const k=slice.S.kingdoms.kingdoms[0];k.relation=-50;slice.realmPanel()}")
      names=E("()=>[...("+CARD+"[0].querySelectorAll('button'))].map(b=>b.textContent)")
      check(label+': at war the panel offers a Truce, not a Peace pact',any(n.startswith('Truce') for n in names) and not any(n.startswith('Peace pact') for n in names))
      E("()=>{const b=[...document.querySelectorAll('#tilepanel button')].find(b=>b.textContent.startsWith('Truce'));b.click()}")
      r=E("()=>{const k=slice.S.kingdoms.kingdoms[0];return {st:k.pact&&k.pact.status,kind:k.pact&&k.pact.kind,g:slice.K.res.gold,left:slice.Kingdoms.pactDaysLeft(k,Math.floor(slice.S.time/slice.Kingdoms.TREATY_DAY)),war:slice.Kingdoms.statusOf(k)}}")
      check(label+': a truce is signed for 60 gold and lasts 7 days',r['st']=='active' and r['kind']=='truce' and abs(r['g']-1940)<3 and r['left']==7)
      txt=E("()=>document.getElementById('tilepanel').textContent")
      check(label+': the card shows the treaty chip with days left','Truce' in txt and '7 days left' in txt)
      if SHOTS:
        os.makedirs(SHOTS,exist_ok=True);pg.screenshot(path=os.path.join(SHOTS,'treaty-'+label.replace(' ','-')+'.png'))
      # raids held back
      held=E("""()=>{const s=slice,k=s.S.kingdoms.kingdoms[0],K=s.Kingdoms,pl=s.S.places.filter(p=>p.owner==='you').find(p=>p.kind!=='castle')||s.S.places.find(p=>p.owner==='you');
        const env={places:s.S.places,time:99999,isHeld:p=>p.owner==='you',kingdoms:s.S.kingdoms.kingdoms};const arm={x:k.capital.x,y:k.capital.y,count:150};
        const withPact=K.pickTarget(k,env,arm);const keep=k.pact;k.pact=null;const without=K.pickTarget(k,env,arm);k.pact=keep;
        return {withPact:withPact&&withPact.owner,without:without&&without.owner}}""")
      check(label+': a truce stops them choosing your places (without it: '+str(held['without'])+')',held['withPact']!='you')
      # one treaty at a time + reason lines
      E("()=>slice.realmPanel()")
      check(label+': a second treaty is refused while one holds',E("()=>slice.Kingdoms.pactOffer(slice.S.kingdoms.kingdoms[0],'truce',999).ok")==False)
      # attacking breaks it
      rel0=E("()=>slice.S.kingdoms.kingdoms[0].relation")
      E("()=>{const s=slice,k=s.S.kingdoms.kingdoms[0],m=s.S.armies.find(a=>a.owner==='you');s.S.armies.push({id:'rt1',owner:'foe',role:'kingdom',kid:k.id,x:m.x+3,y:m.y,count:60,troops:s.Kingdoms.troopsFor(60,k.style),path:null,prog:null,held:'x'});s.offerBattle(m,s.S.armies.find(a=>a.id==='rt1'))}")
      r=E("()=>{const k=slice.S.kingdoms.kingdoms[0];return {st:k.pact.status,rel:k.relation}}")
      check(label+': attacking a partner breaks the treaty and costs relations ('+str(rel0)+' -> '+str(r['rel'])+')',r['st']=='broken' and r['rel']<=rel0-30-20)
      check(label+': the breach is announced',any('You broke the truce' in t['text'] for t in E("()=>slice.toastLog")))
      E("()=>{slice.endOffer(false)}");pg.wait_for_timeout(300)
      # peace pact and trade pact with a friendly realm
      E("()=>{const k=slice.S.kingdoms.kingdoms[1];k.pact=null;k.relation=10;k.gold=900;slice.realmPanel()}")
      check(label+': peace is open at relations 10 and a trade pact is refused with a reason',E("()=>{const b=[...document.querySelectorAll('#tilepanel button')].filter(b=>b.textContent.startsWith('Peace pact')||b.textContent.startsWith('Trade pact'));return b.length>=2}") and 'Trade pact: They refuse' in E("()=>document.getElementById('tilepanel').textContent"))
      E("()=>{const k=slice.S.kingdoms.kingdoms[1];k.relation=30;slice.realmPanel();[...("+CARD+"[1].querySelectorAll('button'))].find(b=>b.textContent.startsWith('Trade pact')).click()}")
      g0=E("()=>{slice.K.res.food=500;return slice.K.res.gold}")
      E("()=>{const b=[...("+CARD+"[1].querySelectorAll('button'))].find(b=>b.textContent.startsWith('Trade ')&&!b.textContent.startsWith('Trade pact')&&!b.disabled);b.click()}")
      g1=E("()=>slice.K.res.gold")
      check(label+': a trade pact pays 60 gold for the food instead of 40 (got '+str(round(g1-g0))+')',abs((g1-g0)-60)<2)
      # expiry
      E("()=>{slice.S.time+=slice.Kingdoms.TREATY_DAY*50}");pg.wait_for_timeout(2300)
      check(label+': the trade pact expires and says so',E("()=>slice.S.kingdoms.kingdoms[1].pact.status")=='expired' and any('has ended' in t['text'] for t in E("()=>slice.toastLog")))
      # save keeps a treaty
      E("()=>{const k=slice.S.kingdoms.kingdoms[2];k.pact=null;k.relation=5;slice.K.res.gold=999;slice.signPact(k,'peace')}")
      E("()=>{window.__noSave=false;slice.S.armies=slice.S.armies.filter(a=>a.role!=='kingdom');localStorage.setItem(slice.SAVE_KEY,JSON.stringify(slice.saveData()))}")
      pg.reload();pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(800)
      check(label+': a signed peace pact survives save and reload',E("()=>{const k=slice.S.kingdoms.kingdoms[2];return !!k.pact&&k.pact.kind==='peace'&&k.pact.status==='active'}"))
      check(label+': no page errors',len(errs)==0)
      if errs:print(errs)
      ctx.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails) if fails else print('all pass')
sys.exit(1 if fails else 0)
