'use strict';
(function(){
// Group battle. Groups of soldiers fight groups of raiders inside the city, one step per
// second. This file is only the rules: it never touches the page or the saved game, so it can
// be tested alone and always plays the same way from the same start. The game passes in what
// it knows about the city (which tiles can be walked, how to find a route, which bonuses apply).
//
// A group is { id, side:'ally'|'foe', name, units:{class:count}, pool:{class:hp left}, at:tile,
// path:[tiles], prog:number, order:{kind,...}, routed:bool, start:number }.
// `units` is derived from `pool` after every step, so counts never drift from health.

// How much of a unit's attack lands each step. Lower is slower; 0.1 makes an even 30 against
// 30 fight last about a minute instead of a few seconds.
const battleRate=0.1;
// Tiles moved per step. A group moves at the pace of its slowest class.
const battleSpeed={Guard:.25,Archer:.25,Cavalry:.5,Mage:.25,Raider:.25,Ram:.12};
// Soldiers standing on a wall or tower: melee cannot reach them, archers shoot a tile further,
// and the stone is cover.
const wallArmor=25;
// Counters: infantry check cavalry, cavalry ride down archers and mages, archers shoot infantry.
const counterBonus=.3;
const counters={Guard:{Cavalry:1},Raider:{Cavalry:1},Cavalry:{Archer:1,Mage:1},Archer:{Guard:1,Raider:1}};
const counterOf=(attacker,target)=>1+(counters[attacker]?.[target]?counterBonus:0);
// Cavalry strikes spill over onto neighbouring groups.
const splashShare=.25,splashRange=2;
// A group that falls below this share of its starting size breaks and runs.
const routShare=.25;
// Morale: every group starts steady (100). Losses, being flanked and seeing friends break wear it
// down; it recovers slowly out of the fight. Shaken groups hit softer, and at 0 they break.
const shakenBelow=40,shakenDamage=.75;
const moraleOf=g=>g.morale??100;
// Formations: Loose is the default. Shield wall is tough but slow to hurt; Wedge bites on the charge but is exposed.
const formations={loose:{armor:0,damage:1,charge:1},shield:{armor:20,damage:.85,charge:1},wedge:{armor:-10,damage:1,charge:1.35}};
const formOf=g=>formations[g.form]||formations.loose;
const meleeFirst=['Guard','Cavalry','Raider','Archer','Mage'];

function countOf(pool,stats,k){return Math.max(0,Math.ceil((pool[k]||0)/stats[k].hp-1e-9))}
function groupCount(g){return Object.values(g.units).reduce((n,v)=>n+v,0)}
function syncUnits(g,stats){for(const k of Object.keys(g.pool))g.units[k]=countOf(g.pool,stats,k)}

function newGroup(def,side,stats){
  const units={},pool={};
  for(const k of Object.keys(def.units||{})){
    const n=Math.max(0,Math.floor(def.units[k]||0));
    if(!stats[k]||!n)continue;
    units[k]=n;pool[k]=n*stats[k].hp;
  }
  const g={id:def.id,side,name:def.name||String(def.id),units,pool,at:def.at,path:[],prog:0,
    order:def.order||(side==='foe'?{kind:'advance'}:{kind:'hold'}),routed:false,start:0,run:0};
  if(def.role)g.role=def.role;
  if(def.ai)g.ai=true;
  if(def.pending){g.pending=true;if(def.auto)g.auto=true;if(def.releaseAt!=null)g.releaseAt=def.releaseAt}
  g.start=groupCount(g);
  return g;
}

// allies/foes: [{id,name,units:{Guard:30},at:tile}]. Ids must be unique across both sides.
function createBattle({allies,foes,stats,width,hall}){
  const ids=new Set(),groups=[];
  for(const [side,list] of [['ally',allies],['foe',foes]])for(const def of list){
    if(ids.has(def.id))throw new Error('duplicate group id '+def.id);
    ids.add(def.id);
    const g=newGroup(def,side,stats);
    if(g.start>0)groups.push(g);
  }
  return {v:1,step:0,width,hall,groups,result:null};
}

const col=(b,i)=>i%b.width,row=(b,i)=>Math.floor(i/b.width);
const distance=(b,a,c)=>Math.abs(col(b,a)-col(b,c))+Math.abs(row(b,a)-row(b,c));
let cur=null; // the rules context of the step in progress
const alive=g=>!g.routed&&!g.pending&&groupCount(g)>0;
const onWall=g=>g.side==='ally'&&!!cur?.rampart?.(g.at);
function reach(g,stats){let r=0;for(const k of Object.keys(g.units))if(g.units[k]>0)r=Math.max(r,stats[k]?.range||0);return r>1&&onWall(g)?r+1:r}
function pace(g){let v=Infinity;for(const k of Object.keys(g.units))if(g.units[k]>0)v=Math.min(v,battleSpeed[k]??.25);return v===Infinity?0:v}

function nearestEnemy(b,g){
  let best=null,d=Infinity;
  const melee=reach(g,cur?.stats||{})<2;
  for(const o of b.groups)if(o.side!==g.side&&alive(o)&&!(melee&&onWall(o))){
    const x=distance(b,g.at,o.at);
    if(x<d||x===d&&best&&o.id<best.id){best=o;d=x}
  }
  return best&&{group:best,distance:d};
}

// Reserves wait off the field. They arrive on a timer, when the line is hurting, or when told to.
function releaseGroup(b,id){
  const g=b.groups.find(x=>x.id===id&&x.pending);if(!g)return false;
  g.pending=false;g.path=[];g.prog=0;return true;
}
function releaseReserves(b,events){
  for(const g of b.groups){
    if(!g.pending)continue;
    const mates=b.groups.filter(x=>x.side===g.side&&!x.pending&&x.id!==g.id);
    const hurt=mates.some(x=>x.routed||groupCount(x)<x.start*.6);
    const lineDown=g.side==='foe'&&!mates.some(x=>x.role==='line'&&alive(x));
    if((g.releaseAt!=null&&b.step>=g.releaseAt)||(g.auto&&(hurt||lineDown))){
      releaseGroup(b,g.id);events.push({t:'arrive',group:g.id});
    }
  }
}
// The group a foe is trying to hurt. Riders hunt the ranged groups; everyone else takes the nearest.
function targetOf(b,g,stats){
  const near=nearestEnemy(b,g);
  if(g.role!=='flank'||!near)return near;
  let best=null,d=Infinity;
  for(const o of b.groups)if(o.side!==g.side&&alive(o)&&((o.units.Archer||0)+(o.units.Mage||0))>0){
    const x=distance(b,g.at,o.at);if(x<d||x===d&&best&&o.id<best.id){best=o;d=x}
  }
  return best?{group:best,distance:d}:near;
}
function setFormation(b,id,form){
  const g=b.groups.find(x=>x.id===id);
  if(!g||g.side!=='ally'||!alive(g)||!formations[form])return false;
  g.form=form;return true;
}
function setOrder(b,id,order){
  const g=b.groups.find(x=>x.id===id);
  if(!g||g.side!=='ally'||!alive(g))return false;
  const kinds=['hold','move','attack'];
  if(!kinds.includes(order?.kind))return false;
  if(order.kind==='move'&&!(Number.isInteger(order.to)&&order.to>=0))return false;
  if(order.kind==='attack'&&!b.groups.some(o=>o.id===order.target&&o.side==='foe'))return false;
  g.order={...order};g.path=[];g.prog=0;
  return true;
}

// Move one group along its path toward `goal`. `friendly` lets allies use gates.
function advance(b,g,goal,ctx,events){
  if(g.at===goal)return;
  if(!g.path.length||g.pathGoal!==goal||b.step%5===0){
    g.path=(ctx.route(g.at,goal,g.side==='ally')||[]).slice();
    if(g.path[0]===g.at)g.path.shift();
    g.pathGoal=goal;
  }
  g.prog+=pace(g);
  while(g.prog>=1&&g.path.length){
    const next=g.path[0];
    if(!ctx.passable(next,g.side)){
      // A foe stopped by a wall or gate attacks it with its whole group instead of walking.
      if(g.side==='foe'&&ctx.breach){
        let dmg=0;for(const k of Object.keys(g.units))dmg+=g.units[k]*(ctx.stats[k].siege??ctx.stats[k].damage)*battleRate;
        const wrecked=ctx.breach(next,dmg);
        events.push({t:'breach',group:g.id,tile:next,destroyed:!!wrecked});
        if(!wrecked)return;
      }else{g.prog=0;g.path=[];return}
    }
    g.path.shift();g.at=next;g.prog-=1;
  }
  if(!g.path.length)g.prog=Math.min(g.prog,.99);
}

function stepBattle(b,ctx){
  const stats=ctx.stats,events=[];
  if(b.result)return events;
  cur=ctx;
  b.step++;
  releaseReserves(b,events);
  const order=[...b.groups].sort((x,y)=>x.id-y.id);
  // 1. Choose targets and move.
  for(const g of order){
    if(!alive(g))continue;
    const near=targetOf(b,g,stats);
    if(g.routed)continue;
    const r=reach(g,stats),was=g.at;
    const inReach=near&&near.distance<=r;
    if(g.side==='foe'||g.ai){
      const lines=b.groups.filter(x=>x.side===g.side&&x.role==='line'&&alive(x));
      if(g.role==='reserve'){
        // The reserve waits, then joins once the fight has gone on a while or a line is hurting.
        const hurt=lines.some(x=>groupCount(x)<x.start*.6);
        if(!(b.step>=30||hurt||!lines.length))continue;
      }
      if(g.role==='siege'){
        // Rams do not hunt soldiers: they go for the hall and smash whatever bars the way.
        if(g.at!==b.hall)advance(b,g,b.hall,ctx,events);
      }else if(g.role==='ranged'&&lines.length){
        // Archers and mages trail the line and shoot from behind it.
        if(!inReach){
          const lead=lines.sort((x,y)=>distance(b,g.at,x.at)-distance(b,g.at,y.at))[0];
          if(distance(b,g.at,lead.at)>2)advance(b,g,lead.at,ctx,events);
        }
      }else if(near&&!inReach)advance(b,g,near.group.at,ctx,events);
      else if(!near)advance(b,g,b.hall,ctx,events);
    }else{
      const o=g.order;
      if(o.kind==='move')advance(b,g,o.to,ctx,events);
      else if(o.kind==='attack'){
        const t=b.groups.find(x=>x.id===o.target);
        if(t&&alive(t)&&distance(b,g.at,t.at)>r)advance(b,g,t.at,ctx,events);
      }
    }
    if(g.at!==was)g.run=(g.run||0)+1;
  }
  // 2. Everyone strikes at once, so the order of groups cannot decide a fight.
  const hits=[],attackers=new Map();
  for(const g of order){
    if(!alive(g))continue;
    const near=targetOf(b,g,stats);
    if(!near)continue;
    const mods=ctx.mods?.[g.side]||{};
    let struck=false;
    for(const k of Object.keys(g.units)){
      if(!g.units[k]||near.distance>stats[k].range+(stats[k].range>1&&onWall(g)?1:0))continue;
      // A cavalry charge: riders who have galloped into contact hit hard once.
      const charge=k==='Cavalry'&&(g.run||0)>=2?1.6:1;
      const raw=g.units[k]*stats[k].damage*battleRate*(1+(mods.damage||0))*(1+(mods.classDamage?.[k]||0))*charge*formOf(g).damage*(g.run>=2?formOf(g).charge:1)*(moraleOf(g)<shakenBelow?shakenDamage:1);
      hits.push({from:g.id,to:near.group.id,raw,kind:k});
      if(k==='Cavalry')for(const o of b.groups)if(o.side!==g.side&&o.id!==near.group.id&&alive(o)&&distance(b,near.group.at,o.at)<=splashRange)hits.push({from:g.id,to:o.id,raw:raw*splashShare,kind:k,splash:true});
      if(charge>1)events.push({t:'charge',group:g.id});
      struck=true;
    }
    if(struck){
      if(!attackers.has(near.group.id))attackers.set(near.group.id,new Set());
      attackers.get(near.group.id).add(g.id);
      if((g.run||0)>=2&&g.units.Cavalry)g.run=0;
    }
  }
  // Towers shoot the nearest raiders in range.
  (b.towers||[]).forEach((tw,i)=>{
    let best=null,d=Infinity;
    for(const o of b.groups)if(o.side==='foe'&&alive(o)){const x=distance(b,tw.at,o.at);if(x<=tw.range&&(x<d||x===d&&best&&o.id<best.id)){best=o;d=x}}
    if(!best)return;
    hits.push({from:-(i+1),to:best.id,raw:tw.damage*battleRate*(1+(ctx.mods?.ally?.damage||0)),kind:'Tower'});
    if(!attackers.has(best.id))attackers.set(best.id,new Set());
    attackers.get(best.id).add(-(i+1));
    events.push({t:'shot',from:tw.at,to:best.id});
  });
  // Attacked from two or more groups at once, a group is flanked and takes a fifth more.
  for(const h of hits)if(!h.splash&&attackers.get(h.to)?.size>=2)h.raw*=1.2;
  const taken=new Map();
  for(const h of hits){
    const t=b.groups.find(x=>x.id===h.to),tmods=ctx.mods?.[t.side]||{},cover=onWall(t)?wallArmor:0;
    const total=Object.values(t.pool).reduce((n,v)=>n+v,0);
    if(total<=0)continue;
    let dealt=0;
    for(const k of Object.keys(t.pool)){
      const share=t.pool[k]/total,armor=Math.max(0,Math.min(80,stats[k].armor+(tmods.armor||0)+cover+formOf(t).armor));
      const dmg=h.raw*share*(1-armor/100)*counterOf(h.kind,k);
      taken.set(t.id+':'+k,(taken.get(t.id+':'+k)||0)+dmg);dealt+=dmg;
    }
    events.push({t:'hit',from:h.from,to:h.to,kind:h.kind,dmg:dealt});
  }
  for(const [key,dmg] of taken){
    const [id,k]=key.split(':'),t=b.groups.find(x=>x.id===Number(id)||String(x.id)===id);
    t.pool[k]=Math.max(0,t.pool[k]-dmg);
  }
  // 3. Count the fallen, break the beaten, and see whether the fight is over.
  for(const g of order){
    const before=groupCount(g);
    syncUnits(g,stats);
    const lost=before-groupCount(g);
    if(lost>0)events.push({t:'fall',group:g.id,n:lost});
    if(g.routed||g.pending||groupCount(g)<=0)continue;
    let m=moraleOf(g);
    if(lost>0)m-=Math.min(40,lost/g.start*100*1.2);
    else if(!attackers.has(g.id))m+=1;
    if(attackers.get(g.id)?.size>=2)m-=2;
    g.morale=Math.max(0,Math.min(100,m));
  }
  for(const g of order){
    if(g.routed||g.pending||groupCount(g)<=0)continue;
    if(groupCount(g)<g.start*routShare||moraleOf(g)<=0){
      g.routed=true;g.morale=0;events.push({t:'rout',group:g.id});
      // Friends nearby see it and lose heart.
      for(const o of b.groups)if(o.side===g.side&&o!==g&&alive(o)&&distance(b,o.at,g.at)<=4)o.morale=Math.max(0,moraleOf(o)-10);
    }
  }
  const standing=side=>b.groups.some(g=>g.side===side&&(alive(g)||g.pending&&groupCount(g)>0));
  if(!standing('foe'))b.result='victory';
  else if(!standing('ally')){
    const hallTaken=b.groups.some(g=>g.side==='foe'&&alive(g)&&distance(b,g.at,b.hall)<=1);
    b.result=hallTaken?'breach':'defeat';
  }
  if(b.result)events.push({t:'end',result:b.result});
  return events;
}

// What the fight cost: soldiers left in each ally group, for the game to write back.
function survivors(b){
  const out={};
  for(const g of b.groups)if(g.side==='ally')out[g.id]={...g.units};
  return out;
}

function validateBattle(b,check,stats){
  const ok=x=>check(!!x);
  ok(b&&b.v===1&&Number.isSafeInteger(b.step)&&b.step>=0&&Number.isInteger(b.width)&&b.width>0&&Array.isArray(b.groups));
  ok(b.towers===undefined||Array.isArray(b.towers)&&b.towers.every(t=>t&&Number.isInteger(t.at)&&t.at>=0&&Number.isFinite(t.range)&&Number.isFinite(t.damage)));
  ok(b.result===null||['victory','defeat','breach'].includes(b.result));
  const ids=new Set();
  for(const g of b.groups){
    ok(g&&Number.isSafeInteger(g.id)&&!ids.has(g.id)&&['ally','foe'].includes(g.side));ids.add(g.id);
    ok(Number.isInteger(g.at)&&g.at>=0&&Array.isArray(g.path)&&g.path.every(Number.isInteger));
    ok(g.units&&g.pool&&Object.keys(g.units).every(k=>stats[k]&&Number.isSafeInteger(g.units[k])&&g.units[k]>=0&&Number.isFinite(g.pool[k])&&g.pool[k]>=0&&g.units[k]===countOf(g.pool,stats,k)));
    ok(g.pending===undefined||typeof g.pending==='boolean');
    ok(g.morale===undefined||Number.isFinite(g.morale)&&g.morale>=0&&g.morale<=100);
    ok(g.form===undefined||Object.hasOwn(formations,g.form));
    ok(Number.isSafeInteger(g.start)&&g.start>0&&typeof g.routed==='boolean'&&g.order&&typeof g.order.kind==='string');
  }
}

const api={formations,shakenBelow,moraleOf,setFormation,counters,counterBonus,counterOf,releaseGroup,wallArmor,targetOf,battleRate,battleSpeed,routShare,createBattle,stepBattle,setOrder,survivors,groupCount,validateBattle,distance,alive};
if(typeof module!=='undefined')module.exports=api;
if(typeof globalThis!=='undefined')globalThis.GroupBattle=api;
})();
