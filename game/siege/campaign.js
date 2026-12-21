// Adapter for manually entered campaign battles. Unattended fights keep the synchronous resolver.
(function(root){
'use strict';
// GUESS: at most two support armies per side within 90 battle seconds.
function routes(game,b,site){
 if(!game.S?.armies||!game.T)return [];
 const occupied=new Set(b.defend?game.defendersAt(b.defend):[]);
 const enemy=b.foe.kid||b.foe.place?.kingdom, list=[];
 for(const a of game.S.armies){
  if(a===b.me||a===b.foe||a.id==null||a.id===b.me.id||a.id===b.foe.id||occupied.has(a)||a.held||a.rush||!(a.count>0))continue;
  const own=a.owner==='you',k=a.kid&&game.kingOf(a.kid);
  const rival=enemy&&enemy===a.kid;
  if(!own&&(a.role!=='kingdom'||!k||k.fallen||(!rival&&game.Kingdoms.statusOf(k)!=='Ally')))continue;
  const dest=a.path&&!a.prog?.done&&a.path.at(-1);
  const inbound=a.attack===b.foe.id&&a.attack!=null||dest&&Math.hypot(dest.x-site.x,dest.y-site.y)<3;
  if(own&&!inbound&&(dest||a.attack))continue;
  if(Math.hypot(a.x-site.x,a.y-site.y)>160)continue;
  const path=game.T.findPath(game.w,a,site,game.ROAD,{snapTo:true});
  if(!path?.length||Math.hypot(path.at(-1).x-site.x,path.at(-1).y-site.y)>2)continue;
  if(path.length>1)path[0]={x:a.x,y:a.y};
  const cmd=own&&game.commanderOf?.(a);
  const speed=game.BASE*(own?1:a.speed||.8)*(a.slow>0?.55:1)*(cmd?game.Commanders.mods(cmd).speed:1);
  const eta=Math.max(1,Math.ceil(game.T.travelTime(game.w,path,speed,game.ROAD).seconds));
  if(!(eta<=90))continue;
  const troops={infantry:0,archers:0,cavalry:0};
  let left=a.count;
  for(const t in troops){troops[t]=Math.min(left,Math.max(0,Math.floor(a.troops?.[t]||0)));left-=troops[t];}
  troops.infantry+=left;
  list.push({id:a.id,name:a.lordName||(own?game.armyName?.(a):k.name)||String(a.id),team:Number(rival?!b.defend:!!b.defend),
   manual:own&&!inbound,eta,path,speed,troops,count:a.count});
 }
 list.sort((a,b)=>Number(a.manual)-Number(b.manual)||a.eta-b.eta);
 const used=[0,0];
 return list.filter(r=>used[r.team]++<2);
}
function send(s,r){
 if(s.winner||!s.available.includes(r))return false;
 s.available.splice(s.available.indexOf(r),1);
 const march={...r,at:s.time+r.eta,sent:s.time,index:s.marches.length};
 s.marches.push(march);s.pending.push(march);s.pending.sort((a,b)=>a.at-b.at);
 return true;
}
function settle(game,r){
 for(const m of r.marches){
  const a=game.S.armies.find(a=>a.id===m.id);
  if(!a||m.elapsed<=0)continue;
  const p=game.T.advance(game.w,m.path,{seg:0,f:0},m.elapsed,m.speed,game.ROAD);
  const pos=m.joined?m.path.at(-1):p;
  Object.assign(a,{x:pos.x,y:pos.y,path:m.joined?null:m.path,prog:m.joined?null:p,attack:null});
  if(a.role==='kingdom'){a.target='home';a.wait=0;}
  if(!m.joined)continue;
  a.count=Object.values(m.left).reduce((n,v)=>n+v,0);
  if(a.troops||a.owner==='you')a.troops=m.left;
  if(!a.count){game.S.armies=game.S.armies.filter(u=>u!==a);continue;}
  if(m.lost&&m.path.length>1){a.path=m.path.slice().reverse();a.prog={seg:0,f:0};a.rush=true;}
 }
}
function encounter(game,b){
 const place=b.defend||b.foe.place,defending=!!b.defend;
 const x=Math.round(place?.x??(b.me.x+b.foe.x)/2),y=Math.round(place?.y??(b.me.y+b.foe.y)/2);
 const city=place&&b.siege?game.cityOf(place):null;
 const sign=defending?-1:1,dx=(b.me.x-b.foe.x)*sign,dz=(b.me.y-b.foe.y)*sign;
 const side=Math.abs(dx)>Math.abs(dz)?(dx>0?1:3):(dz>0?0:2);
 const enemy=b.foe.lordName||place?.name||b.foe.name||'Rival';
 const names=defending?[enemy,'You']:['You',enemy];
 return {support:routes(game,b,{x,y}),defending,city,side,names,x,y,biome:b.biome,id:place?.id,kind:place?.kind,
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
 s.available=[...(c.support||[])];s.marches=[];
 for(const r of c.support||[])if(!r.manual)send(s,r);
 // Engines are encounter equipment. No scripted trial reinforcements or extra troops.
 return s;
}
function result(s,c){
 const counts=c.groups.map(()=>0);
 for(const u of s.units)if(u.hp>0&&u.group!=null)counts[u.group]+=u.weight;
 const attackerWon=s.surrendered?c.defending:s.field?s.score[1]===0:s.winner==='Keep captured';
 const marches=s.marches.map(m=>{
  const left={infantry:0,archers:0,cavalry:0};
  for(const u of s.units)if(u.march===m.index&&u.hp>0)left[u.type]+=u.weight;
  return {...m,left,elapsed:s.time-m.sent,joined:!!m.joined,lost:!!m.team===attackerWon};
 });
 return {counts,marches,won:attackerWon!==c.defending,gate:s.village?s.gates[0]*100/55:s.gates[1],side:s.side};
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
    game.finishBattle();
    // The base resolver floors victorious armies at one. A surviving support army
    // can win even when the original contingent was completely destroyed.
    const winner=r.won?b.me:b.foe;
    if(r.marches.some(m=>m.joined&&!m.lost)&&!b.squads.some(q=>q.side===b.over.winner&&q.count))
     game.S.armies=game.S.armies.filter(a=>a!==winner);
    settle(game,r);game.saveGame('battle');
   };
   frame.src='siege/index.html?campaign=13';frame.onerror=fallback;document.body.append(frame);
  }catch{fallback();}
 };
}
const api={routes,send,settle,encounter,populate,result,apply,install};
if(typeof module!=='undefined')module.exports=api;
else{root.CampaignBattle=api;if(root.slice&&root===root.top)install(root.slice);}
})(globalThis);
