# dig a moat and build the wall around the keep with real taps, take it back, keep it over a reload, and see both in a siege of your town
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOTS=os.getenv('SHOTS')
PORT='8844';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);src=open('game/siege/view.js').read();k=src.rindex('})');cx.route('**/siege/view.js*',lambda r:r.fulfill(body=src[:k]+';window.__v={state:()=>state,see:(x,z,d)=>{auto=false;look(x,z,d,.8)}};'+src[k:],content_type='text/javascript'));pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    shot=lambda n:SHOTS and pg.screenshot(path=os.path.join(SHOTS,'om_%s.png'%n))
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q);w(200)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(500)
    E("()=>{const s=slice;s.S.coolUntil=1e9;s.K.story.rival=null;s.K.court.next=1e9;StoryUI.POST.gap=1e9;s.K.wroteAt=s.S.time;s.enterPlace(s.S.places[0]);s.skipIntro();for(const r in s.K.res)s.K.res[r]=3000;Builder.walls('Wall')}");w(2500)
    c="slice.cityOf(slice.S.places[0])";shot('walls')
    pg.tap('[data-work=moat]');w(400);shot('panel');check('it says why not yet','tier 2' in pg.inner_text('#bwhy') and pg.locator('[data-do=work]').is_disabled())
    E("()=>{"+c+".tiles.find(t=>t.building==='Hall').level=3}");pg.locator('#binfo button',has_text='Back').tap();w(200);pg.tap('[data-work=moat]');w(300);a=E("()=>slice.K.res.stone");pg.tap('[data-do=work]');w(1500)
    check('the moat is dug and paid',E("()=>"+c+".moat===true&&slice.K.res.stone<"+str(a-100)));pg.tap('[data-work=third]');w(300);pg.tap('[data-do=work]');w(1500);check('the keep wall stands',E("()=>"+c+".third===true"));shot('both')
    n=pg.locator('#binfo button');check('every button can be tapped',all((lambda r:r and r['height']>=40 and r['x']>=0 and r['x']+r['width']<=390)(n.nth(i).bounding_box()) for i in range(n.count())))
    pg.tap('[data-tool=undo]');w(500);check('undo takes it back with its price',E("()=>!"+c+".third&&"+c+".moat===true"));pg.tap('[data-work=third]');w(300);pg.tap('[data-do=work]');w(500);E("()=>Builder.close()");w(1500);shot('town')
    E("slice.saveGame('t')");pg.reload();pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")');w(1500);check('both are kept',E("()=>"+c+".moat&&"+c+".third"))
    E("()=>{const s=slice,S=s.S;window.__noSave=true;s.K.story.rival=null;if(s.inside)s.leavePlace();const k=S.kingdoms.kingdoms.find(k=>!k.kin),h=S.places[0],a={id:'zz',owner:'foe',role:'kingdom',kid:k.id,x:h.x,y:h.y+2,count:160,troops:{infantry:80,archers:45,cavalry:35},path:null,prog:null,target:h.id,home:{x:k.capital.x,y:k.capital.y}};S.armies.push(a);s.offerDefence(a,h)}")
    pg.wait_for_selector('#contact [data-c=enter]:visible');pg.click('#contact [data-c=enter]');f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_function("()=>window.__v&&__v.state()&&__v.state().units.length");w(3000);shot('siege')
    check('the siege has the water and the third gate',f.evaluate("()=>{const s=__v.state();return !!s.moat&&s.gates.length===3&&s.units.some(u=>u.zone===3)}"));w(15000);shot('fight');f.evaluate('()=>__v.see(0,-62,60)');w(800);shot('keep')
    check('no errors',not errs or print(errs))
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
