# Help and support, the counting, and the owner's page. The server is played by this test; the real one is never touched (its rules are checked in SQL, tools/cloud/support.sql).
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
PORT='8886';OUT=os.getenv('SHOTS');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n,flush=True)
  if not ok:fails.append(n)
DB={'msgs':[],'counts':{},'errors':[],'ok':False,'forgot':0};up=[True]
def day(i):return time.strftime('%Y-%m-%d',time.localtime(time.time()-864e2*i))
def serve(fn,a):
  if fn=='pulse':
    for k,v in a['p_counts'].items():DB['counts'][k]=DB['counts'].get(k,0)+v
    if a.get('p_error'):DB['errors'].append(a['p_error'])
    return None
  if fn=='support_send':DB['msgs'].append({'id':'m%d'%len(DB['msgs']),'who':a['p_who'],'kind':a['p_kind'],'area':a['p_area'],'body':a['p_body'],'info':a['p_info'],'at':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'answer':None,'answered_at':None,'seen':False,'done':False});return 'ok'
  if fn=='support_mine':
    L=[{k:m[k] for k in('id','kind','body','at','answer','answered_at','seen')} for m in DB['msgs'] if m['who']==a['p_who']][::-1]
    if a['p_seen']:
      for m in DB['msgs']:m['seen']=bool(m['answer'])
    return L
  if fn=='forget_me':DB['msgs']=[m for m in DB['msgs'] if m['who']!=a['p_support']];DB['forgot']+=1;return 'ok'
  if fn=='owner_ask':DB['key']=a['p_key'];return 'ok' if DB['ok'] else 'K7Q2MX'
  if fn=='owner_answer':
    for m in DB['msgs']:
      if m['id']==a['p_id']:
        m['done']=True
        if a['p_answer']:m.update(answer=a['p_answer'],answered_at=m['at'],seen=False)
        return 'ok'
    return 'gone'
  if fn=='owner_data':
    if not DB['ok']:return {'ok':False}
    D=[{'day':day(i),'c':{'players':9+i%4*5,'new':3+i%3*2,'back1':6+i%4*5-(i%3*2),'minutes':90+i*11,'campaign':5,'waves':8,'iphone':7,'android':2,'computer':1+i%3,'games':20,'night%d'%(3+i%8):6,'night5':9,'back7':2,'installed':1}} for i in range(min(a['p_days'],24)-1,-1,-1) if i!=6]
    return {'ok':True,'today':day(0),'from':day(29),'days':D,'waves':{'players':4,'best':49406,'far':12},'messages':[{k:v for k,v in m.items() if k!='who'} for m in sorted(DB['msgs'],key=lambda m:m['done'])],'open':sum(not m['done'] for m in DB['msgs']),'errors':[{'text':t,'n':3,'last':day(0)} for t in set(DB['errors'])]}
  if fn in('waves_top',):return []
  if fn=='waves_begin':return None
  return None
