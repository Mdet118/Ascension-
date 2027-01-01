// The champions in the Campaign. Whoever has earned a champion (look/champions.js) can call him at the Tavern. He asks the wages of an
// uncommon commander and is as good as one: a skill and a half. When he rides with you, someone of his own family takes his seat (owner, 2026-12-31).
(function(root){
'use strict';
const C=typeof module!=='undefined'&&module.exports?require('./commanders.js'):root.Commanders,COST=C.RARITY.Uncommon.cost;
// GUESS: which skills. The first counts in full, '~' counts half
const SKILLS={ulric:['Shieldwall Captain','~Guard Master'],elin:['Bowmaster','~Scout'],orm:['Inspiring','~Field Surgeon'],leyla:['Field Surgeon','~Inspiring'],bjarki:['Guard Master','~Plunderer'],wynn:['Siege Engineer','~Quartermaster']};
const entry=c=>[c.look.name,'Uncommon',SKILLS[c.id]||['Inspiring']];
// champions: look/champions.js; purse, sum: what this player has and has done. Nobody is offered who already serves, sits in your tower, or is you
function free(K,champions,purse,sum){const busy=new Set((K.commanders||[]).map(x=>x.lord).concat((K.captives||[]).map(x=>x.id),K.playerLordId));return(champions||[]).filter(c=>champions.got(c,purse||{},sum||{})&&!busy.has(c.lore))}
const make=c=>Object.assign(C.make(entry(c)),{id:'champion-'+c.id,champ:c.id,lord:c.lore});
const ORDER=['Head','Heir','Commander','Steward'],rank=l=>{const i=ORDER.findIndex(r=>String(l.role||'').startsWith(r));return i<0?9:i};
// who of the family takes the seat: the heir first, then the commander. Never you, never one who serves you or sits in your tower
function kin(lore,K,id){const me=lore.lords.find(l=>l.id===id);if(!me)return null;const out=new Set((K.commanders||[]).map(x=>x.lord).concat((K.captives||[]).map(x=>x.id),K.playerLordId,id,Object.values(K.posts||{}).map(p=>p&&p.id)));return lore.lords.filter(l=>l.clan===me.clan&&!out.has(l.id)).sort((a,b)=>rank(a)-rank(b))[0]||null}
// hands over his seat, his army on the map and his part in your story. Returns who took over, or null if he held nothing
function handOver(S,K,lore,id){const q=kin(lore,K,id);let held=false;
  for(const k of((S.kingdoms||{}).kingdoms||[])){const i=(k.lords||[]).findIndex(l=>l.id===id);if(i<0)continue;held=true;const was=k.lords[i];
    if(!q||k.lords.some(l=>l.id===q.id)){if(k.lords.length>1){k.lords.splice(i,1);if(was.ruler)k.lords[0].ruler=true}continue}
    k.lords[i]=Object.assign({},was,{id:q.id,name:q.name,role:q.role,personality:Object.assign({},q.personality)})}
  for(const a of S.armies||[])if(a.lord===id&&a.owner!=='you'){held=true;if(q){a.lord=q.id;a.lordName=q.name}else{delete a.lord;delete a.lordName}}
  const st=K.story;if(st&&q)for(const k of['rival','friend'])if(st[k]===id){if(st[k==='rival'?'friend':'rival']===q.id)continue;st[k]=q.id;held=true}
  if(q)(K.seats=K.seats||{})[id]=q.id;
  return held&&q?q:null}
function install(cmds,ctx){cmds.register('callChampion',{check(k,c){if(!C.tavernTier(k))return'Build a Tavern first';if(!ctx.free().some(x=>x.id===c.champion))return'This champion cannot come now';return k.res.gold<COST?'Not enough gold ('+COST+' needed)':null},
  apply(k,c){const x=ctx.free().find(x=>x.id===c.champion),cm=make(x);k.res.gold-=COST;(k.commanders=k.commanders||[]).push(cm);ctx.joined(cm,x);return cm}})}
const API={COST,SKILLS,entry,free,make,kin,handOver,install};
if(typeof module!=='undefined'&&module.exports){module.exports=API;return}
root.Comrades=API;const G=root.slice;if(!G||!G.kcmds)return;
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},mine=()=>free(G.K,root.Champions,root.Purse?root.Purse.load():{},read('ascension-waves-sum',{}));
API.mine=mine;API.of=n=>(root.Champions||[]).find(c=>c.look.name===n);
install(G.kcmds,{free:mine,joined(cm,c){const L=root.RivalLore||root.Lore,q=L&&handOver(G.S,G.K,L,c.lore);if(q)G.note({kind:'letter',icon:'\u2694',title:c.short+' rides with you',text:q.name+' takes the seat of the family while '+c.look.name+' is at your side.'});if(q&&root.Letters&&root.Letters.champion)root.Letters.champion(c,q)}});
})(typeof window==='undefined'?globalThis:window);
