"""Packs the game into one folder with few files, so a trial can be opened from a private page. Nothing here is used by the real site.
python3 tools/look/trial.py OUT        a private page
python3 tools/look/trial.py OUT --app  a Home Screen app at its own address; its saves never touch those of the real game"""
import re,os,sys,shutil,base64,json
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));O=sys.argv[1];APP='--app' in sys.argv;shutil.rmtree(O,ignore_errors=True);os.makedirs(O+'/siege')
rd=lambda p:open(os.path.join(R,p),encoding='utf8').read()
KEEP="(()=>{const L=()=>window.localStorage,P='storybook:';window.AppStore={getItem:k=>L().getItem(P+k),setItem:(k,v)=>L().setItem(P+k,v),removeItem:k=>L().removeItem(P+k)}})();\n"
def wr(p,s):
    if APP and p.endswith('.js'):
        s=re.sub(r"(?<![\w])localStorage\b",'AppStore',s).replace("'ascension-road'","'tales-road'").replace("'ascension-crown'","'tales-crown'")
        if p in('boot.js','siege/a.js'): s=KEEP+s
    os.makedirs(os.path.dirname(O+'/'+p),exist_ok=True);open(O+'/'+p,'w',encoding='utf8').write(s)
def cp(a,b=None): b=b or a.replace('game/','',1);os.makedirs(os.path.dirname(O+'/'+b),exist_ok=True);shutil.copy(R+'/'+a,O+'/'+b)
clean=lambda s:re.sub(r"\?r=\w+|\?v=\w+",'',s).replace('.test(location.hostname)',".test('localhost')")   # a trial never counts as a play and never reaches the shared leaderboard
uri=lambda p:'data:image/webp;base64,'+base64.b64encode(open(p,'rb').read()).decode()
pics={d:{f[:-5]:uri(f'{R}/game/look/{d}/{f}') for f in sorted(os.listdir(f'{R}/game/look/{d}'))} for d in('lords','cards')}
wr('pictures.js','window.LORD_PICS='+json.dumps(pics['lords'])+';\n');wr('cards.js','window.CARD_PICS='+json.dumps(pics['cards'])+';\n')
def fix(name,s):
    s=clean(s)
    if name.endswith('portraits.js'): s=s.replace("'+here+'look/lords/'+pic+'.webp'+rel+'","'+((typeof window!=='undefined'&&(window.LORD_PICS||window.parent.LORD_PICS)||{})[pic]||'')+'")
    if name.endswith('look/look.js'): s=s.replace("const HERE=(document.currentScript&&document.currentScript.src||'').replace(/look\\.js.*$/,'')||'look/'","const HERE=root.LOOK_HERE||'look/'")
    if name.endswith('game/game.js'): s=s.replace("src:'look/cards/'+nm+'.webp'+(window.__rel||'')","src:(window.CARD_PICS||{})[nm]||''")
    if name.endswith('game/game.js') and not APP:
        for x,y in(('H:cv.height,time:S.time,','H:cv.height,time:S.time+(window.__hour||0),'),('S.time*0+260:S.time,','S.time*0+260:S.time+(window.__hour||0),')): assert x in s;s=s.replace(x,y)
    if name.endswith('siege/campaign.js'): assert 'legacy.add(b);detach();' in s;s=s.replace('legacy.add(b);detach();',"legacy.add(b);detach();root.slice&&slice.toast('The real battle could not open, so this is the old one. Tell Claude.');")
    if name.endswith('lord-entry.js'):
        s=re.sub(r"for\(const file of \['siege/rules'[^\]]*\]\)","for(const file of ['play'])",s);s=re.sub(r"const release='[^']*'","const release=''",s)
    return s
bundle=lambda names:'\n;\n'.join('// '+n+'\n'+fix(n,rd(n)) for n in names)
h=rd('game/index.html');entry=rd('game/lord-entry.js');first=[];
for s in re.findall(r'<script src="([^"]+)"',h):
    if s!='game.js' and "'" not in s: first.append(os.path.normpath('game/'+clean(s)))
