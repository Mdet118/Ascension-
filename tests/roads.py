# 7z-12 trails are roads: armies walk trail cells faster (design doc: modest road bonus), player orders route along them,
# and the order message gives the arrival time as minutes and seconds plus the share of the way that is on a trail.
import time,subprocess,os,sys
from playwright.sync_api import sync_playwright
CHROME=next((c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c)),None)
srv=subprocess.Popen([sys.executable,'-m','http.server','8813'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
fails=[]
def check(n,ok):
  print(('PASS ' if ok else 'FAIL ')+n)
  if not ok:fails.append(n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CHROME} if CHROME else {}))
    for vw,vh,label in [(1000,640,'desktop'),(844,390,'phone landscape'),(390,844,'phone portrait')]:
      pg=b.new_page(viewport={'width':vw,'height':vh});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto('http://localhost:8813/game/index.html');pg.wait_for_function('()=>window.slice');pg.wait_for_timeout(1200);pg.evaluate("()=>{window.__noSave=true;slice.fogOn=false}")
      r=pg.evaluate("""()=>{const s=slice,w=s.w,T=Terrain;let n=0,wet=0;for(let i=0;i<s.ROAD.length;i++)if(s.ROAD[i]){n++;if(w.river[i])wet++}
        const c=s.S.places[0],rows=[];for(const q of s.S.places){if(q===c||q.kind==='camp'||q.kind==='den')continue;const pr=T.findPath(w,{x:c.x,y:c.y},{x:q.x,y:q.y},s.ROAD);if(!pr)continue;const pn=T.findPath(w,{x:c.x,y:c.y},{x:q.x,y:q.y});
          rows.push({off:T.travelTime(w,pn,.9,null).seconds,on:T.travelTime(w,pr,.9,s.ROAD).seconds,share:s.roadShare(pr)})}
        return{n,wet,rows}}""")
      check(label+': trails cover road cells (%d), none on a river (%d)'%(r['n'],r['wet']),r['n']>200 and r['wet']==0)
      rows=r['rows'];faster=sum(1 for x in rows if x['on']<x['off']-.5);slower=sum(1 for x in rows if x['on']>x['off']+.01)
      check(label+': roads never slow a march and speed up %d of %d routes'%(faster,len(rows)),slower==0 and faster>=len(rows)//4)
      adv=pg.evaluate("""()=>{const s=slice,w=s.w,T=Terrain,c=s.S.places[0],q=s.S.places.filter(p=>p!==c&&p.kind==='village')[0],path=T.findPath(w,{x:c.x,y:c.y},{x:q.x,y:q.y},s.ROAD);
        const run=(road)=>{let pr={seg:0,f:0},x=c.x,y=c.y;for(let i=0;i<400;i++){const o=T.advance(w,path,pr,.1,.9,road);pr=o;if(o.done)break}return pr.done?1:0};
        const dist=(road)=>{let pr={seg:0,f:0},t=0;while(t<2000){const o=T.advance(w,path,pr,.1,.9,road);pr=o;t+=.1;if(o.done)break}return t};return{on:dist(s.ROAD),off:dist(null)}}""")
      check(label+': an army really arrives sooner on the road (%.1f s against %.1f s)'%(adv['on'],adv['off']),adv['on']<adv['off'])
      msg=pg.evaluate("""()=>{const s=slice,w=s.w,c=s.S.places[0],q=s.S.places.find(p=>p!==c&&p.kind==='village'),a=s.S.armies.find(a=>a.owner==='you');a.path=Terrain.findPath(w,{x:a.x,y:a.y},{x:q.x,y:q.y},s.ROAD);s.report(a);return document.getElementById('info').textContent}""")
      import re
      check(label+': the order message gives an arrival time (%s)'%msg[:90],re.search(r'Arrives in about (\d+ min \d\d s|\d+ s)',msg) is not None)
      check(label+': no page errors',not errs)
      pg.close()
    b.close()
finally:
  srv.terminate()
print('FAILS:',fails);sys.exit(1 if fails else 0)
