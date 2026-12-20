# Trade section of the Economy tab in a real browser at three sizes: hidden advice without a hub, buy/sell buttons next to a hub with a Warehouse, gold and goods change, saved.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
OUT=os.environ.get('OUT','/tmp/market-ui');os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen([sys.executable,'-m','http.server','8797'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME)
    for vw,vh,label in [(900,600,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      tag=label.replace(' ','_');pg=br.new_page(viewport={'width':vw,'height':vh},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else 0)
      pg.goto('http://localhost:8797/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(900)
      pg.evaluate("()=>(slice.enterPlace(slice.S.places[0]),slice.skipIntro())");pg.wait_for_timeout(400)
      def tab(n):pg.locator('#citytabs button[aria-label=%s]'%n).click();pg.wait_for_timeout(300)
      tab('Economy');t=pg.inner_text('#tabpanel');check(label+': no hub in reach: advice only','Trade' in t and 'Take a trade hub' in t and 'Buy 10' not in t)
      pg.evaluate("()=>{const h=slice.S.places.find(p=>p.kind==='hub');h.owner='you';for(const t of slice.cityOf(slice.S.places[0]).tiles)if(t.building==='Warehouse'||t.building==='Market'){t.building=null}}");tab('Build');tab('Economy')
      t=pg.inner_text('#tabpanel');check(label+': owned hub without Warehouse says build one','Build a Warehouse to trade here' in t)
      pg.evaluate("()=>{const c=slice.cityOf(slice.S.places[0]);const i=c.tiles.findIndex(t=>!t.building&&t.terrain==='grass');c.tiles[i].building='Warehouse';c.tiles[i].level=1;c.tiles[i].remaining=0;slice.K.res.wood=500;slice.K.res.iron=200}");tab('Build');tab('Economy')
      t=pg.inner_text('#tabpanel');check(label+': hub market lists goods and Buy/Sell buttons','Trade hub' in t and 'Buy 10' in t and 'Sell 50' in t)
      s=pg.evaluate("()=>[slice.K.res.wood,slice.K.res.gold]");pg.get_by_role('button',name='Buy 10 wood',exact=False).first.click();pg.wait_for_timeout(300)
      s2=pg.evaluate("()=>[slice.K.res.wood,slice.K.res.gold]");check(label+': buying 10 wood adds wood and costs gold %s -> %s'%(s,s2),s2[0]>s[0]+9.9 and s2[1]<s[1]-10)
      s=s2;pg.get_by_role('button',name='Sell 10 wood',exact=False).first.click();pg.wait_for_timeout(300)
      s2=pg.evaluate("()=>[slice.K.res.wood,slice.K.res.gold]");check(label+': selling returns wood and earns gold %s -> %s'%(s,s2),s2[0]<s[0]-9.9 and s2[1]>s[1]+10)
      check(label+': book saved in K',pg.evaluate("()=>!!slice.K.marketBooks&&Object.keys(slice.K.marketBooks).length===1"))
      sz=pg.evaluate("()=>[...document.querySelectorAll('#tabpanel button')].filter(b=>/^(Buy|Sell)/.test(b.textContent)).map(b=>{const r=b.getBoundingClientRect();return Math.round(Math.min(r.width,r.height))})")
      check(label+': trade buttons are 44 px targets %s'%sz[:3],len(sz)==16 and all(x>=44 for x in sz))
      check(label+': no sideways overflow',pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1&&document.getElementById('tilepanel').scrollWidth<=document.getElementById('tilepanel').clientWidth+1"))
      pg.evaluate("()=>document.getElementById('tilepanel').scrollTop=9999");pg.screenshot(path=OUT+'/trade_%s.png'%tag)
      check(label+': no page errors %s'%errs[:2],not errs)
      pg.close()
    br.close()
finally:srv.terminate()
print('FAILS',fails);sys.exit(1 if fails else 0)
