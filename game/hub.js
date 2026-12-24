// The hub: what you see after the first screen. Four pages under one bar: Play (campaign, endless waves, multiplayer, store), Accomplishments, Statistics and Tips.
// It only reads the saved game. A small record of its own (ascension-record) keeps what you found and won when a new campaign replaces the old one.
(function(){
'use strict';
const KEY='ascension-record',el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.innerHTML=h;return e},esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const svg=(b,v=24)=>'<svg viewBox="0 0 '+v+' '+v+'" aria-hidden="true">'+b+'</svg>';
const ICON={
 play:svg('<path d="M3 3l3 .6L15.8 14l-2 2L3.6 6z"/><path d="M21 3l-3 .6L8.2 14l2 2L20.4 6z"/><path d="M4 13.5l6.5 6.5-1.6 1.6-2.2-1.7-2.6 2.6-2-2 2.6-2.6L2.4 15zM20 13.5L13.5 20l1.6 1.6 2.2-1.7 2.6 2.6 2-2-2.6-2.6 2.3-2.9z"/>'),
 deeds:svg('<path d="M6 3h12v2h4v3c0 3-2 5-5 5.4A6 6 0 0 1 13.3 16v2.2H17V21H7v-2.8h3.7V16A6 6 0 0 1 7 13.4C4 13 2 11 2 8V5h4zm0 4H4v1c0 1.5.8 2.7 2.3 3.1A9 9 0 0 1 6 9zm12 0v2c0 .8-.1 1.5-.3 2.1C19.2 10.7 20 9.5 20 8V7z"/>'),
 stats:svg('<path d="M3 13h4.5v8H3zM9.8 8h4.5v13H9.8zM16.5 3H21v18h-4.5z"/>'),
 tips:svg('<path d="M12 6C9.6 4.3 6.4 3.7 2 4v14.5c4.2-.3 7.4.3 10 2 2.6-1.7 5.8-2.3 10-2V4c-4.4-.3-7.6.3-10 2zm-1.2 11.7C8.9 16.9 6.7 16.5 4.2 16.5V6.2c2.7 0 4.9.5 6.6 1.5zm9-1.2c-2.5 0-4.7.4-6.6 1.2v-10c1.7-1 3.9-1.5 6.6-1.5z"/>'),
 lock:svg('<path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2.4 0h5.2V7a2.6 2.6 0 0 0-5.2 0zM12 13.4a1.6 1.6 0 0 0-.9 2.9V18.5h1.8v-2.2a1.6 1.6 0 0 0-.9-2.9z"/>'),
 hammer:svg('<path d="M4 5.5L9.5 2l5 3.8-1.7 2.1 8 8.8-2.9 2.9-8.6-8.2-2 1.7L3 8.5z"/>'),
 more:svg('<circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/>'),
 on:svg('<path d="M3 9h4l5-4v14l-5-4H3zM15 8q4 4 0 8l1.3 1.5q5.7-5.5 0-11z"/>'),off:svg('<path d="M3 9h4l5-4v14l-5-4H3zM15 9.5l1.4-1.4 2.1 2.1 2.1-2.1L22 9.5 19.9 11.6 22 13.7l-1.4 1.4-2.1-2.1-2.1 2.1L15 13.7l2.1-2.1z"/>'),
 medal:svg('<path d="M6 2h4l2 5 2-5h4l-3.5 7.6a6.5 6.5 0 1 1-5 0z"/>'),castle:svg('<path d="M3 21V9h2V6h3v3h2.5V4L12 2.5 13.5 4v5H16V6h3v3h2v12h-6.5v-4a2.5 2.5 0 0 0-5 0v4z"/>'),
 shield:svg('<path d="M12 2l9 3v6c0 5.5-3.6 9-9 11-5.4-2-9-5.5-9-11V5zm0 2.7L5.5 6.9V11c0 4 2.4 6.6 6.5 8.3z"/>'),cloak:svg('<path d="M9 3h6l1 3 4.5 15H3.5L8 6zM12 7l-2 14h4z"/>'),chest:svg('<path d="M3 10a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v1h-7v-1h-4v1H3zm0 3h7v2.5h4V13h7v7H3z"/>')};
// ---- the numbers behind the pages. d: the saved game, or null
const load=()=>{try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&r.book)return r}catch(e){}return{honours:{},book:{},past:[]}},store=r=>{try{localStorage.setItem(KEY,JSON.stringify(r))}catch(e){}};
const num=n=>Math.max(0,Math.round(n||0)),comma=n=>num(n).toString().replace(/\B(?=(\d{3})+$)/g,',');
const span=s=>{const m=Math.floor(num(s)/60);return m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min'};
function facts(d){if(!d||!d.K||!d.S)return null;const K=d.K,S=d.S,w=K.wild||{},b=w.book||{},own=(S.places||[]).filter(p=>p.owner==='you'),n=ids=>ids.reduce((a,x)=>a+((b[x.id]||{}).n||0),0),W=window.Wilds;let men=0;try{men=Economy.soldierCount(K)}catch(e){men=K.fielded||0}
 let fish=null;if(W)for(const f of W.FISH){const o=b[f.id];if(o&&o.best&&(!fish||o.best>fish.lb))fish={name:f.name,lb:o.best}}
 return{day:Math.floor((S.time||0)/720)+1,time:num(S.time),lands:own.length,men:num(men),led:num(K.led!=null?K.led:((K.renownLedger||{}).ids||[]).length),renown:num((K.renownLedger||{}).points),gold:num((K.res||{}).gold),lords:(K.commanders||[]).filter(c=>!c.guest).length,fish:num(W?n(W.FISH):w.fished),birds:num(W?n(W.BIRDS.filter(x=>x.id!=='beast')):0),game:num(W?n(W.BEASTS):0),slain:num(w.slain),best:fish,sold:num(w.earned)}}
// what this save knows is added to the record; nothing is ever taken out
function merge(r,d){if(!d||!d.K)return r;for(const id in d.K.honours||{})r.honours[id]=1;const b=(d.K.wild||{}).book||{};for(const id in b){const o=r.book[id]||{n:0,best:0};r.book[id]={n:Math.max(o.n,b[id].n||0),best:Math.max(o.best||0,b[id].best||0)}}return r}
// called when a new campaign is about to replace this one
function retire(d,name){const f=facts(d);if(!f)return;const r=merge(load(),d);r.past.unshift({name:name||'',day:f.day,time:f.time,lands:f.lands,led:f.led,fish:f.fish,birds:f.birds,game:f.game,slain:f.slain});r.past.length=Math.min(r.past.length,30);store(r)}
// ---- tips, by what you are doing
const TIPS=[
 ['First steps','castle',['Tap any place on the map to read about it, then tap March to send your army.','Open your castle to build farms, houses and walls.','The Quests button always shows what to do next, with a Show me button.','Start with villages. They are weaker than towns and castles.']],
 ['Your town','hammer',['Farms on open fields give more food. A well beside them helps too.','Put a lumbermill beside trees.','A warehouse makes room for more supplies.','A good wall makes defending easier. Archers on a platform shoot further.']],
 ['Battles','play',['Time slows down while you give an order, so take your time.','Guards beat cavalry, cavalry beats archers, and archers beat guards.','Go around the enemy. A hit from behind brings panic.','A tired army fights worse. Let it rest before a big battle.']],
 ['Sieges','shield',['Squads with ladders climb the wall and open the gate from inside.','Send a spy first to saw the gates, drain the moat or cut the ropes of the throwers.','Build a Workshop and take its engines along to break walls and gates.','Star forts are the hardest. Come back with more men and siege weapons.']],
 ['Into the wild','deeds',['Throw your net where the fish are going, not where they are.','Lift your thumb to dive when the falcon\u2019s ring turns gold.','Against the great beast, stay out of the red and ride at the gold spot while it rests.','Towns far from water pay more for fish.']],
 ['Lords and realms','medal',['Keep your promises. Lords remember.','Tap Realms to see who loves or hates whom.','Allies ask for help. Helping them earns favors you can use later.','Win over your own empire first, then reunite the world.']]];
const HAVE={castle:ICON.castle,hammer:ICON.hammer,play:ICON.play,shield:ICON.shield,deeds:ICON.deeds,medal:ICON.medal};
const SHELF=[['castle','Castle looks'],['shield','Banners and shields'],['cloak','Outfits for your lord'],['chest','Supporter\u2019s chest']];
let page='play',box=null,C=null,root=null,seg='wild';
const art=(n,p)=>'<span class="art" style="background-image:url(look/hub/'+n+'.webp)'+(p?';background-position:'+p:'')+'"></span>';
function button(t,id,f,c){const b=el('button',c||'',t);b.type='button';if(id)b.id=id;b.onclick=f;return b}
const ago=t=>{const m=Math.floor((Date.now()-t)/6e4);return!(m>=0)?'':m<2?'just now':m<60?m+' minutes ago':m<120?'an hour ago':m<1440?Math.floor(m/60)+' hours ago':m<2880?'yesterday':Math.floor(m/1440)+' days ago'};
// ---- Play
function play(b){const f=facts(C.stored),lord=C.lord,h=el('section','card hero');h.setAttribute('aria-label','Single player campaign');
 h.innerHTML='<span class="art" style="background-image:url(look/realms/'+(C.realm||'aldmere')+'.webp)"></span><div class="in"><small class="eye">Single player</small><h2>Campaign</h2><p>'+(f?(lord?'<b>'+esc(lord)+'</b> \u00b7 ':'')+'Day '+comma(f.day)+' \u00b7 '+f.lands+(f.lands===1?' land':' lands')+(C.stored.savedAt?'<br><span class="dim">Last played '+ago(C.stored.savedAt)+'</span>':''):'Lead your clan, win the crown and reunite the world.')+'</p></div>';
 const row=el('div','row');if(f)row.append(button('Continue','continueGame',C.go,'go'),button('New campaign','newCampaign',C.fresh));else row.append(button('Start new campaign','newCampaign',C.fresh,'go'),button('Quick start','playNow',C.quick));
 const more=button(ICON.more,'hubMore',()=>options(),'dots');more.setAttribute('aria-label','More campaign choices');row.append(more);h.querySelector('.in').append(row);b.append(h);
 const card=(id,n,t,s,tag,ic,f,pos)=>{const c=el('button','card '+id,art(n,pos)+'<span class="tag">'+ic+tag+'</span><span class="in"><b>'+t+'</b><small>'+s+'</small></span>');c.type='button';c.id=id;c.onclick=f;b.append(c)};
 card('hubWaves','waves','Endless Waves','Build your base. Hold the wall.','Coming next',ICON.hammer,waves,'60% 40%');
 card('hubMulti','multi','Multiplayer','Against real players','Coming soon',ICON.lock,()=>note('multi','Multiplayer campaign','<p class="big">Coming soon</p><p>Real players, one world and only one crown.</p>'),'50% 30%');
 card('hubStore','store','Store','Looks and extras','Opening soon',ICON.lock,()=>go('store'),'50% 55%')}
function note(n,t,html){box.innerHTML=(n?art(n):'')+'<div class="txt"><h2>'+t+'</h2>'+html+'</div>';box.querySelector('.txt').append(button('OK','hubOk',()=>box.close(),'go'));box.showModal()}
function waves(){note('waves','Endless Waves','<ol><li><b>Plan your base.</b> Draw your own, or pick one that is ready to use.</li><li><b>Hold the wall.</b> Every wave is stronger than the last.</li><li><b>Choose an upgrade</b> after each wave, and see how far you get.</li></ol><p class="big">Coming next</p>')}
function options(){box.innerHTML='<div class="txt"><h2>Campaign</h2></div>';const t=box.querySelector('.txt'),say=el('p','say');say.setAttribute('role','status');const add=(l,id,f)=>t.append(button(l,id,()=>{box.close();f()}));if(C.stored&&C.lord)add('Change your lord','changeLord',C.change);if(C.canLoad)t.append(button('Load a saved game','loadSave',()=>C.load(say)));else if(C.stored)t.append(el('p','','To load a file or save a copy, continue your campaign and open Game.'));t.append(say,button('Close','hubOk',()=>box.close()));box.showModal()}
function me(){box.innerHTML='<div class="txt"><h2>'+esc(C.name||'Guest')+'</h2><p>'+(C.name?'Your name and your kingdom are kept on this device.':'You play as a guest. Your kingdom is kept on this device.')+' Online accounts come with multiplayer.</p></div>';const t=box.querySelector('.txt');t.append(button(C.name?'Change name':'Log in','hubLogin',()=>{box.close();C.login()},'go'),button(C.name?'Log out':'Back to the first screen','hubOut',()=>{box.close();C.out()}),button('Close','hubOk',()=>box.close()));box.showModal()}
// ---- Accomplishments
function deeds(b){const r=C.record,W=window.Wilds,H=(window.Deeds||{}).HONOURS||[],A=W?W.ALL:[],nA=A.filter(a=>r.book[a.id]).length,nH=H.filter(a=>r.honours[a.id]).length,all=A.length+H.length,pct=all?Math.round(100*(nA+nH)/all):0;
 b.append(el('header','head','<h2>Accomplishments</h2><div class="prog"><i style="width:'+pct+'%"></i></div><p>'+(nA+nH)+' of '+all+' done</p>'));
 const s=el('div','seg');for(const[id,t]of[['wild','Creatures '+nA+'/'+A.length],['won','Honors '+nH+'/'+H.length]]){const x=button(t,'seg-'+id,()=>{seg=id;draw()});x.setAttribute('aria-pressed',String(seg===id));s.append(x)}b.append(s);
 if(seg==='wild')for(const[t,L]of W?[['Fish',W.FISH],['Beasts',W.BEASTS],['Birds and legends',W.BIRDS]]:[]){b.append(el('h3','',t));const g=el('div','grid');for(const a of L){const o=r.book[a.id];g.append(el('div','find'+(o?'':' no'),'<img loading="lazy" src="look/wild/'+a.id+'.webp" alt=""><b>'+(o?a.name:a.legend?'A legend':'Not found yet')+'</b><small>'+(o?(o.best?'Best: '+o.best+' lb':o.n>1?'Found '+comma(o.n)+' times':'Found'):'&nbsp;')+'</small>'))}b.append(g)}
 else{const g=el('div','list');for(const a of H){const o=r.honours[a.id];g.append(el('div','won'+(o?'':' no'),ICON.medal+'<span><b>'+a.title+'</b><small>'+a.how+'</small></span>'+(o?'<em>Done</em>':'')))}b.append(g)}}
// ---- Statistics
function stats(b){const f=facts(C.stored),P=C.record.past;b.append(el('header','head','<h2>Statistics</h2>'));const tiles=(t,L)=>{b.append(el('h3','',t));const g=el('div','tiles');for(const[k,v]of L)g.append(el('div','tile','<b>'+v+'</b><small>'+k+'</small>'));b.append(g)};
 if(!f&&!P.length){b.append(el('p','empty','Your story has not begun. Start a campaign and your numbers appear here.'));return}
 if(f){tiles('This campaign'+(C.lord?' \u00b7 '+esc(C.lord):''),[['Days ruled',comma(f.day)],['Time played',span(f.time)],['Lands held',comma(f.lands)],['Soldiers',comma(f.men)],['Battles you led',comma(f.led)],['Renown',comma(f.renown)],['Commanders',comma(f.lords)],['Gold',comma(f.gold)]]);
  tiles('In the wild',[['Fish caught',comma(f.fish)],['Birds caught',comma(f.birds)],['Beasts hunted',comma(f.game)],['Great beasts slain',comma(f.slain)],['Biggest fish',f.best?f.best.lb+' lb':'\u2013'],['Gold from sales',comma(f.sold)]])}
 if(P.length){const L=P.concat(f?[f]:[]),sum=k=>L.reduce((a,x)=>a+(x[k]||0),0);tiles('All campaigns',[['Campaigns',comma(L.length)],['Time played',span(sum('time'))],['Battles you led',comma(sum('led'))],['Most lands',comma(Math.max(...L.map(x=>x.lands||0)))],['Fish caught',comma(sum('fish'))],['Great beasts slain',comma(sum('slain'))]])}}
// ---- Tips and store
function tips(b){b.append(el('header','head','<h2>Tips and tricks</h2>'));TIPS.forEach(([t,i,L],n)=>{const d=el('details','tipbox','<summary>'+HAVE[i]+'<b>'+t+'</b></summary><ul>'+L.map(x=>'<li>'+x+'</li>').join('')+'</ul>');d.open=n===0;b.append(d)})}
function shop(b){b.append(el('header','head shop',art('store','50% 50%')+'<h2>Store</h2><p>The store is not open yet. Nothing is for sale.</p>'));const g=el('div','shelf');for(const[i,t]of SHELF)g.append(el('div','good',ICON[i]+'<b>'+t+'</b><span class="tag">'+ICON.lock+'Soon</span>'));b.append(g)}
const PAGES={play,deeds,stats,tips,store:shop};
function go(p){page=p;draw();const b=root.querySelector('.hb-body');b.scrollTop=0;C.tap&&C.tap()}
function draw(){const b=root.querySelector('.hb-body'),y=b.scrollTop;b.className='hb-body p-'+page;b.replaceChildren();PAGES[page](b);b.scrollTop=y;root.querySelectorAll('.hb-tabs button').forEach(t=>t.toggleAttribute('aria-current',t.dataset.p===(page==='store'?'play':page)));const bk=root.querySelector('#hubBack');bk.hidden=page!=='store'}
function sound(){const b=root.querySelector('#hubSound'),m=C.muted();b.innerHTML=m?ICON.off:ICON.on;b.setAttribute('aria-label',m?'Turn sound on':'Turn sound off')}
// host: the element to fill. c: what the first screens know and can do (lord-entry.js)
function open(host,c){C=c;root=host;const r=merge(load(),c.stored);store(r);C.record=r;
 root.innerHTML='<div class="hb-bg" aria-hidden="true"></div><header class="hb-top"><button id="hubBack" type="button" hidden aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15.5 3.5L7 12l8.5 8.5 2-2L11 12l6.5-6.5z"/></svg></button><button id="hubPlayer" type="button"><span class="crest">'+(c.crest||'')+'</span><span><b></b><small></small></span></button><h1>Ascension</h1><button id="hubSound" type="button"></button></header><main class="hb-body"></main><nav class="hb-tabs" aria-label="Main menu"></nav><dialog id="hubBox"></dialog>';
 root.querySelector('#hubPlayer b').textContent=c.name||'Guest';root.querySelector('#hubPlayer small').textContent=c.house||'Playing on this device';root.querySelector('#hubPlayer').onclick=me;root.querySelector('#hubBack').onclick=()=>go('play');root.querySelector('#hubSound').onclick=()=>{c.sound();sound()};sound();
 box=root.querySelector('#hubBox');box.addEventListener('click',e=>{if(e.target===box)box.close()});
 for(const[p,t]of[['play','Play'],['deeds','Accomplishments'],['stats','Statistics'],['tips','Tips']]){const b=button(ICON[p]+'<span>'+t+'</span>','tab-'+p,()=>go(p));b.dataset.p=p;root.querySelector('.hb-tabs').append(b)}
 page='play';draw()}
const API={open,facts,merge,retire,load,span,TIPS,go,get page(){return page}};
if(typeof module!=='undefined'&&module.exports)module.exports=API;if(typeof window!=='undefined')window.Hub=API;
})();
