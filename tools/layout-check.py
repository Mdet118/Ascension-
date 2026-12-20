"""Read-only smoke test of map panels. Run with Playwright and Chromium."""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sizes = [(360,640),(390,844),(412,915),(844,390),(915,412)]
panels = dict(armies='armiesbtn',commanders='cbtn',realms='rbtn',menu='gbtn',atlas='atlasUI')
audit = """()=>{
 const rect=e=>e.getBoundingClientRect();
 const label=e=>e.id||e.getAttribute('aria-label')||e.textContent.trim().slice(0,32)||e.tagName;
 const visible=[...document.querySelectorAll('body *')].filter(e=>{
   const r=rect(e),s=getComputedStyle(e);
   return r.width&&r.height&&s.visibility!=='hidden'&&s.opacity!=='0'&&r.bottom>0&&r.top<innerHeight;
 });
 const fixed=visible.filter(e=>getComputedStyle(e).position==='fixed'&&!['wrap','c'].includes(e.id));
 const overlaps=[];
 fixed.forEach((a,i)=>fixed.slice(i+1).forEach(b=>{
   if(a.contains(b)||b.contains(a))return;
   const x=rect(a),y=rect(b);
   if(Math.min(x.right,y.right)>Math.max(x.left,y.left)+1&&Math.min(x.bottom,y.bottom)>Math.max(x.top,y.top)+1)
     overlaps.push([label(a),label(b)]);
 }));
 const small=[],clipped=[],overflow=[];
 for(const e of visible){
   const r=rect(e),s=getComputedStyle(e);
   if(e.matches('button,input,select,a,[role=button]')&&(r.width<44||r.height<44))
     small.push([label(e),Math.round(r.width),Math.round(r.height)]);
   if(e.textContent.trim()&&e.clientWidth&&
      ((['hidden','clip'].includes(s.overflowX)&&e.scrollWidth>e.clientWidth+1)||
       (['hidden','clip'].includes(s.overflowY)&&e.scrollHeight>e.clientHeight+1))) clipped.push(label(e));
   if(r.x< -1||r.right>innerWidth+1) overflow.push(label(e));
 }
 return {small,overlaps,clipped,overflow,extraWidth:Math.max(0,document.documentElement.scrollWidth-innerWidth)};
}"""
out = Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/ascension-layout')
out.mkdir(parents=True,exist_ok=True)
results = {}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w,h in sizes:
        page = browser.new_page(viewport={'width':w,'height':h},has_touch=True)
        errors = []
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto((Path(__file__).resolve().parents[1]/'game/index.html').as_uri())
        page.wait_for_function('()=>window.slice',timeout=90000)
        page.evaluate('slice.S.speed=0')
        for name,control in panels.items():
            page.evaluate("document.querySelector('#tilepanel').style.display='none'")
            if name=='atlas':
                page.evaluate('slice.enterAtlas(slice.w.N/2,slice.w.N/2,slice.mapMinS())')
            else:
                page.locator('#'+control).evaluate('e=>e.click()')
            page.locator('#atlasUI' if name=='atlas' else '#tilepanel').wait_for()
            key = f'{w}x{h}-{name}'
            page.screenshot(path=out/(key+'.png'))
            results[key] = page.evaluate(audit)
            results[key]['errors'] = errors.copy()
            print(key, {k:len(v) if isinstance(v,list) else v for k,v in results[key].items()},flush=True)
        page.close()
    browser.close()
(out/'report.json').write_text(json.dumps(results,indent=2))
assert len(results)==25 and not any(r['errors'] for r in results.values())
