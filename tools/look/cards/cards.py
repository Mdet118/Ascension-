# The small pictures of the build menu (game/look/cards/*.webp), taken from the real 3D town. Run again when the town's buildings change:
#   python3 tools/look/cards/cards.py [--sheet FILE]
import base64,io,os,re,subprocess,sys,time
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c))
srv=subprocess.Popen([sys.executable,'-m','http.server','8992'],cwd=R,stdout=-3,stderr=-3);time.sleep(1);P=[]
DIST=dict(Well=4.0,Garden=4.2,Wall=6.5,Gate=8.2,Watchtower=9.2,Platform=6.2,Barracks=6.6,Academy=6.8,Mine=4.6,Quarry=4.6,Farm=4.8,Lumbermill=4.8)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page(viewport={'width':500,'height':322},device_scale_factor=2);pg.set_default_timeout(90000);E=pg.evaluate
    pg.goto('http://localhost:8992/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.locator(q).evaluate('e=>e.click()')
    pg.wait_for_function('()=>window.slice&&window.Town3D&&window.Builder&&!document.querySelector("#hall")');E("()=>{window.__noSave=true;window.__noStory=true;slice.enterPlace(slice.S.places[0])}")
    pg.wait_for_function("()=>slice.D3()&&Town3D.stats().tris>5000");pg.wait_for_timeout(2000);E("()=>{window.requestAnimationFrame=()=>0}");pg.wait_for_timeout(500)
    for n in ['Farm','Lumbermill','Quarry','Mine','Warehouse','House','Well','Garden','Tavern','Academy','Barracks','Workshop','Wall','Gate','Watchtower','Platform']:
      u=E("""([n,d])=>{const w=13,t=[...Array(w*w)].map(()=>({terrain:'grass'})),m=6*(w+1),set=(i,b)=>{t[i]={terrain:'grass',building:b,level:b==='Barracks'?2:3}};if(['Wall','Gate','Watchtower'].includes(n))for(const q of[-2,-1,0,1,2])set(m+q,q?'Wall':n);else set(m,n);
        const tall={Watchtower:1.05,Gate:.75,Academy:.55,Barracks:.1,Platform:.3,Wall:.1}[n]??-.05;const city={kind:'castle',w,rows:w,wood:false,tiles:t},H=['Watchtower','Gate','Academy','Barracks'].includes(n)?.9:.15,yaw=.55;const b=tall-.22,o={d,x:-Math.sin(yaw)*b,z:-Math.cos(yaw)*b,yaw};Object.assign(Town3D.W,o);Object.assign(Town3D.V,o);
        const M={key:'show|card'+n,city,roads:[],road:new Set(),inTown:()=>false,homes:0,empire:'aldmere',own:true,biome:'plains',realm:0};for(let i=0;i<3;i++){Object.assign(Town3D.W,o);Object.assign(Town3D.V,o);Town3D.draw(M,{time:150,still:true})}return GL3.gl.domElement.toDataURL('image/png')}""",[n,DIST.get(n,5.4)*{'Watchtower':.66,'Gate':.66,'Academy':.66,'Platform':.66}.get(n,.6)])
      im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB');w,h=im.size;k=250/161;im=im.crop((int((w-h*k)/2),0,int((w+h*k)/2),h)) if w/h>k else im;im=im.resize((250,161),Image.LANCZOS);P.append(im)
      if '--sheet' not in sys.argv or '--save' in sys.argv:im.save(R+'/game/look/cards/'+n+'.webp',quality=84,method=6)
    b.close()
finally:srv.kill()
if '--sheet' in sys.argv:
  o=Image.new('RGB',(4*255,4*166))
  for i,a in enumerate(P):o.paste(a,(i%4*255,i//4*166))
  o.save(sys.argv[sys.argv.index('--sheet')+1])
