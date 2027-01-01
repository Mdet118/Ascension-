// Manage armies (owner choice 2026-12-19: bring the live game's army management over). Pure helpers, no screen:
// army names, taking soldiers proportionally out of an army, and the plan for splitting an army in two.
// Troops still move only by hand at a keep (owner rule), so splits and hand-overs are keep actions; renaming, halting and locating work anywhere.
(function(root){
'use strict';
const TYPES=['infantry','archers','cavalry'];
const NAME_MAX=22;   // GUESS: long enough for "The Third Northern Host", short enough for a phone card
// A player-typed name: control characters and angle brackets dropped, spaces collapsed, cut to NAME_MAX. '' means "no custom name".
function cleanName(s){if(typeof s!=='string')return'';return s.replace(/<[^<>]*>/g,' ').replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,NAME_MAX).trim()}
// What an army is called: its own name, else its commander's first name ("Aldric's army"), else "Army N" (N = its place in the list).
// a title is not a name: Lady Aveline's army is Aveline's army
const given=n=>{const t=String(n||'').split(/\s+/).filter(Boolean);while(t.length>1&&/^(Lord|Lady|Sir|Dame|King|Queen|High|Prince|Princess|Duke|Duchess|Jarl|Sultan|Sultana|Emir|Mistress|Master|Captain|Warden|Keeper|Elder|Wise|Old|Young|the)$/i.test(t[0]))t.shift();return t[0]||''};
function nameOf(a,cm,index){const c=cleanName(a&&a.name);if(c)return c;if(cm&&cm.name)return given(cm.name)+'\u2019s army';return'Army '+((index|0)+1)}
const num=v=>typeof v==='number'&&isFinite(v)?Math.max(0,Math.floor(v)):0;
function sum(t){return TYPES.reduce((n,k)=>n+num(t&&t[k]),0)}
// Take n soldiers out of a troops object in proportion to what is there (largest remainder, ties to infantry first).
// Never takes more than exists. Returns {infantry,archers,cavalry}; the input is not changed.
function shareOf(troops,n){const total=sum(troops),want=Math.max(0,Math.min(total,Math.floor(n)||0)),out={infantry:0,archers:0,cavalry:0};if(!want)return out;
  const rem=[];let given=0;for(const k of TYPES){const have=num(troops[k]),exact=have*want/total,f=Math.floor(exact);out[k]=f;given+=f;rem.push([k,exact-f,have])}
  rem.sort((a,b)=>b[1]-a[1]);let i=0;while(given<want){const r=rem[i%rem.length];if(out[r[0]]<r[2]){out[r[0]]++;given++}i++}return out}
// Splitting an army: the half that leaves (rounded down) must be at least minNew soldiers and the half that stays at least minStay.
function splitPlan(troops,minNew,minStay){const total=sum(troops),leave=Math.floor(total/2);
  if(leave<minNew)return{ok:false,reason:'Too small to split: the new army needs at least '+minNew+' soldiers ('+total+' here)'};
  if(total-leave<(minStay||1))return{ok:false,reason:'Too small to split'};
  return{ok:true,leave,take:shareOf(troops,leave)}}
// A hand-over from one army to another: n soldiers (or fewer when the receiver has less room). Returns how many move.
function handOver(fromTroops,toCount,toCap,n){const room=Math.max(0,toCap-toCount),m=Math.min(sum(fromTroops),room,Math.max(0,Math.floor(n)||0));return{move:m,take:shareOf(fromTroops,m)}}
// Veterans. A victory counts by how strong the enemy was, so nobody grows great on bandits; and recruits know nothing yet, so whoever fills up an army waters it down. GUESS: numbers
function vetGain(mine,foe){const q=foe/Math.max(1,mine);return q>=.6?1:q>=.3?.5:0}
const vetMix=(wins,had,now)=>!(wins>0)?0:now>had?Math.round(wins*Math.max(0,had)/now*100)/100:wins;
const ArmyManage={vetGain,vetMix,TYPES,NAME_MAX,cleanName,nameOf,given,sum,shareOf,splitPlan,handOver};
if(typeof module!=='undefined'&&module.exports)module.exports=ArmyManage;else root.ArmyManage=ArmyManage;
})(typeof globalThis!=='undefined'?globalThis:this);
