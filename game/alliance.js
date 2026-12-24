// Alliances with the seven other realms. Pure rules: no screen, no clock of its own. The chat (alliance-talk.js) may ask for a deal, but only this file decides.
// A promise is sealed with a lord, his enemies hear of it, help goes both ways, and a broken word is remembered.
// Everything an alliance needs lives in k.al on the realm itself, so it is saved with the realm and an older game simply ignores it. GUESS: all numbers.
(function(root){
'use strict';
const Kd=typeof module!=='undefined'&&module.exports?require('./kingdoms'):root.Kingdoms;
const R={SEAL:90,NEED:45,ALLY:60,FEUD:-30,CLOSE:30,FAVOURS:3,GIFT:40,GIFT_WAIT:90,MEN:100,STAY:900,GUARD:900,ASK_FIRST:150,ASK_EVERY:480,ASK_FOR:300,LOW:20,ANGER:20,OATH:15};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rel=(k,n)=>{k.relation=clamp(Math.round((k.relation||0)+n),-100,100);return k.relation};
const al=k=>k.al=k.al||{on:false,trust:0,fav:0,talk:[]},on=k=>!!(k&&k.al&&k.al.on),between=(a,b)=>Kd.relBetween(a,b);
const live=S=>S.kingdoms.kingdoms.filter(k=>!k.fallen),allies=S=>live(S).filter(on),byId=(S,id)=>S.kingdoms.kingdoms.find(k=>k.id===id)||null;
const ruler=k=>(k.lords||[]).find(l=>l.ruler)||(k.lords||[])[0]||null,mind=k=>{const l=ruler(k);return l&&l.personality||{H:3,B:3,G:3,L:3,M:3,A:3,C:3}};
const feuds=(S,k)=>live(S).filter(o=>o!==k&&between(k,o)<=R.FEUD),friends=(S,k)=>live(S).filter(o=>o!==k&&between(k,o)>=R.CLOSE);
const places=(S,k)=>S.places.filter(p=>p.owner===k.id),mine=S=>S.places.filter(p=>p.owner==='you'&&p.kind!=='camp');
const pair=(a,b,n)=>{for(const[x,y]of[[a,b],[b,a]]){x.rel=x.rel||{};x.rel[y.id]=clamp((x.rel[y.id]||0)+n,-100,100)}};
const stage=k=>k.kin?'own':on(k)?'ally':(k.relation||0)<=-30?'war':(k.relation||0)>=20?'friend':(k.relation||0)<=-15?'cold':'stranger';

// ---- would he put his seal to it, and why? The screen shows every reason, so a no is never a riddle
function odds(S,K,k){const why=[],add=(n,t)=>{n=Math.round(n);if(n)why.push([n,t])},m=mind(k),r=clamp(k.relation||0,-100,59);
  add(r*.8,r<0?'bad blood between you':'your friendship');
  const both=feuds(S,k).filter(o=>(o.relation||0)<=-30);if(both.length)add(18,'you both fight '+both[0].name);
  const bad=allies(S).filter(o=>between(k,o)<=R.FEUD);if(bad.length)add(-30,'you stand with '+bad[0].name);
  const good=allies(S).filter(o=>between(k,o)>=R.CLOSE);if(good.length)add(10,good[0].name+' speaks well of you');
  add(Math.min(12,mine(S).length*3),'the land you hold');add((m.L-3)*4,m.L>3?'a loyal heart':'slow to bind to anyone');add((3-m.A)*4,m.A>3?'wants a crown too':'wants no crown');
  add(-20*Math.min(3,K.oaths||0),'you broke your word before');
  const v=why.reduce((s,x)=>s+x[0],0);return{v,need:R.NEED,yes:v>=R.NEED,why:why.sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]))}}
