# every town plan can be drawn and fought at, a capital shows three gates, and towns in every land can be visited
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
SHOTS=os.getenv('SHOTS');CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8843';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    pg.goto('http://localhost:'+PORT+'/game/siege/index.html?seat=1');pg.wait_for_function("()=>document.querySelectorAll('#source option').length>20")
    ids=E("()=>[...document.querySelectorAll('#source option')].filter(o=>o.text.startsWith('Plan')).map(o=>o.value)");check('all plans are listed',len(ids)>=20)
    for v in ids:pg.select_option('#source',v);w(150)
    check('every plan can be drawn',not errs or print(errs))
    pg.select_option('#source',label='Plan · Ring in a ring');w(300);pg.locator('button',has_text='Deploy from').tap();w(2500);check('a capital: siege starts at its three walls',not errs or print(errs))
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q);w(200)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.tap();w(500)
    r=E("""()=>{window.__noSave=true;slice.S.coolUntil=1e9;const P=slice.S.places.slice(1).filter(p=>p.kind!=='camp'&&p.kind!=='den'),by={};for(const p of P)(by[p.empire+(p.capitalOf?'seat':p.kind)]=by[p.empire+(p.capitalOf?'seat':p.kind)]||[]).push(slice.cityOf(p).plan);
      const t=slice.S.places.find(p=>p.id===slice.K.story.target);return{next:Object.values(by).every(l=>l.every((x,i)=>!i||x!==l[i-1])),kinds:new Set(P.map(p=>slice.cityOf(p).plan)).size,seats:P.filter(p=>p.capitalOf).every(p=>slice.cityOf(p).third),first:slice.cityOf(t).plan,home:!slice.cityOf(slice.S.places[0]).plan}}""")
    print(r);check('neighbours differ, capitals have a third wall, the first target is fair, your castle is the one of the lessons',r['next'] and r['kinds']>=20 and r['seats'] and r['first']=='triangle' and r['home'])
    n=E("""()=>{const s=slice,S=s.S,k=S.kingdoms.kingdoms.find(k=>!k.kin),p=S.places.find(p=>p.capitalOf===k.id);window.__p=p;k.met=true;k.gold=5000;k.nextWork=0;s.revealAll&&s.revealAll();S.time=Math.max(S.time,1300);s.K.court.next=1e9;StoryUI.POST.gap=1e9;s.K.wroteAt=S.time;s.K.story.met=true;s.K.story.nextRaid=1e9;const n=S.places.filter(p=>p.built).length;s.enterPlace(p);s.skipIntro();return n}""");w(2500);SHOTS and pg.screenshot(path=os.path.join(SHOTS,'tw_before.png'));E("()=>slice.leavePlace()")
    pg.wait_for_function("()=>slice.S.places.some(p=>p.built>0&&p.built<9)",timeout=60000);check('a realm with gold builds on its walls',E("()=>{const p=slice.S.places.find(p=>p.built>0&&p.built<9);return slice.cityOf(p).works.length>0&&/stronger/.test(slice.City.tell(slice.cityOf(p)))}"))
    E("()=>{const c=slice.cityOf(__p);while(slice.City.improve(c));slice.enterPlace(__p);slice.skipIntro()}");w(2500);SHOTS and pg.screenshot(path=os.path.join(SHOTS,'tw_after.png'));E("()=>slice.leavePlace()")
    for land in ['badlands','snow','desert','forest']:
      n=E("l=>{const s=slice,p=s.S.places.slice(1).find(p=>p.kind!=='camp'&&p.kind!=='den'&&s.w.biomeAt(Math.round(p.x),Math.round(p.y))===l);if(!p)return null;s.enterPlace(p);s.skipIntro();return p.name}",land);w(1500);E("()=>slice.inside&&slice.leavePlace()");w(200)
    check('towns in every land open',not errs or print(errs))
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
