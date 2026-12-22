# A player who does nothing for 20 minutes must be contacted and attacked. Real time, so it takes 20 minutes. Run it by hand, not in the quick set.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
CHROME=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));MIN=float(os.getenv('MINUTES','20'))
srv=subprocess.Popen([sys.executable,'-m','http.server','8788'],stdout=-3,stderr=-3,cwd=os.getenv('ROOT') or None);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']);cx=b.new_context(viewport={'width':390,'height':844});cx.add_init_script("localStorage.setItem('ascension-map','flat')");pg=cx.new_page();errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    pg.goto('http://localhost:8788/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&!document.querySelector("#hall")')
    letters=[];raids=[];offers=[];t0=time.time()
    while time.time()-t0<MIN*60:
      pg.wait_for_timeout(2000);m=round((time.time()-t0)/60,1)
      if pg.locator('#letter button').count():
        letters.append((m,pg.inner_text('#letter h2')));pg.locator('#letter button').last.click()
      r=E("()=>slice.S.armies.filter(a=>a.grudge||a.owner==='foe'&&a.target&&slice.S.places.some(p=>p.owner==='you'&&(a.target===p||a.target===p.id||a.target.id===p.id))).map(a=>a.id)")
      for x in r:
        if x not in [q[1] for q in raids]:raids.append((m,x))
      if E("()=>!!(slice.offer||slice.battle||slice.contact)"):
        if not offers or m-offers[-1]>.5:offers.append(m)
        for t in ['Withdraw','Let them','Leave','Resolve','Retreat','Give up']:
          l=pg.get_by_role('button',name=t)
          if l.count() and l.first.is_visible():l.first.click();break
    s=E("()=>({places:slice.S.places.filter(p=>p.owner==='you').length,time:slice.S.time,log:slice.K.reports.slice(-12).map(r=>r.title)})")
    print('letters',letters);print('raids',raids);print('fight offers',offers);print(s);ok=len(letters)>3 and (raids or offers) and not errs;print('errors',errs[:3]);print('ALL PASS' if ok else 'FAILED');sys.exit(0 if ok else 1)
finally:srv.kill()
