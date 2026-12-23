# Life at court on a phone through the title screen: a decision arrives and changes your stores, seasons show and matter, laws, feast and hired swords work by
# touch, a beaten lord can be ransomed, freed or won over, an ally answers a call and goes home, and a damaged save falls back to its copy.
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8795';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,device_scale_factor=2);pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));pg.on('console',lambda m:errs.append(m.text[:400]) if 'WebGLProgram' in m.text else 0);E=pg.evaluate
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'court_%s.png'%n))
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.CourtUI&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    pg.wait_for_function("()=>slice.W3()||World3D.state()==='no'");check('the season is shown','Spring' in pg.inner_text('#season'))
    w=E("()=>document.getElementById('top').scrollWidth-innerWidth");check('the top bar still fits',w<=0)
    E("()=>{slice.K.court.next=0;StoryUI.POST.gap=0;for(const r in slice.K.res)slice.K.res[r]=3000}");pg.wait_for_selector('#letter',timeout=8000);shot('decision');n=pg.locator('#letter button').count();check('a decision arrives with two answers',n==2);r0=E("()=>JSON.stringify(slice.K.res)+JSON.stringify(slice.K.moraleMods)+JSON.stringify(slice.K.reserve)+slice.K.renownLedger?.points");pg.locator('#letter button').first.click();pg.wait_for_timeout(500);check('it says what happened',pg.locator('#letter').count()==1);pg.locator('#letter button').first.click();pg.wait_for_timeout(300);check('and it is in the reports',E("()=>slice.K.reports.some(r=>r.icon==='\u2696')"))
    # court panel
    E("()=>CourtUI.panel()");pg.click('[data-law=open]');pg.wait_for_timeout(200);check('a law is set by touch and raises gold',E("()=>slice.K.court.laws.roads==='open'&&slice.K.mods.gold>=1.2"));m=E("()=>slice.Economy.morale(slice.K)");pg.locator('#courtpanel button',has_text='Hold a feast').click();check('a feast lifts spirits',E("()=>slice.Economy.morale(slice.K)")>m+.08);s=E("()=>slice.K.reserve.infantry");pg.locator('#courtpanel button',has_text='free company').click();check('hired soldiers arrive at once',E("()=>slice.K.reserve.infantry")==s+40);shot('panel');E("()=>{slice.panel.style.display='none'}")
    # seasons: winter slows and starves, and the land shows it
    E("()=>{slice.K.court.next=1e9;Deeds.tales(slice.K).next=1e9;Lands.favours(slice.K).next=1e9;slice.S.time=3600*.62}");pg.wait_for_timeout(1500);check('autumn harvest',E("()=>slice.K.mods.food>1.3"));shot('autumn');E("()=>{slice.S.time=3600*.9;const c=slice.cam;c.x+=0;c.y-=60}");pg.wait_for_timeout(1800);check('winter is lean',E("()=>slice.K.mods.food<.7&&Court.season(slice.S.time).march<1"));shot('winter')
    # a captured lord
    E("()=>{const k=slice.S.kingdoms.kingdoms.find(k=>!k.kin&&k.lords.length>1),l=k.lords[1];window.__k=k;window.__l=l;const a={id:'army-t',owner:'foe',role:'kingdom',kid:k.id,lord:l.id,lordName:l.name,x:5,y:5,count:10};Math.random=()=>0;CourtUI.beaten(a,true)}");check('a beaten lord is taken and leads no more armies',E("()=>slice.K.captives.length===1&&!__k.lords.some(l=>l.id===__l.id)"));pg.wait_for_selector('#letter',timeout=8000);shot('captive');n=pg.locator('#letter button').count();check('four answers for a prisoner',n==4)
    g=E("()=>slice.K.commanders.length");pg.locator('#letter button',has_text='Offer a command').click();pg.wait_for_timeout(500);check('he can join you as a commander',E("()=>slice.K.commanders.length")==g+1 and E("()=>slice.K.captives.length===0"));pg.locator('#letter button').first.click();pg.wait_for_timeout(300)
    E("()=>{CourtUI.beaten({id:'army-u',owner:'foe',role:'kingdom',kid:__k.id,lord:RivalLore.lords.find(l=>l.clan!=='house-merrow'&&!slice.K.commanders.some(c=>c.lord===l.id)).id,count:9},true)}");pg.wait_for_selector('#letter',timeout=8000);g=E("()=>slice.K.res.gold");pg.locator('#letter button',has_text='Ransom').click();pg.wait_for_timeout(300);check('ransom pays and sends him home',E("()=>slice.K.res.gold")>g+100 and E("()=>slice.K.captives.length===0"))
    # an ally
    E("()=>{const k=slice.S.kingdoms.kingdoms.find(k=>k.kin);k.relation=80;window.__kin=k}");id=E("()=>CourtUI.call(__kin)");check('your empire answers a call with men who obey you',E("id=>{const a=slice.S.armies.find(a=>a.id===id);return a&&a.owner==='you'&&a.count>=60&&!!slice.commanderOf(a)}",id));check('it cannot be called again at once',bool(E("()=>CourtUI.callable(__kin).why")));E("id=>{slice.S.armies.find(a=>a.id===id).until=0;CourtUI.guests()}",id);check('and goes home when its time is up',E("id=>!slice.S.armies.some(a=>a.id===id)&&!slice.K.commanders.some(c=>c.guest)",id))
    # saves
    E("()=>{slice.K.res.gold=7777;slice.saveGame('t');slice.keepCopy();window.__noSave=true;if(!localStorage.getItem('ascension-redesign-save-copy'))localStorage.setItem('ascension-redesign-save-copy',localStorage.getItem('ascension-redesign-save'));localStorage.setItem('ascension-redesign-save','{broken')}");cg=json.loads(E("()=>localStorage.getItem('ascension-redesign-save-copy')"))['K']['res']['gold'];pg.reload();pg.wait_for_timeout(500)
    if pg.locator('#guest').count():pg.click('#guest')
    ok=pg.locator('#continueGame').count()>0;check('the title still offers Continue after damage',ok)
    if ok:
      pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.CourtUI&&!document.querySelector("#hall")');check('the earlier copy is loaded',abs(E("()=>slice.K.res.gold")-cg)<400);check('a wrong file is refused',bool(E("()=>slice.importSave('{}')")) and bool(E("()=>slice.importSave('x')")))
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