// who hears of it, and what they think
const ripple=(S,k)=>live(S).filter(o=>o!==k&&!o.kin).map(o=>({k:o,n:between(k,o)<=R.FEUD?-R.ANGER:between(k,o)>=R.CLOSE?8:0})).filter(x=>x.n);
function canSeal(S,K,k){if(k.kin)return'You already share one crown';if(k.fallen)return'They have fallen';if(on(k))return'You are allies already';if((k.relation||0)<=-30)return'Make peace first';const o=odds(S,K,k);if(!o.yes)return'Not ready yet';if(K.res.gold<R.SEAL)return'You need '+R.SEAL+' gold for the feast';return null}
function seal(S,K,k,t){const no=canSeal(S,K,k);if(no)return{ok:false,why:no};K.res.gold-=R.SEAL;const heard=ripple(S,k);for(const x of heard){const was=x.k.relation||0;rel(x.k,x.n);if(was>-30&&x.k.relation<=-30)x.k.relation=-29}   // cold, but a promise alone starts no war
 
  Object.assign(al(k),{on:true,at:t,trust:50,fav:1,nextAsk:t+R.ASK_FIRST,req:null});k.relation=Math.max(k.relation||0,70);return{ok:true,heard}}
function giftBlock(K,k,t){const w=(al(k).giftAt||-1e9)+R.GIFT_WAIT-t;return k.fallen?'They have fallen':w>0?'Your last gift is still fresh':K.res.gold<R.GIFT?'You need '+R.GIFT+' gold':null}
function gift(K,k,t,n){const no=giftBlock(K,k,t);if(no)return{ok:false,why:no};K.res.gold-=R.GIFT;al(k).giftAt=t;if(on(k))k.al.trust=clamp(k.al.trust+6,0,100);else rel(k,n||10);return{ok:true}}

// ---- what one favour buys. The men are real: they leave their own walls and the living go home again
const troops=(S,k)=>places(S,k).reduce((n,p)=>n+Math.floor(Math.max(0,p.garrison||0)),0);
function take(S,k,want){let left=Math.min(want,Math.floor(troops(S,k)*.35)),got=0;for(const p of places(S,k).sort((a,b)=>b.garrison-a.garrison)){const n=Math.min(left,Math.floor(Math.max(0,p.garrison)*.45));p.garrison-=n;got+=n;left-=n;if(left<1)break}return got}
function giveBack(S,k,n){for(const p of places(S,k).sort((a,b)=>(b.max-b.garrison)-(a.max-a.garrison))){const r=Math.min(n,Math.max(0,Math.round((p.max||0)-p.garrison)));p.garrison+=r;n-=r;if(n<1)return}}
const askBlock=k=>!on(k)?'You are not allies':k.fallen?'They have fallen':k.al.trust<R.LOW?'There is too little trust now':k.al.fav<1?'You are owed no favour. Help first':null;
const canMen=(S,k)=>askBlock(k)||(k.al.out?'Their men are with you already':Math.floor(troops(S,k)*.35)<30?'Too few men are left at home':null);
const road=(k,p)=>clamp(Math.round(Math.hypot(k.capital.x-p.x,k.capital.y-p.y)*.9),20,150);
function send(S,k,t,to,job,free){const no=free?(k.al.out||Math.floor(troops(S,k)*.35)<30?'no':null):canMen(S,k);if(no)return{ok:false,why:no};const n=take(S,k,R.MEN+(k.style==='Aggressive'?40:0)),l=(k.lords||[]).find(l=>!l.ruler&&!S.armies.some(a=>a.lord===l.id))||ruler(k);
  if(!free)k.al.fav--;k.al.out={job,n,lord:l?l.id:null,name:l?l.name:'A captain',to:to.id,at:t+road(k,to),until:0,army:null};return{ok:true,n,wait:road(k,to),name:k.al.out.name}}
const callMen=(S,k,t,home)=>send(S,k,t,home,'fight'),guard=(S,k,t,p)=>p&&p.owner==='you'?send(S,k,t,p,'guard'):{ok:false,why:'Choose a place of your own'};
// he marches himself and keeps what he takes. He refuses his friends, and he does not throw men at a wall he cannot climb
function canStrike(S,k,p,win){const no=askBlock(k);if(no)return no;if(k.al.war)return'An army marches for you already';const o=p&&byId(S,p.owner);if(!o||o===k)return'That is no enemy town';if(o.kin)return'Those are your own people';if(on(o))return o.name+' is your ally too';if(between(k,o)>=R.CLOSE)return o.name+' is their friend';if(win&&!win(p))return'They cannot win there alone. Weaken it first';return null}
function strike(S,k,p,t,win){const no=canStrike(S,k,p,win);if(no)return{ok:false,why:no};const o=byId(S,p.owner);k.al.fav--;k.al.war={place:p.id,foe:o.id,until:t+900};if(between(k,o)>-50)pair(k,o,-50-between(k,o));rel(o,-10);return{ok:true,foe:o}}