hall=re.search(r"for\(const file of \[([^\]]+)\]",h).group(1).replace("'",'').split(',');play=re.search(r"for\(const file of \[('siege[^\]]+)\]",entry).group(1).replace("'",'').split(',')
assert len(first)>15 and len(play)>30
inline=re.findall(r'<script>(window\.Goals[^<]*)</script>',h)
wr('boot.js','window.ASCENSION_ART="slice/art/";\n'+'\n;\n'.join(inline)+';\n'+bundle(first)+'\n;\n'+bundle(['game/'+n+'.js' for n in hall]))
wr('game.js',fix('game/game.js',rd('game/game.js')));wr('play.js',bundle(['game/'+n+'.js' for n in play]))
# a page in a frame may not ask "are you sure?": here the second tap within five seconds means yes
shim="<script>(()=>{let last='',at=0;window.confirm=t=>{const n=Date.now();if(last===t&&n-at<5000){last='';return true}last=t;at=n;const d=document.createElement('div');d.textContent=t+' Tap again to say yes.';d.style.cssText='position:fixed;z-index:2147483647;left:16px;right:16px;top:40%;padding:16px;border-radius:16px;background:#fbf0d4;color:#4a3222;border:3px solid #b5461f;font:600 17px system-ui;text-align:center;pointer-events:none';document.body.append(d);setTimeout(()=>d.remove(),4500);return false}})()</script>"
# the round button turns the light to night and back. Only the light: the game's own clock is not touched
shim+="<script>(()=>{let night=false;const turn=()=>{const t=window.slice&&slice.S?slice.S.time:0;window.__hour=((night?428:60)-t%720+720)%720};turn();addEventListener('DOMContentLoaded',()=>{const b=document.createElement('button');b.id='trialSky';b.type='button';b.setAttribute('aria-label','Day or night');b.style.cssText='position:fixed;z-index:8;left:12px;top:50%;width:48px;height:48px;border-radius:50%;border:2px solid #8a6a42;background:#f7e6bd;font-size:22px;display:none';const show=()=>{b.textContent=night?'\\u2600\\uFE0F':'\\uD83C\\uDF19'};show();b.onclick=()=>{night=!night;turn();show()};document.body.append(b);let once=0;setInterval(()=>{const on=!!(window.slice&&slice.S&&!document.querySelector('#hall'));if(on&&!once){once=1;turn()}b.style.display=on&&!document.querySelector('iframe')?'block':'none'},700)})})()</script>"
# the trial gives every new game soldiers, gold, commanders and two villages once, so each button of the Army screen has something to do
shim+="<script>(()=>{const go=setInterval(()=>{const G=window.slice;if(!G||!G.S||!window.ArmyScreen||!window.TownScreens||document.querySelector('#hall')||document.getElementById('letter')||G.battle||G.offer||G.inside||G.K.trialKit)return;const K=G.K,E=G.Economy,h=G.S.places[0],c=G.cityOf(h);K.trialKit=1;for(const n of['Tavern','Barracks'])if(!E.allBuildings(K).some(t=>t.building===n)){const q=CityPlan.best(c,n);if(q)Object.assign(c.tiles[q.i],{building:n,level:2,remaining:0})}E.touch(c);for(const r in K.res)K.res[r]=Math.max(K.res[r],3000);G.S.places.filter(p=>p.kind==='village'&&p.owner!=='you').sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y)).slice(0,2).forEach(p=>{G.Places.capture(p,'you');p.garrison=Math.max(p.garrison||0,40);G.addCity(p)});const o=G.Commanders.offers(K)[0];for(const n of(o?o.names:[]).slice(0,2)){K.res.gold+=3000;G.kcmds.dispatch({type:'hire',name:n})}K.res.gold=Math.min(K.res.gold,4000);const a=G.myArmies()[0];if(a&&!a.in){a.whole={infantry:84,archers:66,cavalry:50};a.troops={infantry:46,archers:38,cavalry:27};a.count=111;const p=G.besidePlace(h);a.x=p.x;a.y=p.y;a.path=null;a.prog=null}for(const t of['infantry','archers','cavalry'])K.reserve[t]=Math.max(K.reserve[t]||0,{infantry:150,archers:90,cavalry:60}[t]);G.hud();G.rebakeTerritory&&G.rebakeTerritory();G.toast('Trial: extra soldiers, gold and commanders. Tap Army at the top.','\\u2694')},900)})()</script>"
# the trial shows the Round Table at once: every realm is met, and friendships differ. And here a real AI may write the lords' letters: it is asked only when you send one
shim+="<script>(()=>{const go=setInterval(()=>{const G=window.slice;if(!G||!G.S||!window.AllianceScreen||document.querySelector('#hall')||document.getElementById('letter')||G.K.trialAllies)return;G.K.trialAllies=1;const w={thornwood:46,emberfell:44,highcairn:28,saltreach:24,vellmark:6,fenmoor:0,kharaz:-12};for(const k of G.S.kingdoms.kingdoms){k.met=true;if(!k.kin&&k.empire in w&&!(k.al&&k.al.on))k.relation=w[k.empire]}G.K.res.gold=Math.max(G.K.res.gold,1500)},700)})();</script>"
shim+="<script>(()=>{let s;const ready=async()=>{if(s===undefined)s=await(window.claude&&claude.use?claude.use('sample'):null);return s};setTimeout(()=>{ready().then(x=>{if(x)window.AllyMind=async t=>{const r=await x(t,{modelTier:'default',cache:false});return r.text}}).catch(()=>{})},1500)})();</script>"
head,body=h.split('</head>',1);body=re.sub(r'<script.*?</script>','',body,flags=re.S)
desc='A private playable trial of Ascension, a single-player medieval fantasy strategy game for phones. Unexplored land is a pencil sketch that fills with colour as an army marches. It has crooked fairy-tale castles, storybook nobles, small creatures, towns to build and battles.'
head=re.sub(r'<title>.*?</title>','<title>Ascension storybook trial</title><meta name="claude:search" content="'+desc+'"><link rel="stylesheet" href="lord-entry.css"><link rel="stylesheet" href="hub.css">',head)
wr('index.html',clean(head)+'</head>'+body.replace('<body>','<body class="choosing">'+('' if APP else shim)).replace('</body>','<script src="pictures.js"></script><script src="cards.js"></script><script src="boot.js"></script></body>'))
w=rd('game/siege/index.html');names=[os.path.normpath('game/siege/'+clean(x)) for x in re.findall(r'<script src="([^"]+)"',w)];three='game/siege/three.min.js';k=names.index(three)
w=re.sub(r'<script src="[^"]+"[^>]*></script>','',w);w=w.replace('</body>','<script src="a.js"></script><script src="three.min.js"></script><script src="b.js"></script></body>');assert 'b.js' in w
wr('siege/index.html',w);wr('siege/a.js','window.LOOK_HERE="../look/";\n'+bundle(names[:k]));wr('siege/b.js',bundle(names[k+1:]));cp(three)
for f in('lord-entry.css','hub.css','world3d-land.js','storymap-land.js'): wr(f,clean(rd('game/'+f)))
for d in('look','art','audio'):
    for f in os.listdir(R+'/game/'+d):
        if os.path.isfile(f'{R}/game/{d}/{f}') and not f.endswith('.md') and f not in('look.js',): cp(f'game/{d}/{f}')
