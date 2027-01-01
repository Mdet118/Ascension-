# The small pictures of all lords (game/look/lords/*.webp), drawn with the Lord maker of the game: python3 tools/look/faces/faces.py [ids...] ; --sheet FILE makes one picture of the first 60
import base64,io,os,shutil,subprocess,sys,time
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..');OUT=R+'/game/look/lords/';A=sys.argv[1:];sheet=A[A.index('--sheet')+1] if '--sheet' in A else None;want=[a for a in A if a not in('--sheet',sheet)]
S=subprocess.Popen([sys.executable,'-m','http.server','8990'],cwd=R,stdout=-3,stderr=-3);time.sleep(1);got={}
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page();pg.set_default_timeout(0);pg.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    pg.goto('http://localhost:8990/game/champions/');pg.wait_for_function('()=>window.CP&&CP.me')
    for f in('lore.js','siege/heads.js','look/folk.js'):pg.add_script_tag(url='../'+f)
    ids=pg.evaluate("""async()=>{const T=THREE,c=document.createElement('canvas'),R=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});R.outputColorSpace=T.LinearSRGBColorSpace;R.setClearColor(0,0);R.setSize(600,700,false);const s=new T.Scene(),l=await LordMaker.make(s),V=new T.Vector3(),k=new T.PerspectiveCamera(15,6/7,.1,50);
 window.shot=id=>{const L=Folk.of(id);l.look(L);l.step(0,0,.30,2.05);l.J.head.getWorldPosition(V);const up={cap:.10,turban:.09,hood:.03,wizard:.28,horns:.07,crown:.04}[L.hat]||0,z=4.9+up*5;k.position.set(V.x+.02,V.y+.09+up,V.z+z);k.lookAt(V.x+.02,V.y+.09+up,V.z);R.render(s,k);return c.toDataURL('image/png')};return Object.keys(LordHeads)}""")
    ids=[i for i in ids if not want or i in want]
    if sheet:ids=ids if want else ids[::max(1,len(ids)//60)][:60]
    for i in ids:got[i]=Image.open(io.BytesIO(base64.b64decode(pg.evaluate('i=>shot(i)',i).split(',')[1]))).convert('RGBA').resize((300,350),Image.LANCZOS)
    b.close()
finally:S.kill()
if sheet:
  o=Image.new('RGB',(12*150,((len(got)+11)//12)*175),'#bfe0d2')
  for n,(i,m) in enumerate(got.items()):m=m.resize((150,175));o.paste(m,(n%12*150,n//12*175),m)
  o.save(sheet)
else:
  for i,m in got.items():m.save(OUT+i+'.webp',quality=84,method=6)
  print(len(got),'faces,',sum(os.path.getsize(OUT+i+'.webp') for i in got)//1024,'KB')
