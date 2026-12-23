# letters nobody waits for keep three minutes between them; a raid warning does not wait
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8842';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();w(300)
    E("()=>{const s=slice,K=s.K,S=s.S;window.__noSave=true;S.coolUntil=1e9;K.story.met=true;K.story.nextRaid=1e9;S.time=2000;K.wroteAt=2000;for(const r in K.res)K.res[r]=3000}")
    ripe="()=>{const K=slice.K;K.court.next=0;Lands.favours(K).next=0;Deeds.tales(K).next=0}"
    E(ripe);w(6000);check('three letters are ripe and none comes yet',not pg.locator('#letter').count())
    E("()=>{slice.S.time=slice.K.wroteAt+181}");pg.wait_for_selector('#letter button');check('after three minutes one comes',True)
    n=0
    while n<6:
      if pg.locator('#letter button').count():pg.locator('#letter button').last.click();n+=1;w(500)
      else:break
    E(ripe);w(6000);check('and then it is quiet again',not pg.locator('#letter').count())
    E("()=>{const K=slice.K;K.story.nextRaid=0;K.story.raids=0;K.story.party=null;K.story.step='done';K.court.next=Lands.favours(K).next=Deeds.tales(K).next=1e9}");pg.wait_for_function("()=>/is coming|is back/.test(document.querySelector('#letter h2')?.textContent||'')");check('a raid warning does not wait',E("()=>slice.S.time-slice.K.wroteAt<5"))
    check('nothing broke',not errs or print(errs))
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
