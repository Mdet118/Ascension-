# "Tell us what you think": found in the game menu, shows what it sends, goes out by share sheet or clipboard, and asks once after twenty minutes.
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
C=os.getenv('CHROMIUM') or next(c for c in ['/usr/bin/chromium','/usr/bin/google-chrome'] if os.path.exists(c));SHOT=os.getenv('SHOTS')
srv=subprocess.Popen([sys.executable,'-m','http.server','8786'],stdout=-3,stderr=-3);time.sleep(1);bad=[]
def ok(c,m):print(('ok   ' if c else 'FAIL ')+m,flush=True);bad.append(m) if not c else None
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=C,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);cx=b.new_context(viewport={'width':390,'height':700},has_touch=True);cx.add_init_script("localStorage.setItem('ascension-map','flat');navigator.share=async o=>{window.__sent=o.text}");pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda x:errs.append(str(x)));E=pg.evaluate
    pg.goto('http://localhost:8786/game/')
    for q in ['#guest','#newCampaign','[data-id=aldmere]','[data-id=house-merrow]','#enterGame']:pg.click(q)
    pg.wait_for_function('()=>window.slice&&window.Feedback&&!document.querySelector("#hall")')
    for _ in range(3):pg.wait_for_selector('#letter button');pg.locator('#letter button').first.click();pg.wait_for_timeout(250)
    pg.click('#gbtn');pg.get_by_role('button',name='Tell us what you think').click();pg.wait_for_selector('#fb')
    ok(E("()=>slice.S.speed===0"),'the game waits while you write')
    pg.click('#fb [data-f="4"]');pg.fill('#fb-odd','The <b>gate</b> was hard to find');pg.locator('#fb summary').click()
    if SHOT:pg.screenshot(path=os.path.join(SHOT,'L_fb.png'))
    ok(E("()=>[...document.querySelectorAll('#fb button')].every(b=>b.getBoundingClientRect().height>=44)&&document.querySelector('#fb section').scrollWidth<=innerWidth"),'big buttons, nothing off the side')
    ok('Lady Aveline Merrow' in pg.inner_text('#fb details'),'it shows the facts it sends')
    pg.click('#fb .go');pg.wait_for_function('()=>window.__sent');t=E('()=>__sent');ok('Fun: 4 of 5' in t and 'hard to find' in t and 'Pictures a second' in t,'the answers and the facts go to the share sheet')
    pg.click('#fb .no');ok(E("()=>!document.querySelector('#fb')&&slice.S.speed===1"),'and the game goes on')
    ok(not errs,'no errors '+str(errs[:2]))
finally:srv.kill()
print('FAILS',len(bad));sys.exit(bool(bad))
