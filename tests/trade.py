# Trade routes on a phone: open one, see the wagon on the map, robbers raise an alarm, an army beside them opens the road, and it all survives a reload.
import subprocess,sys,time,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8776'],stdout=-3,stderr=-3);time.sleep(1)
OUT=os.getenv('OUT');C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));errs=[];fails=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(60000);pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    pg.goto('http://localhost:8776/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    def check(n,ok):
      print(('PASS ' if ok else 'FAIL ')+n,flush=True)
      if not ok:fails.append(n)
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'trade_%s.png'%n))
    E("()=>{slice.S.coolUntil=1e9;Deeds.tales(slice.K).next=1e9;Lands.favours(slice.K).next=1e9;slice.K.court.next=1e9;slice.K.res.gold=500}");pg.wait_for_function("()=>window.TradeUI")
    E("()=>slice.enterPlace(slice.S.places[0])");pg.wait_for_timeout(1500);pg.click('#citytabs [data-tab=economy]');pg.click('#opentrade');check('markets to choose from',pg.locator('#tradepick [data-to]').count()>=3);shot('pick');pg.click('#tradepick [data-good=iron]');pg.click('#sendwagon');check('the route is in the list',pg.locator('.trow').count()==1 and E("()=>slice.K.res.gold")<430);shot('list')
    pg.locator('.trow button',has_text='More guards').click();check('guards can be paid for',E("()=>slice.K.trade.routes[0].guard")==1);E("()=>{slice.leavePlace();slice.panel.style.display='none'}")
    pg.wait_for_function("()=>slice.S.armies.some(a=>a.trade&&a.role==='caravan')",timeout=30000);n=E("()=>slice.myArmies().length");check('the wagon is not one of your armies',n==1);p=E("()=>{const a=slice.S.armies.find(a=>a.trade);return[a.x,a.y]}");pg.wait_for_timeout(3000);q=E("()=>{const a=slice.S.armies.find(a=>a.trade);return[a.x,a.y]}");check('and it drives',p!=q)
    E("()=>{slice.K.trade.routes[0].raidAt=0}");pg.wait_for_selector('#tradebell',timeout=20000);shot('alarm');pg.click('#tradebell');pg.wait_for_timeout(500);check('robbers wait on the road',E("()=>slice.S.armies.filter(a=>a.trade&&a.role==='patrol').length")==1);shot('gang')
    E("()=>{const g=slice.S.armies.find(a=>a.trade&&a.role==='patrol'),a=slice.myArmies()[0],w=slice.S.armies.find(a=>a.trade&&a.role==='caravan');Object.assign(a,{x:g.x+3.6,y:g.y,path:null,prog:null});Object.assign(w,{x:g.x-1,y:g.y});}");pg.wait_for_function("()=>slice.S.armies.some(a=>a.trade&&a.met)",timeout=20000);check('an army close by keeps the wagon safe',E("()=>slice.S.armies.some(a=>a.trade&&a.role==='caravan')&&!slice.K.trade.routes[0].robbed"))
    # home with the goods
    E("()=>{const r=slice.K.trade.routes[0],w=slice.S.armies.find(a=>a.id===r.wagon),h=slice.S.places[0];r.state='home';Object.assign(w,{x:h.x,y:h.y,path:null,prog:null})}");pg.wait_for_function("()=>slice.K.trade.routes[0].trips===1",timeout=20000);check('it comes home with gold and iron',E("()=>slice.K.trade.earned>0&&slice.K.res.iron>80"))
    check('it is part of the save',E("()=>JSON.parse(JSON.stringify(slice.saveData())).K.trade.routes.length")==1)
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