// ---- he asks you. One wish at a time, a clock on it, and a small no is a small thing
const WISH={food:{n:120,trust:10},gold:{n:80,trust:10},men:{n:30,trust:14},stand:{trust:12}};
function wishes(S,K,k){const out=[],need=(K.reserve?Math.floor(K.reserve.infantry||0):0);if(K.res.food>=WISH.food.n)out.push({kind:'food',n:WISH.food.n});if(K.res.gold>=WISH.gold.n&&k.style!=='Economic')out.push({kind:'gold',n:WISH.gold.n});if(need>=WISH.men.n)out.push({kind:'men',n:WISH.men.n});
  const f=feuds(S,k).find(o=>!o.kin&&!on(o)&&(o.relation||0)>-30);if(f)out.push({kind:'stand',foe:f.id});return out}
function wishBlock(S,K,k){const q=on(k)&&k.al.req;if(!q)return'Nothing is asked of you now';if(q.kind==='food'&&K.res.food<q.n)return'You need '+q.n+' food';if(q.kind==='gold'&&K.res.gold<q.n)return'You need '+q.n+' gold';if(q.kind==='men'&&Math.floor((K.reserve||{}).infantry||0)<q.n)return'You need '+q.n+' guards in your castle';return null}
function answer(S,K,k,yes,t){const q=on(k)&&k.al.req;if(!q)return{ok:false,why:'Nothing is asked of you now'};if(yes){const no=wishBlock(S,K,k);if(no)return{ok:false,why:no}}
  k.al.req=null;k.al.nextAsk=t+R.ASK_EVERY;if(!yes){k.al.noes=(k.al.noes||0)+1;k.al.trust=clamp(k.al.trust-(k.al.noes>1?10:4),0,100);return{ok:true,yes:false,q}}
  k.al.noes=0;if(q.kind==='food')K.res.food-=q.n;if(q.kind==='gold')K.res.gold-=q.n;if(q.kind==='men'){K.reserve.infantry-=q.n;k.al.lent={n:q.n,back:t+420}}if(q.kind==='stand'){const o=byId(S,q.foe);if(o)rel(o,-15)}
  k.al.trust=clamp(k.al.trust+WISH[q.kind].trust,0,100);k.al.fav=Math.min(R.FAVOURS,k.al.fav+1);return{ok:true,yes:true,q}}
// words count a little, never much: nobody talks his way to a crown, and a bad mouth costs more than a sweet one wins
function words(k,n,t){const a=al(k),c=a.said&&t-a.said.at<300?a.said:a.said={at:t,up:0,down:0};n=clamp(Math.round(n)||0,-4,3);n=n>0?Math.min(n,6-c.up):Math.max(n,-(12-c.down));if(n>0)c.up+=n;else c.down-=n;if(!n)return 0;if(on(k))a.trust=clamp(a.trust+n,0,100);else if(!k.kin&&(k.relation||0)>-30)rel(k,n);return n}
function part(S,K,k,broke){k.al.on=false;k.al.req=null;k.al.war=null;k.al.fav=0;if(!broke){k.relation=Math.min(k.relation||0,35);return[]}K.oaths=(K.oaths||0)+1;k.relation=Math.min(k.relation||0,-15);const hurt=live(S).filter(o=>o!==k&&!o.kin);for(const o of hurt){rel(o,-R.OATH);if(on(o))o.al.trust=clamp(o.al.trust-15,0,100)}return hurt}
// gold on top of what every ally pays already: rich realms pay double
const income=S=>allies(S).filter(k=>k.style==='Economic').length*3/60,sees=k=>on(k)&&k.style==='Expansionist',GIVES={Aggressive:'Sends 40 more men than others',Defensive:'Guards stay twice as long',Economic:'Pays you double gold',Expansionist:'You see all of their lands'};

