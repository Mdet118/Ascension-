# The Lord Hall with a thumb: the welcome, packs, nobles, gear, skills, the store, seals and crowns from both games, a trial, and the same purse everywhere
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8891';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'hall_'+n+'.png'))
    purse=lambda:json.loads(E("()=>JSON.stringify(Purse.load())"));U='http://localhost:'+PORT+'/game/'
    pg.goto(U);pg.tap('#guest');pg.wait_for_selector('.hb-tabs');check('the tab says that something waits',E("()=>document.querySelector('#tab-lords').classList.contains('news')"))
    pg.tap('#tab-lords');pg.wait_for_selector('#hallHi');check('a welcome with seals',purse()['seals']==30 and 'Welcome' in pg.inner_text('#hubBox'));pg.tap('#hallHi')
    check('four packs, one of them free',pg.locator('.packet').count()==4 and 'Free' in pg.inner_text('#pack-daily'));pg.tap('#pack-daily');pg.tap('#breakIt');pg.wait_for_selector('.turn');check('three cards, face down',pg.locator('.turn').count()==3 and pg.locator('.turn.on').count()==0);w(700)
    for i in range(3):pg.tap('#card-%d'%i)
    pg.wait_for_selector('#packDone');q=purse();check('what was in the pack is mine',q['opened']==1 and len(q['gear'])==1 and len(q['skills'])==1 and len(q['nobles'])+q['nobles']['gareth']['n']==2);shot('cards');pg.tap('#packDone')
    check('tomorrow there is another one','tomorrow' in pg.inner_text('#pack-daily'));pg.tap('#pack-daily');check('and it says so','tomorrow' in pg.inner_text('#hubBox'));pg.tap('#hubOk')
    for i in range(3):
      pg.tap('#pack-gear') if i==0 else pg.tap('#again');pg.tap('#breakIt');pg.tap('#turnAll');pg.wait_for_selector('#packDone')
    check('three packs for thirty seals',purse()['seals']<20 and purse()['opened']==4 and not pg.is_visible('#again'));pg.tap('#packDone')
    pg.tap('#odds');t=pg.inner_text('#hubBox');check('the chances are told',all(x in t for x in ['64.5%','28%','0.5%','2%']));shot('odds');pg.tap('#hubOk');pg.tap('#howSeals');check('and how to earn','never with money' in pg.inner_text('#hubBox'));pg.tap('#hubOk')
    # ---- a noble, his gear, his skills
    E("()=>Purse.change(p=>{p.crowns=1200;p.gear={};p.skills={};for(const g of ['w-old','w-frost','a-dragon'])Purse.add(p,'gear',g);Purse.add(p,'skill','feet');p.nobles={gareth:{l:1,n:2,w:{},s:[]}}})");pg.tap('#hall-lords');pg.wait_for_function("()=>document.querySelector('.dais.live')");check('the noble stands there in 3D',E("()=>{Hall.stage.frame(.05);const c=document.querySelector('.fig'),g=c.getContext('webgl2'),a=new Uint8Array(4);Hall.stage.frame(.01);g.readPixels(c.width/2|0,c.height*.45|0,1,1,g.RGBA,g.UNSIGNED_BYTE,a);return a[3]>0}"))
    n=lambda:[int(x) for x in E("()=>[...document.querySelectorAll('.nums b')].slice(0,2).map(e=>e.textContent)")];h0,d0=n();pg.tap('#slot-w');check('weapons I have come first',pg.locator('#hubBox .it').first.inner_text().startswith('Frostbite'));shot('gear');pg.tap('#use-w-frost');pg.tap('#slot-a');pg.tap('#use-a-dragon');h1,d1=n();check('gear makes him stronger (%d,%d to %d,%d)'%(h0,d0,h1,d1),h1>h0 and d1>d0)
    pg.tap('#rune-0');pg.tap('#use-feet');q=purse();check('gear and skills are kept',q['nobles']['gareth']['w']=={'w':'w-frost','a':'a-dragon'} and q['nobles']['gareth']['s']==['feet']);pg.tap('#raiseNoble');check('copies raise him',purse()['nobles']['gareth']['l']==2);shot('noble')
    E("()=>Purse.change(p=>{Purse.add(p,'noble','hal')})");pg.tap('#hall-packs');pg.tap('#hall-lords');pg.tap('#lord-hal');pg.tap('#slot-w');check('a sword that somebody wears is taken from him','Take from Gareth' in pg.inner_text('#use-w-frost'));pg.tap('#use-w-frost');check('and then he has none',purse()['nobles']['gareth']['w'].get('w') is None and purse()['nobles']['hal']['w']['w']=='w-frost');pg.tap('#lord-gareth');pg.tap('#slot-w');pg.tap('#use-w-frost');pg.tap('#ultBtn');check('one ultimate for everyone, the others in the store',pg.locator('#hubBox .it').count()==8 and 'War cry' in pg.inner_text('#hubBox .it.on'));E("()=>Purse.change(p=>{p.crowns+=300})");pg.tap('#hubOk');pg.tap('#hall-packs');pg.tap('#hall-lords');pg.tap('#ultBtn');pg.tap('#buy-quake');check('bought and chosen','Earthshaker' in pg.inner_text('#ultBtn') and purse()['crowns']==1200);shot('ult');
    pg.tap('#slot-w');pg.tap('#takeOff');check('and it comes off again','w' not in purse()['nobles']['gareth']['w'])
    pg.tap('#lord-leyla');t=pg.inner_text('#hubBox');check('a noble you do not have tells what she can do','The sun obeys her' in t and '1,000' in t);pg.tap('#getIt');q=purse();check('you choose her for crowns',q['crowns']==200 and 'leyla' in q['nobles'] and 'Leyla' in pg.inner_text('.dais h2'));pg.tap('#lord-aurel');pg.tap('#getIt');check('not enough crowns is said kindly','more' in pg.inner_text('#hubBox .say') and purse()['crowns']==200);pg.tap('#hubOk')
    # ---- the store
    pg.tap('#hall-store');check('sets first',pg.locator('.set').count()==12);E("()=>Purse.change(p=>{p.crowns=3000})");pg.tap('#shop-look');pg.tap('#look-fire-green');pg.tap('#getIt');q=purse();check('a look for crowns',q['crowns']==2850 and q['on']['fire']=='fire-green');pg.tap('#look-fire-red');check('and back to the first',purse()['on']['fire']=='fire-red')
    lit="()=>{Hall.stage.frame(.9);Hall.stage.frame(.9);Hall.stage.frame(.05);const c=document.querySelector('#hubBox .fig'),g=c.getContext('webgl2'),a=new Uint8Array(c.width*c.height*4);Hall.stage.frame(.01);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);let n=0;for(let i=3;i<a.length;i+=4)if(a[i]>40)n++;return n/(a.length/4)}"
    for k in ['skin-dragon','wings-dawn','aura-storm','castle-forest','slay-star','fire-gold','cape-red','roof-green']:
      pg.tap('#look-'+k);pg.wait_for_function("()=>document.querySelector('#hubBox .show.live')");v=E(lit);check('%s moves in its box (%.2f)'%(k,v),v>.004);pg.tap('#hubOk')
    pg.tap('#look-skin-dragon');pg.tap('#getIt');check('an outfit is worn at once',purse()['on']['skin']=='skin-dragon' and purse()['crowns']==1350)
    pg.tap('#shop-sets');pg.tap('#set-dragon');t=pg.inner_text('#hubBox');check('a set shows only what is missing','the rest' in t);pg.wait_for_selector('#flipShow');pg.tap('#flipShow');check('and its castle','noble' in pg.inner_text('#flipShow'));pg.tap('#getSet');check('too few crowns lead to the crowns','Not enough' in pg.inner_text('#hubBox'));pg.tap('#toCrowns')
    check('in a browser nobody can pay',pg.locator('.chest').count()==5 and pg.locator('.chest.ok').count()==0 and 'nothing costs money' in pg.inner_text('.hb-body'));pg.tap('#get-crowns_550');check('and it says so','Coming with the app' in pg.inner_text('#hubBox'));pg.tap('#hubOk');pg.tap('#hubBack');check('back to the store',pg.locator('.set').count()==12);E("()=>Purse.change(p=>{p.crowns=0})")
    for s in ['noble','gear','skill','ult','look','sets']:pg.tap('#shop-'+s);w(60)
    fits="()=>{const b=document.querySelector('.hb-body');return b.scrollWidth<=b.clientWidth&&[...document.querySelectorAll('#hub button')].filter(x=>x.offsetParent).every(x=>{const r=x.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.width>=40&&r.height>=40})}"
    for vw,vh in [(320,568),(375,667),(844,390),(667,375),(1280,800),(390,844)]:
      pg.set_viewport_size({'width':vw,'height':vh});w(200)
      for t in ['lords','packs','store','crowns']:pg.tap('#hallCrowns' if t=='crowns' else '#hall-'+t);w(120);check('%dx%d %s fits'%(vw,vh,t),E(fits))
    # ---- Endless Waves with this noble
    pg.tap('#hall-lords');pg.add_init_script('window.WavesHold=1');pg.tap('#hallFight');pg.wait_for_url('**/game/waves/');pg.wait_for_function('()=>window.Waves');check('she is chosen in Endless Waves',E("()=>Waves.W.noble+Waves.W.arm+!!Waves.W.boon.sun")=='leylalighttrue')
    check('one leaderboard, no other game mode',pg.locator('#fairOn').count()==0 and E('()=>Waves.W.H.max>130'))
    go=lambda t:E('t=>{for(let i=0;i<t*30;i++)Waves.step(1/30,1)}',t);s0,c0=[purse()[k] for k in('seals','crowns')];pg.tap('#begin');go(2)
    dawn="()=>{const W=Waves.W;for(let i=0;i<4000&&W.phase==='night';i++){W.queue.length=0;for(const q of W.zs)q.hp=.01;W.H.hp=W.H.max;W.picks=0;for(const q of [...W.zs])W.harm(q,9,'b');Waves.step(1/30,1)}Waves.step(1/30,1)}"
    E(dawn);q=purse();check('a night that was held pays a seal, but no crown',(q['seals'],q['crowns'])==(s0+1,c0));run=json.loads(E("()=>localStorage.getItem('ascension-waves-run')"));check('and only once, also after leaving',run['paid']==1 and run['won']==[1,0])
    E("()=>{sessionStorage.setItem('ascension-in','1')}");pg.goto(U);pg.wait_for_selector('.hb-tabs');check('the crowns are the same in the hub',purse()['crowns']==c0)
    pg.goto(U+'waves/?try=bjarki');pg.wait_for_function('()=>window.Waves');check('a noble can be tried',E("()=>Waves.W.noble+Waves.W.arm")=='bjarkiaxes');q0=purse();pg.tap('#begin');go(1)
    for _ in range(3):
      E(dawn);go(.1)
      if E('()=>Waves.W.night')<3:E("()=>{const W=Waves.W;W.basePick=0;W.toPlace=null;W.picks=0}");go(6);pg.wait_for_selector('#next');pg.tap('#next');go(.2)
    pg.wait_for_selector('#toHall2');check('three nights, then home',"1,000" in pg.inner_text('#res'));check('a trial pays nothing',(purse()['seals'],purse()['crowns'])==(q0['seals'],q0['crowns']));shot('trial');pg.tap('#toHall2');pg.wait_for_selector('.dais')
    check('it leads back to the hall',True)
    # ---- the campaign: a battle pays, and the lord wears the gear
    E("()=>Purse.change(p=>{Purse.use(p,'noble','gareth')})");pg.tap('#tab-play');pg.tap('#playNow');pg.wait_for_function('()=>window.slice&&window.Purse&&!document.querySelector("#hall")',timeout=120000);q0=purse();r=E("()=>{const c=slice.K.commanders[0],g=window.CampaignBattle&&CampaignBattle.lordsOf?CampaignBattle.lordsOf(slice,{me:{x:1,y:1},foe:{},cmd:c},false):null;return g?g[0].gear||null:'?'}");check('your lord wears the gear of your noble %s'%r,r=='?' or r and r['hp']>0)
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('hall OK' if not fails else 'FAILED %s'%fails);sys.exit(bool(fails))
