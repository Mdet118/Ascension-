// Act 1: your lord's story, from a first place to win to the crown of the empire. Pure code: the game state comes in, facts and next steps come out.
// Goals come from the lore (goals.js); every kind of goal has a finish line the game can check. GUESS: all amounts are first tunings.
(function(root){
'use strict';
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),SEATS=['town','fort'];
const loreId=p=>String(p.id).startsWith('lore-')?p.id.slice(5):null;
const lordById=(L,id)=>L.lords.find(l=>l.id===id)||null,clanOf=(L,l)=>L.clans.find(c=>c.id===l.clan);
const kinOf=S=>S.kingdoms.kingdoms.find(k=>k.kin)||null;
const inEmpire=(S,e)=>S.places.filter(p=>p.empire===e);
const ours=(S,p)=>{const k=kinOf(S);return p.owner==='you'||!!k&&p.owner===k.id};
const mineNow=S=>S.places.filter(p=>p.owner==='you'&&p.kind!=='camp');

// the lord of another clan of your empire who asks for help first, and may be given what you win
function friendFor(L,me){const c=clanOf(L,me),near=l=>l&&l.id!==me.id&&l.clan!==me.clan&&clanOf(L,l).empire===c.empire;
  const b=me.bonds.find(b=>b.kind==='friend'&&near(lordById(L,b.lord)));if(b)return lordById(L,b.lord);
  const heads=L.lords.filter(l=>l.isHead&&near(l)&&!me.bonds.some(b=>b.lord===l.id&&b.kind!=='friend'));return heads.sort((a,b)=>b.personality.H+b.personality.L-a.personality.H-a.personality.L)[0]||null}
// a named lord of another empire who has it in for you: an enemy or rival from the lore, else the hardest neighbour
function rivalFor(L,me,S){const e=clanOf(L,me).empire,home=S.places[0],out=l=>l&&clanOf(L,l).empire!==e;
  for(const kind of ['enemy','rival']){const b=me.bonds.find(b=>b.kind===kind&&out(lordById(L,b.lord)));if(b)return{lord:b.lord,why:b.text}}
  const back=L.lords.find(l=>out(l)&&l.bonds.some(b=>b.lord===me.id&&b.kind!=='friend'&&b.kind!=='family'));if(back)return{lord:back.id,why:''};
  const near=S.kingdoms.kingdoms.filter(k=>k.empire!==e).sort((a,b)=>d(a.capital,home)-d(b.capital,home))[0],l=near&&L.lords.filter(l=>l.isHead&&clanOf(L,l).empire===near.empire).sort((a,b)=>b.personality.B+b.personality.A-b.personality.M-a.personality.B-a.personality.A+a.personality.M)[0];
  return l?{lord:l.id,why:''}:null}
// the first place to win: your own written aim if it is free and near, else a hold the bandits took, else the nearest free place of your empire
function firstTarget(L,me,goals,S,reach){const home=S.places[0],e=clanOf(L,me).empire,free=inEmpire(S,e).filter(p=>p!==home&&p.owner==='neutral'&&loreId(p)&&reach(p)),gang=new Set(L.bandits.map(b=>b.id)),rec=p=>L.places.find(x=>x.id===loreId(p));
  const wants=goals.filter(g=>g.type==='take-place'&&g.target);
  const own=free.find(p=>wants.some(g=>g.target===loreId(p))&&d(p,home)<70);if(own)return{p:own,why:'aim'};
  const held=free.filter(p=>gang.has((rec(p)||{}).holder)&&d(p,home)<60).sort((a,b)=>d(a,home)-d(b,home))[0];if(held)return{p:held,why:'bandits'};
  const near=free.filter(p=>(p.max||0)<=100).sort((a,b)=>d(a,home)-d(b,home))[0];return near?{p:near,why:'near'}:null}

// one checkable finish line for each kind of written goal. base: the counts when the goal began
function trial(g,L,S,K){const name=id=>{const x=[...L.places,...L.lords].find(x=>x.id===id);return x&&x.name},place=g.target&&S.places.find(p=>loreId(p)===g.target||p.capitalOf&&L.places.find(x=>x.id===g.target&&x.capital&&x.name===p.name));
  const T=(kind,need,text,extra)=>Object.assign({kind,need,text,want:g.text},extra||{});
  switch(g.type){
    case'take-place':return place&&place!==S.places[0]&&!ours(S,place)?T('hold',1,'Take '+place.name,{place:place.id}):T('places',mineNow(S).length+2,'Hold '+(mineNow(S).length+2)+' places');
    case'protect':return place&&place!==S.places[0]&&!ours(S,place)?T('hold',1,'Bring '+place.name+' under your protection',{place:place.id}):T('wins',3,'Win 3 battles to keep your people safe');
    case'wealth':return T('gold',1500,'Gather 1,500 gold');
    case'trade':return T('pact',1,'Sign a trade pact with another realm');
    case'restore':return T('keep',2,'Raise your Town Keep to tier 2');
    case'title':return T('renown',60,'Earn 60 renown'+(g.target&&name(g.target)?' for '+name(g.target).replace(/^(Lady|Lord|Sir) /,'')+'\u2019s claim':''));
    case'find-truth':return T('ruins',3,'Search 3 ruins for the truth');
    case'marry':return T('ally',1,'Seal an alliance with another realm');
    case'avenge':case'kill-lord':return T('wins',4,'Win 4 battles in the name of revenge');
    default:return T('places',mineNow(S).length+2,'Hold '+(mineNow(S).length+2)+' places')}}
const counts=(S,K)=>({wins:((K.renownLedger&&K.renownLedger.ids)||[]).length,ruins:(S.sites||[]).filter(s=>s.found||s.searched||s.done).length});
function progress(t,S,K,keepTier){const c=counts(S,K),b=t.base||{wins:0,ruins:0};
  switch(t.kind){
    case'hold':{const p=S.places.find(p=>p.id===t.place);return p&&ours(S,p)?1:0}
    case'places':return mineNow(S).length;
    case'wins':return c.wins-b.wins;case'ruins':return c.ruins-b.ruins;
    case'gold':return Math.floor(K.res.gold);case'keep':return keepTier||1;case'renown':return(K.renownLedger&&K.renownLedger.points)||0;
    case'pact':return S.kingdoms.kingdoms.some(k=>!k.kin&&k.pact&&k.pact.status==='active'&&k.pact.kind==='trade-pact')?1:0;
    case'ally':return S.kingdoms.kingdoms.some(k=>!k.kin&&!k.fallen&&(k.relation||0)>=60)?1:0}
  return 0}

// who sits in a place when the game begins, said in one sentence
function heldText(L,p){const rec=L.places.find(x=>x.id===loreId(p)),h=rec&&rec.holder,band=L.bandits.find(b=>b.id===h),one=[...L.freeLeaders,...L.freeClans].find(x=>x.id===h);
  const by=band||one;return by?p.name+' is in the hands of '+by.name.replace(/^The /,'the ')+'.':p.name+' answers to nobody today.'}

const STEPS=['first','choice','ambition','ambition2','reunite','crown','done'];
function begin(L,goals,S,K,lord,reach){const me=lordById(L,lord);if(!me||!kinOf(S))return null;
  const f=firstTarget(L,me,goals,S,reach||(()=>true)),friend=friendFor(L,me),rival=rivalFor(L,me,S);
  if(f){f.p.fullMax=f.p.max;f.p.max=Math.min(f.p.max,65);f.p.garrison=Math.min(f.p.garrison,65)}   // GUESS (70 until the play-through of 2026-12-23: a beginner lost up to 147 of 200 men): 50 until 2027-01-01, when a fight without any orders cost only 22 of 200; 65 costs about 33 and was never lost in 40 tries. A thin garrison, so a first fight is won with real losses and not by luck
  if(f)f.p.promised=lord;                                                       // the rest of the world leaves your first prize to you
  return{v:1,lord,step:f?'first':'ambition',target:f?f.p.id:null,why:f?f.why:null,friend:friend&&friend.id,rival:rival&&rival.lord,rivalWhy:rival?rival.why:'',raids:0,nextRaid:0,given:null,done:[],goals:goals.map(g=>({type:g.type,text:g.text,target:g.target})),trial:null,started:S.time}}
// the empire's towns and castles, and how many are in your hands or your fellow clans'
function reunion(S,e){const all=inEmpire(S,e).filter(p=>SEATS.includes(p.kind)||p.capitalOf||p===S.places[0]),held=all.filter(p=>ours(S,p));return{held:held.length,all:all.length,need:Math.ceil(all.length*.8),open:all.filter(p=>!ours(S,p))}}
// how the other clans of the empire would vote for you today
function votes(L,S,K,st){const me=lordById(L,st.lord),c=clanOf(L,me),k=kinOf(S),renown=(K.renownLedger&&K.renownLedger.points)||0,land=inEmpire(S,c.empire).filter(p=>p.owner==='you').length;
  return L.clans.filter(x=>x.empire===c.empire&&x.id!==c.id).map(x=>{const h=L.lords.find(l=>l.clan===x.id&&l.isHead),b=me.bonds.find(b=>b.lord===h.id)||h.bonds.find(b=>b.lord===me.id);
    let v=(k?k.relation||0:0)+land*4+renown/4-(h.personality.A-3)*8+(b?b.kind==='friend'?25:b.kind==='family'?20:-25:0);
    if(st.given&&clanOf(L,lordById(L,st.given)||me).id===x.id)v+=30;
    const gift=st.given&&clanOf(L,lordById(L,st.given)||me).id===x.id,kind=b&&b.kind;
    const why=v>=70?(gift?'remembers what you gave':kind==='friend'?'is an old friend':kind==='family'?'is kin to you':'respects your name'):kind==='rival'||kind==='enemy'?'has an old quarrel with you':h.personality.A>=4?'wants the crown too':renown<60?'has not heard enough of you':'is not sure of you yet';
    return{clan:x.id,name:x.name,lord:h.id,head:h.name,score:Math.round(v),yes:v>=70,why}})}
const tally=v=>({yes:1+v.filter(x=>x.yes).length,all:v.length+1,passes:1+v.filter(x=>x.yes).length>(v.length+1)/2});

// what the player should do now: {title, text, place, have, need, done}
function now(L,S,K,st,keepTier){const place=id=>S.places.find(p=>p.id===id),me=lordById(L,st.lord);
  if(st.step==='first'){const p=place(st.target);if(!p)return{title:'Find a new prize',text:'',done:true};return{title:'Take '+p.name,text:'March your army there and win the fight.',place:p.id,have:p.owner==='you'?1:0,need:1,done:p.owner==='you',lost:p.owner!=='you'&&p.owner!=='neutral'}}
  if(st.step==='choice'){const p=place(st.target);return{title:'Decide who keeps '+(p?p.name:'it'),text:'',place:p&&p.id,done:false}}
  if(st.step==='ambition'||st.step==='ambition2'){const t=st.trial;if(!t)return{title:'',done:true};const have=Math.max(0,progress(t,S,K,keepTier));return{title:t.text,text:'\u201c'+t.want+'\u201d',place:t.place,have:Math.min(have,t.need),need:t.need,done:have>=t.need}}
  if(st.step==='reunite'){const r=reunion(S,clanOf(L,me).empire),home=S.places[0],n=r.open.sort((a,b)=>d(a,home)-d(b,home))[0];return{title:'Reunite your empire',text:'Its towns and castles must be in your hands or your fellow clans\u2019.',place:n&&n.id,have:Math.min(r.held,r.need),need:r.need,done:r.held>=r.need}}
  if(st.step==='crown'){const t=tally(votes(L,S,K,st));return{title:'Win the council vote',text:'You need more than half of the clans.',have:t.yes,need:Math.floor(t.all/2)+1,done:false,ready:t.passes}}
  return{title:'You lead your empire',text:'Seven empires still stand apart.',done:false}}
// move on one step; fills in the next trial
function advance(L,S,K,st){const i=STEPS.indexOf(st.step);st.done.push(st.step);st.step=STEPS[i+1]||'done';
  if(st.step==='ambition'||st.step==='ambition2'){const used=st.used=st.used||[],t0=st.target&&S.places.find(p=>p.id===st.target);
    const next=st.goals.map((g,j)=>[g,j]).filter(([g,j])=>!used.includes(j)&&!(g.type==='take-place'&&t0&&g.target===loreId(t0)));
    if(!next.length){st.trial=null;return advance(L,S,K,st)}
    used.push(next[0][1]);st.trial=trial(next[0][0],L,S,K);st.trial.base=counts(S,K)}
  else st.trial=null;
  return st}
const API={heldText,STEPS,begin,now,advance,trial,progress,friendFor,rivalFor,firstTarget,reunion,votes,tally,kinOf,ours,loreId};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Story=API;
})(typeof globalThis!=='undefined'?globalThis:this);
