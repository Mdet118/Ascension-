# The small pictures of the auras in the Store (game/look/looks/aura-*.webp): Lord Ulric with each of them
import base64,io,os,shutil,subprocess,sys,time
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..');S=subprocess.Popen([sys.executable,'-m','http.server','8990'],cwd=R,stdout=-3,stderr=-3);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page();pg.set_default_timeout(0);pg.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    pg.goto('http://localhost:8990/game/champions/');pg.wait_for_function('()=>window.CP&&CP.me')
    for f in('models.js','skins.js'):pg.add_script_tag(url='../waves/'+f)
    o=pg.evaluate("""async()=>{const T=THREE,c=document.createElement('canvas'),R=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});R.outputColorSpace=T.LinearSRGBColorSpace;R.setClearColor(0,0);R.setSize(512,512,false);const s=new T.Scene(),l=await LordMaker.make(s),k=new T.PerspectiveCamera(20,1,.1,50),X=WavesSkins,L=X.lights(s,420),o={};l.look(Champions[0].look);l.step(0,0,.35,2.05);k.position.set(0,1.75,7.6);k.lookAt(0,1.08,0);
 for(const id of Purse.LOOKS.filter(x=>x.kind==='aura').map(x=>x.id)){if(X.AURA[id])X.AURA[id](L.put,3.37,0,0);L.end(3.37);R.render(s,k);o[id]=c.toDataURL('image/png')}return o}""")
    for i,u in o.items():Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA').resize((256,256),Image.LANCZOS).save(R+'/game/look/looks/'+i+'.webp',quality=84,method=6)
    print(len(o),'auras');b.close()
finally:S.kill()
