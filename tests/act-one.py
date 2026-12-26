# Act 1 through the real title screen on a phone: opening letters, the goal, Varnholt, the choice, a rival, ambitions, reunion, the council vote and the ending.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));OUT=os.getenv('OUT')
PORT='8798';srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],stdout=-3,stderr=-3);time.sleep(1);fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':390,'height':844},has_touch=True);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    shot=lambda n:OUT and pg.screenshot(path=os.path.join(OUT,'act_'+n+'.png'))
    def title():return pg.inner_text('#letter h2') if pg.locator('#letter').count() else ''
    def wait(t,ms=15000):pg.wait_for_function("t=>document.querySelector('#letter h2')?.textContent.includes(t)",arg=t,timeout=ms);pg.wait_for_timeout(150)
    def press(t=None):(pg.locator('#letter button',has_text=t) if t else pg.locator('#letter button')).first.click();pg.wait_for_timeout(250)
    pg.goto('http://localhost:'+PORT+'/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.StoryUI&&!document.querySelector("#hall")',timeout=60000)
    wait('You are Lady Aveline Merrow');shot('1');check('the game stands still while you read',E('slice.S.speed')==0);press('Go on');wait('is broken');shot('2');press('Go on');wait('Ulric Varn');shot('3');check('the letter names Varnholt and who holds it','Varnholt' in pg.inner_text('#letter') and 'Ravenhost' in pg.inner_text('#letter'));press()
    pg.wait_for_timeout(1500);shot('4');check('the goal is on screen','Take Varnholt' in pg.inner_text('#goal'));pg.click('#goalgo');pg.wait_for_timeout(1500);m=pg.locator('#goalmark').bounding_box();check('a marker stands on the map near the middle',m and 60<m['x']<330 and 200<m['y']<700)
    check('time runs again',E('slice.S.speed')>0)
    g=pg.locator('#goal').bounding_box();mini=E("()=>{const r=slice.miniBox.getBoundingClientRect();return r.left}");world=pg.locator('#worldbtn').bounding_box();check('the small map is off at first, and the goal does not cover the buttons beside it',E("()=>getComputedStyle(slice.miniBox).display==='none'") and g['x']+g['width']<=world['x']+1)
    E("()=>{slice.K.court.next=1e9;CourtUI.beaten=()=>false}")   # chance has no place in this test
    # a tap on the place, then March
    x,y=E("()=>{const p=slice.S.places.find(p=>p.name==='Varnholt');return slice.toScreen(p.x+.5,p.y+.5).map(v=>v/devicePixelRatio)}");pg.mouse.click(x,y);pg.wait_for_selector('#sendcard [data-do=march]');check('a tap on the marked place names it on a card','Varnholt' in pg.inner_text('#sendcard') and E("()=>!slice.S.armies.find(a=>a.owner==='you').path"));pg.wait_for_timeout(600);pg.click('#sendcard [data-do=march]');pg.wait_for_timeout(300);check('and March sends the army',E("()=>{const a=slice.S.armies.find(a=>a.owner==='you');return !!a.path}"))
    E("slice.S.speed=4");pg.wait_for_function('()=>!!slice.offer',timeout=60000);check('the fight there is offered',E("slice.offer.foe.place.name")=='Varnholt');E("slice.S.speed=1");E("slice.endOffer(false)")
    left=E("()=>slice.S.armies.find(a=>a.owner==='you').count");check('a first fight without orders is won, with real losses ('+str(left)+' of 200 left)',E("slice.S.places.find(p=>p.name==='Varnholt').owner")=='you' and 25<left<180)
    wait('Varnholt is yours');shot('5');press('Give it');wait('Your ambition');k=E("()=>{const s=slice,k=s.S.kingdoms.kingdoms.find(k=>k.kin),v=s.S.places.find(p=>p.name==='Varnholt');return [v.owner===k.id,k.relation,s.K.story.given,s.K.cities.length]}");check('Varnholt goes to House Varn and the empire warms',k==[True,60,'ulric-varn',1]);shot('6');press()
    # the rival
    E("()=>{slice.S.time+=StoryUI.RAID.intro}");wait('A rival');rv=pg.inner_text('#letter .who');print('rival:',rv);shot('7');press();E("()=>{slice.S.time=slice.K.story.nextRaid+1}");wait('is coming');shot('8');press()
    r=E("()=>{const s=slice,a=s.S.armies.find(a=>a.id===s.K.story.party);return [!!a,a.lordName,a.count,s.S.places.find(p=>p.id===a.target).owner]}");check('he marches on a place of yours with a real army',r[0] and r[3]=='you' and r[2]>=70);print(r)
    E("slice.S.speed=4");pg.wait_for_function('()=>!!(slice.offer&&slice.offer.defend)',timeout=300000);check('the attack arrives and can be defended',True);E("slice.S.speed=1");E("slice.endOffer(false)");wait('is beaten');shot('9');press()
    E("()=>{slice.S.time=Math.max(slice.K.story.grudge.due,slice.K.wroteAt+StoryUI.POST.gap)+1}");wait('A letter from');shot('9b');h=E("slice.K.story.grudge.heat");txt=pg.inner_text('#letter section');press('Mock him');check('he writes about the fight, and mockery makes him angrier',len(txt)>150 and E("slice.K.story.grudge.heat")>h);print(txt[:400])
    # saved and restored
    E("slice.saveGame('t')");pg.reload();pg.click('#guest') if pg.locator('#guest').count() and not pg.locator('#continueGame').count() else None;pg.click('#continueGame');pg.wait_for_function('()=>window.slice&&window.StoryUI&&!document.querySelector("#hall")',timeout=60000);pg.wait_for_timeout(1500)
    check('a reload carries the story on without repeating the opening',E("slice.K.story.step")=='ambition' and title()=='' and E("slice.K.story.beaten")==1)
    # ambitions, reunion, council
    E("()=>{slice.K.story.rival=null;slice.K.renownLedger.points=80}");wait('Your ambition');press();check('a second ambition follows',E("slice.K.story.step")=='ambition2');print(pg.inner_text('#goal'))
    t=E("()=>slice.K.story.trial.kind");E("()=>{const c=slice.K.cities[0].tiles.find(t=>t.building==='Hall');c.level=2}");wait('Chapter 2');shot('10');press();check('the goal counts towns and castles',' of ' in pg.inner_text('#goal'))
    pg.click('#goalgo');pg.wait_for_timeout(200)
    E("()=>{let n=0;for(const p of slice.S.places)if(p.empire==='aldmere'&&['town','fort'].includes(p.kind)&&n++<9){p.owner='you';p.garrison=p.max}}");wait('The council can meet');press();pg.click('#goalgo');wait('The council');shot('11');txt=pg.inner_text('#letter');check('the council lists five other clans with a reason each',txt.count('✔')+txt.count('✘')==5);check('there are enough votes','Call the vote' in txt);press('Call the vote');pg.wait_for_function("()=>/crowned|You lead/.test(document.querySelector('#letter h2')?.textContent||'')");shot('12');print(pg.inner_text('#letter'));press()
    check('the crown is won and kept',E("()=>slice.K.crown.empire==='aldmere'&&slice.K.story.step==='done'"));check('no page errors '+str(errs[:2]),not errs)
    # sizes
    for vw,vh in [(390,844),(844,390),(360,640)]:
      pg.set_viewport_size({'width':vw,'height':vh});pg.wait_for_timeout(700);h=E("document.getElementById('top').getBoundingClientRect().height");small=E("()=>[...document.querySelectorAll('#top button')].filter(b=>{const r=b.getBoundingClientRect();return r.width<44||r.height<44||r.right>innerWidth}).length");nm=E("()=>{const e=document.querySelector('#top>b');return e.getBoundingClientRect().height}")
      check(f'{vw}x{vh}: top bar {round(h)} px, buttons big enough, name on at most two lines',h<=(96 if vh>vw else 70) and small==0 and nm<=44);shot('size'+str(vw))
    b.close()
finally:srv.kill()
print('FAILED: '+str(fails) if fails else 'all passed');sys.exit(bool(fails))