for d in('look/realms','look/hub','look/wild','wild3d','waves'):   # the games of the wild and Endless Waves are pages of their own
    for f in os.listdir(f'{R}/game/{d}'):
        if f.endswith(('.html','.js')): wr(f'{d}/{f}',clean(rd(f'game/{d}/{f}')))
        else: cp(f'game/{d}/{f}')
for f in set(re.findall(r'src="\.\./([\w/.-]+\.js)',clean(rd('game/waves/index.html')+rd('game/wild3d/index.html')))):
    if not os.path.exists(O+'/'+f): wr(f,clean(rd('game/'+f)))
for f in os.listdir(R+'/slice/art'): cp('slice/art/'+f,'slice/art/'+f)
if APP:
    for f in os.listdir(R+'/game/app'): cp('game/app/'+f)
    cp('game/app.webmanifest');wr('sw.js',rd('game/sw.js').replace('ascension-','storybook-'))
    i=open(O+'/index.html',encoding='utf8').read();i=re.sub(r'<meta name="claude:search"[^>]*>','',i).replace('Ascension storybook trial','Ascension Storybook');i=i.replace('<title>','<meta name="robots" content="noindex"><title>',1);open(O+'/index.html','w',encoding='utf8').write(i)
else:
    i=open(O+'/index.html',encoding='utf8').read();i=re.sub(r'<link rel="(icon|apple-touch-icon|manifest)"[^>]*>','',i);open(O+'/index.html','w',encoding='utf8').write(i)
L=[os.path.relpath(os.path.join(a,f),O) for a,_,b in os.walk(O) for f in b];print(len(L),'files',sum(os.path.getsize(O+'/'+f) for f in L)//1024,'KB');print('\n'.join(sorted(L)))
