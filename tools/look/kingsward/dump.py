import subprocess,sys,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8974'],cwd='/home/claude/kingsward',stdout=-3,stderr=-3);time.sleep(1)
B="const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if __import__('os').path.exists('/usr/bin/google-chrome') else '/usr/bin/chromium',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport={'width':395,'height':859});pg.set_default_timeout(120000)
    pg.add_init_script("window.__noStory=true;let W;Object.defineProperty(window,'World3D',{configurable:true,get:()=>W,set(v){const s=v.start,d=v.draw,m=v.mist;v.start=(D,c)=>{window.__D=D;s(D,c)};v.draw=o=>{window.__o=o;return d(o)};v.mist=(A,on)=>{if(A)window.__A=A;m(A,on)};const w=v.owners;v.owners=(a,c)=>{window.__own=Array.from(a,x=>{const k=x&&c(x);return k?k.join():''});w(a,c)};W=v}})")
    pg.goto('http://localhost:8974/game/');pg.click('#guest');pg.click('#newCampaign');pg.click('[data-id=aldmere]');pg.click('[data-id=house-merrow]');pg.locator('#kin button').nth(0).click();pg.click('#enterGame');pg.wait_for_function('()=>window.__o&&window.__A&&window.__own')
    pg.wait_for_timeout(1500);r=pg.evaluate("()=>{"+B+"const D=__D,H=new Int16Array(D.H.length);for(let i=0;i<H.length;i++)H[i]=Math.round(D.H[i]*16000);const ids=[''],ow=new Uint8Array(__own.length);__own.forEach((c,i)=>{let k=ids.indexOf(c);if(k<0)k=ids.push(c)-1;ow[i]=k});const R=L=>L.map(l=>l.map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)]));let hm=0;for(const v of D.H)hm=Math.max(hm,Math.abs(v));return {hm,N:D.N,H:b64(H),biome:b64(D.biome),names:D.names,rivers:R(D.rivers),trails:R(D.trails),volcano:D.volcano,places:D.places,mist:b64(Uint8Array.from(__A,v=>v*255)),own:b64(ow),ids,o:{places:__o.places,armies:__o.armies,time:__o.time},home:slice.S.places[0].x+','+slice.S.places[0].y}}")
    print(r['hm'],r['N'],r['home'],len(r['ids']),len(r['o']['places']));open('/home/claude/kingsward/page/scene.json','w').write(json.dumps(r,separators=(',',':')));b.close()
finally:srv.kill()
