# Balance over a long time: the world runs fast with a player who does nothing, and the share of every realm is written down.
# HOURS of game time (default 10). By hand, not in the quick set. No realm should own most of the map, and the map should keep moving.
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));HOURS=float(os.getenv('HOURS','10'));LORD=os.getenv('LORD','aldmere/house-merrow').split('/')
srv=subprocess.Popen([sys.executable,'-m','http.server','8787'],stdout=-3,stderr=-3,cwd=os.getenv('ROOT') or None);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':240,'height':300});cx.add_init_script("localStorage.setItem('ascension-map','flat');window.__noSave=true");pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    pg.goto('http://localhost:8787/game/')
    for q in ['#guest','#newCampaign','[data-id=%s]'%LORD[0],'[data-id=%s]'%LORD[1],'#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.RealmLife&&!document.querySelector("#hall")')
    # nobody plays: letters are closed at once, fights are left to the garrison
    E("()=>{setInterval(()=>{const b=[...document.querySelectorAll('#letter button')].pop();if(b)b.click();if(!b&&slice.S.speed===1)slice.S.speed=20;if(slice.contact)slice.contact.left=0;if(slice.offer)slice.endOffer(false)},150);slice.S.speed=20}")
    seen=[];owner0=None;moves=0;t0=time.time()
    while time.time()-t0<3000:
      pg.wait_for_timeout(5000);s=E("()=>({t:slice.S.time,o:Object.fromEntries(slice.S.places.filter(p=>p.kind!=='camp'&&p.kind!=='den').map(p=>[p.id,p.owner])),n:Object.fromEntries(slice.S.kingdoms.kingdoms.map(k=>[k.id,k.name+(k.fallen?' (fallen)':'')]))})")
      if owner0:moves+=sum(1 for k in s['o'] if s['o'][k]!=owner0.get(k))
      owner0=s['o'];h=s['t']/3600
      if not seen or h-seen[-1][0]>=1:
        c={}
        for o in s['o'].values():c[o]=c.get(o,0)+1
        seen.append((h,c));print('hour %.1f'%h,{s['n'].get(k,k):v for k,v in sorted(c.items(),key=lambda x:-x[1])},'changes',moves,flush=True)
      if h>=HOURS:break
    c=seen[-1][1];tot=sum(c.values());top=max((v for k,v in c.items() if k not in('neutral','you')),default=0)
    print('largest realm %d%% of %d places, %d changes of hands, errors %s'%(100*top/tot,tot,moves,errs[:3]));ok=h>=HOURS*.9 and top<tot*.5 and moves>10 and not errs;print('ALL PASS' if ok else 'FAILED');sys.exit(0 if ok else 1)
finally:srv.kill()
