# Act 2 on a phone: after the crown the goal becomes reuniting the world; one realm joins by friendship, wedding and question, one by losing its capital,
# a league forms, an unhappy realm breaks away, the early ending is offered, and all of it survives a reload.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8794';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(30000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'act2_%s.png'%n))
    title=lambda:pg.inner_text('#letter h2') if pg.locator('#letter').count() else ''
    def wait(t):pg.wait_for_function("t=>document.querySelector('#letter h2')?.textContent.includes(t)",arg=t);pg.wait_for_timeout(150)
    def press(t=None):(pg.locator('#letter button',has_text=t) if t else pg.locator('#letter button')).first.click();pg.wait_for_timeout(300)
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.ReunionUI&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');press()
    E("()=>{const s=slice,K=s.K;K.court.next=1e9;K.story.rival=null;K.story.step='done';K.crown={empire:'aldmere',lord:K.playerLordId,at:0};s.S.kingdoms.kingdoms.find(k=>k.kin).relation=100;for(const r in K.res)K.res[r]=9000;K.renownLedger={points:400,ids:[]};for(const a of s.S.armies)if(a.owner==='foe')a.wait=1e9}")
    wait('One crown, seven more');shot('start');press();check('the seven realms are listed',pg.locator('#reunionpanel [data-realm]').count()==8);shot('panel');E("()=>{slice.panel.style.display='none'}");pg.wait_for_timeout(1300);check('the goal is to reunite the world','1 of 8 realms' in pg.inner_text('#goal'))
    # peace
    E("()=>{window.__a=slice.S.kingdoms.kingdoms.filter(k=>!k.kin)[0];__a.relation=59;slice.K.res.gold=9000;const o=Alliance.seal(slice.S,slice.K,__a,slice.S.time);if(!o.ok)Object.assign(Alliance.al(__a),{on:true,at:slice.S.time,trust:60,fav:1,nextAsk:1e9});__a.al.nextAsk=1e9;__a.relation=85}");pg.click('#goalgo');card=pg.locator('#reunionpanel [data-realm="%s"]'%E("()=>__a.id"));card.get_by_role('button',name='A wedding').click();wait('A wedding with');who=pg.inner_text('#letter button');press();check('a relative marries into the realm',E("()=>slice.K.reunion.realms[__a.id].bond.kind")=='wedding');shot('ask');t=card.inner_text();check('the chance and its reasons are shown','%' in t and 'the wedding' in t);E("()=>{window.__r=Math.random;Math.random=()=>0}");card.get_by_role('button',name='Ask them to join').click();wait('says yes');press();E("()=>{Math.random=__r}");check('it joins in peace',E("()=>slice.K.reunion.realms[__a.id].how")=='peace')
    # war
    E("()=>{slice.panel.style.display='none';window.__b=slice.S.kingdoms.kingdoms.filter(k=>!k.kin)[1];Reunion.capital(slice.S,__b).owner='you'}");wait('has no capital');shot('war');press('rule under you');check('taking a capital brings the whole realm',E("()=>slice.K.reunion.realms[__b.id].how==='mercy'&&__b.relation===100"));check('its armies stop fighting you',E("()=>slice.S.armies.filter(a=>a.kid===__b.id).every(a=>!a.target||a.target==='home')"))
    # orders: your realms go to war at your word, and a capital they take counts
    E("()=>{window.__d=slice.S.kingdoms.kingdoms.filter(k=>!k.kin)[5];ReunionUI.view()}");card=pg.locator('#reunionpanel [data-realm="%s"]'%E("()=>__d.id"));card.get_by_role('button',name='Send your lords to war').click();check('your lords go to war at your word',E("()=>slice.Kingdoms.relBetween(__a,__d)<=slice.Kingdoms.WAR_AT&&__d.relation<=-60"));check('and can be called back',card.get_by_role('button',name='Call your lords back').count()==1);card.get_by_role('button',name='Call your lords back').click();check('then they stop',E("()=>slice.Kingdoms.relBetween(__a,__d)===0"));E("()=>{__d.relation=0;slice.panel.style.display='none'}")
    # league
    E("()=>{const k=slice.S.kingdoms.kingdoms.filter(k=>!k.kin)[2];Reunion.join(slice.S,slice.K,k,'war',slice.S.time);slice.S.time+=61}");wait('A league against you');press();check('the others stand together',E("()=>slice.K.reunion.league&&slice.S.kingdoms.kingdoms.filter(k=>k.league).length>=2"));E("()=>{slice.K.reunion.nextRaid=0;slice.S.time+=61}");pg.wait_for_timeout(1500);check('and send an army',E("()=>slice.S.armies.some(a=>a.grudge&&slice.S.kingdoms.kingdoms.find(k=>k.id===a.kid).league)"));E("()=>{slice.S.armies=slice.S.armies.filter(a=>!a.grudge)}")
    # unrest
    E("()=>{window.__c=slice.S.kingdoms.kingdoms.filter(k=>!k.kin)[2];slice.K.reunion.realms[__c.id].loyalty=10;slice.K.reunion.nextTrouble=0;slice.K.reunion.nextRaid=1e9;slice.S.time+=61}");wait('Open anger');shot('unrest');E("()=>{Math.random=()=>0}");press('grumble');E("()=>{Math.random=__r}");check('an ignored realm breaks away',E("()=>!Reunion.joined(slice.K,__c)&&__c.relation<0"))
    # the end
    E("()=>{const L=slice.S.kingdoms.kingdoms.filter(k=>!k.kin&&!Reunion.joined(slice.K,k));for(const k of L.slice(0,3)){k.league=false;Reunion.join(slice.S,slice.K,k,'peace',slice.S.time)}slice.K.reserve.infantry=90000;slice.K.reunion.nextTrouble=1e9;slice.S.time+=61}");wait('The last crowns');press('Accept');wait('One realm, from sea to sea');shot('end');check('the ending tells how it was done','joined in peace' in pg.inner_text('#letter'));press();E("()=>{slice.panel.style.display='none'}");pg.wait_for_timeout(1300);check('and the game goes on','sea to sea' in pg.inner_text('#goal'))
    E("slice.saveGame('t')");pg.reload();pg.click('#guest') if pg.locator('#guest').count() and not pg.locator('#continueGame').count() else None;pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.ReunionUI&&!document.querySelector("#hall")');pg.wait_for_timeout(1500);check('it is all there after a reload',E("()=>!!slice.K.reunion.ended&&Reunion.count(slice.S,slice.K)===8") and title()=='');check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
