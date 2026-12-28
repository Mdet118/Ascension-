import subprocess,sys,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8975'],cwd='/home/claude/kingsward/page',stdout=-3,stderr=-3);time.sleep(1)
import os
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=next(c for c in['/usr/bin/chromium','/usr/bin/google-chrome']if os.path.exists(c)),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_context(viewport={'width':393,'height':760},device_scale_factor=2,has_touch=True,is_mobile=True).new_page();pg.set_default_timeout(90000);pg.on('pageerror',lambda e:print('ERR',str(e)[:300]));pg.on('console',lambda m:m.type=='error' and print('CON',m.text[:200]))
    t=time.time();pg.goto('http://localhost:8975/');pg.wait_for_selector('#bar button');print('ready',round(time.time()-t,1));pg.wait_for_timeout(6000);O='/tmp/play/look/'
    pg.screenshot(path=O+'t0.png');pg.click('#b-ulric');pg.wait_for_timeout(5000);pg.screenshot(path=O+'t1.png');q=pg.evaluate('()=>[Test.U.x,Test.U.y]');pg.touchscreen.tap(90,520);pg.wait_for_timeout(1800);pg.screenshot(path=O+'t2.png');print(q,pg.evaluate('()=>[Test.U.x,Test.U.y,Test.U.go,Test.U.tx,Test.U.ty]'));pg.click('#b-all');pg.click('#b-night');pg.wait_for_timeout(6000);pg.screenshot(path=O+'t3.png');print(pg.inner_text('#fps'));b.close()
finally:srv.kill()