// ---- once a second. Returns what happened; the screen tells it. joined: realms that already follow your crown stay out of this
function tick(S,K,t,o){o=o||{};const ev=[],roll=o.roll||Math.random,joined=o.joined||(()=>false);
  if(!K.alSeen){K.alSeen=1;for(const k of live(S))if(!k.kin&&!joined(k)&&(k.relation||0)>=R.ALLY&&!on(k)){Object.assign(al(k),{on:true,at:t,trust:45,fav:1,nextAsk:t+R.ASK_FIRST})}}   // an ally from an older game stays an ally
  for(const k of S.kingdoms.kingdoms){if(k.kin)continue;const a=k.al;
    if(a&&a.lent&&t>=a.lent.back){const n=Math.round(a.lent.n*(.65+.35*roll()));K.reserve.infantry=(K.reserve.infantry||0)+n;ev.push({type:'lent',k,n,of:a.lent.n});a.lent=null}
    if(a&&a.out){const x=a.out;if(!x.army&&t>=x.at){x.until=t+(x.job==='guard'&&k.style==='Defensive'?2:1)*(x.job==='guard'?R.GUARD:R.STAY);ev.push({type:'arrive',k,out:x})}else if(x.army){const b=S.armies.find(b=>b.id===x.army);if(!b||t>=x.until&&!(o.busy&&o.busy(b))){const back=b?Math.floor(b.count):0,share=back/Math.max(1,x.n),d=share>=.7?6:share>=.4?0:-12;giveBack(S,k,back);if(on(k))a.trust=clamp(a.trust+d,0,100);a.out=null;ev.push({type:'home',k,out:x,back,trust:d,army:b||null})}}}
    if(!on(k)){if(!joined(k)&&(k.relation||0)>=R.ALLY)k.relation=R.ALLY-1;continue}
    if(k.fallen||joined(k)){a.on=false;a.req=null;continue}
    if((k.relation||0)<=-30){const hurt=part(S,K,k,true);k.relation=Math.min(k.relation,-50);ev.push({type:'broken',k,hurt});continue}
    if((k.relation||0)<R.ALLY)k.relation=R.ALLY;
    if(a.war){const p=S.places.find(p=>p.id===a.war.place);if(!p||p.owner===k.id){a.trust=clamp(a.trust+5,0,100);ev.push({type:'won',k,place:p});a.war=null}else if(t>=a.war.until||byId(S,p.owner)!==byId(S,a.war.foe)){ev.push({type:'stopped',k,place:p});a.war=null}}
    if(a.req&&t>=a.req.until){a.trust=clamp(a.trust-6,0,100);a.req=null;a.nextAsk=t+R.ASK_EVERY;ev.push({type:'late',k})}
    if(!a.req&&t>=(a.nextAsk||0)&&!allies(S).some(x=>x.al.req)){const w=wishes(S,K,k);if(w.length){a.req=Object.assign(w[Math.floor(roll()*w.length)%w.length],{at:t,until:t+R.ASK_FOR});ev.push({type:'asks',k,req:a.req})}else a.nextAsk=t+120}
    if(a.trust<=0){part(S,K,k,false);ev.push({type:'leaves',k});continue}
    // a good friend does not wait to be called when an enemy marches on you
    if(a.trust>=60&&!a.out&&t>=(a.nextHelp||0)){const foe=S.armies.find(b=>b.role==='kingdom'&&b.kid!==k.id&&b.target&&!on(byId(S,b.kid))&&between(k,byId(S,b.kid)||k)<R.CLOSE&&S.places.some(p=>p.id===b.target&&p.owner==='you'));if(foe){const p=S.places.find(p=>p.id===foe.target),r=send(S,k,t,p,'guard',true);a.nextHelp=t+900;if(r.ok){a.out.at=Math.min(a.out.at,t+40);ev.push({type:'comes',k,place:p,n:r.n})}}}}
  return ev}
const API={R,WISH,GIVES,al,on,allies,byId,ruler,mind,feuds,friends,between,stage,places,mine,odds,ripple,canSeal,seal,giftBlock,gift,troops,askBlock,canMen,callMen,guard,canStrike,strike,wishes,wishBlock,answer,words,part,income,sees,tick,road};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Alliance=API;
})(typeof globalThis!=='undefined'?globalThis:this);
