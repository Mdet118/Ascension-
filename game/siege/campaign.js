// Adapter for manually entered campaign battles. Unattended fights keep the synchronous resolver.
(function(root){
'use strict';
function encounter(game,b){
 const place=b.defend||b.foe.place,defending=!!b.defend;
 const x=Math.round(place?.x??(b.me.x+b.foe.x)/2),y=Math.round(place?.y??(b.me.y+b.foe.y)/2);
 const city=place&&b.siege?game.cityOf(place):null;
 const sign=defending?-1:1,dx=(b.me.x-b.foe.x)*sign,dz=(b.me.y-b.foe.y)*sign;
 const side=Math.abs(dx)>Math.abs(dz)?(dx>0?1:3):(dz>0?0:2);
 const enemy=b.foe.lordName||place?.name||b.foe.name||'Rival';
 const names=defending?[enemy,'You']:['You',enemy];
 return {defending,city,side,names,x,y,biome:b.biome,id:place?.id,kind:place?.kind,
  groups:b.squads.map((q,index)=>({index,team:Number((q.side==='you')===defending),type:q.type,
   count:Math.round(q.count),damage:q.mult||1,armor:q.armor||1,range:q.rangeMul||1,siege:q.siegeMul||1}))};
}
// Bound render cost by grouping large formations. The sum of the stacks equals the real roster.
function populate(s,c,S){
 const original=s.units;s.units=[];s.pending=[];s.capacity={};s.score=[0,0];s.campaign=true;
 for(const g of c.groups){
  if(!g.count)continue;
  const slots=original.filter(u=>u.team===g.team&&(u.bow?'archers':S.kind(u.squad)===2?'cavalry':'infantry')===g.type);
  if(!slots.length)throw Error('Unknown troop type');
  const n=Math.min(slots.length,g.count);
  for(let i=0;i<n;i++){
   const u=slots[Math.floor((i+.5)*slots.length/n)];
   const weight=Math.floor((i+1)*g.count/n)-Math.floor(i*g.count/n);
   const hp=u.hp*weight*g.armor;
   s.units.push({...u,id:s.units.length,group:g.index,weight,baseHp:hp/weight,hp,damage:g.damage,rangeMul:g.range,siegeMul:g.siege});
   s.capacity[u.squad]=(s.capacity[u.squad]||0)+hp;s.score[u.team]+=weight;
  }
 }
 s.initial=s.score.slice();
 // Engines are encounter equipment. No scripted trial reinforcements or extra troops.
 return s;
}
function result(s,c){
 const counts=c.groups.map(()=>0);
 for(const u of s.units)if(u.hp>0)counts[u.group]+=u.weight;
 const attackerWon=s.surrendered?c.defending:s.field?s.score[1]===0:s.winner==='Keep captured';
 return {counts,won:attackerWon!==c.defending,gate:s.village?s.gates[0]*100/55:s.gates[1],side:s.side};
}
function apply(b,r){
 if(b.over||typeof r?.won!=='boolean'||!Array.isArray(r.counts)||r.counts.length!==b.squads.length||
  !b.squads.every((q,i)=>Number.isInteger(r.counts[i])&&r.counts[i]>=0&&r.counts[i]<=Math.round(q.start)))return false;
 b.squads.forEach((q,i)=>{q.count=r.counts[i];q.dead=!q.count;});
 if(b.siege&&Number.isFinite(r.gate)){
  const gates=b.blocks.filter(g=>g.t==='gate'&&g.max>0).sort((a,b)=>a.ti-b.ti);
  const gate=r.side===0?gates[gates.length-1]:r.side===2?gates[0]:null;
  if(gate)gate.hp=Math.min(gate.hp,gate.max*Math.max(0,r.gate)/100);
 }
 b.over={winner:r.won?'you':'foe'};return true;
}
function install(game){
 const engine=game.Squads,step=engine.step,legacy=new WeakSet();
 let active=null;
 engine.step=function(b,dt){
  if(!b.view||b!==game.battle||legacy.has(b)||b.over)return step(b,dt);
  if(active)return;
  const frame=document.createElement('iframe');
  frame.title='Ascension battle';frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#121b21';
  function detach(){clearTimeout(timeout);frame.remove();active=null;}
  function fallback(){if(active!==frame)return;legacy.add(b);detach();}
  const timeout=setTimeout(fallback,20000);
  active=frame;
  try{
   frame.encounter=encounter(game,b);
   frame.ready=()=>clearTimeout(timeout);
   frame.failed=fallback;
   frame.complete=r=>{
    if(active!==frame||game.battle!==b)return;
    if(!apply(b,r)){fallback();return;}
    detach();
    // The campaign owns XP, gate wear, ownership, retreats and casualties.
    game.finishBattle();game.saveGame('battle');
   };
   frame.src='siege/index.html?campaign=12';frame.onerror=fallback;document.body.append(frame);
  }catch{fallback();}
 };
}
const api={encounter,populate,result,apply,install};
if(typeof module!=='undefined')module.exports=api;
else{root.CampaignBattle=api;if(root.slice&&root===root.top)install(root.slice);}
})(globalThis);
