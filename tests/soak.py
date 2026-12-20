"""Idle real-time browser soak. Do not interpret headless timings as phone numbers."""
import argparse, json, math, os, time
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--days',type=float,default=1.0)
args = parser.parse_args()
if not math.isfinite(args.days) or args.days<=0:
    parser.error('days must be positive and finite')
seconds = args.days*86400
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page = browser.new_page(viewport={'width':390,'height':844})
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto((Path(__file__).resolve().parents[1]/'game/index.html').as_uri())
    page.wait_for_function('()=>window.slice',timeout=90000)
    page.evaluate("""()=>{
      slice.S.speed=8;
      window.startTime=slice.S.time;
      window.samples=[];
      window.problem='';
      window.validate=()=>{
        const {S,K}=slice;
        if(![K.t,S.time,...Object.values(K.res),...[...S.armies,...S.places,...S.scouts.list].flatMap(a=>[a.x,a.y])].every(Number.isFinite))
          throw Error('non-finite resource, time or position');
      };
      let last=performance.now();
      requestAnimationFrame(function sample(now){
        try{validate()}catch(e){window.problem=e.message;return}
        if(now>last) samples.push(now-last);
        last=now;
        requestAnimationFrame(sample);
      });
    }""")
    start=time.monotonic()
    previous=-1
    stagnant=0
    while True:
        page.wait_for_timeout(1000)
        elapsed,issue,speed=page.evaluate('[slice.S.time-startTime,problem,slice.S.speed]')
        if issue or errors or speed!=8:
            raise RuntimeError((issue,errors,speed))
        stagnant=stagnant+1 if elapsed<=previous else 0
        if stagnant>30:
            raise RuntimeError('sim stopped')
        previous=elapsed
        if elapsed>=seconds and page.evaluate("slice.saveGame('soak')"):
            break
        if elapsed>seconds+3600:
            raise RuntimeError('no safe save boundary')
    report=page.evaluate("""()=>{
      validate();
      const d=JSON.parse(localStorage.getItem(slice.SAVE_KEY));
      const a=samples.sort((x,y)=>x-y);
      return {saved:d.S.time,seconds:d.S.time-startTime,frames:a.length,
        mean:a.reduce((s,v)=>s+v,0)/a.length,p95:a[Math.floor(.95*a.length)]};
    }""")
    report['wallSeconds']=time.monotonic()-start
    page.reload()
    page.wait_for_function('()=>window.slice',timeout=90000)
    assert page.evaluate("""t=>slice.S.time>=t && slice.S.speed===8 &&
      [...Object.values(slice.K.res),...[...slice.S.places,...slice.S.armies].flatMap(a=>[a.x,a.y])].every(Number.isFinite)""",report['saved'])
    assert not errors,errors
    print(json.dumps(report))
    browser.close()
