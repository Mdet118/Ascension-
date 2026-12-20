# Go-live (owner, 2026-12-19): the site root opens the redesign game (query kept), classic.html still runs the old game.
# 3 screen sizes; screenshots to $GL_SHOTS.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8791'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
SHOTS=os.environ.get('GL_SHOTS')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      ctx=b.new_context(viewport={'width':vw,'height':vh});pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8791/?fog=0')
      for selector in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]']:
        pg.locator(selector).click(timeout=10000)
      pg.locator('#enterGame').click(timeout=10000)
      pg.wait_for_function('()=>window.slice',timeout=30000);pg.wait_for_timeout(800)
      check(label+': the site root opens the redesign game',pg.url.endswith('/game/index.html?fog=0#choose'))
      check(label+': the query is kept (fog off)',pg.evaluate('()=>slice.fogOn')==False)
      check(label+': no page errors in the game',not errs)
      if SHOTS:os.makedirs(SHOTS,exist_ok=True);pg.screenshot(path=os.path.join(SHOTS,'live-'+label.replace(' ','-')+'.png'))
      errs.clear();pg.goto('http://localhost:8791/classic.html');pg.wait_for_timeout(1500)
      check(label+': classic.html still shows the old game',pg.evaluate("()=>document.title").startswith('Ascension: The Shattered Realms'))
      check(label+': no page errors in the classic game',not errs)
      ctx.close()
    b.close()
finally:srv.kill()
print('all pass' if not fails else 'FAILS: '+str(fails));sys.exit(1 if fails else 0)
