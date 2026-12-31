# My Lord (game/lord/): choosing, changing, undo, saving, and that the saved one leads in Endless Waves and shows on the hub
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8896';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True);pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    U='http://localhost:'+PORT+'/game/';ready="()=>window.LM&&document.querySelector('#wait').hidden"
    pg.goto(U);pg.tap('#guest');pg.wait_for_selector('.hb-tabs');check('the hub offers to make a Lord','Make your own' in pg.inner_text('#hubLord'));pg.tap('#hubLord');pg.wait_for_url('**/game/lord/');pg.wait_for_function(ready)
    check('eight ready-made Lords',pg.locator('.pic').count()==8);pg.locator('.pic').nth(2).tap();check('a tap takes one',E('()=>LM.L.hairs')=='knot' and E('()=>LM.dirty()'))
    pg.tap('#undo');check('undo',E('()=>LM.L.hairs')=='long');pg.tap('#redo');check('redo',E('()=>LM.L.hairs')=='knot')
    pg.tap('[data-kind=lady]');check('a Lady',E('()=>LM.L.kind')=='lady' and pg.input_value('#name')=='My Lady')
    fit="()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&x.closest('#panel,#stage')).every(x=>{const r=x.getBoundingClientRect();return r.width>=43&&r.height>=43&&r.left>=-1&&r.right<=innerWidth+1})"
    for t in ['Face','Hair','Outfit','Body','Lords']:
      pg.tap('[data-tab=%s]'%t);w(150);check(t+' fits, every button is big enough',E(fit))
      n=pg.locator('#opts [data-k]').count()
      if t!='Lords':
        for i in range(n):pg.locator('#opts [data-k]').nth(i).evaluate('b=>b.click()')
    check('every choice was tried without a mistake',not errs)
    for vw,vh in [(320,568),(844,390),(1280,800),(390,760)]:
      pg.set_viewport_size({'width':vw,'height':vh});w(150);check('%dx%d fits'%(vw,vh),E(fit))
    pg.fill('#name','Rowena');pg.tap('#home');check('it asks before changes are lost',E("()=>document.querySelector('#ask').open"));pg.tap('#stay');pg.tap('#save');w(300)
    check('saved, with a small picture',E("()=>MyLord.load().name")=='Rowena' and E("()=>MyLord.face().length")>1500 and not E('()=>LM.dirty()'))
    if OUT:pg.screenshot(path=os.path.join(OUT,'lord_page.png'))
    pg.tap('#home');pg.wait_for_selector('#hubLord');check('the hub knows her','Rowena' in pg.inner_text('#hubLord') and pg.locator('#hubLord .face').count()==1)
    pg.tap('#hubWaves');pg.wait_for_function('()=>window.Waves');check('she leads in Endless Waves',E('()=>Waves.W.noble')=='mine' and pg.get_attribute('#n-mine','aria-pressed')=='true')
    pg.wait_for_function("()=>WavesCrew.lord('mine')");check('and is light enough for a phone (%d)'%E("()=>WavesCrew.lord('mine').tris"),E("()=>WavesCrew.lord('mine').tris")<60000)
    pg.tap('#n-ulric');check('Lord Ulric can lead instead',E('()=>Waves.W.noble')=='ulric');bA=E("()=>JSON.stringify([Waves.W.H.max,Waves.W.boon])");pg.tap('#n-mine');check('both are equally strong',E("()=>JSON.stringify([Waves.W.H.max,Waves.W.boon])")==bA)
    slide=E('''async()=>{const T=THREE,s=new T.Scene(),out=[];for(const[look,v]of[[MyLord.MADE[0],1],[MyLord.HERS[0],1],[MyLord.MADE[1],3.4]]){const l=await LordMaker.make(s,{world:true,look}),V=new T.Vector3(),b=l.lord.children.find(m=>m.isSkinnedMesh).skeleton.bones;let x=0,p0=null,way=0,n=0;for(let i=0;i<200;i++){x+=v/60;l.place(x,0,0,2,Math.PI/2,i/60,1/60,true,0);V.setFromMatrixPosition(b[12].matrixWorld);const p=l.feet.step;if(i>70&&p>.14&&p<.32&&p0!==null){way+=Math.abs(V.x-p0);n++}p0=V.x}out.push(way/n*60/v)}return out}''')
    check('a foot on the ground stays where it stands (slides %s of the way)'%[round(q,2) for q in slide],all(q<.2 for q in slide))
    E("()=>localStorage.setItem('ascension-my-lord','{\"kind\":\"dragon\",\"name\":\"<img src=x>\",\"hairs\":7}')");pg.goto(U+'lord/');pg.wait_for_function(ready);check('a broken save opens as a usual Lord',E('()=>LM.L.kind+LM.L.hairs')=='lordswept' and '<' not in pg.input_value('#name'))
    check('no mistakes on the pages %s'%errs[:2],not errs);b.close()
finally:srv.kill()
print('\n%d failed'%len(fails));sys.exit(bool(fails))
