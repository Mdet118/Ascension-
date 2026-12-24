# The walls you draw are the walls you defend: a star fort with a hole in it, played in the 3D battle.
import subprocess,sys,time,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8778'],stdout=-3,stderr=-3);time.sleep(1)
OUT=os.getenv('OUT');C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));errs=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':520,'height':700},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(60000);pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    cx.add_init_script("window.addEventListener('DOMContentLoaded',()=>{if(window.Siege){const t=Siege.tick;Siege.tick=(s,d)=>{window.combat=s;for(let i=window.jump||1;i>0&&!s.winner;i--)t(s,d);window.jump=1}}})")
    pg.goto('http://localhost:8778/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    fails=[]
    def check(n,ok):
      print(('PASS ' if ok else 'FAIL ')+n,flush=True)
      if not ok:fails.append(n)
    # a star fort drawn on the castle, attacked from the south: the battle must show and use it
    E("""()=>{const s=slice,v=s.S.places[0];window.__noSave=true;s.S.coolUntil=1e9;const c=s.cityOf(v),m=Fort.design(c,'star');for(const t of c.tiles)if(Fort.isDef(t))delete t.building;for(const i in m)c.tiles[i].building=m[i];delete c.tiles[55*102+54].building;c.own=true;
      const k=s.S.kingdoms.kingdoms.find(k=>!k.kin),a={id:'raid',owner:'foe',role:'kingdom',kid:k.id,x:v.x,y:v.y+4,count:260,troops:s.Kingdoms.troopsFor(260,k.style),path:null,prog:null};s.S.armies.push(a);const r=s.kingEnv().attackYou(a,v);if(r===null)a.held=v.id}""")
    pg.click('#contact [data-c=enter]');f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_selector('#cards button');pg.wait_for_timeout(1500)
    if OUT:pg.screenshot(path=os.path.join(OUT,'own_walls.png'))
    f.wait_for_function('window.combat&&combat.time>0',timeout=60000);q=f.evaluate("()=>({cells:combat.front.cells.map(c=>c.type),built:combat.engines.filter(e=>e.built).length,free:combat.engines.filter(e=>e.team&&!e.built&&!e.removed).length,hole:combat.walls.map(w=>w.hp),tur:combat.turrets.length})");print(q)
    check('the wall in battle is the wall you drew',len(q['cells'])==11 and 'Platform' in q['cells'] and 'Gate' in q['cells']);check('your throwers fight and there are no free ones',q['built']>=2 and q['free']==0);check('the hole you left is the way in',0 in q['hole']);check('your towers are manned',q['tur']==4)
    f.evaluate('window.jump=13000');f.wait_for_selector('#end:not([hidden])',timeout=90000);check('the battle ends with a result',f.inner_text('#result') in('Victory','Defeat'));f.click('#again');pg.wait_for_function('()=>!slice.battle');check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('ALL PASS' if not fails else 'FAILED '+str(fails));sys.exit(1 if fails else 0)
