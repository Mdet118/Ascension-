// Neighbours who want something. Every quarter of an hour or so one ruler near you presses you in the way of his realm: a fighter asks for tribute, a merchant
// offers a deal, a land-hungry one claims a village, a careful one wants your armies away from his border. Rules first, then the small screen part (cards of story-ui.js).
(function(root){
'use strict';
// GUESS: all numbers. FIRST: nothing before; EVERY: the time between two; NEAR: how far a neighbour may live; a demand is a share of your gold within limits
const FIRST=1500,EVERY=900,NEAR=95,SHARE=.18,LOW=60,HIGH=900,round=n=>Math.round(n/10)*10;
const tribute=gold=>round(Math.max(LOW,Math.min(HIGH,gold*SHARE)));
// who presses next: the nearest ruler who is no friend and not at war. ks: [{id, style, rel, d (distance to your land), last}]
function next(ks,time,at){if(time<FIRST||time-(at==null?-1e9:at)<EVERY)return null;return ks.filter(k=>k.d<=NEAR&&k.rel>-30&&k.rel<60&&!(time-(k.last==null?-1e9:k.last)<EVERY*3)).sort((a,b)=>a.d-b.d||(a.id<b.id?-1:1))[0]||null}
// what he wants. you: {res, village: a free village both could have, army: one of yours near his border}
function ask(style,you,name){const r=you.res;
  if(style==='Aggressive'){const g=tribute(r.gold);return{kind:'tribute',title:name+' asks for tribute',text:'Roads are dangerous this year. For '+g+' gold my riders will look the other way when they pass your fields.',yes:{say:'Pay '+g+' gold',give:{gold:g},rel:12},no:{say:'Come and get it',rel:-16,angry:true}}}
  if(style==='Economic'){const L=['food','wood','stone','iron'].map(k=>[k,r[k]||0]).sort((a,b)=>b[1]-a[1])[0],n=round(Math.max(40,Math.min(1200,L[1]*.3))),p=round(n*(L[0]==='iron'?1.1:.55));if(L[1]<n*1.2)return null;return{kind:'deal',title:name+' offers a deal',text:'You have more '+L[0]+' than you can use, and I have buyers. '+n+' '+L[0]+' for '+p+' gold, paid today.',yes:{say:'Sell '+n+' '+L[0]+' for '+p+' gold',give:{[L[0]]:n},get:{gold:p},rel:8},no:{say:'I keep what is mine',rel:-4}}}
  if(style==='Expansionist'&&you.village)return{kind:'claim',title:name+' claims '+you.village.name,text:you.village.name+' has always looked towards my banner. Leave it to me, and there will be no bad blood between us.',yes:{say:'It is yours to take',rel:14,leave:you.village.id},no:{say:'I have plans for '+you.village.name+' too',rel:-10}};
  if(style==='Defensive'&&you.army)return{kind:'border',title:name+' watches your army',text:'Your soldiers camp so close to my walls that we can smell the soup. Take them home, or I shall have to double the watch.',yes:{say:'They will march away',rel:10,home:you.army},no:{say:'They camp where I say',rel:-8,fort:true}};
  const g=round(Math.max(30,Math.min(300,r.gold*.06)));return{kind:'gift',title:name+' sends a gift',text:'We are neighbours, and winters are long. Take these '+g+' gold for your poor, and think of me kindly.',yes:{say:'Accept with thanks',get:{gold:g},rel:8},no:{say:'Send it back',rel:-6}}}
const can=(res,a)=>Object.entries(a.give||{}).every(([k,n])=>(res[k]||0)>=n);
function settle(res,a){for(const k in a.give||{})res[k]-=a.give[k];for(const k in a.get||{})res[k]=(res[k]||0)+a.get[k];return a.rel}
const API={FIRST,EVERY,NEAR,LOW,HIGH,tribute,next,ask,can,settle};
if(typeof module!=='undefined'&&module.exports){module.exports=API;return}
root.Pressure=API;const G=root.slice;if(!G||!root.StoryUI)return;const{S,K}=G,Kd=G.Kingdoms||root.Kingdoms,L=root.Lore||root.RivalLore,clamp=v=>Math.max(-100,Math.min(100,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let busy=false;
const mine=()=>S.places.filter(p=>p.owner==='you'&&p.kind!=='camp'),box=()=>K.press=K.press||{at:null,last:{}};
function near(k){const P=S.places.filter(p=>p.owner===k.id),M=mine();let d=1e9;for(const p of P)for(const q of M)d=Math.min(d,dist(p,q));return d}
function due(){const b=box(),ks=S.kingdoms.kingdoms.filter(k=>!k.kin&&!k.fallen&&!(Kd.pactActive&&Kd.pactActive(k))).map(k=>({id:k.id,k,style:k.style,rel:k.relation||0,d:near(k),last:b.last[k.id]}));const x=next(ks,S.time,b.at);if(!x)return null;const k=x.k,P=S.places.filter(p=>p.owner===k.id),M=mine(),v=S.places.filter(p=>p.kind==='village'&&p.owner==='neutral'&&!p.promised).map(p=>[Math.min(...P.map(q=>dist(p,q)))+Math.min(...M.map(q=>dist(p,q))),p]).sort((a,c)=>a[0]-c[0])[0],a=S.armies.find(a=>a.owner==='you'&&!a.in&&!a.ally&&P.some(p=>dist(p,a)<9));
  return{k,q:ask(k.style,{res:K.res,village:v&&v[0]<near(k)+30?v[1]:null,army:a&&a.id},k.name)}}
// a word given is a word: who takes the village after all pays for it with the neighbour's trust
function kept(){const b=box();for(const w of(b.left||[]).slice()){const p=S.places.find(p=>p.id===w.v),k=S.kingdoms.kingdoms.find(k=>k.id===w.k);if(!p||!k||p.owner!=='you'&&p.owner!=='neutral')b.left=b.left.filter(z=>z!==w);else if(p.owner==='you'){b.left=b.left.filter(z=>z!==w);k.relation=clamp((k.relation||0)-25);G.toast('You gave '+k.name+' your word about '+p.name+': \u221225','\u{1F4DC}');G.hud()}}}
async function tick(){if(busy||root.__noStory)return;kept();if(!root.CourtUI||!CourtUI.idle||!CourtUI.idle())return;const x=due();if(!x)return;const b=box();b.at=S.time;b.last[x.k.id]=S.time;if(!x.q)return;busy=true;try{const q=x.q,who=L.lords.find(l=>l.id===(root.RivalLords.rulerOf(x.k)||{}).id),no=!can(K.res,q.yes);x.k.met=true;
  const a=await StoryUI.card({who,title:q.title,text:['\u201c'+q.text+'\u201d',no?'You cannot pay that.':null].filter(Boolean),buttons:[{id:'yes',label:q.yes.say,disabled:no},{id:'no',label:q.no.say}].filter(b=>!b.disabled)});if(a==null)return;const r=a==='yes'&&can(K.res,q.yes)?q.yes:q.no,d=settle(K.res,r);x.k.relation=clamp((x.k.relation||0)+d);
  if(r.leave)(b.left=b.left||[]).push({v:r.leave,k:x.k.id});
  if(r.home){const y=S.armies.find(a=>a.id===r.home),h=y&&G.homeBase(y);if(h)G.garrisonIn(y,h)}if(r.fort){x.k.gold=(x.k.gold||0)+60;for(const p of S.places)if(p.owner===x.k.id)p.garrison=Math.min(p.max||p.garrison,p.garrison*1.1)}
  G.toast(x.k.name+' '+(d>0?'+':'\u2212')+Math.abs(d)+(x.k.relation<=Kd.WAR_AT?'. This means war':''),d>0?'\u{1F91D}':'\u2694');G.hud()}finally{busy=false}}
API.due=due;API.tick=tick;if(!root.navigator.webdriver||root.__pressure)setInterval(tick,5000);
})(typeof window==='undefined'?globalThis:window);
