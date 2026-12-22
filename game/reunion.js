// Act 2: after your own crown, bring the other seven realms under one, by war, by peace, or both. Pure rules.
// War: hold a realm's capital and its clans follow the new crown (no hundred separate sieges). Peace: friendship, a bond, then the question.
// Joined realms have loyalty and can break away; when you grow strong the rest form a league. GUESS: all numbers.
(function(root){
'use strict';
const NEED={friend:60},WEDDING=400,GIFT=1500,ASK_WAIT=600,LEAGUE_AT=4,RAID_EVERY=720,CALM=35,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const begin=(K,t)=>K.reunion=K.reunion||{at:t,realms:{},league:false,nextRaid:0,nextTrouble:t+600,ended:null};
const homeOf=S=>S.kingdoms.kingdoms.find(k=>k.kin),others=S=>S.kingdoms.kingdoms.filter(k=>!k.kin),capital=(S,k)=>S.places.find(p=>p.capitalOf===k.id);
const joined=(K,k)=>!!(k.kin||K.reunion&&K.reunion.realms[k.id]&&K.reunion.realms[k.id].how);
const count=(S,K)=>S.kingdoms.kingdoms.filter(k=>joined(K,k)).length;
const rec=(K,k)=>K.reunion.realms[k.id]=K.reunion.realms[k.id]||{how:null,loyalty:0,bond:null,askAt:-1e9};
// ---- war: is the capital in your hands (or in the hands of a realm that follows you)?
function taken(S,K,k){if(joined(K,k))return false;const c=capital(S,k);if(!c)return !!k.fallen;const o=c.owner==='you'||S.kingdoms.kingdoms.some(q=>q!==k&&q.id===c.owner&&joined(K,q));return o}
// ---- peace, one step at a time
function step(K,k,t){const r=rec(K,k);if(joined(K,k))return{id:'joined',text:'Follows your crown'};if((k.relation||0)<NEED.friend)return{id:'friend',text:'Become friends: relations '+(k.relation||0)+' of '+NEED.friend+' (envoys, trade, treaties)'};if(!r.bond)return{id:'bond',text:'Bind the two houses: a wedding or a great gift'};if(t<r.askAt)return{id:'wait',text:'They are still thinking about your last question',left:r.askAt-t};return{id:'ask',text:'Ask them to join your crown'}}
function bond(K,k,kind,person,t){const r=rec(K,k),cost=kind==='wedding'?WEDDING:GIFT;if((k.relation||0)<NEED.friend)return'They are not close enough to you yet';if(r.bond)return'You are bound already';if(K.res.gold<cost)return'You need '+cost+' gold';if(kind==='wedding'&&!person)return'No relative is free to marry';K.res.gold-=cost;r.bond={kind,who:person?person.name:null,id:person?person.id:null,at:t};k.relation=clamp((k.relation||0)+(kind==='wedding'?15:10),-100,100);if(person&&K.posts)for(const p in K.posts)if(K.posts[p].id===person.id)delete K.posts[p];return null}
// the chance they say yes, and why. ruler: the lore person who decides
function odds(S,K,k,renown,ruler){const r=rec(K,k),q=ruler&&ruler.personality||{},why=[],add=(n,t)=>{if(n)why.push([Math.round(n),t]);return n};let v=10;v+=add(((k.relation||0)-40)*.6,'relations');v+=add((count(S,K)-1)*6,'realms already with you');v+=add(Math.min(20,renown/30),'your renown');v+=add(r.bond?(r.bond.kind==='wedding'?18:10):0,r.bond&&r.bond.kind==='wedding'?'the wedding':'your gift');v+=add(((q.M||3)-3)*4,'a ruler who loves peace');v+=add(-((q.A||3)-3)*6,'a ruler with ambitions');if(k.league)v+=add(-15,'the league');return{chance:clamp(v,5,92)/100,why}}
function ask(S,K,k,t,renown,ruler,roll){const s=step(K,k,t);if(s.id!=='ask')return{ok:false,why:s.text};const o=odds(S,K,k,renown,ruler);if(roll<o.chance){join(S,K,k,'peace',t);return{ok:true,yes:true}}rec(K,k).askAt=t+ASK_WAIT;k.relation=clamp((k.relation||0)-6,-100,100);return{ok:true,yes:false}}
// how: 'war' (you wear their crown) or 'peace' (they keep their ruler) or 'mercy' (beaten, but their own lord rules on under you)
function join(S,K,k,how,t){const r=rec(K,k);r.how=how;r.at=t;r.loyalty={peace:80,mercy:60,war:38}[how];k.relation=100;k.league=false;delete k.pact;for(const q of S.kingdoms.kingdoms)if(q!==k&&joined(K,q)){(k.rel=k.rel||{})[q.id]=100;(q.rel=q.rel||{})[k.id]=100}return r}
function leave(S,K,k,t){const r=rec(K,k);r.how=null;r.bond=null;r.askAt=t+ASK_WAIT*2;k.relation=-70;for(const q of S.kingdoms.kingdoms)if(q!==k&&q.rel)q.rel[k.id]=Math.min(q.rel[k.id]||0,-20);return r}
const calm=(K,k,gold)=>{if(K.res.gold<gold)return'You need '+gold+' gold';K.res.gold-=gold;const r=rec(K,k);r.loyalty=clamp(r.loyalty+15,0,100);return null};
// once a minute: loyalty moves, relations of joined realms stay firm, the league forms or falls. Returns what happened, for the screen.
function minute(S,K,t,roll){const R=K.reunion,ev=[];if(!R||R.ended)return ev;const mine=S.kingdoms.kingdoms.filter(k=>joined(K,k)),rest=others(S).filter(k=>!joined(K,k)&&!k.fallen);
  for(const k of mine){k.relation=100;if(k.kin)continue;const r=rec(K,k),goal={peace:88,mercy:70,war:58}[r.how]-(K.tax>.5?28:0)-(R.league?4:0);r.loyalty=clamp(r.loyalty+(goal>r.loyalty?1:-1.5),0,100)}
  for(const a of mine)for(const b of mine)if(a!==b)(a.rel=a.rel||{})[b.id]=100;
  if(!R.league&&mine.length>=LEAGUE_AT&&rest.length>=2){R.league=true;R.nextRaid=t+300;for(const k of rest){k.league=(k.relation||0)<NEED.friend;if(k.league)k.relation=Math.min(k.relation||0,-10)}ev.push({type:'league',realms:rest.filter(k=>k.league)})}
  if(R.league){const L=rest.filter(k=>k.league);for(const a of L)for(const b of L)if(a!==b)(a.rel=a.rel||{})[b.id]=Math.max(60,(a.rel||{})[b.id]||0);if(L.length<2){R.league=false;for(const k of L)k.league=false;ev.push({type:'league-ends'})}else if(t>=R.nextRaid){R.nextRaid=t+RAID_EVERY;ev.push({type:'league-raid',realm:L[Math.floor(roll*L.length)]})}}
  if(t>=R.nextTrouble){R.nextTrouble=t+480;const w=mine.filter(k=>!k.kin&&rec(K,k).loyalty<CALM+10).sort((a,b)=>rec(K,a).loyalty-rec(K,b).loyalty)[0];if(w)ev.push({type:'unrest',realm:w,open:rec(K,w).loyalty<CALM})}
  return ev}
// the end: everyone, or nearly everyone with the rest too weak to matter. power: how strong a realm is
function ending(S,K,power){if(!K.reunion||K.reunion.ended)return null;const all=S.kingdoms.kingdoms,n=count(S,K),rest=others(S).filter(k=>!joined(K,k)&&!k.fallen);if(!rest.length)return{type:'whole'};if(n>=all.length-2){const mine=all.filter(k=>joined(K,k)).reduce((s,k)=>s+power(k),0)+power(null),left=rest.reduce((s,k)=>s+power(k),0);if(left<mine*.35)return{type:'offer',rest}}return null}
const how=K=>{const c={peace:0,war:0,mercy:0};for(const id in K.reunion.realms){const h=K.reunion.realms[id].how;if(h)c[h]++}return c};
const API={NEED,WEDDING,GIFT,LEAGUE_AT,CALM,begin,homeOf,others,capital,joined,count,rec,taken,step,bond,odds,ask,join,leave,calm,minute,ending,how};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Reunion=API;
})(typeof globalThis!=='undefined'?globalThis:this);