def handle(r):
  if not up[0]:return r.abort()
  v=serve(r.request.url.split('/')[-1],json.loads(r.request.post_data or '{}'));r.fulfill(status=200 if v is not None else 200,content_type='application/json',body='' if v is None else json.dumps(v))
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Version/18.2 Mobile/15E148 Safari/604.1');cx.route('**/fake/**',handle);cx.add_init_script("window.CloudTest='/fake/';window.WavesOnlineTest='/fake/'");pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;w=pg.wait_for_timeout
    def shot(n):
      if OUT:w(400);pg.screenshot(path=os.path.join(OUT,'sup_'+n+'.png'))
    fits="()=>{const d=document.querySelector('#support').shadowRoot.querySelector('dialog'),r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth&&[...d.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44)}"
    U='http://localhost:'+PORT+'/game/';pg.goto(U);pg.tap('#guest');pg.wait_for_selector('.hb-tabs');w(3000);c=DB['counts'];check('a first visit is counted once, as new, with the kind of phone and no name',c.get('players')==1 and c.get('new')==1 and c.get('iphone')==1 and set(c)<={'players','new','iphone','minutes'})
    pg.reload();pg.wait_for_selector('.hb-tabs');E('()=>Cloud.flush()');w(300);check('the same day is not counted twice',DB['counts']['players']==1)
    E("()=>{const s=Cloud.state();s.day='2020-01-01';s.first='2020-01-01';s.w={};localStorage.setItem('ascension-count',JSON.stringify(s));Cloud.visit()}");E('()=>Cloud.flush()');w(300);check('coming back after a week is counted as that',DB['counts']['players']==2 and DB['counts']['new']==1 and DB['counts']['back7']==1)
    # ---- help
    pg.tap('#tab-tips');check('help stands on top of the tips',pg.is_visible('#hubHelp') and pg.locator('.tipbox').count()>=6);shot('tips');pg.tap('#hubHelp');pg.wait_for_selector('#support #problem');check('common questions open',pg.locator('#support details').count()==6);shot('help')
    for vw,vh in [(320,568),(844,390),(390,844)]:pg.set_viewport_size({'width':vw,'height':vh});w(200);check('%dx%d help fits'%(vw,vh),E(fits))
    pg.tap('#support #problem');pg.tap('#support #send');check('an empty message is not sent','few words' in pg.inner_text('#support .say') and not DB['msgs'])
    BAD='My castle <img src=x onerror=window.__hit=1> fell through the floor';up[0]=False;pg.fill('#support #text',BAD);pg.tap('#support #send');pg.wait_for_function("()=>document.querySelector('#support').shadowRoot.querySelector('.say').textContent.includes('No connection')");check('without internet the text stays',pg.input_value('#support #text')==BAD);up[0]=True;shot('form')
    pg.tap('#support #send');pg.wait_for_selector('#support #done');m=DB['msgs'][0];check('the report arrives with phone and version',m['body']==BAD and 'iPhone, iOS 18.2' in m['info'] and 'version 2026' in m['info'] and m['area']=='hub');pg.tap('#support #done');w(200);check('and the box closes',pg.locator('#support').count()==0)
    # ---- the owner's page
    ow=cx.new_page();ow.set_default_timeout(30000);ow.on('pageerror',lambda e:errs.append('owner '+str(e)));ow.goto(U+'owner/');ow.wait_for_selector('.code');check('a strange device sees a code and nothing else',ow.inner_text('.code')=='K7Q2MX' and 'Players' not in ow.inner_text('main'));check('its key is long and never shown',len(DB['key'])==64 and DB['key'] not in ow.content())
    if OUT:ow.screenshot(path=os.path.join(OUT,'sup_gate.png'))
    DB['errors'].append('x is not a function (map3.js:12)');DB['ok']=True;ow.wait_for_selector('.tiles',timeout=20000);t=ow.inner_text('main');check('let in, it opens by itself','Players each day' in t and '49,406' in t and 'map3.js:12' in t);check('messages are plain text',BAD in t and not ow.evaluate('()=>window.__hit'))
    for vw,vh in [(320,640),(844,390),(1280,800),(390,844)]:ow.set_viewport_size({'width':vw,'height':vh});ow.wait_for_timeout(250);check('%dx%d the page fits'%(vw,vh),ow.evaluate("()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('button,summary')].every(b=>b.getBoundingClientRect().height>=44)"))
    s=ow.locator('.plot svg').first;s.scroll_into_view_if_needed();r=s.bounding_box();ow.mouse.move(r['x']+r['width']*.6,r['y']+90);check('a day tells its numbers when touched','New:' in ow.inner_text('.tip >> nth=0'))
    if OUT:ow.evaluate('()=>scrollTo(0,0)');ow.screenshot(path=os.path.join(OUT,'sup_owner.png'),full_page=True)
    ow.fill('.msg textarea','Thank you! It is mended.');ow.locator('.msg button').first.click();ow.wait_for_function("()=>document.querySelector('main').innerText.includes('No open messages')");check('the answer goes out',DB['msgs'][0]['answer']=='Thank you! It is mended.' and DB['msgs'][0]['done'])
    ow.locator('.seg button').first.click();ow.wait_for_timeout(500);check('seven days',ow.locator('.seg [aria-pressed=true]').inner_text()=='7 days');ow.close()
    # ---- the player reads it
    pg.reload();pg.wait_for_selector('.hb-tabs');pg.wait_for_function("()=>document.querySelector('#tab-tips').classList.contains('news')");pg.tap('#tab-tips');check('the answer is announced','1 new' in pg.inner_text('#hubHelp'));shot('news');pg.tap('#hubHelp');pg.tap('#support #mine');pg.wait_for_selector('#support .ans');check('and read in the game','It is mended' in pg.inner_text('#support .ans') and not E('()=>window.__hit'));shot('answer');pg.tap('#support #x');w(200);check('then it is no longer new','new' not in pg.inner_text('#hubHelp'))
    # ---- what is kept
    pg.tap('#hubHelp');pg.tap('#support #keep');shot('keep');pg.locator('#support #count').uncheck();n=dict(DB['counts']);E("()=>{Cloud.add('games');Cloud.once('waves')}");E('()=>Cloud.flush()');w(300);check('counting can be switched off',DB['counts']==n);pg.tap('#support #forget');check('deleting asks twice',DB['forgot']==0);pg.tap('#support #forget');w(400);check('and then all is gone',DB['forgot']==1 and not DB['msgs']);pg.locator('#support #count').check();pg.tap('#support #x')
    # ---- in Endless Waves and in the campaign
    pg.goto(U+'waves/');pg.wait_for_function('()=>window.Waves');E("()=>{window.WavesHold=1;Waves.begin()}");w(300);E("()=>Waves.step(.03)");pg.tap('#pause');pg.locator('#box #support').scroll_into_view_if_needed();pg.tap('#box #support');pg.wait_for_selector('#support #problem >> visible=true');pg.tap('#support #idea');pg.fill('#support #text','More dragons');pg.tap('#support #send');pg.wait_for_selector('#support #done');pg.tap('#support #done');w(300);check('an idea from Endless Waves, and back to the pause',DB['msgs'][-1]['area']=='waves' and pg.is_visible('#goOn'));pg.tap('#goOn');w(300);E("()=>{Waves.W.night=4;Waves.W.cards.life=0;Waves.W.wound(1e6);Waves.step(.03)}");w(600);check('the night a game ends in is counted',DB['counts'].get('games')==1 and DB['counts'].get('night4')==1 and DB['counts'].get('waves')==1)
    E("()=>{sessionStorage.setItem('ascension-in','1')}");pg.goto(U);pg.tap('#playNow');pg.wait_for_function('()=>window.slice&&window.Feedback&&!document.querySelector("#hall")',timeout=90000);w(1500);E("()=>{document.querySelectorAll('#letter,#away').forEach(e=>e.remove());slice.gameMenu()}");pg.locator('[data-life=support]').click();pg.wait_for_selector('#support #problem');check('help opens in the campaign, and time stands still',E('()=>slice.S.speed')==0);shot('campaign');pg.tap('#support #x')
    try:pg.wait_for_function('()=>slice.S.speed>0',timeout=20000);on=True   # the browser tells about the closed window a moment later
    except Exception:on=False
    check('time goes on after it',on)
    E('()=>Feedback.open(false)');pg.fill('#fb-goal','Take a castle');pg.tap('#fb .go');w(500);check('an opinion arrives on the page too',DB['msgs'][-1]['kind']=='opinion' and 'Take a castle' in DB['msgs'][-1]['body']);E('()=>Cloud.flush()');w(300);check('the campaign is counted',DB['counts'].get('campaign')==1)
    check('no errors %s'%errs[:3],not errs);b.close()
finally:srv.kill()
print('FAILED: '+'; '.join(fails) if fails else 'support OK');sys.exit(bool(fails))
