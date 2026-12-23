# What a siege does to a town: the gate and the wall come down in pieces, houses burn and fall in. You are blue though you defend.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8788'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':700},has_touch=True);src=open('game/siege/view.js').read();k=src.rindex('})');cx.route('**/siege/view.js*',lambda r:r.fulfill(body=src[:k]+';window.__v={toScreen,bits,homes,see:(x,z,d)=>{auto=false;look(x,z,d,.8)},state:()=>state,cam:()=>[tx,tz,dist,auto],cine:()=>cine&&[cine.phase,cine.t]};'+src[k:],content_type='text/javascript'));cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:SHOT and pg.screenshot(path=os.path.join(SHOT,'L_sd_%s.png'%n))
    pg.goto('http://localhost:8788/game/')
    for q in ['#guest','#newCampaign']:pg.click(q)
    for q in ['[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Builder&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    E("""()=>{const s=slice,v=s.S.places[0];window.__noSave=true;s.S.coolUntil=1e9;s.S.time=8900;const k=s.S.kingdoms.kingdoms.find(k=>k.empire==='vellmark'),m=s.S.armies.find(a=>a.owner==='you');for(const l of k.lords)l.personality={H:3,B:4,G:3,L:3,M:3,A:3,C:2};
      m.x=v.x+1;m.y=v.y+1;m.path=null;Warband.sync(m,200);for(const q of m.squads)q.tier=3;const a={id:'raid',owner:'foe',role:'kingdom',kid:k.id,lord:k.lords[0].id,lordName:k.lords[0].name,x:v.x,y:v.y+4,count:260,troops:s.Kingdoms.troopsFor(260,k.style),path:null,prog:null};s.S.armies.push(a);const r=s.kingEnv().attackYou(a,v);if(r===null)a.held=v.id}""")
    pg.click('#contact [data-c=enter]');f=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame();f.wait_for_selector('#cards button');F=f.evaluate;V="()=>{const s=__v.state();"
    f.wait_for_function("()=>document.body.className===''",timeout=90000);pg.wait_for_timeout(5500)
    print(F(V+"return JSON.stringify([s.heroes&&s.heroes.map(h=>h&&[h.name,h.x|0,h.z|0]),s.gates,s.time])}"))
    ok(F("()=>getComputedStyle(document.querySelector('#theirQueue')).backgroundImage.includes('210, 84, 60')||document.querySelector('#score').classList.contains('reverse')"),'colours follow the player')
    def seen(c):   # a slow machine draws one picture a second: wait for the thing, not for the clock
        try:f.wait_for_function(c,timeout=60000);return True
        except Exception:return False
    F(V+"s.gates[0]*=.45}");ok(seen("()=>__v.bits.length>0"),'a battered gate loses splinters');shot('gate')
    F(V+"s.walls[0].hp=0;s.gates[0]=0}");ok(seen("()=>/wall comes down/.test(document.querySelector('#guide').textContent)"),'a stretch of wall comes down and you are told: '+f.inner_text('#guide'));shot('wall')
    f.wait_for_function("()=>__v.homes.filter(h=>h.lit!=null).length>=2",timeout=240000)
    F("()=>{for(const h of __v.homes)if(h.lit!=null)h.lit-=12}");print(F("()=>{const a=__v.homes.filter(h=>h.lit!=null).map(h=>h.at.map(Math.round));__v.see(a[0][0],a[0][2]+9,60);return a}"));pg.wait_for_timeout(2500);shot('fire');f.wait_for_function("()=>__v.homes.some(h=>h.down)",timeout=240000);pg.wait_for_timeout(1500);shot('ruin')
    ok(F("()=>__v.homes.filter(h=>h.lit!=null).length>=2"),'houses burn, and burnt houses fall in')
    ok(not errs,'no errors '+str(errs[:2]))
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
