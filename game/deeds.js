// Honours you can earn, spies you can send, mysteries you can follow, and a private play log. Pure rules: no screen, no clock of its own. GUESS: all numbers.
(function(root){
'use strict';
// ---- honours: each is a plain question about the save. x = {S, K, points, realms}
const own=(x,k)=>x.S.places.filter(p=>p.owner==='you'&&(!k||p.kind===k)).length,rep=(x,re)=>(x.K.reports||[]).some(r=>re.test(r.title||'')),home=(x,n)=>Object.values(x.S.cities||{}).some(c=>c&&c.tiles&&c.tiles.some(t=>t.building===n&&!(t.remaining>0))),pact=(x,k)=>x.S.kingdoms.kingdoms.some(r=>r.pact&&r.pact.kind===k);
const HONOURS=[
 ['first-fight','First victory','Win a battle',x=>rep(x,/^Victory/)],['held','Still standing','Win a battle someone brought to you',x=>rep(x,/^Victory .*attacked by/)],['village','Village keys','Hold a village',x=>own(x,'village')>0],['town','First town','Hold a town',x=>own(x,'town')>0],['castle','Keep the keep','Hold a second castle',x=>own(x,'castle')>1],['five','Five banners','Hold five places',x=>own(x)>=5],['fifteen','A small country','Hold fifteen places',x=>own(x)>=15],
 ['farm','First furrow','Build a farm',x=>home(x,'Farm')],['tavern','Open doors','Build a tavern',x=>home(x,'Tavern')],['wall','Stone by stone','Build a wall of your own',x=>home(x,'Wall')],['platform','High ground','Build a platform',x=>home(x,'Platform')],['hire','A steady hand','Have two commanders',x=>(x.K.commanders||[]).filter(c=>!c.guest).length>1],['host','Ready ranks','Have 500 soldiers',x=>x.soldiers>=500],
 ['den','A quieter night','Clear a monster den',x=>x.S.places.some(p=>p.kind==='den'&&p.cleared>0)],['peace','Open markets','Sign a treaty',x=>x.S.kingdoms.kingdoms.some(r=>r.pact)],['ally','Joined shields','Win an ally',x=>x.S.kingdoms.kingdoms.some(r=>!r.kin&&(r.relation||0)>=60)],['year','First thaw','Rule for a whole year',x=>x.S.time>=3600],['title','A new title','Earn the rank of Baron',x=>x.points>=60],['duke','Four white horses','Earn the rank of Duke',x=>x.points>=400],
 ['feast','Long tables','Hold a feast',x=>!!(x.K.court&&x.K.court.used&&x.K.court.used.feast)],['captive','A guest in the tower','Take a lord prisoner',x=>rep(x,/is your prisoner$/)],['spy','Quiet footsteps','Bring a spy home safely',x=>!!(x.K.spy&&x.K.spy.good)],['mystery','Promise fulfilled','Follow a mystery to its end',x=>!!(x.K.tales&&x.K.tales.done.length)],['fell','The line continues','Come back after losing everything',x=>!!x.K.comebacks],
 ['crown','Chosen by peers','Lead your empire',x=>!!x.K.crown],['two','One banner','Bring a second realm under your crown',x=>x.realms>=2],['whole','Ascension','Reunite the world',x=>!!(x.K.reunion&&x.K.reunion.ended)]].map(([id,title,how,done])=>({id,title,how,done}));
const HONOUR_GOLD=50;
function earned(x){const h=x.K.honours=x.K.honours||{},out=[];for(const a of HONOURS)if(!h[a.id]){let y=false;try{y=a.done(x)}catch{}if(y){h[a.id]=1;out.push(a)}}return out}
// ---- spies: four jobs, each with a price and an honest risk
const SPY={gold:120,wait:300},JOBS=[{id:'listen',name:'Listen at their tables',text:'where their armies are going, and their weakest place',risk:.1},{id:'steal',name:'Rob the tax wagon',text:'gold for you',risk:.25},{id:'gate',name:'Bribe the gatekeepers',text:'their weakest place loses a third of its garrison',risk:.35},{id:'rumour',name:'Spread a rumour',text:'turn them against a neighbour',risk:.15},{id:'turn',name:'Turn one of their spies',text:'for ten minutes their lords believe your strongest place is weak, and march on it. Only while you are at war',risk:.3,war:true}];
const spyRisk=(k,job,far)=>Math.max(.05,Math.min(.9,job.risk+({Defensive:.12,Aggressive:0}[k.style]||.04)+(far>110?.08:0)-.03*((k.spied||0)?0:1)));
const spyWait=(K,t)=>Math.max(0,((K.spy&&K.spy.free)||0)-t);
// env: {S, far, tier, r, relBetween(a,b), addRel(a,b,n)}. Gives {caught} or {say, ...}; null with a reason when it cannot start
function spy(K,k,id,t,env){const job=JOBS.find(j=>j.id===id);if(!job||spyWait(K,t)||K.res.gold<SPY.gold)return null;K.res.gold-=SPY.gold;const s=K.spy=K.spy||{good:0,lost:0};s.free=t+SPY.wait;const risk=spyRisk(k,job,env.far);k.spied=(k.spied||0)+1;
  if(env.r<risk){s.lost++;k.relation=Math.max(-100,(k.relation||0)-20);return{caught:true,say:'Your spy was caught in '+k.name+' and talked. Relations fall by 20.'}}s.good++;
  const held=env.S.places.filter(p=>p.owner===k.id&&p.garrison>0).sort((a,b)=>a.garrison-b.garrison),weak=held[0];
  if(id==='listen'){const L=env.S.armies.filter(a=>a.kid===k.id&&a.target&&a.target!=='home').map(a=>{const p=env.S.places.find(p=>p===a.target||p.id===(a.target.id||a.target));return(a.lordName||'An army')+' ('+Math.round(a.count)+' men)'+(p?' marches on '+p.name:' is on the road')});return{say:(L.length?L.slice(0,3).join('. ')+'. ':'Their armies are resting. ')+(weak?'Their weakest place is '+weak.name+', '+Math.round(weak.garrison)+' men.':''),place:weak}}
  if(id==='steal'){const g=Math.round(180+90*(env.tier||1));K.res.gold+=g;return{say:'The wagon arrived lighter than it left. +'+g+' gold.',gold:g}}
  if(id==='gate'){if(!weak)return{say:'There was no gate left to open.'};const was=Math.round(weak.garrison);weak.garrison=Math.max(1,Math.round(weak.garrison*.66));return{say:was-weak.garrison+' men at '+weak.name+' took your gold and went home. '+weak.garrison+' are left.',place:weak}}
  if(id==='turn'){if(env.fool)env.fool(k,t);return{say:'Their own man now tells '+k.name+' what you want them to hear: '+(env.bait?env.bait.name:'your strongest place')+' is almost empty. Bring your army there and wait for them.',place:env.bait}}
  const o=env.S.kingdoms.kingdoms.filter(o=>o!==k&&!o.fallen&&!o.kin).sort((a,b)=>env.relBetween(k,a)-env.relBetween(k,b))[0];if(o)env.addRel(k,o,-35);return{say:o?k.name+' now believes the worst about '+o.name+'.':'Nobody was left to slander.'}}
// ---- mysteries: the chains of quests.js, one at a time. 'talk' steps come by letter, 'visit' and 'scout' steps need an army near the place
const TALE={first:900,next:900,near:8};
const tales=(K,t)=>K.tales=K.tales||{done:[],skip:[],now:null,next:(t||0)+TALE.first};
const chainOf=(Q,id)=>Q.find(c=>c.id===id),stepOf=(Q,n)=>n&&chainOf(Q,n.id).steps.find(s=>s.id===n.step);
function nextTale(K,Q,t,dist){const s=tales(K,t);if(s.now||t<s.next)return null;const L=Q.filter(c=>!s.done.includes(c.id)&&!s.skip.includes(c.id));return L.sort((a,b)=>dist(a)-dist(b))[0]||null}
function begin(K,c){tales(K).now={id:c.id,step:c.start}}
function refuse(K,c,t){const s=tales(K);s.skip.push(c.id);s.now=null;s.next=t+TALE.next}
// answer a step. Gives the ending when that was the last one
function answer(K,Q,i,t){const s=tales(K),c=chainOf(Q,s.now.id),st=stepOf(Q,s.now),to=st.choices[i].next,end=c.endings.find(e=>e.id===to);if(end){s.done.push(c.id);s.now=null;s.next=t+TALE.next;return end}s.now.step=to;return null}
// ---- the private log: a few times and counts, only on this device
function log(K,x){const l=K.playlog=K.playlog||{visits:0,first:{}},f=(k,y)=>{if(y&&l.first[k]==null)l.first[k]=Math.round(x.S.time)};f('battle',rep(x,/^(Victory|Defeat)/));f('win',rep(x,/^Victory/));f('defeat',rep(x,/^Defeat/));f('capture',own(x)>1);f('second building',(x.K.reports||[]).some(r=>r.kind==='city'));f('crown',!!x.K.crown);f('end',!!(x.K.reunion&&x.K.reunion.ended));l.last=Math.round(x.S.time);return l}
// ---- sabotage: a spy inside one town, before you attack it. It wears off, so come soon. GUESS: risks and times
const SABOTAGE={saw:{name:'Saw through the gate beams',text:'the outer gates start half broken; they mend within half an hour',risk:.28,lasts:1800,did:'The outer gates of @ are sawn half through. They will notice and mend them within half an hour.',on:'The gates are sawn half through'},drain:{name:'Open the sluice',text:'the moat runs dry for fifteen minutes: nobody has to wade',risk:.3,lasts:900,did:'The moat of @ runs dry. It fills again in fifteen minutes.',on:'The moat is dry'},ropes:{name:'Cut the ropes of the throwers',text:'the throwers on the wall stay silent for fifteen minutes',risk:.24,lasts:900,did:'The throwers of @ have no ropes. New ones are ready in fifteen minutes.',on:'The throwers are broken'}},ALERT=900;
// what there is to spoil in this town now
const spoil=(c,t,F)=>!c?[]:Object.keys(SABOTAGE).filter(id=>!(c.spoiled&&c.spoiled[id]>t)&&(id==='saw'?gatesOf(c,F).length:id==='drain'?c.moat:c.tiles.some(x=>x.building==='Platform')));
const gatesOf=(c,F)=>{const G=i=>c.tiles[i].building==='Gate';return F?F.outer(c).list.filter(G):c.tiles.map((x,i)=>i).filter(G)};
const spoilRisk=(k,p,id,t,far)=>Math.max(.05,Math.min(.9,SABOTAGE[id].risk+(k&&k.style==='Defensive'?.1:0)+(far>110?.08:0)+(p.capitalOf?.1:0)+(p.alert>t?.3:0)));
function sabotage(K,k,p,c,id,t,env){const j=SABOTAGE[id];if(!j||spyWait(K,t)||K.res.gold<SPY.gold||!spoil(c,t,env.Fort).includes(id))return null;K.res.gold-=SPY.gold;const s=K.spy=K.spy||{good:0,lost:0};s.free=t+SPY.wait;
  if(env.r<spoilRisk(k,p,id,t,env.far||0)){s.lost++;p.alert=t+ALERT;if(k)k.relation=Math.max(-100,(k.relation||0)-20);return{caught:true,say:'Your spy was caught in '+p.name+'.'+(k?' Relations with '+k.name+' fall by 20.':'')+' The guards there watch closely for a while.'}}
  s.good++;c.spoiled=c.spoiled||{};c.spoiled[id]=t+j.lasts;if(id==='saw')for(const i of gatesOf(c,env.Fort))c.tiles[i].gateWear=Math.max(c.tiles[i].gateWear||0,.5);return{caught:false,say:j.did.replace('@',p.name)}}
// one line on what still is broken there
const broken=(c,t)=>c&&c.spoiled?Object.keys(c.spoiled).filter(id=>SABOTAGE[id]&&c.spoiled[id]>t).map(id=>SABOTAGE[id].on+' ('+Math.max(1,Math.ceil((c.spoiled[id]-t)/60))+' min left).').join(' '):'';
const API={SABOTAGE,spoil,spoilRisk,sabotage,broken,HONOURS,HONOUR_GOLD,earned,SPY,JOBS,spyRisk,spyWait,spy,TALE,tales,chainOf,stepOf,nextTale,begin,refuse,answer,log};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Deeds=API;
})(typeof globalThis!=='undefined'?globalThis:this);
