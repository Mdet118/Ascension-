// Sending armies on the map. One tap on anything tells what it is and offers March; two taps list all your armies and the one you tap goes.
// Nothing marches before a button says so, the eye stays where it is, and a march can be called back for a few seconds.
// The rules of marching live in game.js (order, engage, garrisonIn, tapForeign, routeFor, oddsOf, whatAt).
(function(){
'use strict';
const G=window.slice;if(!G||!window.Warbook)return;const{S,K}=G,UNDO=10,esc=s=>String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const css=document.createElement('style');css.textContent=`
#sendcard{position:fixed;z-index:9;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));box-sizing:border-box;padding:13px 14px 14px;border:3px solid #8a6a48;border-radius:18px;background:#fbf0d4;color:#4a3222;box-shadow:0 3px 0 rgba(138,106,72,.35),0 8px 22px rgba(60,36,16,.28);font:500 16px/1.3 AscIcons,system-ui;display:none;max-height:min(62vh,560px);overflow:auto;-webkit-overflow-scrolling:touch}
#sendcard.on{display:block}#sendcard.shy{pointer-events:none}#sendcard h2{margin:0 48px 0 0;font:700 23px/1.1 Almendra,AscIcons,serif;color:#8a3b16;overflow-wrap:anywhere}#sendcard .sub{color:#6b5138;margin:2px 48px 0 0}
#sendcard button{font:700 16px/1.15 AscIcons,system-ui;color:#4a3222;background:#f6e2b3;border:2px solid #8a6a48;border-radius:13px;min-height:48px;padding:6px 14px;box-shadow:0 2px 0 rgba(138,106,72,.55)}#sendcard button:active{transform:translateY(2px);box-shadow:none}
#sendcard .x{position:absolute;right:9px;top:9px;width:44px;min-height:44px;padding:0;font-size:18px}
#sendcard .facts{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0 0}#sendcard .facts span{background:#fffaf0;border:1.5px solid #cdb283;border-radius:10px;padding:4px 10px;font-weight:700;font-size:15px}
#sendcard .say{margin:8px 0 0;font-size:15px}#sendcard .warn{margin:8px 0 0;font-size:15px;font-weight:700;color:#a8301c}
#sendcard .who{display:flex;align-items:center;gap:11px;margin:11px 0 0;padding-top:11px;border-top:1px solid #cdb283}#sendcard .face{flex:none;width:54px;height:62px;border-radius:12px;border:3px solid #3a73d6;background:#f6e2b3;overflow:hidden;line-height:0}#sendcard .face svg,#sendcard .face img{width:100%;height:100%;display:block}
#sendcard .who div.t{flex:1;min-width:0}#sendcard .who b{display:block;font:700 18px/1.15 Almendra,AscIcons,serif;color:#8a3b16}#sendcard small{font-size:14.5px;color:#5d452f}
#sendcard .chip{display:inline-block;border-radius:9px;padding:2px 9px;font-weight:700;font-size:14.5px;background:#5f8f3c;color:#fffaf0;margin-top:3px}#sendcard .chip.even{background:#e0b040;color:#3a2814}#sendcard .chip.bad{background:#b5412c;color:#fffaf0}
#sendcard .acts{display:flex;gap:8px;margin-top:11px}#sendcard .acts button{flex:0 1 auto}#sendcard .go{flex:1 1 60%!important;min-height:56px!important;font:700 22px/1 Almendra,AscIcons,serif!important;color:#fffaf0!important;background:linear-gradient(#76a84a,#548a3a)!important;border-color:#3f6a22!important;box-shadow:0 3px 0 #3f6a22!important;text-shadow:0 1px 2px #1d3a0c}#sendcard .go.war{background:linear-gradient(#c9573c,#a83a24)!important;border-color:#7c2c10!important;box-shadow:0 3px 0 #7c2c10!important}
#sendcard .hint{margin:10px 0 0;text-align:center;font-size:14.5px;color:#6b5138}
#sendcard .row{display:flex;align-items:center;gap:11px;width:100%;text-align:left;margin-top:9px;padding:8px 10px!important;background:#fffaf0!important;min-height:78px}#sendcard .row .t{flex:1;min-width:0;font-weight:500}#sendcard .row b{display:block;font:700 18px/1.15 Almendra,AscIcons,serif;color:#8a3b16}#sendcard .row .eta{flex:none;text-align:right;font-weight:700;font-size:16px;min-width:62px}#sendcard .row .eta i{display:block;margin-top:4px;font:700 16px/1 Almendra,AscIcons,serif;color:#fffaf0;background:#548a3a;border:2px solid #3f6a22;border-radius:9px;padding:6px 8px;text-align:center}#sendcard .row .eta i.war{background:#b5412c;border-color:#7c2c10}
#sendcard .lord{float:left;margin:0 11px 6px 0;border-color:#a8301c}#sendcard.pic .facts{clear:both}#sendcard .who b.n{font:700 19px/1.2 AscIcons,system-ui}#sendcard .acts button{white-space:nowrap}
#sendcard.gone{padding:9px 11px}#sendcard.gone .who{margin:0;padding:0;border:0}#sendcard.gone .face{width:44px;height:50px}#sendcard.gone .acts{margin-top:9px}#sendcard.gone .acts button{flex:1}
body.sending #info,body.sending #scoutBtn,body.sending #burnBtn,body.sending #wildchips,body.sending #tradebell,body.sending #atlasUI{visibility:hidden}
@media(min-width:700px){#sendcard{left:auto;right:12px;width:400px}}@media(orientation:landscape) and (max-height:500px){#sendcard{left:auto;right:calc(10px + env(safe-area-inset-right));width:min(48vw,400px);max-height:calc(100vh - 90px)}#sendcard .face{width:44px;height:50px}#sendcard h2{font-size:20px}}`;document.head.append(css);
const box=document.createElement('div');box.id='sendcard';box.setAttribute('role','dialog');box.setAttribute('aria-label','Send an army');document.body.append(box);
const API={route:null,tap,atlas,close,pick:t=>open(t,'pick'),show:t=>open(t,'card'),get now(){return now},gap:380};window.SendArmy=API;
let now=null,last=null,key='',undoing=null,twice=0,shy=0;

// ---- words
const time=s=>{s=Math.max(1,Math.round(s));return s<60?s+' s':Math.floor(s/60)+' min'+(s<600&&s%60?' '+String(s%60).padStart(2,'0')+' s':'')},n0=n=>Math.round(n).toLocaleString('en-US'),plural=(n,a,b)=>n0(n)+' '+(Math.round(n)===1?a:b);
const face=a=>{const c=G.commanderOf(a);if(!c||!window.Portraits)return'';try{const id=[c.lord,c.id].find(x=>x&&Portraits.known(x));return Portraits.portraitSVG(id||Portraits.guest(c.name.toLowerCase().replace(/[^a-z]+/g,'-'),c.name),140)}catch{return''}};
const LAND={plains:'Open fields',coast:'The shore',forest:'Forest',hills:'Hills',mountain:'Mountains',swamp:'Swamp',desert:'Desert',badlands:'Badlands',tundra:'Cold plains',snow:'Snow',river:'River',ocean:'The sea'};
const loot=o=>Object.entries(o||{}).filter(([,v])=>v>0).map(([k,v])=>(G.LOOT_IC[k]||'')+' '+n0(v)).join('  ');
const realm=p=>p.kingdom&&G.kingOf(p.kingdom)||null,KIND={castle:'Castle',fort:'Castle',village:'Village',town:'Town',hub:'Market',camp:'Bandit camp',den:'Den',iron:'Mine',harbor:'Harbor'};

// ---- what the thing under the finger is: title, line, facts, what a march there means, and whom you would fight
function about(t){const o=t.o,A={title:'',sub:'',facts:[],say:'',warn:'',go:'March',war:false,foe:null,extra:[]};
  if(t.kind==='home'){A.title=o.name;A.sub='Your '+(KIND[o.kind]||'place').toLowerCase();const n=G.insideCount(o);A.facts=['\u{1F6E1} '+plural(G.defendersOf(o),'defender','defenders')].concat(n?['\u2694 '+n0(n)+' in armies']:[]);A.go=G.canHouse(o)?'Go inside':'March';A.extra=[['Open '+(o.kind==='castle'?'castle':'town'),()=>{close();G.enterPlace(o)}]];return A}
  if(t.kind==='place'){const k=realm(o),fr=G.friendly(o),st=k?G.Kingdoms.statusOf(k):'',g=Math.round(o.garrison||0),wall=G.placeLine(o);A.title=o.name;A.sub=(KIND[o.kind]||'Place')+' \u00b7 '+(k?k.name+(k.kin?', your own people':fr?', your ally':st==='War'?', your enemy':''):'belongs to no realm');A.facts=['\u{1F6E1} '+plural(g,'guard','guards')];A.say=wall;
    if(fr){A.go='Visit';A.say='They let your army stay as a guest.'}else{A.war=g>=1;A.go=g>=1?'Attack':'Take it';if(g>=1)A.foe={count:Math.max(10,g),place:o};if(k&&st!=='War'&&!k.kin)A.warn='You are at peace with '+k.name+'. An attack ends that.';else if(!k&&g>=1&&!wall)A.say='Win the fight at its gate and it is yours.'}
    A.extra=[['More',()=>{close();G.visitPanel(o)}]];return A}
  if(t.kind==='poi'&&o.kind==='den'){const g=Math.round(o.garrison),w=G.Discoveries.refillSeconds(o);A.title=o.name;A.sub='Monster den \u00b7 danger '+o.tier+' of '+G.Discoveries.MAX_TIER;if(g>=1){A.facts=['\u2694 pack of '+n0(g)];A.foe={count:Math.max(10,g),place:o};A.war=true;A.go='Attack';A.say='They never leave the den. Beating them pays up to '+loot(o.loot)+'.'}else{A.facts=['Empty now'];A.say='New beasts come in about '+G.fmtTime(Math.max(1,w))+'.'}return A}
  if(t.kind==='poi'&&(o.kind==='iron'||o.kind==='harbor')){const k=G.kingOf(o.owner),y=o.owner==='you';A.title=o.name;A.sub=(o.kind==='iron'?'Iron mine':'Harbor')+' \u00b7 '+(y?'you hold it':o.owner==='neutral'?'nobody holds it':(k?k.name:'a rival')+' holds it');A.facts=[loot(G.Landmarks.pays(o))+' an hour'];A.say=y?'An army beside it keeps rivals away.':o.owner==='neutral'?'Let an army stand beside it, and it is yours.':'Let an army stand beside it for '+G.Landmarks.RAID_SECONDS+' seconds, and it is yours.';A.go=y?'Guard it':'Claim it';return A}
  if(t.kind==='poi'){A.title=o.name;A.sub='Old ruin';A.facts=[o.searched?'Already searched':'\u{1F3FA} Not searched yet'];A.say=o.searched?'Nothing is left here.':'An army that stops here finds what was left behind.';A.go=o.searched?'March':'Search it';return A}
  if(t.kind==='foe'){const k=o.role==='kingdom'?G.kingOf(o.kid):null,st=k?G.Kingdoms.statusOf(k):'',tired=Warbook.tiredWord(o);
    if(o.trade&&o.role==='caravan'){A.title='Your trade wagon';A.sub='Goods on the road to your partners';A.facts=['\u2694 '+plural(o.count,'guard','guards')];A.none='Look after it under Economy, Trade routes.';return A}
    A.title=o.lordName||(k?'Army of '+k.name:o.role==='caravan'?'Merchants':o.role==='patrol'?'Bandits':o.trade?'Robbers':'Enemy army');A.sub=k?(o.lordName?k.name+' \u00b7 ':'')+(G.peaceful(k)?'friends':st==='War'?'your enemy':'not at war with you'):o.role==='caravan'?'A wagon full of goods':o.role==='patrol'?'They rob whoever they catch':o.trade?'They are after your wagon':'';
    A.facts=['\u2694 '+plural(o.count,o.role==='caravan'?'guard':'soldier',o.role==='caravan'?'guards':'soldiers')].concat(tired?[tired]:[]);{const l=o.trade?'':loot(G.Life.lootOf(o));if(l)A.facts.push(l)}
    A.face=o.lord;if(k&&o.why&&o.target&&o.target!=='home')A.say='On the march: '+o.why.replace(/^[A-Za-z]+ \u00b7 /,'')+'.';A.foe=o;A.war=true;A.go=o.role==='caravan'?'Rob them':'Attack';const own=o.role==='caravan'?(p=>p&&G.kingOf(p.owner))(S.places.find(p=>p.id===o.from)):null;if(k&&st!=='War')A.warn=(G.peaceful(k)?'These are friends. ':'')+'An attack ends the peace with '+k.name+'.';else if(own)A.warn='They carry goods of '+own.name+'. Robbing them costs you 12 relations.';return A}
  if(t.kind==='dim'){const goal=K.story&&K.story.target===o.id;A.title=goal?o.name:'Unknown place';A.sub='Nobody of yours has been there yet';A.say=goal?'This is the place you want. Your army sees who guards it when it gets there.':'Send scouts first, or march there and see.';A.scout=true;return A}
  const seen=G.known(t.at.x,t.at.y),b=G.T.NAMES[G.w.biome[Math.round(t.at.y)*G.w.N+Math.round(t.at.x)]],own=G.Places.ownerAt(S.places,t.at.x,t.at.y),k=own&&own!=='you'?G.kingOf(own):null;
  A.title=seen?LAND[b]||(b?b[0].toUpperCase()+b.slice(1):'Open land'):'Unexplored land';A.sub=seen?own==='you'?'Your land':k?'Land of '+k.name:'Nobody\u2019s land':'Nobody of yours has been there yet';A.go='March here';A.scout=!seen;return A}

// ---- armies that could go there
const dest=t=>t.kind==='foe'?{x:t.o.x,y:t.o.y}:t.at,goalOf=t=>t.kind==='place'||t.kind==='dim'?t.o.id:null;
function choice(a,t,A){const c={a,why:'',sec:0,path:null,v:null,r:0};if(G.inFight(a))c.why='In battle';else if(!G.commanderOf(a))c.why='Needs a commander';else if(a.in&&t.o&&a.in===t.o.id)c.why='Already inside';else if(t.kind==='foe'&&A.none)c.why=A.none;
  if(!c.why){const r=G.routeFor(a,dest(t),{goal:goalOf(t),chase:t.kind==='foe'});if(!r)c.why=t.o&&Math.hypot(a.x-t.at.x,a.y-t.at.y)<3?'Already there':'No way there';else{c.sec=r.sec;c.path=r.path}}
  if(!c.why&&A.foe){const o=G.oddsOf(a,A.foe,false);c.r=Warbook.ratio(o);c.v=Warbook.verdict(o)}return c}
const CHANCE=r=>r>=1.8?['good','Easy win']:r>=1.15?['good','Good chance']:r>=.87?['even','Even fight']:r>=.6?['bad','Risky']:['bad','Too strong'];
// the best one first: an army you chose by hand, then one that is free and strong enough, then the quickest; one that guards a town stays there if another is about as near
function choices(t,A){return G.myArmies().map(a=>choice(a,t,A)).sort((x,y)=>(!!x.why)-(!!y.why)||(y.a.id===G.picked)-(x.a.id===G.picked)||(A.foe?(y.r>=1.15)-(x.r>=1.15):0)||(A.foe&&x.r<1.15&&y.r<1.15?y.r-x.r:0)||G.isMarching(x.a)-G.isMarching(y.a)||x.sec+(x.a.in?12:0)-y.sec-(y.a.in?12:0))}
const chip=c=>{if(!c.v)return'';const v=CHANCE(c.r);return'<span class="chip '+v[0]+'">'+v[1]+'</span>'};

// ---- drawing
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e},but=(label,fn,c)=>{const b=el('button',c||'');b.textContent=label;b.onclick=e=>{e.stopPropagation();fn()};return b};
function frame(title,sub,pic){box.className='on'+(performance.now()<shy?' shy':'');box.textContent='';document.body.classList.add('sending');const x=but('\u2715',()=>close(),'x');x.setAttribute('aria-label','Close');box.append(x,el('h2','',esc(title)));if(sub)box.append(el('div','sub',esc(sub)));if(pic){const f=el('div','face lord',pic);box.prepend(f);box.classList.add('pic')}}
function close(fresh){if(fresh===true)last=null;if(now&&now.t.kind==='army')G.picked=null;now=null;undoing=null;API.route=null;key='';box.className='';box.textContent='';document.body.classList.remove('sending')}
const free=()=>!(document.body.classList.contains('wilding')||G.inside||G.battle||G.offer||G.contact||document.getElementById('letter')||document.getElementById('hall'));
function open(t,mode){if(!free())return false;undoing=null;G.panel.style.display='none';now={t,mode};key='';draw();return true}
function draw(){const{t,mode}=now,y=box.scrollTop;if(t.kind==='army')mine(t.o);else if(mode==='pick')pick(t);else card(t);box.scrollTop=mode===now?.mode?y:0;key=sign()}
function card(t){const A=about(t),L=choices(t,A),c=L[0];let pic='';try{pic=A.face&&window.Portraits&&Portraits.known(A.face)?Portraits.portraitSVG(A.face,140):''}catch{}frame(A.title,A.sub,pic);if(A.facts.length)box.append(el('div','facts',A.facts.map(f=>'<span>'+esc(f)+'</span>').join('')));if(A.say)box.append(el('div','say',esc(A.say)));
  if(A.none){box.append(el('div','say',esc(A.none)));API.route=null;return}
  if(!c){box.append(el('div','warn','You have no army. Raise one on the Army screen.'));API.route=null;return}
  if(A.warn&&!c.why)box.append(el('div','warn',esc(A.warn)));
  const w=el('div','who');w.append(el('div','face',face(c.a)),el('div','t','<b>'+esc(G.armyName(c.a))+'</b><small>'+plural(c.a.count,'soldier','soldiers')+' \u00b7 '+(c.why?esc(c.why):time(c.sec)+' to get there')+'</small>'+(c.v?'<br>'+chip(c):'')));if(L.length>1){const b=but('Change',()=>open(t,'pick'));b.dataset.do='change';w.append(b)}box.append(w);
  const row=el('div','acts');if(!c.why){const b=but(A.go,()=>send(c.a,t),'go'+(A.war?' war':''));b.dataset.do='march';row.append(b)}
  if(A.scout&&!c.why&&!c.a.in&&!G.Scouts.outOf(S.scouts,c.a.id))row.append(but('\u{1F52D} Scout',()=>{close();G.sendScout(c.a,t.at)}));
  for(const[l,f]of A.extra)row.append(but(l,f));if(row.childNodes.length)box.append(row);if(L.length>1&&twice<2)box.append(el('div','hint','Tap a place twice to see all your armies at once.'));API.route=c.path}
function pick(t){const A=about(t),L=choices(t,A);frame('Who goes to '+(t.kind==='land'?'this spot':t.kind==='foe'?A.title.replace(/^(Bandits|Merchants|Robbers|Enemy army|Army)/,m=>'the '+m.toLowerCase()):A.title)+'?',A.foe?A.facts[0].replace(/^\S+ /,'')+' \u00b7 tap an army to send it':'Tap an army to send it');if(A.warn)box.append(el('div','warn',esc(A.warn)));if(A.none){box.append(el('div','say',esc(A.none)));return}
  if(!L.length)box.append(el('div','warn','You have no army. Raise one on the Army screen.'));
  for(const c of L){const b=el('button','row','<span class="face">'+face(c.a)+'</span><span class="t"><b>'+esc(G.armyName(c.a))+'</b><small>'+plural(c.a.count,'soldier','soldiers')+' \u00b7 '+esc(G.armyStatus(c.a))+'</small>'+(c.v?'<br>'+chip(c):'')+'</span><span class="eta">'+(c.why?'<small>'+esc(c.why)+'</small>':time(c.sec)+'<i class="'+(A.war?'war':'')+'">Send</i>')+'</span>');b.dataset.send=c.a.id;b.disabled=!!c.why;b.onclick=e=>{e.stopPropagation();send(c.a,t)};box.append(b)}
  API.route=L[0]&&L[0].path}
// your own army: who leads it, what it does, and what it could do
function mine(a){const c=G.commanderOf(a),m=G.isMarching(a),tr=a.troops||G.troopsOf(a),nm={infantry:'infantry',archers:'archers',cavalry:'cavalry'};frame(G.armyName(a),(c?c.name+', level '+c.level+' \u00b7 ':'')+G.armyStatus(a)+(m&&a.due>S.time?', there in '+time(a.due-S.time):''));
  const w=el('div','who');w.append(el('div','face',face(a)),el('div','t','<b class="n">'+plural(a.count,'soldier','soldiers')+'</b><small>'+Object.keys(nm).filter(k=>Math.floor(tr[k]||0)).map(k=>n0(Math.floor(tr[k]))+' '+nm[k]).join(' \u00b7 ')+'</small>'));box.append(w);
  box.append(el('div',c?'say':'warn',c?'Now tap where it should go.':'It needs a commander before it can march.'));const row=el('div','acts');row.append(but('Look after it',()=>{close();window.ArmySheet&&ArmySheet.open(a)}));if(m)row.append(but('Stop',()=>{G.cmds.dispatch({type:'halt',army:a.id},{tick:Math.floor(S.time)});a.into=a.goal=null;draw()}));
  const h=G.homeBase(a);if(h&&c&&!a.in&&a.into!==h.id&&!G.inFight(a))row.append(but('Go home',()=>send(a,{kind:'home',o:h,at:{x:Math.round(h.x),y:Math.round(h.y)}})));if(!a.in&&c&&!G.Scouts.outOf(S.scouts,a.id))row.append(but('\u{1F52D} Scout',()=>{close();S.selected=a.id;G.scoutBtn.click()}));box.append(row);API.route=null}

// ---- sending, and calling back
function send(a,t){const was={in:a.in||null,into:a.into||null,goal:a.goal||null,attack:a.attack||null,end:G.isMarching(a)?a.path[a.path.length-1]:null},A=about(t);S.selected=a.id;
  if(t.kind==='home'||t.kind==='place'&&G.friendly(t.o)){if(G.canStay(t.o))G.garrisonIn(a,t.o);else G.order(a,t.at)}else if(t.kind==='place')G.tapForeign(t.o);else if(t.kind==='foe')G.engage(a,t.o);else G.order(a,t.at);
  G.picked=null;G.chaseOff();if(a.in&&!G.isMarching(a))return close();if(!G.isMarching(a)){close();return}
  if(window.SFX&&SFX.play)SFX.play(A.war?'horn':'march');now=null;API.route=null;const route=G.routeFor(a,dest(t),{goal:a.goal,chase:t.kind==='foe'}),sec=route?route.sec:0;
  box.className='on gone';box.textContent='';document.body.classList.add('sending');const w=el('div','who');w.append(el('div','face',face(a)),el('div','t','<b>'+esc(G.armyName(a))+' marches</b><small>'+esc(t.kind==='land'?'To the spot you tapped':'To '+A.title)+(sec?' \u00b7 '+time(sec):'')+'</small>'));box.append(w);
  const row=el('div','acts'),b=but('Call back',()=>{back(a,was);close()});b.dataset.do='back';row.append(b,but('Show it',()=>{close();S.selected=a.id;G.glideTo(a)}),but('OK',()=>close()));box.append(row);undoing={a,until:performance.now()+UNDO*1000}}
function back(a,was){if(!S.armies.includes(a)||G.inFight(a))return;const at=was.in&&S.places.find(p=>p.id===was.in),foe=was.attack&&S.armies.find(f=>f.id===was.attack);G.cmds.dispatch({type:'halt',army:a.id},{tick:Math.floor(S.time)});a.into=a.goal=a.attack=null;
  if(at){if(Math.hypot(a.x-at.x,a.y-at.y)<4)G.enterTown(a,at);else G.garrisonIn(a,at)}else if(foe)G.engage(a,foe);else if(was.into){const p=S.places.find(p=>p.id===was.into);if(p)G.garrisonIn(a,p)}else if(was.end){G.order(a,{x:Math.round(was.end.x),y:Math.round(was.end.y)});a.goal=was.goal}
  G.picked=null;G.chaseOff();G.info(G.armyName(a)+(at?' turns back to '+at.name+'.':was.end||foe?' goes on as before.':' stops where it is.'))}

// ---- taps. A second tap close to the first, soon after it, means: let me choose the army
// the times of the fingers themselves, so a slow frame between two taps does not matter; until a second tap can no longer come, taps go through the card
let downAt=0;addEventListener('pointerdown',e=>{downAt=e.timeStamp},true);const hold=()=>{shy=performance.now()+API.gap;setTimeout(()=>{if(performance.now()>=shy-20)box.classList.remove('shy')},API.gap)};
const same=(p,q)=>p&&q&&(p.o&&p.o===q.o||Math.hypot(p.at.x-q.at.x,p.at.y-q.at.y)<3);
function tap(t){const n=downAt,two=last&&n-last.n<API.gap&&t.kind!=='army'&&same(last.t,t),first=last;last={t:two?first.t:t,n};
  if(two){clearTimeout(first.wait);last=null;twice++;open(first.t,'pick');return true}
  if(t.kind==='army'){const a=t.o;if(S.selected===a.id&&G.picked===a.id&&!G.inFight(a)&&window.ArmySheet){close();ArmySheet.open(a);return true}G.picked=a.id;S.selected=a.id;shy=0;return open(t,'card')}
  const a=S.armies.find(a=>a.id===S.selected);if(t.kind==='home'&&!(a&&a.id===G.picked&&a.in!==t.o.id)){close();const me=last;me.wait=setTimeout(()=>requestAnimationFrame(()=>{if(last===me&&free()&&!now&&!G.atlas)G.enterPlace(t.o)}),API.gap-60);return true}   // your own town opens, unless you have just chosen an army or tap again
  if(now&&now.t.kind!=='land'&&now.t.kind!=='army'&&t.kind==='land'){close();return true}                 // a tap beside the card puts it away
  hold();return open(t,'card')}
// on the world map a place is close to its neighbours, so there only the places themselves answer
function atlas(p){const t={kind:p.owner==='you'?'home':p.kind==='den'?'poi':G.known(p.x,p.y)?'place':'dim',o:p,at:{x:Math.round(p.x),y:Math.round(p.y)}},n=downAt,two=last&&n-last.n<API.gap&&same(last.t,t);last=two?null:{t,n};if(two)twice++;else hold();
  if(open(t,two?'pick':'card')){const r=box.querySelector('.acts');if(r&&!two)r.append(but('Zoom',()=>{close();G.leaveAtlas(p.x+.5,p.y+.5,null)}))}}

// ---- keep it fresh, and out of the way of everything bigger
const sign=()=>{if(!now)return'';const t=now.t,o=t.o;return[now.mode,o&&Math.round(o.count||o.garrison||0),o&&o.owner,G.myArmies().map(a=>[a.id,Math.round(a.count),G.armyStatus(a),!!G.commanderOf(a)].join()).join(),t.kind==='army'&&t.o.due>S.time?Math.round((t.o.due-S.time)/5):'',t.kind==='foe'?Math.round(o.x/3)+','+Math.round(o.y/3):''].join('|')};
let finger=false;addEventListener('pointerdown',()=>{finger=true},true);for(const n of['pointerup','pointercancel'])addEventListener(n,()=>setTimeout(()=>{finger=false},90),true);
setInterval(()=>{if(!now&&!undoing)return;if(!free()||G.panel.style.display==='block'||document.querySelector('#townscreen.on,#armysheet.on')){close();return}if(undoing){if(performance.now()>undoing.until||!S.armies.includes(undoing.a)||!G.isMarching(undoing.a)&&!undoing.a.in)close();return}
  const t=now.t;if((t.kind==='foe'||t.kind==='army')&&!S.armies.includes(t.o)){close();return}if(t.kind==='home'&&t.o.owner!=='you'){close();return}if(t.kind==='place'&&t.o.owner==='you'){close();return}if(!finger&&sign()!==key&&!G.atlas)draw()},400);
})();
