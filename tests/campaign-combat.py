"""Use an isolated browser profile. Inject encounters and fast-forward only in the test."""
import os, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY']} if sys.argv[1].startswith('https') and 'HTTPS_PROXY' in os.environ else None)
 pg=browser.new_page(viewport={'width':390,'height':844},has_touch=True,ignore_https_errors=True,reduced_motion='reduce')
 pg.set_default_timeout(125000)
 errors=[]
 pg.on('pageerror',lambda e:(print('ERROR',e),errors.append(str(e))))
 pg.add_init_script('window.__noStory=true')   # tests/act-one.py covers the story
 pg.add_init_script("""window.addEventListener('DOMContentLoaded',()=>{
  if(!window.Siege)return;
  const tick=Siege.tick;
  Siege.tick=(s,d)=>{window.combat=s;for(let i=window.jump||1;i>0&&!s.winner;i--)tick(s,d);window.jump=1;};
 })""")
 pg.goto(sys.argv[1],wait_until='domcontentloaded')
 js=pg.evaluate
 for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.tap(q)
 pg.wait_for_function('window.slice && window.CampaignBattle && !document.querySelector("#hall")')
 print('Realm ready')
 js("""()=>{const s=slice,me=s.S.armies.find(a=>a.owner==='you'),pl=s.S.places.find(p=>p.kind==='village'&&p.owner!=='you');
  window.pid=pl.id;me.troops={infantry:165,archers:35,cavalry:30};me.count=230;pl.garrison=30;me.x=pl.x;me.y=pl.y+4;
  s.offerBattle(me,{id:'garrison-'+pl.id,owner:'foe',x:pl.x,y:pl.y,count:30,place:pl,path:null});s.endOffer(true)}""")
 def frame():
  fr=pg.wait_for_selector('iframe[title="Ascension battle"]').content_frame()
  fr.wait_for_selector('#cards button')
  return fr
 def shot(name):
  if os.getenv('SIEGE_SHOTS'):pg.screenshot(path=os.path.join(os.environ['SIEGE_SHOTS'],name+'.png'))
 f=frame();print('Village deployed');shot('Village')
 f.wait_for_function('window.combat && combat.time>0')
 assert f.evaluate('combat.village && combat.initial[0]===230 && !combat.pending.length && combat.gates[1]===0')
 f.evaluate('window.jump=590');f.wait_for_function('combat.time>19||combat.winner')
 pg.wait_for_timeout(700);shot('VillageFight')
 # pause, orders while paused, double speed
 if not f.evaluate('!!combat.winner'):
  f.tap('#pace [data-pace="0"]');t=f.evaluate('combat.time');pg.wait_for_timeout(900);assert f.evaluate('combat.time')-t<.2,'pause holds the fight';f.tap('#allHold');assert f.evaluate('Object.values(combat.held).some(Boolean)'),'orders work while paused';f.tap('#allGo');f.tap('#pace [data-pace="2"]');pg.wait_for_timeout(900);assert f.evaluate('combat.time')>t,'and it goes on'
 if not f.evaluate('!!combat.winner'):
  # two taps take every squad of a kind, and one order moves them all; pulling a squad's flag marches it
  f.tap('#pace [data-pace="0"]');i=f.evaluate('[0,1,2,3].find(k=>new Set(combat.units.filter(u=>!u.team&&u.hp>0&&Siege.kind(u.squad)===k).map(u=>u.squad)).size>1)??-1')
  if i>=0:
   c=f.locator('#cards button').nth(i);c.evaluate('b=>{b.click();b.click()}');assert 'all' in c.get_attribute('class'),'two taps choose all of a kind';f.evaluate('window.__o=JSON.stringify(combat.orders);for(const k in combat.orders)combat.orders[k]=9;combat.targets={};combat.focus={}');pg.touchscreen.tap(195,560);pg.wait_for_timeout(200);assert f.evaluate('Object.values(combat.targets).filter(Boolean).length+Object.keys(combat.focus).length+Object.values(combat.orders).filter(v=>v!==9).length')>=2,'one order for all of them';f.evaluate('Object.assign(combat.orders,JSON.parse(__o))');c.evaluate('b=>{b.click()}')
  r=f.evaluate('(()=>{const s=new Set(combat.units.filter(u=>!u.team&&u.hp>0).map(u=>u.squad));for(const t of document.querySelectorAll("#tags>*")){const r=t.getBoundingClientRect();if(!t.hidden&&r.width&&r.top>90&&r.bottom<560)return[r.left+r.width/2,r.top+r.height/2]}})()')
  if r:
   f.evaluate('combat.targets={}');m=pg.mouse;m.move(*r);m.down();m.move(r[0]+30,r[1]+50,steps=4);shot('Pull');m.move(200,575,steps=4);m.up();pg.wait_for_timeout(200);print('pull',f.evaluate('JSON.stringify(combat.targets)'))
  f.tap('#pace [data-pace="2"]')
 assert 'beats' in f.inner_text('#cards'),'cards name what they beat'
 f.evaluate('window.jump=9100');f.wait_for_selector('#end:not([hidden])')
 assert f.evaluate('result.textContent==="Victory"')
 print(f.inner_text('#end'));shot('Result');assert 'Best squad' in f.inner_text('#end') and 'of 165' in f.inner_text('#end'),'the result names the losses and the best squad'
 survivors=f.evaluate('combat.score[0]');f.tap('#again')
 pg.wait_for_function('!slice.battle')
 assert js('slice.S.places.find(p=>p.id===pid).owner==="you"')
 assert js('slice.S.armies.find(a=>a.owner==="you").count')==survivors
 print('Village captured, survivors',survivors)
 village_id=js('window.pid')
 pg.reload(wait_until='domcontentloaded');pg.tap('#continueGame')
 pg.evaluate('id=>{window.pid=id}',village_id)
 pg.wait_for_function('window.slice && window.CampaignBattle && !document.querySelector("#hall")')
 assert js('slice.S.places.find(p=>p.id===pid).owner==="you"')
 print('Save restored')
 js("""()=>{const s=slice,me=s.S.armies.find(a=>a.owner==='you');
  s.offerBattle(me,{id:'field-test',owner:'foe',x:me.x+1,y:me.y,count:20});s.endOffer(true)}""")
 f=frame();assert f.evaluate('!!frameElement.encounter && !frameElement.encounter.city')
 shot('Field');f.tap('#ourQueue');f.tap('#yield');f.tap('#yield');f.tap('#again')
 pg.wait_for_function('!slice.battle')
 print('Field surrender returned')
 js("""()=>{const s=slice,pl=s.S.places.find(p=>p.id===pid);
  s.offerDefence({id:'raid-test',owner:'foe',x:pl.x,y:pl.y+3,count:20},pl);s.endOffer(true)}""")
 f=frame();assert f.evaluate('frameElement.encounter.defending && !autoPosts.hidden')
 shot('Defense')
 assert not errors,errors
 print('PASS campaign capture, return, reload, field and defense entry')
 browser.close()
