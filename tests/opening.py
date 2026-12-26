# The opening film (3D, told by a voice, always with a way out), the road in three chapters, a second army, and the kingdoms page.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next((c for c in['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None);OUT=os.getenv('OUT');PORT='8793';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok,x=''):
  print(('PASS ' if ok else 'FAIL ')+n,'' if ok else x)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for vw,vh in[(390,844),(844,390)]:
      L='%dx%d: '%(vw,vh);cx=b.new_context(viewport={'width':vw,'height':vh},has_touch=True);pg=cx.new_page();pg.set_default_timeout(90000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));E=pg.evaluate;shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'film_%s_%d.png'%(n,vw)));w=pg.wait_for_timeout
      pg.add_init_script("window.ASCENSION_FILM=1;localStorage.setItem('ascension-map','flat')");pg.goto('http://localhost:'+PORT+'/game/')
      for q in['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
      pg.wait_for_function("()=>window.Opening&&Opening.play.debug&&Opening.play.debug.at[1]>0");E("()=>Opening.play.debug.hold(true)");n=E("()=>Opening.play.debug.SH.length");total=E("()=>Opening.play.debug.SH.reduce((n,s)=>n+s.d,0)");check(L+'sixteen cuts, a little over a minute',n==16 and 55<total<80,total);check(L+'the crown breaks as he says it',E("()=>{const s=Opening.play.debug.SH.find(s=>s.id==='break'),L=FilmLines.broke;return s.d>L[3][2]-L[3][1]+1}"))
      a=0
      for i in range(n):
        d=E("i=>Opening.play.debug.SH[i].d",i);E("a=>{Opening.play.debug.seek(a);Opening.play.debug.step(.01)}",a+.01);E("d=>{for(let i=0;i<4;i++)Opening.play.debug.step(d)}",d*.17);w(700);shot(str(i));a+=d
        # no words outside the picture, and the way out stays free
        if i in(0,3,8,10,14):
          r=E("()=>{const R=s=>{const e=document.querySelector(s).getBoundingClientRect();return[e.left,e.top,e.right,e.bottom]},k=R('#filmSkip'),c=R('#film .cap'),o=[...document.querySelectorAll('#film .road li.on')].map(e=>e.getBoundingClientRect().bottom);return{ok:c[0]>=0&&c[2]<=innerWidth&&c[3]<=innerHeight&&k[2]<=innerWidth&&k[3]-k[1]>=44,road:Math.max(0,...o),cap:c[1],t:document.querySelector('#film .cap').textContent,canvas:document.querySelector('#film canvas').style.display!=='none'}}");check(L+'scene %d: words on the screen'%i,r['ok'] and len(r['t'])>10 and r['canvas'] and r['road']<=r['cap'],r)
      check(L+'the three tasks are named',all(x in pg.inner_text('#film .road') for x in['House Merrow','crown of Aldmere','all eight kingdoms']));w(1700);pg.click('#filmBegin')
      pg.wait_for_function('()=>window.slice&&window.RealmBook&&!document.querySelector("#hall")');pg.wait_for_selector('#letter button');check(L+'the film is gone and one card says what to do first',pg.locator('#film').count()==0 and 'Chapter 1' in pg.inner_text('#letter') and 'Varnholt' in pg.inner_text('#letter'));pg.locator('#letter button').first.click();w(1300)
      check(L+'the goal names its chapter','Chapter 1' in pg.inner_text('#goal'));E("()=>{StoryUI.road()}");w(200);t=pg.inner_text('#letter');shot('road');check(L+'the whole road has three chapters',all(x in t for x in['1. Make House Merrow strong','2. Win the crown of Aldmere','3. Reunite all eight kingdoms']),t);pg.locator('#letter button').first.click();w(200)
      # a second army with the second commander, without a single new town
      E("()=>{const G=slice,K=G.K;window.__noSave=true;K.court.next=1e9;G.S.coolUntil=1e9;K.story.rival=null;K.story.untold=null;K.res.gold=5000;K.commanders.push(G.Commanders.make(G.Commanders.POOL.find(p=>p[0]==='Brenna Ashford')));G.garrisonIn(G.myArmies()[0],G.S.places[0]);TownScreens.open('armies')}");w(300);check(L+'it says what is missing for a second army',pg.locator('#arraise .arsteps .ok').count()==2 and 'Brenna' in pg.inner_text('#arraise'));shot('second');pg.locator('#arraise [data-do=half]').scroll_into_view_if_needed();pg.click('#arraise [data-do=half]');w(300);check(L+'one tap makes two armies',E("()=>slice.myArmies().length")==2 and E("()=>slice.myArmies().every(a=>a.count>=90)"));E("()=>TownScreens.close(true)")
      # the kingdoms
      E("()=>{if(slice.inside)slice.leavePlace();const k=slice.S.kingdoms.kingdoms;k[1].met=true;k[1].relation=-60}");w(300);pg.click('#rbtn');w(400);check(L+'nine powers in order of strength',pg.locator('[data-realm]').count()==9 and E("()=>{const r=RealmBook.standing().map(x=>x.s);return r.every((v,i)=>!i||v<=r[i-1])}"));check(L+'the relation is on every row','At war' in pg.inner_text('[data-realm=k2]') and 'Your kingdom' in pg.inner_text('[data-realm=k1]'));shot('ranks')
      pg.click('[data-realm=k1]');w(200);check(L+'a kingdom shows its six clans',pg.locator('[data-clan]').count()==6);shot('realm');pg.click('[data-clan=house-greyhall]');w(200);check(L+'a clan shows its nobles',pg.locator('[data-noble]').count()==4 and 'Rival' in pg.inner_text('.nbl'));shot('clan');pg.locator('[data-noble]').first.click();w(200);check(L+'a noble shows what stands between you','Between you' in pg.inner_text('#tsbody'));shot('noble')
      check(L+'nothing runs over the side',E("()=>document.querySelector('#tsbody').scrollWidth<=document.querySelector('#tsbody').clientWidth+1"));pg.click('#tstabs [data-go=realms]');check(L+'the Round Table is one tap away',pg.locator('#rt').count()==1);check(L+'no page errors',not errs,errs[:3]);cx.close()
    # who asks for less motion gets the painting and the same words
    cx=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce');pg=cx.new_page();pg.add_init_script("window.ASCENSION_FILM=1");pg.goto('http://localhost:'+PORT+'/game/');pg.click('#guest');pg.click('#playNow');pg.wait_for_selector('#film .pic');pg.wait_for_function("()=>/sit by the fire/.test(document.querySelector('#film .cap').textContent)");pg.keyboard.press('Escape');pg.wait_for_function('()=>!document.querySelector("#film")');check('less motion: a painting, and Escape leaves',True);b.close()
finally:srv.kill()
print('FAILED: '+', '.join(fails) if fails else 'ALL PASS');sys.exit(1 if fails else 0)
