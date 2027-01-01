# A champion is called at the Tavern, leads an army, and stands at its head on the map. A relative takes his seat.
import os,re,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));bad=[]
srv=subprocess.Popen([sys.executable,'-m','http.server','8791'],stdout=-3,stderr=-3);time.sleep(1)
GO=re.search(r'^GO="(.*)"$',open('tests/world-3d.py').read(),re.M).group(1)
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport={'width':390,'height':760});pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate
    pg.goto('http://localhost:8791/game/');pg.evaluate("()=>localStorage.setItem('ascension-waves-sum',JSON.stringify({far:5}))")
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.World3D&&window.Comrades&&Comrades.mine&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    ok(E("()=>Comrades.mine().map(c=>c.id).join()")=='ulric,elin','Ulric for everyone, Elin for who earned her')
    E("()=>{window.__noSave=true;slice.S.coolUntil=1e9;const c=slice.cityOf(slice.S.places[0]),q=CityPlan.best(c,'Tavern');Object.assign(c.tiles[q.i],{building:'Tavern',level:1,remaining:0});slice.Economy.touch(c);slice.K.res.gold=3000;TownScreens.open('leaders')}")
    pg.click('[data-champ=elin]');pg.wait_for_selector('[data-do=hire]');ok('Elin Brannagh' in pg.inner_text('#townscreen') and 'Your champion' in pg.inner_text('#townscreen'),'a tap on her picture opens her page')
    pg.click('[data-do=hire]');pg.wait_for_timeout(400);ok(E("()=>slice.K.res.gold<2000&&slice.K.commanders.some(c=>c.champ==='elin')"),'she joins for gold');ok(E("()=>!slice.S.kingdoms.kingdoms.some(k=>(k.lords||[]).some(l=>l.id==='elin-brannagh'))"),'and is nobody\'s rival lord any more')
    E("()=>{TownScreens.close(true);const c=slice.K.commanders.find(c=>c.champ),a=slice.myArmies()[0];slice.kcmds.dispatch({type:'assign',commander:c.id,army:a.id})}");pg.wait_for_function('()=>slice.W3()');a=E("()=>{const a=slice.myArmies()[0];return[a.x,a.y]}");E(GO,[a[0]+.5,a[1]+1,18]);pg.wait_for_function("()=>World3D.heads.elin&&World3D.heads.elin.man&&World3D.heads.elin.man.lord.visible");ok(True,'she stands at the head of her army')
    # a realm writes when you take a place near it, and your answer counts
    E("()=>{const S=slice.S;S.coolUntil=0;slice.K.mail={at:-1e9,sent:[],big:9};Letters.tick();const k=S.kingdoms.kingdoms.find(k=>!k.kin),c=S.places.find(p=>p.owner===k.id),v=S.places.filter(p=>p.owner==='neutral'&&p.kind==='village').sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];k.relation=10;window.__rel=()=>S.kingdoms.kingdoms.map(k=>k.relation||0);window.__r0=__rel();slice.Places.capture(v,'you');window.__due=()=>{const x=Letters.due();return x&&x.r.why}}")
    for _ in range(12):
      if E("()=>{Letters.tick();return !!document.querySelector('#letter')}"):break
      pg.wait_for_timeout(500)
    t=pg.inner_text('#letter');ok('A letter from' in t and pg.locator('#letter button').count()>=2,'a ruler writes about it');pg.screenshot(path=os.getenv('OUT','/tmp')+'/letter.png');pg.locator('#letter button').first.click();pg.wait_for_timeout(300);ok(E("()=>{const r=__rel().map((v,i)=>v-__r0[i]).filter(Boolean);return slice.K.mail.sent.length===1&&r.length===1&&[8,-5].includes(r[0])}"),'the answer moves that realm, and only that one')
    ok(not errs,'no errors %s'%errs[:2]);b.close()
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
