# Buying crowns, from the tap to the crowns, with a made-up phone, a made-up store and a made-up server
import os,sys,time,json,subprocess
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));srv=subprocess.Popen([sys.executable,'-m','http.server','8968'],cwd=root,stdout=-3,stderr=-3);time.sleep(1);U='http://localhost:8968/game/';fails=[];SH=os.environ.get('SHOTS')
def check(n,ok):
    print('PASS' if ok else 'FAIL',n);ok or fails.append(n)
class Server:
    def __init__(s):s.sales={};s.at={};s.purse={};s.calls=[];s.down=False
    def call(s,fn,b):
        s.calls.append(fn);u='u-'+b.get('p_code','')
        if fn=='crown_open':
            L=s.sales.get(u,[])
            if not L:return {'player':u,'sales':[]}
            s.at.setdefault(u,b['p_device'])
            if s.at[u]!=b['p_device']:
                if not b['p_take']:return {'player':u,'moved':True}
                s.at[u]=b['p_device']
            return {'player':u,'sales':L,'purse':s.purse.get(u)}
        if fn=='crown_keep':
            u='u-'+b['p_code']
            if s.at.get(u)==b['p_device']:s.purse[u]=b['p_purse']
            return 'ok'
        return None
S=Server()
PHONE='''()=>{window.TillTest={ios:'appl_test'};window.CloudTest='http://localhost:8968/rpc/';const kept=JSON.parse(localStorage.getItem('phone-kept')||'{}');window.Phone={mode:'ok',log:[],who:''};
window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',nativePromise(p,f,o){Phone.log.push(p+'.'+f);if(p==='Preferences'){if(f==='set'){kept[o.key]=o.value;localStorage.setItem('phone-kept',JSON.stringify(kept));return Promise.resolve()}return Promise.resolve({value:kept[o.key]||null})}
if(f==='configure'){Phone.who=o.appUserID;return Promise.resolve()}if(f==='getProducts')return Promise.resolve({products:[['crowns_100',.99],['crowns_550',4.99],['crowns_1200',9.99],['crowns_2500',19.99],['crowns_6500',49.99]].map(([identifier,price])=>({identifier,price,priceString:'$'+price}))});
if(f==='purchaseStoreProduct'){if(Phone.mode==='cancel')return Promise.reject({code:'1',data:{userCancelled:true}});if(Phone.mode==='bad')return Promise.reject({code:'2'});return fetch('/paid?who='+Phone.who+'&id='+o.product.identifier+'&mode='+Phone.mode).then(()=>({}))}return Promise.reject(Error(f))}}}'''
def wire(cx):
    def rpc(r):
        if S.down:return r.abort()
        r.fulfill(status=200,content_type='application/json',body=json.dumps(S.call(r.request.url.split('/')[-1],r.request.post_data_json)))
    def paid(r):
        q=dict(x.split('=') for x in r.request.url.split('?')[1].split('&'))
        if q['mode']!='late':S.sales.setdefault(q['who'],[]).append({'id':'APP_STORE:%d'%(len(S.sales.get(q['who'],[]))+1),'crowns':int(q['id'].split('_')[1]),'back':False})
        r.fulfill(status=200,body='ok')
    cx.route('**/rpc/**',rpc);cx.route('**/paid?**',paid);cx.add_init_script('('+PHONE+')()')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox']);errs=[]
    def phone():
        cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);wire(cx);pg=cx.new_page();pg.set_default_timeout(15000);pg.on('pageerror',lambda e:errs.append(str(e)));return pg
    def shot(n):
        if SH:pg.screenshot(path=SH+'/till-'+n+'.png')
    def crowns():
        pg.goto(U);pg.tap('#guest');pg.wait_for_selector('.hb-tabs');pg.evaluate("()=>Purse.change(p=>{Purse.gift(p)})");pg.tap('#tab-lords');pg.tap('#hallCrowns');pg.wait_for_selector('.chest.ok')
    pg=phone();E=pg.evaluate;purse=lambda:json.loads(pg.evaluate("()=>localStorage.getItem('ascension-hall')"));crowns()
    t=pg.inner_text('.chests');check('five packs at the price the store tells',pg.locator('.chest.ok').count()==5 and '$4.99' in t and '$49.99' in t);check('more crowns for more money, told rightly','9% more' in t and '29% more' in t);check('without a purchase no code is shown',not pg.is_visible('#myCode'));shot('shop')
    pg.tap('#get-crowns_550');check('it says what it costs before anything happens','One payment, no subscription' in pg.inner_text('#hubBox') and 'Purchases.purchaseStoreProduct' not in E('()=>Phone.log'));shot('pay')
    E("()=>{Phone.mode='cancel'}");pg.tap('#payIt');pg.wait_for_function("()=>!document.querySelector('#hubBox').open");check('whoever changes his mind pays nothing',purse()['crowns']==0)
    E("()=>{Phone.mode='bad'}");pg.tap('#get-crowns_550');pg.tap('#payIt');pg.wait_for_function("()=>/did not work/.test(document.querySelector('#hubBox').innerText)");check('a failure is told',purse()['crowns']==0);pg.tap('#hubOk')
    E("()=>{Phone.mode='late'}");pg.tap('#get-crowns_100');pg.tap('#payIt');pg.wait_for_function("()=>/on their way/.test(document.querySelector('#hubBox').innerText)");check('the phone alone cannot make crowns: the server must know',purse()['crowns']==0);pg.tap('#hubOk')
    S.sales[E('()=>Phone.who')]=[{'id':'APP_STORE:0','crowns':100,'back':False}];pg.goto(U);pg.tap('#tab-lords');pg.wait_for_function("()=>/have arrived/.test(document.querySelector('.hb-body').innerText)");check('late crowns arrive by themselves',purse()['crowns']==100)
    E("()=>{Phone.mode='ok'}");pg.tap('#hallCrowns');pg.wait_for_selector('.chest.ok');pg.tap('#get-crowns_1200');pg.tap('#payIt');pg.wait_for_function("()=>/Thank you/.test(document.querySelector('#hubBox').innerText)");check('1,200 crowns for 1,200 crowns',purse()['crowns']==1300);shot('thanks');pg.tap('#writeCode');code=pg.inner_text('.code');check('the code to write down',len(code.replace('-',''))==20);shot('code');pg.tap('#hubOk')
    pg.tap('#hall-store');pg.tap('#shop-look');pg.tap('#look-skin-frost');pg.tap('#getIt');check('and spent on an outfit',purse()['crowns']==100 and purse()['on']['skin']=='skin-frost');pg.wait_for_timeout(1800);u='u-'+code.replace('-','');check('a copy of the purse is kept',S.purse[u]['crowns']==100 and S.purse[u]['looks']=={'skin-frost':1})
    E("()=>{localStorage.removeItem('ascension-hall');localStorage.removeItem('ascension-till')}");pg.goto(U);pg.wait_for_selector('.hb-tabs');E("()=>Purse.change(p=>{p.met=1})");pg.tap('#tab-lords');pg.wait_for_function("()=>JSON.parse(localStorage.getItem('ascension-hall')).looks['skin-frost']");check('when the phone empties the browser storage, all of it comes back',purse()['crowns']==100)
    old=pg;pg=phone();E=pg.evaluate;crowns();pg.tap('#haveCode');pg.fill('#codeIn','abc');pg.tap('#bringIt');check('a short code is told',"20 letters" in pg.inner_text('.say'));pg.fill('#codeIn','ABCDE-ABCDE-ABCDE-ABCDE');pg.tap('#bringIt');pg.wait_for_function("()=>/do not know/.test(document.querySelector('.say').innerText)");pg.fill('#codeIn',code.lower());pg.tap('#bringIt');pg.wait_for_selector('.dais');q=purse();check('a new phone gets everything with the code',q['crowns']==100 and q['on']['skin']=='skin-frost' and 'gareth' in q['nobles'])
    new=pg;pg=old;E=pg.evaluate;pg.tap('#hallCrowns');pg.wait_for_selector('.chest.ok');E('()=>Till.look()');pg.tap('#hall-packs');pg.tap('#hallCrowns');pg.wait_for_function("()=>/another device/.test(document.querySelector('.hb-body').innerText)");check('and the old one is told, and buys no more',E('()=>Till.moved()') and not pg.is_visible('#myCode'))
    pg=new;S.sales[u][-1]['back']=True;pg.goto(U);pg.tap('#tab-lords');pg.wait_for_function("()=>/refunded/.test(document.querySelector('.hb-body').innerText)");check('a refund takes back the crowns that are left',purse()['crowns']==0)
    n=len(S.calls);pg=phone();pg.goto(U);pg.tap('#guest');pg.wait_for_selector('.hb-tabs');pg.evaluate("()=>Purse.change(p=>{p.met=1})");pg.tap('#tab-lords');pg.wait_for_timeout(400);check('whoever buys nothing is never asked about','crown_open' not in S.calls[n:]);S.down=True;pg.tap('#hallCrowns');pg.wait_for_selector('#again');check('without internet it says so','cannot be reached' in pg.inner_text('.hb-body'))
    check('no errors %s'%errs[:2],not errs)
finally:srv.kill()
print('till OK' if not fails else 'FAILED %s'%fails);sys.exit(bool(fails))
