# Play now, the settings, and keeping a saved game safe (2026-12-23): an iPhone-sized page with real taps
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8847';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1'
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    new=lambda:b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,user_agent=UA,accept_downloads=True).new_page()
    pg=new();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout;U='http://localhost:'+PORT+'/game/?safe=test'
    pg.goto(U);pg.tap('#guest');pg.tap('#playNow');pg.wait_for_selector('#letter button');t=pg.inner_text('#letter');check('two taps and one short letter','Chapter 1' in t and 'Varnholt' in t and len(t.split())<60)
    pg.locator('#letter button').tap();pg.wait_for_function('()=>window.slice&&window.KeepSafe&&!document.querySelector("#hall")');w(600);check('the army is chosen and the first town is marked',E("()=>slice.S.selected===slice.myArmies()[0].id&&!document.getElementById('letter')"))
    check('a good first lord',E("()=>slice.K.playerLordId")=='aveline-merrow');check('the long letters wait',E("()=>slice.K.story.untold.length")==2)
    check('the top buttons say what they are',E("()=>[...document.querySelectorAll('#top button[data-n]')].map(b=>b.dataset.n).join()")=='Quests,Reports,Game,Army,Kingdoms' and E("()=>[...document.querySelectorAll('#top button[data-n]')].every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.right<=innerWidth})"))
    # settings
    E("()=>{slice.K.court.next=1e9;slice.S.coolUntil=1e9;slice.gameMenu()}");w(300);T=pg.inner_text('#tilepanel');check('settings in short lists',all(x in T for x in ['Main menu','Your saved game','Sound','Picture and text','Difficulty','Start again']) and 'Spies' not in T and 'Honours' not in T)
    check('erasing stands last',E("()=>[...slice.panel.querySelectorAll('button')].pop().textContent").startswith('New game'))
    E("()=>{const r=slice.panel.querySelector('[data-part=sound] input');r.value=40;r.oninput()}");check('music has its own volume, and it is kept',E("()=>SFX.settings().music")==.4 and E("()=>SFX.settings().effects")==1 and E("()=>Object.keys(localStorage).some(k=>/\"music\":0.4/.test(localStorage[k]))"))
    pg.locator('[data-part=level] button',has_text='Easy').tap();w(200);check('difficulty is kept in the save',E("()=>slice.K.level")=='easy' and '"level":"easy"' in E("()=>slice.saveText()"))
    E("()=>slice.realmPanel()");w(200);check('spies live with the realms',pg.locator('[data-life=spies]').count()==1)
    # the advice comes after the first win, once
    E("()=>{slice.panel.style.display='none';slice.K.story.untold=null;slice.K.renownLedger={points:5,ids:['a']}}");pg.wait_for_selector('#letter',timeout=20000);check('after the first win: how to keep the kingdom','Add to Home Screen' in pg.inner_text('#letter'));pg.locator('#letter button').nth(1).tap();w(7000);check('and only once',not pg.locator('#letter').count())
    # a copy goes out as a file and comes back on another device
    E("()=>{slice.K.res.gold=1234;navigator.canShare=undefined;slice.gameMenu()}");w(200)
    with pg.expect_download() as d:pg.locator('#tilepanel button',has_text='Save to a file').tap()
    f='/tmp/asc-copy.json';d.value.save_as(f);check('the file is a whole kingdom',json.load(open(f))['K']['res']['gold']>=1234)
    q=new();q.set_default_timeout(60000);q.goto(U);q.tap('#guest');q.tap('#hubMore')
    with q.expect_file_chooser() as c:q.tap('#loadSave')
    c.value.set_files(f);q.wait_for_selector('#continueGame');q.tap('#continueGame');q.wait_for_function('()=>window.slice&&window.KeepSafe&&!document.querySelector("#hall")');check('the kingdom is there on the other device',q.evaluate("()=>slice.K.res.gold>=1234&&slice.K.playerLordId==='aveline-merrow'"))
    r=new();r.set_default_timeout(60000);r.goto(U);open('/tmp/asc-bad.json','w').write('{"a":1}');r.tap('#guest');r.tap('#hubMore')
    with r.expect_file_chooser() as c:r.tap('#loadSave')
    c.value.set_files('/tmp/asc-bad.json');r.wait_for_timeout(500);check('another file is refused and nothing is stored','not a saved game' in r.inner_text('#hubBox') and not r.evaluate("()=>localStorage.getItem('ascension-redesign-save')"))
    check('nothing broke',not errs or print(errs[:3]))
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
