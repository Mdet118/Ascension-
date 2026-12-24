# Reports > What's new, on a phone with real taps
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8877';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    E=pg.evaluate;w=pg.wait_for_timeout
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q);w(200)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(500)
    check('a new game has nothing to catch up on',E('()=>WhatsNew.unseen(slice.K)')==0)
    E("()=>{slice.K.newsSeen=WhatsNew.latest-2;for(const r of slice.K.reports)r.read=true}");w(1200)
    check('the badge counts the updates',pg.inner_text('#pbtn i')=='2')
    pg.tap('#pbtn');w(300);pg.tap('#newsline');w(300)
    check('all updates are listed',pg.locator('.newsitem').count()==E('()=>WhatsNew.NEWS.length'));check('two are marked',pg.locator('.newsitem.fresh').count()==2)
    check('nothing sticks out',E("()=>{const p=document.querySelector('#reportspanel').getBoundingClientRect();return [...document.querySelectorAll('.newsitem')].every(e=>e.getBoundingClientRect().right<=p.right+1)}"))
    if os.getenv('SHOTS'):pg.screenshot(path=os.path.join(os.getenv('SHOTS'),'whatsnew.png'))
    w(1200);check('seen: the badge goes away',not pg.locator('#pbtn i').is_visible())
    pg.tap('#reportspanel [data-kind=all]');w(300);check('and so does the line',pg.locator('#newsline').count()==0)
    if os.getenv('SHOTS'):pg.screenshot(path=os.path.join(os.getenv('SHOTS'),'whatsnew2.png'))
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED %s'%fails);sys.exit(bool(fails))
