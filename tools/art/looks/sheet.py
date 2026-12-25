# Look at looks side by side: python3 sheet.py out.png WxH id id ... (id may be id:{json})
import sys,os,json,base64,io,subprocess,time,threading,http.server,functools
from playwright.sync_api import sync_playwright
from PIL import Image
root=os.path.abspath(os.path.dirname(__file__)+'/../../..')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
def session(f):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:m.type=='error' and print(m.text[:300]))
        pg.goto('http://127.0.0.1:%d/tools/art/looks/looks.html'%srv.server_port)
        def pic(i,w,h,o={}):return Image.open(io.BytesIO(base64.b64decode(pg.evaluate('([i,w,h,o])=>pic(i,w,h,o)',[i,w,h,o]).split(',')[1]))).convert('RGBA')
        f(pic);b.close()
if __name__=='__main__':
    w,h=[int(x) for x in sys.argv[2].split('x')]
    def go(pic):
        L=sys.argv[3:];n=min(len(L),int(os.environ.get('COL','4')));S=Image.new('RGBA',(w*n,h*((len(L)+n-1)//n)),'#26305a')
        for k,a in enumerate(L):
            i,_,o=a.partition(':');im=pic(i,w,h,json.loads(o) if o else {});S.alpha_composite(im,(k%n*w,k//n*h))
        S.convert('RGB').save(sys.argv[1])
    session(go)
