# Kingsward as in the owner's screenshots. python3 shot.py ROOT OUT   (ROOT: folder that holds game/)
import os,sys,subprocess,time
from playwright.sync_api import sync_playwright
root,out=sys.argv[1:3];PORT=os.environ.get('PORT','8971');srv=subprocess.Popen([sys.executable,'-m','http.server',PORT],cwd=root,stdout=-3,stderr=-3);time.sleep(1)
CH=next(c for c in['/usr/bin/chromium','/usr/bin/google-chrome']if os.path.exists(c))
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':395,'height':859},device_scale_factor=float(os.environ.get('DPR','2')),has_touch=True,is_mobile=True);os.environ.get('STORY') or cx.add_init_script('window.__noStory=true');pg=cx.new_page();pg.set_default_timeout(120000);pg.on('pageerror',lambda e:print('ERR',str(e)[:300]));pg.on('console',lambda m:m.type in('error','warning') and '403' not in m.text and 'accounts' not in m.text and print('CON',m.text[:300]))
    pg.goto('http://localhost:'+PORT+'/game/');pg.click('#guest');pg.click('#newCampaign');pg.click('[data-id=aldmere]');pg.click('[data-id=house-merrow]');pg.locator('#kin button').nth(0).click();pg.click('#enterGame')
    pg.wait_for_function('()=>window.slice&&!document.querySelector("#hall")');pg.wait_for_function('()=>window.StoryMap3D||1');pg.wait_for_timeout(9000)
    print(pg.evaluate("()=>{const s=slice,h=s.S.places[0],a=s.S.armies.find(z=>z.owner==='you');return JSON.stringify([s.cam,h.x,h.y,a.x,a.y,Object.keys(window).filter(k=>/story|look|world3|map/i.test(k))])}"))
    if os.environ.get('STORY'):
        for i in range(14):
            n=pg.evaluate("()=>{const l=document.querySelector('#letter');if(!l||!l.offsetParent&&getComputedStyle(l).display==='none')return null;const b=[...l.querySelectorAll('button')].filter(b=>b.offsetParent);if(!b.length)return null;b[b.length-1].click();return b.map(x=>x.innerText).join('|')}");print('card',n);pg.wait_for_timeout(900)
            if n is None and i>3:break
    VS=eval(os.environ.get('VIEWS','[("far",24,0,1.5),("near",47,-.6,1.6)]'))
    if os.environ.get('PRE'):print(pg.evaluate(os.environ['PRE']))
    for n,s,dx,dy in VS:
        pg.evaluate("([s,dx,dy])=>{const h=slice.S.places[0],c=slice.cam,k=devicePixelRatio,W=innerWidth*k,H=innerHeight*k;s*=k;c.s=s;c.x=h.x+.5+dx-W/s/2;c.y=(h.y+.5+dy)*.66-H/s/2;slice.draw&&slice.draw()}",[s,dx,dy]);pg.wait_for_timeout(2500)
        pg.evaluate("([s,dx,dy])=>{const h=slice.S.places[0],c=slice.cam,k=devicePixelRatio,W=innerWidth*k,H=innerHeight*k;s*=k;c.s=s;c.x=h.x+.5+dx-W/s/2;c.y=(h.y+.5+dy)*.66-H/s/2}",[s,dx,dy]);pg.wait_for_timeout(1200);pg.screenshot(path=out+n+'.png');print('STATS',n,pg.evaluate("()=>{const a=World3D.stats(),gl=GL3.gl,c=gl.getContext(),px=new Uint8Array(4);let t=performance.now();for(let i=0;i<3;i++){const k=slice.cam;gl.render.call(gl,...(window.__sc||[]).length?window.__sc:[]);}return JSON.stringify(a)}") if 0 else pg.evaluate('()=>JSON.stringify([World3D.stats(),window.__lord&&__lord.tris])'))
    b.close()
finally:srv.kill()
