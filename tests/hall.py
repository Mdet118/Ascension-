# The farewell of the Lord Hall with an old save, the Store's castles, effects and ultimates, the crowns page, and crowns from both games
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8891';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));lost=[];pg.on('response',lambda r:lost.append(r.url.split('/game/')[-1]) if r.status==404 and '/game/' in r.url else 0);E=pg.evaluate;w=pg.wait_for_timeout
    shot=lambda n:OUT and (w(600),pg.screenshot(path=os.path.join(OUT,'hall_'+n+'.png')))
    purse=lambda:json.loads(E("()=>JSON.stringify(Purse.load())"));U='http://localhost:'+PORT+'/game/'
    hub=lambda:(pg.goto(U),pg.wait_for_selector('.hb-tabs, #guest'),pg.locator('#guest').is_visible() and pg.tap('#guest'),pg.wait_for_selector('.hb-tabs'))
    hub();check('a new player sees no farewell and no Lord Hall',not E("()=>document.querySelector('#hubBox').open") and pg.locator('.hb-tabs button').count()==4 and pg.locator('#tab-lords').count()==0)
    # ---- somebody who played in the time of the Lord Hall
    old={'v':1,'seals':12,'crowns':50,'nobles':{'gareth':{'l':2,'n':1,'w':{'w':'w-frost'},'s':['feet']},'saga':{'l':1,'n':0,'w':{},'s':[]},'leyla':{'l':1,'n':0,'w':{},'s':[],'u':'star'}},'gear':{'w-frost':{'l':1,'n':0}},'skills':{'feet':{'l':1,'n':0}},'ults':{'star':1},'looks':{'skin-sun':1,'castle-frost':1},'on':{'noble':'leyla','castle':'castle-frost','skin':'skin-sun'},'since':{},'had':{},'day':{'d':'','crowns':0,'free':0},'paid':{'find:trout':1},'bought':{},'opened':9,'met':1}
    raw=json.dumps(old);E("t=>{localStorage.setItem('ascension-hall',t);localStorage.removeItem('ascension-hall-before');localStorage.setItem('ascension-waves-set',JSON.stringify({champ:'noble',noble:'leyla',castle:'round'}))}",raw);pg.reload();hub();pg.wait_for_selector('#toStore');t=pg.inner_text('#hubBox')
    q=purse();check('the farewell says what he had and what he got',all(x in t for x in ['2 nobles','2 pieces','1 outfit','Leyla','stays with you']) and 'crowns' in t);want=50+12+40+60+10+(2+1)*1+1200
    check('the crowns are right (%d)'%q['crowns'],q['crowns']==want);check('the old save is kept, letter by letter',E("()=>localStorage.getItem('ascension-hall-before')")==raw);shot('farewell');pg.tap('#hubOk');check('castle, ultimate and champion stayed',q['on']['castle']=='castle-frost' and q['ult']=='star' and q['champs']=={'leyla':1})
    pg.reload();hub();check('it is told once, and paid once',not E("()=>document.querySelector('#hubBox').open") and purse()['crowns']==want)
    # ---- the store's second half
    pg.tap('#hubStore');pg.wait_for_url('**/store/');pg.tap('#t-more');pg.tap('#toOld');pg.wait_for_selector('.set');check('five sets, no money',pg.locator('.set').count()==5 and '$' not in pg.inner_text('.hb-body'));E("()=>Purse.change(p=>{p.crowns=3000})")
    pg.tap('#shop-look');pg.tap('#look-fire-green');pg.tap('#getIt');q=purse();check('a look for crowns',q['crowns']==2850 and q['on']['fire']=='fire-green');pg.tap('#look-fire-red');check('and back to the first',purse()['on']['fire']=='fire-red')
    lit="()=>{Hall.stage.frame(.9);Hall.stage.frame(.9);Hall.stage.frame(.05);const c=document.querySelector('#hubBox .fig'),g=c.getContext('webgl2'),a=new Uint8Array(c.width*c.height*4);Hall.stage.frame(.01);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);let n=0;for(let i=3;i<a.length;i+=4)if(a[i]>40)n++;return n/(a.length/4)}"
    for k in ['aura-storm','castle-forest','slay-star','fire-gold','roof-green']:
      pg.tap('#look-'+k);pg.wait_for_function("()=>document.querySelector('#hubBox .show.live')");v=E(lit);check('%s moves in its box (%.2f)'%(k,v),v>.004);shot(k);pg.tap('#hubOk')
    pg.tap('#look-castle-sun');pg.tap('#getIt');check('a castle is used at once',purse()['on']['castle']=='castle-sun' and purse()['crowns']==1550);shot('looks')
    pg.tap('#shop-sets');pg.tap('#set-dawn');check('a set shows only what is missing','the rest' in pg.inner_text('#hubBox'));pg.tap('#hubOk');E("()=>Purse.change(p=>{p.crowns=10})");pg.tap('#shop-ult');pg.tap('#shop-sets');pg.tap('#set-dragon');pg.tap('#getSet');check('too few crowns lead to the crowns','Not enough' in pg.inner_text('#hubBox'));pg.tap('#toCrowns')
    check('in a browser nobody can pay',pg.locator('.chest').count()==5 and pg.locator('.chest.ok').count()==0 and 'nothing costs money' in pg.inner_text('.hb-body'));pg.tap('#get-crowns_550');check('and it says so','Coming with the app' in pg.inner_text('#hubBox'));pg.tap('#hubOk');pg.tap('#howCrowns');check('and how to earn','Every night you hold' in pg.inner_text('#hubBox'));pg.tap('#hubOk')
    pg.tap('#hubBack');pg.wait_for_url('**/store/');pg.tap('#t-more');pg.tap('#toOld');pg.wait_for_selector('.set');E("()=>Purse.change(p=>{p.crowns=700})");pg.tap('#shop-ult');check('ultimates, one in use',pg.locator('.it.on').count()==1 and pg.locator('.it').count()>=5);pg.tap('#ult-cry');check('another is chosen',purse()['ult']=='cry');pg.tap('#buy-rain');pg.tap('#getIt');q=purse();check('and one bought is used at once',q['ult']=='rain' and q['crowns']==100);shot('ult')
    fits="()=>{const b=document.querySelector('.hb-body');return b.scrollWidth<=b.clientWidth&&[...document.querySelectorAll('#hub button')].filter(x=>x.offsetParent).every(x=>{const r=x.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.width>=40&&r.height>=40})}"
    for vw,vh in [(320,568),(375,667),(844,390),(667,375),(1280,800),(390,844)]:
      pg.set_viewport_size({'width':vw,'height':vh});w(200)
      for t in ['sets','look','ult']:pg.tap('#shop-'+t);w(120);check('%dx%d %s fits'%(vw,vh,t),E(fits))
    # ---- Endless Waves
    pg.add_init_script('window.WavesHold=1');E("()=>Purse.change(p=>{p.crowns=0})");pg.goto(U+'waves/');pg.wait_for_function('()=>window.Waves');check('his Leyla leads, as a champion',E("()=>Waves.W.noble+Waves.W.arm+Waves.W.look.champ")=='leylalight1');pg.tap('#n-ulric');check('Ulric brings the ultimate that was chosen',E('()=>[Waves.W.noble,Waves.W.ult]')==['ulric','rain'])
    go=lambda t:E('t=>{for(let i=0;i<t*30;i++)Waves.step(1/30,1)}',t);pg.tap('#begin');go(2)
    dawn="()=>{const W=Waves.W;for(let i=0;i<4000&&W.phase==='night';i++){W.queue.length=0;for(const q of W.zs)q.hp=.01;W.H.hp=W.H.max;W.picks=0;for(const q of [...W.zs])W.harm(q,9,'b');Waves.step(1/30,1)}Waves.step(1/30,1)}"
    E(dawn);n=E('()=>Purse.EARN.night');check('a night that was held pays crowns',purse()['crowns']==n);run=json.loads(E("()=>localStorage.getItem('ascension-waves-run')"));check('and only once, also after leaving',run['paid']==1 and run['won']==n)
    # a night that was left in the old days, with a noble who is gone
    run['snap']=json.loads(E('()=>JSON.stringify(Waves.W.snap())'));run['inNight']=False;run['snap']['noble']='saga';run['snap']['look'].pop('champ',None);run['won']=[4,1];E("r=>localStorage.setItem('ascension-waves-run',JSON.stringify(r))",run);pg.goto(U+'waves/');pg.wait_for_function('()=>window.Waves');pg.tap('#again');go(.2);check('an old game goes on to its end',E("()=>Waves.W.noble")=='saga')
    # ---- the campaign: a battle pays
    E("()=>sessionStorage.setItem('ascension-in','1')");pg.goto(U);pg.wait_for_selector('.hb-tabs');pg.tap('#playNow');pg.wait_for_function('()=>window.slice&&window.Purse&&!document.querySelector("#hall")',timeout=120000);c0=purse()['crowns'];E("()=>Purse.change(p=>Purse.earn(p,'battle',1,Purse.today()))");check('the campaign knows the same purse',purse()['crowns']==c0+5)
    check('no errors %s'%errs[:2],not errs);check('no picture is missing %s'%lost[:3],not lost)
finally:srv.kill()
print('hall OK' if not fails else 'FAILED %s'%fails);sys.exit(bool(fails))
