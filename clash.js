'use strict';
(function(){
// Army against army, worked out in one go. The campaign map uses this when two armies meet
// (a rival attacking a city, you assaulting a rival, rivals fighting each other): both sides are
// real mixed armies, they fight with the same rules as a city battle, and what comes back is who
// won and how many soldiers each side lost. It touches no game state.

const width=30;
const roleOf={Guard:'line',Raider:'line',Archer:'ranged',Mage:'ranged',Cavalry:'flank',Ram:'siege'};

// Turn soldiers you actually have into groups with jobs.
function groupsFromUnits(units,limit){
  const out=[];
  for(const k of Object.keys(units)){
    const n=units[k]||0;if(n<=0)continue;
    const parts=Math.max(1,Math.ceil(n/limit));
    for(let i=0;i<parts;i++){
      const got=Math.floor(n/parts)+(i<n%parts?1:0);
      if(got)out.push({role:roleOf[k]||'line',name:k+' '+(i+1),units:{[k]:got}});
    }
  }
  return out;
}
const sum=u=>Object.values(u||{}).reduce((a,b)=>a+b,0);

// spec: { units: soldiers who really exist, extra: more soldiers as a plain count, style, day, seed, faction }
function build(spec,stats){
  const total=sum(spec.units)+Math.max(0,spec.extra||0),limit=Math.max(30,Math.ceil(total/5));
  let groups=groupsFromUnits(spec.units||{},limit);
  if((spec.extra||0)>0){
    // `quality` says how strong one counted soldier is next to a plain raider; it keeps the campaign
    // numbers (one soldier, one point) fair when the other side is made of real, better trained units.
    const q=spec.quality||0;
    const plan=AiArmies.planArmy({count:q?Math.max(1,Math.round(spec.extra*q)):spec.extra,headcount:!q,style:spec.style||'Defensive',day:spec.day||0,seed:spec.seed||0,faction:spec.faction||'Levy',stats,maxGroups:6,groupMax:limit});
    groups=groups.concat(plan.groups);
    spec.commander=plan.commander;spec.mods=plan.mods;
  }
  // Never more than six groups a side: fold the smallest into a neighbour of the same role.
  while(groups.length>6){
    groups.sort((x,y)=>sum(x.units)-sum(y.units));
    const small=groups.shift(),mate=groups.find(g=>g.role===small.role)||groups[0];
    for(const k of Object.keys(small.units))mate.units[k]=(mate.units[k]||0)+small.units[k];
  }
  return groups;
}

function unitPower(k,stats){const t=stats[k];return t.hp*t.damage/(1-t.armor/100)*(1+.15*(t.range-1))}
function averageQuality(units,stats){
  const n=sum(units);if(!n)return 0;
  const p=Object.keys(units).reduce((t,k)=>t+units[k]*unitPower(k,stats),0)/n;
  return Math.max(1,p/unitPower('Raider',stats));
}
function resolveClash({attackers,defenders,stats,wallArmor=0,maxSteps=1500}){
  // One side real and the other just a count: the count is worth soldiers of the real side's quality.
  const aReal=sum(attackers.units)>0,dReal=sum(defenders.units)>0;
  if(aReal&&!dReal&&!defenders.quality)defenders={...defenders,quality:averageQuality(attackers.units,stats)};
  if(dReal&&!aReal&&!attackers.quality)attackers={...attackers,quality:averageQuality(defenders.units,stats)};
  const at=(x,y)=>y*width+x;
  const aGroups=build(attackers,stats),dGroups=build(defenders,stats);
  const place=(groups,x0,dir)=>groups.map((g,i)=>({...g,at:at(x0+(g.role==='line'?-dir*2:g.role==='flank'?0:dir*2)*1,i)}));
  const foes=place(aGroups,24,1).map((g,i)=>({...g,id:200+i}));
  const allies=place(dGroups,5,-1).map((g,i)=>({...g,id:100+i,ai:true,order:{kind:'hold'}}));
  const b=GroupBattle.createBattle({allies,foes,stats,width,hall:at(0,0)});
  const startA=b.groups.filter(g=>g.side==='foe').reduce((n,g)=>n+g.start,0),startD=b.groups.filter(g=>g.side==='ally').reduce((n,g)=>n+g.start,0);
  const ctx={stats,
    route:(from,to)=>{const out=[from];let x=from%width,y=Math.floor(from/width);const tx=to%width,ty=Math.floor(to/width);while(x!==tx||y!==ty){if(x!==tx)x+=Math.sign(tx-x);else y+=Math.sign(ty-y);out.push(at(x,y))}return out},
    passable:()=>true,
    mods:{foe:{damage:attackers.mods?.damage||0,armor:attackers.mods?.armor||0},ally:{damage:defenders.mods?.damage||0,armor:(defenders.mods?.armor||0)+wallArmor}}};
  while(!b.result&&b.step<maxSteps)GroupBattle.stepBattle(b,ctx);
  const left=side=>b.groups.filter(g=>g.side===side).reduce((n,g)=>n+GroupBattle.groupCount(g),0);
  const attackerWon=b.result==='defeat'||b.result==='breach';
  return {attackerWon,attackerStart:startA,defenderStart:startD,attackerLost:startA-left('foe'),defenderLost:startD-left('ally'),steps:b.step,
    attackerUnits:aGroups.reduce((m,g)=>{for(const k of Object.keys(g.units))m[k]=(m[k]||0)+g.units[k];return m},{}),
    defenderUnits:dGroups.reduce((m,g)=>{for(const k of Object.keys(g.units))m[k]=(m[k]||0)+g.units[k];return m},{})};
}

const api={resolveClash,groupsFromUnits};
if(typeof module!=='undefined')module.exports=api;
if(typeof globalThis!=='undefined')globalThis.Clash=api;
})();
