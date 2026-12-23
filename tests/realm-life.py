# Honours, spies, mysteries, the way back after losing everything, larger text and the play log, on a phone through the title screen.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8793';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(30000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'life_%s.png'%n))
    title=lambda:pg.inner_text('#letter h2') if pg.locator('#letter').count() else ''
    def wait(t):pg.wait_for_function("t=>document.querySelector('#letter h2')?.textContent.includes(t)",arg=t);pg.wait_for_timeout(150)
    def press(t=None):(pg.locator('#letter button',has_text=t) if t else pg.locator('#letter button')).first.click();pg.wait_for_timeout(300)
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');press()
    E("()=>{const K=slice.K;K.court.next=1e9;StoryUI.POST.gap=0;K.story.rival=null;for(const r in K.res)K.res[r]=3000;for(const a of slice.S.armies)if(a.owner==='foe')a.wait=1e9}")
    # honours
    pg.wait_for_function('()=>!!slice.K.honours');pg.wait_for_timeout(3500)
    E("()=>slice.note({kind:'battle',icon:'x',title:'Victory at Ashford'})");pg.wait_for_function("()=>slice.K.honours&&slice.K.honours['first-fight']");check('an honour is given and pays',E("()=>slice.toastLog.some(t=>/onour/.test(t.text))"))
    menu=lambda i:(E({'spies':"()=>slice.realmPanel()",'honours':"()=>{if(!slice.inside){slice.enterPlace(slice.S.places[0]);slice.skipIntro();slice.ctSync()}slice.cityTab('kingdom')}",'moot':"()=>RealmLife.mootPanel()"}.get(i,"()=>slice.gameMenu()")),i=='moot' or pg.locator('#tilepanel [data-life=%s]'%i).click(),pg.wait_for_timeout(200))
    menu('honours');check('the list shows it','First victory' in pg.inner_text('#honourpanel'));shot('honours')
    E('()=>{slice.leavePlace();slice.ctSync()}');menu('log');check('the play log counts','Time played' in pg.inner_text('#logpanel'));menu('text');check('larger text',E("()=>document.body.classList.contains('bigtext')"));shot('bigtext');w=E("()=>slice.panel.scrollWidth-slice.panel.clientWidth");check('still fits the screen %s'%w,w<=2);menu('text')
    # spies
    menu('spies');shot('spies');E("()=>{window.__r=Math.random;Math.random=()=>.99}");pg.click('[data-job=steal]');wait('Your spy is back');E("()=>{Math.random=__r}");press();check('a spy brings gold home',E("()=>slice.K.spy.good===1"));menu('spies');check('and rests',pg.locator('[data-job=steal]').is_disabled() or 'rests' in pg.inner_text('#spypanel'));E("()=>{slice.panel.style.display='none'}")
    # a mystery to its end
    E("()=>{slice.S.time=950}");pg.wait_for_selector('#letter',timeout=9000);check('a mystery arrives','mystery' in pg.inner_text('#letter').lower());shot('mystery');press();pg.wait_for_timeout(1200)
    E("()=>document.getElementById('qbtn').click()");check('the quest list says where to go','Bring an army near' in pg.inner_text('#questpanel'));shot('quests');E("()=>{slice.panel.style.display='none'}")
    for _ in range(8):
      if E("()=>slice.K.tales.done.length"):break
      E("()=>{const m=RealmLife.mystery();if(m&&m.place){const a=slice.S.armies.find(a=>a.owner==='you');a.x=m.place.x+4;a.y=m.place.y+4;a.path=null}}");pg.wait_for_selector('#letter button',timeout=9000);press();pg.wait_for_timeout(300)
    pg.wait_for_selector('#letter button',timeout=9000) if not pg.locator('#letter').count() else None;t=pg.inner_text('#letter');check('it ends with a reward','+200 gold' in t);press()
    # everything lost
    E("()=>{const s=slice,f=s.S.kingdoms.kingdoms.find(k=>!k.kin);for(const p of s.S.places)if(p.owner==='you')s.Places.capture(p,f.id);s.S.armies=s.S.armies.filter(a=>a.owner!=='you')}");wait('Everything is gone');shot('fallen');press();pg.wait_for_timeout(600);check('one place and a band to start again',E("()=>slice.S.places.filter(p=>p.owner==='you').length===1&&slice.S.armies.filter(a=>a.owner==='you').length===1"))
    pg.wait_for_timeout(2500);E("()=>{const p=slice.S.places.find(p=>p.owner==='you');slice.enterPlace(p)}");pg.wait_for_timeout(500);check('the new home can be entered',E("()=>!!slice.inside"));E("()=>slice.leavePlace()")
    # rain
    E("()=>{slice.S.time=3600+350}");pg.wait_for_timeout(1500);check('spring rain',E("()=>document.getElementById('rain').classList.contains('on')"));pg.wait_for_timeout(4000);shot('rain')
    E("slice.saveGame('t')");pg.reload();pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")');pg.wait_for_timeout(1500);check('it is all there after a reload',E("()=>slice.K.tales.done.length===1&&slice.K.comebacks===1&&slice.K.honours['first-fight']===1"));check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
