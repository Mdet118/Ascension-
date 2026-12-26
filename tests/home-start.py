# The lord picked at the title decides where a new game starts. Goes through the real title screen on a phone-sized page.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8797';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
PICKS=[('aldmere','house-merrow',0),('aldmere','house-merrow',1),('aldmere','house-varn',0),('vellmark','clan-hrafn',0),('highcairn','house-corvane',0),('thornwood','clan-morrow',0),('emberfell','clan-tallow',0),('kharaz','house-idrani',0),('fenmoor','clan-heron',0),('saltreach','house-calloway',0)]
INFO="""()=>{const s=slice,S=s.S,h=S.places[0],a=S.armies.find(z=>z.owner==='you'),k=S.kingdoms.kingdoms.filter(k=>k.kin),R=s.T.regions(s.w),t=S.places.filter(p=>p!==h&&p.owner!=='you'&&p.kind!=='den').sort((x,y)=>Math.hypot(x.x-h.x,x.y-h.y)-Math.hypot(y.x-h.x,y.y-h.y))[0];
 return {name:h.name,x:h.x,y:h.y,lord:s.K.playerLordId,emp:s.K.playerEmpireId,he:h.empire,ax:a.x,ay:a.y,kin:k.map(k=>[k.empire,s.Kingdoms.statusOf(k),(k.lords||[]).some(l=>l.id===s.K.playerLordId)]),path:!!s.T.findPath(s.w,{x:a.x,y:a.y},{x:t.x,y:t.y},undefined,{snapTo:true}),near:Math.hypot(t.x-h.x,t.y-h.y),city:!!s.cityOf(h),dup:S.places.filter(p=>p.name===h.name).length,cam:(h.x-s.cam.x)*s.cam.s>0&&(h.x-s.cam.x)*s.cam.s<innerWidth*devicePixelRatio}}"""
def begin(pg,e,c,i):
  pg.goto('http://localhost:'+PORT+'/game/');pg.click('#guest');pg.click('#newCampaign');pg.click('[data-id='+e+']');pg.click('[data-id='+c+']');pg.locator('#kin button').nth(i).click();pg.click('#enterGame')
  pg.wait_for_function('()=>window.slice&&!document.querySelector("#hall")',timeout=60000);pg.wait_for_timeout(900)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);seen={}
    for e,c,i in PICKS:
      cx=b.new_context(viewport={'width':390,'height':844},has_touch=True);cx.add_init_script('window.__noStory='+str((e,c,i)!=PICKS[5]).lower());pg=cx.new_page();errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));begin(pg,e,c,i);r=pg.evaluate(INFO);n=c+' '+str(i)
      print(n,r)
      check(n+': starts in its own empire',r['he']==e and r['emp']==e)
      check(n+': no other pick starts here',(r['x'],r['y']) not in seen);seen[(r['x'],r['y'])]=n
      check(n+': army beside home with a way out, city and camera on it',abs(r['ax']-r['x'])<9 and abs(r['ay']-r['y'])<9 and r['path'] and r['city'] and r['cam'] and r['dup']==1)
      check(n+': the own empire is friendly and has no copy of you',len(r['kin'])==1 and r['kin'][0][0]==e and r['kin'][0][1]!='War' and not r['kin'][0][2])
      if (e,c,i)==PICKS[5]:check(n+': the story opens for a lord outside Aldmere too',pg.locator('#letter h2').count()==1 and pg.evaluate("()=>slice.K.story.step")=='first')
      check(n+': no page errors',not errs)
      if os.getenv('OUT'):pg.screenshot(path=os.path.join(os.environ['OUT'],'home_'+c+str(i)+'.png'))
      if n=='clan-hrafn 0':
        pg.evaluate("()=>slice.saveGame('t')");pg.reload();pg.click('#continueGame') if pg.locator('#continueGame').count() else (pg.click('#guest'),pg.click('#continueGame'))
        pg.wait_for_function('()=>window.slice&&!document.querySelector("#hall")',timeout=60000);q=pg.evaluate(INFO)
        check('a reload keeps the same home',(q['x'],q['y'],q['name'])==(r['x'],r['y'],r['name']) and q['path'])
        pg.click('#rbtn');pg.click('#tstabs [data-go=realms]');check('the Round Table hides the realms you have not met',pg.locator('#rt .un').count()>=1);pg.click('#tstabs [data-go=trade]');t=pg.inner_text('#tilepanel');check('Realms shows your own empire first and no unknown kingdoms','your empire' in t and t.index('your empire')<400)
        # a save from before this change has no start: it keeps the castle it was made with
        old=pg.evaluate("()=>{const d=JSON.parse(localStorage.getItem(slice.SAVE_KEY));delete d.start;Object.assign(d.S.places[0],{x:138,y:192,name:'Your castle'});delete d.S.places[0].homeName;window.__noSave=true;localStorage.setItem(slice.SAVE_KEY,JSON.stringify(d));return d.S.places.length}")
        pg.goto('http://localhost:'+PORT+'/game/index.html');pg.wait_for_function('()=>window.slice',timeout=60000);q=pg.evaluate("()=>[slice.S.places[0].x,slice.S.places[0].y,slice.S.places[0].name,slice.S.places.length]")
        check('an older save opens unchanged',q[:3]==[138,192,'Your castle'] and q[3]>=old)
      cx.close()
    # an army you chose to hold against does not ask again while it stays beside you
    pg=b.new_page();pg.goto('http://localhost:'+PORT+'/game/index.html');pg.wait_for_function('()=>window.slice',timeout=60000)
    pg.evaluate("()=>{const S=slice.S,a=S.armies.find(z=>z.owner==='you'),f=S.armies.find(z=>z.owner==='foe'&&!z.role);window.F=f;S.time=20;f.x=a.x+1;f.y=a.y;f.path=null;f.role='test'}");pg.wait_for_function("()=>!!slice.contact",timeout=8000)
    pg.click('[data-c=hold]');pg.evaluate("()=>{slice.S.time+=30}");pg.wait_for_timeout(1200);check('after Hold the same army does not ask again',not pg.evaluate("()=>!!slice.contact"))
    pg.evaluate("()=>{F.x+=9}");pg.wait_for_timeout(400);pg.evaluate("()=>{F.x-=9}");pg.wait_for_timeout(600);check('it asks again after it left and came back',pg.evaluate("()=>!!slice.contact"))
    b.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(bool(fails))
