# The first screen (guest or log in), the hub with its pages and boxes, the way into the campaign and back, and what stays when a new campaign begins
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8883';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));lost=[];pg.on('response',lambda r:lost.append(r.url.split('/game/')[-1]) if r.status==404 and '/game/' in r.url else 0);E=pg.evaluate;w=pg.wait_for_timeout
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'hub_'+n+'.png'))
    fits="()=>{const b=document.querySelector('.hb-body');return b.scrollWidth<=b.clientWidth&&[...document.querySelectorAll('#hub button')].filter(x=>x.offsetParent).every(x=>{const r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.width>=43&&r.height>=43})}"
    U='http://localhost:'+PORT+'/game/'
    pg.goto(U);pg.wait_for_selector('#guest');check('the first screen asks: guest or log in',pg.locator('#actions button').all_inner_texts()==['Play as guest','Log in']);shot('title')
    pg.tap('#login');pg.fill('#sheet input','Matthew');pg.tap('#sheet form button');pg.wait_for_selector('.hb-tabs');check('the hub greets by name',pg.inner_text('#hubPlayer b')=='Matthew')
    check('four areas stand on the hub',all(pg.is_visible(q) for q in ['.hero','#hubWaves','#hubMulti','#hubStore']));check('a new player can start, or start quickly',pg.is_visible('#newCampaign') and pg.is_visible('#playNow') and pg.locator('#continueGame').count()==0)
    pg.tap('#hubMulti');check('multiplayer says coming soon','Coming soon' in pg.inner_text('#hubBox'));pg.tap('#hubOk');pg.tap('#hubWaves');pg.wait_for_url('**/game/waves/');pg.wait_for_function('()=>window.Waves');check('endless waves opens',pg.is_visible('#begin'));E("()=>localStorage.setItem('ascension-waves-sum',JSON.stringify({games:3,kills:900,far:6,best:12840,giant:1}))");pg.tap('#toHub');pg.wait_for_selector('.hb-tabs');check('and leads back to the hub, with your best on its card','12,840' in pg.inner_text('#hubWaves') and pg.inner_text('#hubPlayer b')=='Matthew')
    pg.tap('#hubStore');pg.wait_for_url('**/store/');pg.tap('#t-more');pg.tap('#toOld');pg.wait_for_selector('.hb-tabs, #guest');pg.locator('#guest').is_visible() and pg.tap('#guest');pg.wait_for_selector('.set');check('the store sells for crowns only',pg.locator('.set').count()==5 and '$' not in pg.inner_text('.hb-body'));pg.tap('#hubBack');pg.wait_for_url('**/store/');check('back leads to the Store',True);pg.tap('#home');pg.wait_for_selector('.hb-tabs');check('and from there to the hub',pg.is_visible('.hero'))
    pg.tap('#tab-stats');t=pg.inner_text('.hb-body');check('statistics before the first campaign','Night 6' in t and '900' in t and 'Battles' not in t);pg.tap('#hubBoard');w(300);check('the leaderboard opens, and says so when it cannot be reached','cannot be reached' in pg.inner_text('#hubBox'));pg.tap('#hubBox #hubOk');pg.tap('#tab-tips');check('tips open and close',pg.locator('.tipbox').count()==7 and pg.locator('.tipbox[open]').count()==1)
    pg.tap('#tab-deeds');check('creatures wait to be found',pg.locator('.find').count()==19 and pg.locator('.find:not(.no)').count()==0);pg.tap('#seg-waves');check('what you did in Endless Waves counts',pg.locator('.won').count()==7 and pg.locator('.won:not(.no)').count()==2);pg.tap('#seg-wild');pg.tap('#tab-play')
    for vw,vh in [(320,568),(375,667),(844,390),(667,375),(1280,800),(390,844)]:
      pg.set_viewport_size({'width':vw,'height':vh});w(150)
      for t in ['play','deeds','stats','tips']:
        pg.tap('#tab-'+t);ok=E(fits)
        if not ok or t=='play':check('%dx%d %s fits'%(vw,vh,t),ok)
      pg.tap('#tab-play')
    # ---- into the campaign and back
    pg.tap('#newCampaign');pg.tap('#back');check('back from the kingdoms leads to the hub',pg.is_visible('.hero'))
    for q in ['#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q);w(150)
    pg.wait_for_function('()=>window.slice&&window.WildsUI&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(500)
    E("()=>{const K=slice.K;K.led=7;K.honours={farm:1,wall:1};Wilds.bringFish(K,{perch:12,pike:1},900,Math.random,true);K.wild.slain=1;slice.S.time=8000;slice.gameMenu()}")
    pg.locator('[data-life=hub]').click();pg.wait_for_selector('.hb-tabs');t=pg.inner_text('.hero');check('Game leads back to the hub, and the campaign waits','Aveline' in t and 'Day 12' in t and pg.is_visible('#continueGame'));shot('play')
    pg.tap('#tab-deeds');check('what you found is there',pg.locator('.find:not(.no)').count()==2);shot('deeds');pg.tap('#seg-won');check('and the honors',pg.locator('.won:not(.no)').count()>=2);pg.tap('#tab-stats');t=pg.inner_text('.hb-body');check('and the numbers','Battles you led' in t and '13' in t);shot('stats')
    # ---- a new campaign takes nothing away
    pg.tap('#tab-play');pg.on('dialog',lambda d:d.accept())
    for q in ['#newCampaign','[data-id=vellmark]']:pg.tap(q);w(150)
    pg.locator('#banners button').first.tap();w(150);pg.tap('#enterGame');pg.wait_for_function('()=>window.slice&&window.WildsUI&&!document.querySelector("#hall")',timeout=90000);w(800);E("()=>slice.saveGame('t')");pg.reload();pg.wait_for_selector('.hb-tabs')
    pg.tap('#tab-deeds');check('finds stay after a new campaign',pg.locator('.find:not(.no)').count()==2);pg.tap('#tab-stats');check('statistics of all campaigns','All campaigns' in pg.inner_text('.hb-body'))
    pg.tap('#hubPlayer');pg.tap('#hubOut');check('log out leads to the first screen',pg.is_visible('#guest') and pg.is_visible('#login'));pg.tap('#guest');pg.wait_for_selector('#continueGame');check('the kingdom is still there for a guest',pg.inner_text('#hubPlayer b')=='Guest')
    pg.close();q=cx.new_page();q.goto(U);q.wait_for_selector('#guest');check('a later visit starts at the first screen',q.is_visible('#guest'));q.tap('#guest');q.wait_for_selector('#continueGame');check('and one tap leads in',True)
    check('no errors %s'%errs[:2],not errs);check('no picture is missing %s'%lost[:3],not lost)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED %s'%fails);sys.exit(bool(fails))
