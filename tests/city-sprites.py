# Stage 8b in a real browser at three screen sizes: the town view and a siege draw the pre-rendered building sprites (tiers, damaged, ruin),
# the damaged/ruin atlases load on demand, chimney smoke is live above baked towns, no console errors, frame cost stays reasonable.
# Screenshots to $OUT (default /tmp/citysprites) for a look.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/citysprites');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8795'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
      pg.goto('http://localhost:8795/game/index.html');pg.wait_for_function('()=>window.slice&&window.BSprite');pg.wait_for_timeout(800)
      pg.evaluate('()=>BSprite.preload()');pg.wait_for_function("()=>BSprite.loaded('ok')");check(label+': the intact atlas loads when asked',True)
      # give the castle a varied town: buildings at different tiers
      pg.evaluate("""()=>{const pl=slice.S.places[0],c=slice.cityOf(pl),T=c.tiles;let h=0;T.forEach((t,i)=>{if(t.building==='House'){t.level=1+(h++%5)}});
        const set=(n,l)=>{const t=T.find(x=>x.building===n);if(t)t.level=l};set('Barracks',3);set('Tavern',4);set('Academy',2);set('Warehouse',5);set('Hall',4)
        slice.enterPlace(pl);slice.skipIntro()}""");pg.wait_for_timeout(900)
      s0=pg.evaluate("()=>Object.assign({},BSprite.stats)");check(label+': the town view draws sprites %s'%s0,(s0.get('ok') or 0)>20)
      pg.screenshot(path=OUT+'/town_%s.png'%tag)
      # construction sites at three stages, fields, yards and props use the new pictures
      pg.evaluate("""()=>{const T=slice.cityOf(slice.S.places[0]).tiles;const hs=T.filter(t=>t.building==='House');
        [[0,.1,1],[1,.5,3],[2,.85,4]].forEach(([i,f,tg])=>{const t=hs[i];if(t){t.pending=tg;t.remaining=Economy.TIER_TIME_H[tg-1]*3600*(1-f)}})}"""); pg.wait_for_timeout(700)
      s1=pg.evaluate("()=>Object.assign({},BSprite.stats)");pg.screenshot(path=OUT+'/sites_%s.png'%tag)
      nk=pg.evaluate("()=>['site1','site2','site3','field','yard','prop_hay'].filter(k=>BSprite.sprite(k,1,'ok')).length");check(label+': site/field/yard/prop sprites exist in the atlas',nk==6)
      # smoke is drawn live on top of the baked town: two frames differ in the sky above a chimney
      f1=pg.evaluate("()=>document.querySelector('canvas').toDataURL()");pg.wait_for_timeout(450);f2=pg.evaluate("()=>document.querySelector('canvas').toDataURL()")
      check(label+': the town is alive (smoke, people move between frames)',f1!=f2)
      # frame cost of the town view
      ms=pg.evaluate("""async()=>{const t0=performance.now();let n=0;await new Promise(r=>{function f(){n++;if(performance.now()-t0>1500)r();else requestAnimationFrame(f)}requestAnimationFrame(f)});return (performance.now()-t0)/n}""")
      check(label+': town view frame time %.1f ms (headless software rendering)'%ms,ms<60)
      pg.evaluate("()=>slice.leavePlace&&slice.leavePlace()")
      # a siege of a walled place: closed gate, then damage and a broken wall section show their pictures
      pg.evaluate("""()=>{const s=slice,me=s.S.armies.find(a=>a.owner==='you'),pl=s.S.places.find(p=>p.owner==='neutral'&&p.kind!=='camp');pl.garrison=Math.min(pl.garrison,60);me.x=pl.x-5;me.y=pl.y;
        s.offerBattle(me,{id:'garrison-'+pl.id,owner:'foe',x:pl.x,y:pl.y,count:Math.max(10,Math.round(pl.garrison)),place:pl,path:null});s.endOffer(true)}""");pg.wait_for_timeout(500)
      pg.evaluate("()=>{slice.battle.setup=0}");pg.wait_for_timeout(300);pg.screenshot(path=OUT+'/siege_intact_%s.png'%tag)
      pg.evaluate("""()=>{const b=slice.battle;let n=0;b.blocks.forEach(r=>{if((r.t==='wall'||r.t==='palisade')&&r.seg&&n<3){if(n===0){r.hp=r.max*.3}else{r.hp=0;r.broken=true}n++}if(r.t==='gate'&&r.closed&&!window.__g){r.hp=r.max*.4;window.__g=1}})}""")
      pg.wait_for_timeout(900);st=pg.evaluate("()=>Object.assign({},BSprite.stats)")
      check(label+': damaged and ruin pictures load on demand and draw %s'%st,(st.get('dmg') or 0)>0 and (st.get('ruin') or 0)>0)
      pg.screenshot(path=OUT+'/siege_damaged_%s.png'%tag)
      check(label+': no page errors %s'%errs,not errs);pg.close()
    br.close()
finally:srv.terminate()
print('FAILED: %s'%fails if fails else 'ALL PASSED');sys.exit(1 if fails else 0)
