'use strict';
// -1 is neutral. Realm zero is the player. Rival keys match heraldry.
function conquestScore(land,count){
  const totals=Array(count+1).fill(0);
  let total=0;
  for(const owner of land){
    if(owner===-2)continue; // inaccessible
    total++;
    if(owner>=0)totals[owner]++;
  }
  const winner=total?totals.findIndex(n=>5*n>=4*total):-1;
  return {total,totals,winner};
}

// Armies meeting on the campaign map fight as real mixed armies (clash.js), not as two numbers.
const warDay=()=>Math.floor(s.tick/24);
function partyUnits(party){const u={};for(const a of party||[])for(const k of Object.keys(a.units||{}))if(a.units[k]>0)u[k]=(u[k]||0)+a.units[k];return u}
function rivalSpec(ai,count){return {extra:Math.max(1,count),style:rulerStyle(ai),day:warDay(),seed:ai.id,faction:ai.name}}
function armyClash(attackers,defenders,site){return Clash.resolveClash({attackers,defenders,stats:unitStats,wallArmor:Math.min(30,site)})}
function clashLine(c,aName){
  const fmt=u=>Object.keys(u).filter(k=>u[k]>0).map(k=>u[k]+' '+k).join(', ')||'no one';
  return aName+' ('+fmt(c.attackerUnits)+') vs ('+fmt(c.defenderUnits)+') · lost '+c.attackerLost+' and '+c.defenderLost;
}
const guardedDeposit=id=>!fortifiedSite(s,id)&&!!s.generation.deposits?.[id];
const siegeHours=18,fieldHours=12;
// Provisional tuning: six game hours, per city, not a global pause.
const siegeCooldownHours=6;
function siegeCooling(war,id,tick){return (war.siegeCooldowns?.[id]??0)>tick}
function closeCitySiege(war,id,tick){if(fortifiedSite(s,id))(war.siegeCooldowns??={})[id]=tick+siegeCooldownHours}
function pruneSiegeCooldowns(war,tick){for(const id of Object.keys(war.siegeCooldowns||{}))if(!siegeCooling(war,id,tick))delete war.siegeCooldowns[id]}
function battleHours(v,id){return fortifiedSite(v,id)?siegeHours:fieldHours}
// City siege support must arrive before resolution; field battles and raids retain inclusive deadlines.
function battleArrivalAllowed(id,arrival,deadline){return fortifiedSite(s,id)?arrival<deadline:arrival<=deadline}
// A column reaching a city at its deadline waits outside until resolution.
function siegeArrivalDeferred(war,id,arrival){return !!war&&!!fortifiedSite(s,id)&&activeBattles(war).some(b=>b.id===id&&(b.end??b.eta)<=arrival)}
function fortifiedSite(v,id){
  const n=v.generation.size;
  return id===(n+1)*n/2||v.generation.homes[id]!=null||
    v.frontier?.towns?.some(t=>t.id===id);
}

// Prefer a reachable seat over circling a frontier. Reuse paths to a target
// across ticks but keep ownership and field strength out of the cache.
const seatRoutes=new WeakMap();
function seatDistances(g,goal){
  let cache=seatRoutes.get(g);
  if(!cache){cache=new Map();seatRoutes.set(g,cache)}
  if(cache.has(goal))return cache.get(goal);
  const distance=new Int32Array(g.cells.length).fill(-1),queue=[goal];
  distance[goal]=0;
  for(const id of queue)for(const next of adjacentRegions(id)){
    if(distance[next]>=0||!worldPassable(next,g))continue;
    distance[next]=distance[id]+1;
    queue.push(next);
  }
  if(cache.size>=128)cache.delete(cache.keys().next().value);
  cache.set(goal,distance);
  return distance;
}

// Make short detours through friendly land, never teleport to a deposit.
function resourceStep(war,key,start){
  const ai=s.factions[key-1],style=rulerStyle(ai);
  const queue=[[start,0,null]],seen=new Set([start]);
  let best=null,score=-Infinity;
  for(const [at,depth,first] of queue)for(const id of adjacentRegions(at)){
    if(seen.has(id))continue;
    seen.add(id);
    if(war.land[id]===key){
      if(depth+1<(style==='Economic'||ai.lostHub!=null?3:2))queue.push([id,depth+1,first??id]);
      continue;
    }
    const vein=s.generation.deposits?.[id];
    if(!vein||war.land[id]===-2||fortifiedSite(s,id)||
       war.marches.some(m=>m.id===id)||s.frontier.band?.id===id)continue;
    const priority=(id===ai.lostHub?24:0)+
      (style==='Economic'&&vein.kind==='gold'?6:0)+(s.frontier.hubs?.includes(id)?12:0)-depth*4;
    if(priority>score){score=priority;best=first??id}
  }
  return best;
}

function rivalStep(war,key,start,totals){
  const g=s.generation,ai=s.factions[key-1];
  // A majority can sustain a push toward the remaining seats. Smaller realms consolidate.
  if(totals.filter(x=>x>0).length<=3&&totals[key]*2<=totals.reduce((n,t)=>n+t,0)){
    delete ai.objective;
    return frontierStep(war,key,start,totals);
  }
  const enemy=id=>war.land[id]>=0&&war.land[id]!==key&&fortifiedSite(s,id);
  if(!enemy(ai.objective)){
    delete ai.objective;
    let best=Infinity;
    const seats=[capitalIndex(),...Object.keys(g.homes).map(Number),...(s.frontier.towns||[]).map(t=>t.id)];
    for(const id of seats){
      if(!enemy(id))continue;
      const dist=seatDistances(g,id)[start];
      if(dist<0)continue;
      const owner=war.land[id];
      // Only nearby seats can be scouted from the current column.
      const target=s.factions[owner-1],style=rulerStyle(ai);
      const risk=dist>5?0:target?
        homeGuard(target,id)+(target.fieldAt===id?Math.floor(target.power/8):0):
        fieldArmies().filter(a=>forcePosition(a)===id).reduce((n,a)=>n+forceSize(a),0);
      const cost=dist+Math.min(8,totals[owner]/50)+
        Math.min(8,risk)*(style==='Aggressive'?.25:style==='Defensive'?1.5:.75);
      if(cost<best){best=cost;ai.objective=id}
    }
  }
  if(ai.objective==null)return frontierStep(war,key,start,totals);
  const d=seatDistances(g,ai.objective);
  const choices=adjacentRegions(start).filter(i=>d[i]>=0&&d[i]<d[start]);
  if(!choices.length){
    delete ai.objective;
    return frontierStep(war,key,start,totals);
  }
  const risk=i=>war.land[i]===key?0:war.land[i]<0?1:2+totals[war.land[i]]/g.cells.length;
  return choices.sort((a,b)=>risk(a)-risk(b))[0];
}

function frontierStep(war,key,start,totals){
  const queue=[start],first=new Map([[start,null]]);
  let best=null,rank=Infinity;
  for(const at of queue){
    const hop=first.get(at);
    // Rotate equal-cost choices across realms to avoid a northward bias.
    const exits=adjacentRegions(at);
    const rotation=(key+Math.floor(s.tick/144))%exits.length;
    for(let j=0;j<exits.length;j++){
      const id=exits[(rotation+j)%exits.length];
      const owner=war.land[id];
      if(owner===-2)continue;
      if(owner===key){
        if(!first.has(id)){first.set(id,hop??id);queue.push(id)}
        continue;
      }
      const cost=fortifiedSite(s,id)?-1:owner<0?0:1+totals[owner];
      if(cost<rank){rank=cost;best=hop??id}
    }
    if(rank<=0||best!=null&&queue.length>40)break;
  }
  return best;
}

// Compare all friendly routes before committing an army to relief.
function reliefStep(war,key,from,battles){
  const targets=battles.filter(b=>b.def===key).map(b=>({
    id:b.id,deadline:b.end??b.eta,seat:fortifiedSite(s,b.id)
  }));
  if(!targets.length)return null;
  targets.sort((a,b)=>Number(b.seat)-Number(a.seat)||a.deadline-b.deadline);
  const queue=[from],routes=new Map([[from,{first:from,eta:s.tick}]]);
  const last=Math.max(...targets.map(t=>t.deadline));
  for(const pos of queue){
    const {first,eta}=routes.get(pos);
    if(pos===targets[0].id&&battleArrivalAllowed(pos,eta,targets[0].deadline))return first;
    if(eta+6>last)continue;
    for(const next of adjacentRegions(pos)){
      if(war.land[next]!==key||routes.has(next))continue;
      routes.set(next,{first:pos===from?next:first,eta:eta+6});
      queue.push(next);
    }
  }
  for(const t of targets){
    const path=routes.get(t.id);
    if(path&&battleArrivalAllowed(t.id,path.eta,t.deadline))return path.first;
  }
  return null;
}

function canBackBattle(ai,key,b){
  if(b.key===key||b.def===key)return false;
  if(!b.key||!b.def)return ai.relation>=60||ai.relation<0||ai.alignment==='Evil';
  return (ai.alignment===s.factions[b.key-1].alignment)!==(ai.alignment===s.factions[b.def-1].alignment);
}

function homeGuard(a,id){
  return s.generation.homes[id]===a.id?(a.city?.guards??2):0;
}

function growRivalCity(a){
  const city=a.city??=newRivalCity(),style=rulerStyle(a);
  const besieged=activeBattles(s.conquest).some(b=>b.def===a.id+1&&s.generation.homes[b.id]===a.id);
  city.food=Math.min(96,Math.max(0,city.food+city.farms*16-city.pop));
  if(!besieged&&city.food>=8&&city.pop<city.farms*16){
    city.food-=4;city.pop++;
  }
  a.wealth+=Math.floor((city.pop-12)/4);
  // Pay the city watch separately so they remain behind on campaign.
  if(a.wealth<24||a.power<16)return;
  if(city.guards<(style==='Defensive'?5:3)&&(besieged||style==='Defensive'||city.pop>=16)){
    city.guards++;a.wealth-=6;
  }else if(!besieged&&city.farms<4&&city.pop>=city.farms*16-(style==='Economic'?4:1)){
    city.farms++;a.wealth-=10;
  }
}

// A paid second column. The watch stays at the seat while this army travels.
function musterReserve(a){
  if(!s.conquest||!a.land||!a.city||a.city.pop<20||a.wealth<28||a.power<24)return;
  const at=Number(Object.keys(s.generation.homes).find(id=>s.generation.homes[id]===a.id));
  if(s.conquest.land[at]!==a.id+1||activeBattles(s.conquest).some(b=>b.id===at))return;
  for(const slot of ['reserve','third']){
    const r=a[slot];
    if(!r){
      if(slot==='third'&&(a.city.pop<32||a.wealth<40))return;
      const troops=slot==='third'?8:6;
      a[slot]={at,troops};a.wealth-=3*troops;return;
    }
    if(r.troops<10&&r.to==null&&r.at===at){
      const recruits=Math.min(2,10-r.troops);
      r.troops+=recruits;a.wealth-=3*recruits;return;
    }
  }
}

function reserveBonus(a,id){
  return [a.reserve,a.third].reduce((n,r)=>n+(r?.at===id&&r.to==null?Math.ceil(r.troops/4):0),0);
}

// Previewing a city must never consume defenders.
function rivalDefenseEstimate(enemy,id){
  const site=fortifiedSite(s,id)?9:guardedDeposit(id)?5:0;
  return 2+site+reserveBonus(enemy,id)+homeGuard(enemy,id)+
    Math.floor(enemy.power/10)+(enemy.fieldAt===id?1:0);
}

function commitReserve(a,id){
  const bonus=reserveBonus(a,id);
  for(const slot of ['reserve','third']){
    const r=a[slot];
    if(!r||r.at!==id||r.to!=null)continue;
    r.troops-=2;
    if(r.troops<=0)delete a[slot];
  }
  return bonus;
}

function moveReserves(war,battles){
  for(const a of s.factions)for(const slot of ['reserve','third']){
    const r=a[slot],key=a.id+1;
    if(!r)continue;
    if(war.land[r.at]!==key){delete a[slot];continue}
    if(r.to!=null&&(war.land[r.to]!==(r.raid??key)||
       (r.raid!=null&&battles.some(b=>b.def===key)))){
      delete r.to;delete r.eta;delete r.raid;
    }
    if(r.to!=null||s.tick%6!==0||war.winner>=0)continue;
    // Raid the same opponent on a second front only when home is safe.
    if(rulerStyle(a)!=='Defensive'&&r.troops>=8&&a.wealth>=4&&!battles.some(b=>b.def===key)){
      const siege=battles.find(b=>b.key===key&&fortifiedSite(s,b.id)&&b.eta-s.tick>=12);
      if(siege){
        const target=adjacentRegions(r.at).find(i=>war.land[i]===siege.def&&guardedDeposit(i)&&
          s.frontier.band?.id!==i&&!war.marches.some(m=>m.id===i)&&
          !s.factions.some(f=>[f.reserve,f.third].some(u=>u?.to===i&&u.raid!=null)));
        if(target!=null){
          r.to=target;r.raid=siege.def;r.eta=s.tick+12;a.wealth-=4;
          if(!r.raid)note('Raids',a.name+' raids resource '+target+' · Station troops within 12 hours');
          continue;
        }
      }
    }
    const uncovered=slot==='third'&&a.reserve?battles.filter(b=>b.id!==(a.reserve.to??a.reserve.at)):battles;
    let next=reliefStep(war,key,r.at,uncovered)??reliefStep(war,key,r.at,battles);
    if(next==null&&s.generation.homes[r.at]!==a.id){
      const home=Number(Object.keys(s.generation.homes).find(id=>s.generation.homes[id]===a.id));
      if(war.land[home]===key)next=reliefStep(war,key,r.at,[{def:key,id:home,end:s.tick+6*war.land.length}]);
    }
    if(next!=null&&next!==r.at){r.to=next;r.eta=s.tick+6}
  }
}

function fundRivalArmy(a){
  a.wealth+=a.land*2;
  if(s.conquest&&a.land>0)growRivalCity(a);
  const cap=s.conquest?Math.min(56,40+a.land*2):30+a.land*8;
  if((!s.conquest||a.land>0)&&a.wealth>=12&&a.power<cap){
    // A second levy costs four more gold. Keep eight in reserve.
    const urgent=s.conquest&&a.power<16&&a.wealth>=16&&
      activeBattles(s.conquest).some(b=>b.def===a.id+1&&s.generation.homes[b.id]===a.id);
    const recruits=Math.min(cap-a.power,urgent?4:a.city?.pop>=24&&a.wealth>=14?3:2);
    a.wealth-=2*recruits;
    a.power=Math.min(cap,a.power+recruits);
  }
  musterReserve(a);
}

function fieldLosses(party,loss){
  if(!party?.length||!s.realm?.units)return;
  for(let i=0;i<loss;i++){
    const a=party.reduce((best,x)=>forceSize(x)>forceSize(best)?x:best);
    const type=Object.keys(a.units).find(k=>a.units[k]>0);
    if(!type)break;
    a.units[type]--;s.realm.units[type]--;s.realm.army--;
    const serving=(s.people||[]).filter(p=>p.service===type);
    if(serving.length>s.realm.units[type]){
      delete serving[0].service;
      serving[0].health=Math.min(30,serving[0].health??100);
    }
  }
  reconcileForces();
}

// Support is committed from an adjacent region. Moving away withdraws it.
function activeBattles(war){
  return [...(war.assaults||[]),...(war.marches||[]).filter(m=>m.def!==undefined)];
}
// Third-party support may stage on reachable friendly land, then join either side.
function supportPlan(battle,army,side){
  const war=s.conquest;
  if(!war||!battle||!army||battle.def<=0||!battle.key||
     !activeBattles(war).includes(battle)||s.tick>=(battle.end??battle.eta))return null;
  if(side!==battle.key&&side!==battle.def)return null;
  const at=forcePosition(army);
  if(!fieldArmies().includes(army)||army.goal!=null||marchBusy(army)||war.land[at]!==0||
     activeBattles(war).some(b=>b.id===at||b.aid?.some(a=>!a.key&&a.army===army.id)))return null;
  let best=null;
  for(const from of adjacentRegions(battle.id)){
    if(war.land[from]!==0)continue;
    const path=from===at?[]:marchPath(from,army);
    if(!path||path.some(id=>war.land[id]!==0||activeBattles(war).some(b=>b.id===id)))continue;
    const eta=s.tick+(path.length+1)*marchHours(army);
    if(!battleArrivalAllowed(battle.id,eta,battle.end??battle.eta))continue;
    if(!best||eta<best.eta)best={from,eta};
  }
  return best;
}
function offerSupport(battle,army,side){
  const plan=supportPlan(battle,army,side);
  if(!plan)return false;
  const staging=plan.from!==forcePosition(army);
  if(staging&&!orderMarch(plan.from,army))return false;
  (battle.aid??=[]).push({key:0,army:army.id,side,from:plan.from,eta:plan.eta,...(staging?{staging:true}:{})});
  return true;
}
function playerSupportCommitted(a,army,battle){
  if(!army||!forceSize(army)||activeBattles(s.conquest).some(b=>b.id===forcePosition(army)))return false;
  if(army.goal==null){
    if(forcePosition(army)!==a.from)return false;
    if(a.staging){
      const eta=Math.max(a.eta,s.tick+marchHours(army));
      if(!battle||!battleArrivalAllowed(battle.id,eta,battle.end??battle.eta))return false;
      a.eta=eta;delete a.staging;
    }
    return true;
  }
  if(army.goal!==a.from)return false;
  const path=marchPath(a.from,army);
  return !!path&&path.every(id=>s.conquest.land[id]===0);
}
function battleAid(battle){
  const attack=battle.key??0;
  const bonus={attack:0,defense:0};
  for(const a of battle.aid||[]){
    if(a.staging||a.eta>s.tick||!battleArrivalAllowed(battle.id,a.eta,battle.end??battle.eta)||s.conquest.land[a.from]!==a.key)continue;
    const slot=a.side===attack?'attack':'defense';
    if(a.key){
      const ally=s.factions[a.key-1];
      if(ally.fieldAt!==a.from||ally.power<2)continue;
      bonus[slot]+=Math.ceil(ally.power/12);
      ally.power=Math.max(0,ally.power-2);
    }else{
      const army=fieldArmies().find(x=>x.id===a.army);
      if(!army||army.goal!=null||forcePosition(army)!==a.from||marchBusy(army))continue;
      bonus[slot]+=forceSize(army);
      fieldLosses([army],Math.floor(forceSize(army)/5));
      note('Raids','Supported '+conquestName(a.side)+' at '+battle.id);
    }
  }
  return bonus;
}

function validateConquest(v,check){
  const war=v.conquest;
  if(war==null)return;
  const g=v.generation;
  check(g&&Array.isArray(war.land)&&war.land.length===g.size**2);
  if(war.siegeCooldowns!==undefined){
    check(war.siegeCooldowns&&typeof war.siegeCooldowns==='object'&&!Array.isArray(war.siegeCooldowns));
    for(const [id,until] of Object.entries(war.siegeCooldowns)){
      check(String(Number(id))===id&&Number.isSafeInteger(Number(id))&&worldPassable(Number(id),g)&&fortifiedSite(v,Number(id)));
      check(Number.isSafeInteger(until)&&until>v.tick&&until<=v.tick+siegeCooldownHours);
    }
  }
  const keys=new Set([0,-1,...Object.values(g.homes).map(i=>i+1)]);
  war.land.forEach((key,id)=>check(worldPassable(id,g)?keys.has(key):key===-2));
  for(const [i,a] of v.factions.entries()){
    if(a.city!==undefined){
      const c=a.city;
      check(c&&Number.isInteger(c.farms)&&c.farms>=1&&c.farms<=4&&
        Number.isInteger(c.pop)&&c.pop>=12&&c.pop<=16*c.farms&&
        Number.isInteger(c.food)&&c.food>=0&&c.food<=96&&
        Number.isInteger(c.guards)&&c.guards>=0&&c.guards<=5);
    }
    for(const r of [a.reserve,a.third])if(r!==undefined){
      check(r&&Number.isInteger(r.at)&&war.land[r.at]===i+1&&Number.isInteger(r.troops)&&r.troops>=1&&r.troops<=10);
      if(r.raid!==undefined)check(r.to!==undefined&&Number.isInteger(r.raid)&&r.raid>=0&&r.raid!==i+1&&
        r.troops>=8&&g.deposits?.[r.to]&&!fortifiedSite(v,r.to));
      if(r.to!==undefined){
        check(Number.isInteger(r.to)&&war.land[r.to]===(r.raid??i+1)&&
          Math.abs(r.at%g.size-r.to%g.size)+Math.abs(Math.floor(r.at/g.size)-Math.floor(r.to/g.size))===1);
        check(Number.isSafeInteger(r.eta)&&r.eta>v.tick&&r.eta<=v.tick+(r.raid!=null?12:6));
      }else check(r.eta===undefined);
    }
    if(a.lostHub!==undefined)check(Number.isInteger(a.lostHub)&&!!g.deposits?.[a.lostHub]);
    if(a.objective!==undefined)check(worldPassable(a.objective,g)&&fortifiedSite(v,a.objective));
    if(a.withdrawUntil!==undefined)check(Number.isSafeInteger(a.withdrawUntil)&&a.withdrawUntil>=0&&a.withdrawUntil<=v.tick+24);
    if(a.regroup!==undefined)check(typeof a.regroup==="boolean");
    if(a.fieldAt!=null)check(worldPassable(a.fieldAt,g)&&war.land[a.fieldAt]===i+1);
  }
  if(war.assaults!==undefined){
    check(Array.isArray(war.assaults)&&war.assaults.length<=3);
    const targets=new Set();
    for(const a of war.assaults){
      check(a&&worldPassable(a.id,g)&&!targets.has(a.id));
      check(a.def>0&&war.land[a.id]===a.def&&Number.isSafeInteger(a.end)&&a.end>v.tick&&a.end<=v.tick+battleHours(v,a.id));
      targets.add(a.id);
    }
  }
  if(war.marches!==undefined){
    check(Array.isArray(war.marches)&&war.marches.length<=v.factions.length);
    const seen=new Set();
    for(const m of war.marches){
      check(m&&keys.has(m.key)&&m.key>0&&!seen.has(m.key));
      seen.add(m.key);
      const {from,id,eta}=m,n=g.size;
      check(v.factions[m.key-1].fieldAt==null||v.factions[m.key-1].fieldAt===from);
      check(worldPassable(from,g)&&worldPassable(id,g)&&war.land[from]===m.key);
      check(Math.abs(from%n-id%n)+Math.abs(Math.floor(from/n)-Math.floor(id/n))===1);
      check(Number.isSafeInteger(eta)&&eta>v.tick&&eta<=v.tick+m.duration);
      if(m.def!==undefined)check(m.duration===battleHours(v,id)&&m.def>=0&&m.def!==m.key&&war.land[id]===m.def);
      else check([6,12].includes(m.duration));
    }
  }
  const pledged=new Set();
  for(const b of activeBattles(war)){
    if(b.volley!==undefined)check([1,2].includes(b.volley));
    if(b.gate!==undefined)check(Number.isSafeInteger(b.gate)&&b.gate>=0);
    if(b.blocked!==undefined)check(typeof b.blocked==='boolean');
    if(b.round!==undefined)check([1,2].includes(b.round));
    if(b.lost!==undefined)check(Number.isSafeInteger(b.lost)&&b.lost>=0&&b.lost<=600);
    if(b.aid===undefined)continue;
    check(Array.isArray(b.aid)&&b.aid.length<=v.factions.length+3);
    for(const a of b.aid){
      check(a&&keys.has(a.key)&&a.key>=0&&a.key!==b.def&&a.key!==(b.key??0));
      check(a.side===b.def||a.side===(b.key??0));
      check(Number.isSafeInteger(a.eta)&&a.eta>=0&&a.eta<=(b.eta??b.end));
      check(worldPassable(a.from,g)&&Math.abs(a.from%g.size-b.id%g.size)+
        Math.abs(Math.floor(a.from/g.size)-Math.floor(b.id/g.size))===1);
      if(!a.key){check([1,2,3].includes(a.army));if(a.staging!==undefined)check(a.staging===true)}
      else check(a.staging===undefined);
      const token=a.key||'army'+a.army;
      check(!pledged.has(token));pledged.add(token);
    }
  }
  check(war.winner===conquestScore(war.land,v.factions.length).winner);
}

function startConquest(){
  const g=s.generation;
  if(!g?.cells||!g?.homes||!Object.keys(g.homes).length)return;
  const land=g.cells.map((_,i)=>worldPassable(i)?-1:-2);
  for(const [id,i] of Object.entries(g.homes))if(land[id]===-1)land[id]=i+1;
  for(const id of [capitalIndex(),...(s.frontier?.towns||[]).map(t=>t.id),...(s.frontier?.hubs||[])])
    if(land[id]>=-1)land[id]=0;
  s.conquest={land,winner:-1};
  return s.conquest;
}

function conquestName(key){
  return key===0?s.kingdom?.name||'Your kingdom':s.factions[key-1].name;
}
function campaignStandings(war,count){
  const {total,totals}=conquestScore(war.land,count);
  const goal=Math.ceil(total*4/5);
  return totals.map((land,key)=>({key,land,needed:Math.max(0,goal-land),
    percent:total?Math.floor(land*1000/total)/10:0}))
    .sort((a,b)=>b.land-a.land||a.key-b.key);
}
function conquestStatus(){
  const war=s.conquest;
  if(!war)return '';
  if(war.winner>=0)return (war.winner?'Defeat — ':'Victory — ')+conquestName(war.winner)+' controls at least 80%';
  const {total,totals}=conquestScore(war.land,s.factions.length);
  const leader=totals.indexOf(Math.max(...totals));
  const threats=(war.marches||[]).filter(m=>m.def===0);
  const timers=[...s.factions.flatMap(a=>[a.reserve,a.third]).filter(r=>r?.raid===0).map(r=>'Resource raid '+r.to+' · '+(r.eta-s.tick)+'h'),...threats.map(m=>'Defend '+m.id+(fortifiedSite(s,m.id)?' · '+siegeLabel(m):'')+' · '+(m.eta-s.tick)+'h'),
    ...(war.assaults||[]).map(a=>(fortifiedSite(s,a.id)?siegeLabel(a)+' at ':'Battle at ')+a.id+' · '+(a.end-s.tick)+'h')];
  return (timers.length?timers.join(' | ')+' | ':'')+'You '+totals[0]+' / '+Math.ceil(total*.8)+' to win (80%) · '+conquestName(leader)+' leads with '+totals[leader];
}

// Contested regions resolve after a reinforcement window. Defeated forces fall back and lose their orders.
// Capital sieges use the city grid. Other seats have one abstract gate.
function hallApproach(key){
  const start=battlefieldEntry(s.tiles,cityWidth,key);
  if(start<0)return -2;
  const open=route(start,hallSite(),false);
  if(open.at(-1)===hallSite())return -1;
  const path=route(start,hallSite(),false,true);
  if(path.at(-1)!==hallSite())return -2;
  return path.find(i=>s.tiles[i].building==='Gate')??-2;
}
function siegeLabel(b){
  return b.blocked?'Walls hold':b.gate===0?'Town Hall':'Gate '+(b.gate??240);
}
function siegeProgress(b,power){
  if(!fortifiedSite(s,b.id))return true;
  const city=b.id===capitalIndex()&&b.def===0&&s.tiles?.length;
  const due=Math.min(2,Math.floor((s.tick+siegeHours-(b.end??b.eta))/6));
  while((b.volley||0)<due){
    b.volley=(b.volley||0)+1;
    if(city){
      const gate=hallApproach(b.key);
      if(gate>=0)strikeGate(gate,Math.min(240,power*10));
      const next=hallApproach(b.key);
      b.blocked=next===-2;
      b.gate=next>=0?Math.ceil(gateHP(s.tiles[next])):0;
    }else b.gate=Math.max(0,(b.gate??240)-power*24);
    note('Raids','Siege at '+b.id+' · '+siegeLabel(b));
  }
  // Recheck construction and damage from concurrent raids at resolution.
  return city?hallApproach(b.key)===-1:b.gate===0;
}
function fieldRound(b,party){
  if(!party?.length||fortifiedSite(s,b.id))return;
  const round=Math.min(2,Math.floor((s.tick+fieldHours-(b.end??b.eta))/4));
  if(round<1||round<=(b.round||0))return;
  b.round=round;
  const enemy=s.factions[(b.key??b.def)-1];
  const total=party.reduce((n,a)=>n+forceSize(a),0);
  // Keep survivors available for the final clash and count early losses once.
  const loss=Math.floor(total/10);
  if(loss&&s.realm?.units){
    fieldLosses(party,loss);
    b.lost=(b.lost||0)+loss;
  }
  enemy.power=Math.max(Math.min(2,enemy.power),enemy.power-1);
  note('Raids','Round '+round+' at '+b.id+' · '+loss+' lost · '+(total-loss)+' remaining');
}
function formationBonus(party,attacking){
  const stance=attacking?'Wedge':'Square';
  return (party||[]).reduce((n,a)=>n+(a.formation===stance?Math.min(3,Math.floor(forceSize(a)/4)):0),0);
}
function conquestTick(){
  const war=s.conquest||startConquest();
  if(!war||war.winner>=0)return;
  pruneSiegeCooldowns(war,s.tick);
  const previousSieges=activeBattles(war).filter(b=>fortifiedSite(s,b.id));
  // Mark due sieges before resolving; existing battles may finish but new ones cannot start.
  for(const b of previousSieges)if((b.end??b.eta)<=s.tick)closeCitySiege(war,b.id,s.tick);
  const {land}=war,capital=capitalIndex(),forces=fieldArmies().filter(a=>forceSize(a)>0);
  for(const m of war.marches||[])s.factions[m.key-1].fieldAt??=m.from;
  const groups=new Map();
  for(const army of forces){
    const id=forcePosition(army);
    // Troops already marching out cannot simultaneously defend the capital.
    if(id===capital&&army.goal!=null)continue;
    if(army.withdrawing!==id||army.goal!==capital)delete army.withdrawing;
    if(id!==capital&&army.goal===capital&&
        (army.withdrawing===id||activeBattles(war).some(b=>b.id===id))){
      army.withdrawing=id;
      continue;
    }
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(army);
  }
  const strength=id=>(groups.get(id)||[]).reduce((n,a)=>n+forceSize(a)+a.level-1,0);
  const guard=id=>(id===capital?4:0)+(hasWarCamp(id)&&campStaffed(id)?3:0);
  const retreat=id=>{
    for(const a of groups.get(id)||[]){
      clearMarch(a);delete a.blockade;
      if(!forceSize(a)||id===capital){a.armyAt=capital;continue}
      const path=marchPath(capital,a);
      if(!path?.length){
        a.armyAt=capital;
        note('Raids','No known retreat route from '+id+' · Survivors recalled');
        continue;
      }
      chartMarch(path);
      a.goal=capital;a.withdrawing=id;
      note('Raids','Retreat from '+id+' · '+(path.length*marchHours(a))+'h to capital');
    }
    groups.delete(id);
  };
  const score=conquestScore(land,s.factions.length);
  if(score.winner>=0){war.winner=score.winner;speed=0;return}
  function capture(id,key,raid=false){
    const prior=land[id];
    if(prior>0&&guardedDeposit(id))s.factions[prior-1].lostHub=id;
    if(key>0&&s.factions[key-1].lostHub===id)delete s.factions[key-1].lostHub;
    if(s.frontier.hubs?.includes(id)&&(prior===0||key===0))
      note('Raids',(key===0?'Recovered ':'Lost ')+s.generation.deposits[id].kind+' hub at '+id);
    if(prior>=0&&(key===0||prior===0)&&fortifiedSite(s,id))note('Raids',conquestName(key)+' captured the Town Hall at '+id);
    if(prior>=0)score.totals[prior]--;
    land[id]=key;
    if(key===0&&s.generation.homes[id]!=null){
      const towns=s.frontier.towns??=[];
      if(!towns.some(t=>t.id===id))towns.push({id,pop:2,farms:1,stock:{food:5,wood:0,stone:0,gold:0}});
    }
    score.totals[key]++;
    // A broken line yields adjacent undefended ground, never a city or active front.
    if(prior>=0&&!raid){
      // Halfway to victory, a breakthrough extends one extra step into
      // undefended land. Working deposits still require direct occupation.
      const radius=(fortifiedSite(s,id)?4:1)+Number(score.totals[key]*5>=score.total*2);
      const wave=[[id,0]];
      for(const [at,depth] of wave)if(depth<radius)for(const next of adjacentRegions(at)){
        if(land[next]!==prior||s.generation.deposits?.[next]||fortifiedSite(s,next)||groups.has(next)||
          s.factions[prior-1]?.reserve?.at===next||s.factions[prior-1]?.third?.at===next||s.factions[prior-1]?.fieldAt===next||war.marches?.some(m=>m.id===next||m.from===next))continue;
        wave.push([next,depth+1]);
        land[next]=key;score.totals[prior]--;score.totals[key]++;
      }
    }
    // A rival without a seat of government surrenders its remaining holdings.
    if(prior>0&&fortifiedSite(s,id)&&!land.some((owner,i)=>owner===prior&&fortifiedSite(s,i))){
      land.forEach((owner,i)=>{if(owner===prior)land[i]=key});
      score.totals[key]+=score.totals[prior];
      score.totals[prior]=0;
      s.factions[prior-1].power=0;
      note('Raids',conquestName(prior)+' surrendered to '+conquestName(key));
    }
    if(score.totals[key]*5>=4*score.total)war.winner=key;
  }
  // Field and raid relief remain inclusive; city relief must precede the deadline.
  for(const a of s.factions)for(const r of [a.reserve,a.third]){
    if(r?.to!=null&&r.raid==null&&r.eta<=s.tick){
      if(land[r.to]===a.id+1&&siegeArrivalDeferred(war,r.to,r.eta)){r.eta=s.tick+1;continue}
      if(land[r.to]===a.id+1)r.at=r.to;
      delete r.to;delete r.eta;
    }
  }
  const arriving=new Set(),lateRelief=new Set();
  for(const m of war.marches||[]){
    if(m.eta<=s.tick&&m.def===undefined&&land[m.from]===m.key&&land[m.id]===m.key){
      if(siegeArrivalDeferred(war,m.id,m.eta)){lateRelief.add(m);continue}
      s.factions[m.key-1].fieldAt=m.id;
      arriving.add(m);
    }
  }
  // Resolve after friendly arrivals. Raiding parties avoid pitched battles.
  for(const a of s.factions)for(const slot of ['reserve','third']){
    const r=a[slot],key=a.id+1;
    if(r?.raid==null||r.eta>s.tick)continue;
    const id=r.to,owner=r.raid,enemy=s.factions[owner-1];
    delete r.to;delete r.eta;delete r.raid;
    if(war.winner>=0||land[id]!==owner||land[r.at]!==key||!guardedDeposit(id)||
       s.frontier.band?.id===id||activeBattles(war).some(b=>b.def===key))continue;
    const defended=owner===0?strength(id)>0||guard(id)>0:
      (enemy.fieldAt===id&&enemy.power>0)||reserveBonus(enemy,id)>0;
    r.troops-=defended?3:1;
    if(!defended){capture(id,key,true);r.at=id}
    if(!owner)note('Raids',(defended?'Raid repelled at ':'Raid captured ')+id);
  }
  const assaults=[];
  for(const [id,party] of groups){
    if(land[id]===0||land[id]===-2||s.frontier.band?.id===id)continue;
    if(s.realm?.expedition||s.realm?.battle&&!s.realm.battle.done)continue;
    const troops=party.reduce((sum,a)=>sum+forceSize(a),0);
    const minimum=fortifiedSite(s,id)?12:guardedDeposit(id)?8:0;
    if(troops<minimum&&(land[id]===-1||war.assaults?.some(b=>b.id===id&&b.end<=s.tick))){
      note('Raids','Repelled at '+id+' · Bring at least '+minimum+' troops');
      retreat(id);continue;
    }
    if(land[id]===-1&&guardedDeposit(id))fieldLosses(party,1);
    if(land[id]>0){
      {
        const hours=battleHours(s,id);
        const active=war.assaults?.find(a=>a.id===id&&a.def===land[id]);
        if(!active){
          if(siegeCooling(war,id,s.tick))continue;
          party.forEach(clearMarch);
          assaults.push({id,def:land[id],end:s.tick+hours});
          note('Raids',(fortifiedSite(s,id)?'Siege at ':'Battle at ')+id+' · Hold position for '+hours+' hours');
          continue;
        }
        const breached=siegeProgress(active,strength(id));
        if(active.end<=s.tick&&!breached){
          const defender=s.factions[active.def-1];
          defender.power=Math.max(0,defender.power-Math.min(2,strength(id)));
          fieldLosses(party,Math.floor(strength(id)/2));
          note('Raids','Siege repelled at '+id+' · Gate held');
          retreat(id);continue;
        }
        if(active.end>s.tick)fieldRound(active,party);
        if(active.end>s.tick){assaults.push(active);continue}
      }
      const enemy=s.factions[land[id]-1];
      const militia=rivalDefenseEstimate(enemy,id);
      commitReserve(enemy,id);
      const aid=battleAid(war.assaults.find(a=>a.id===id));
      const offense=strength(id)+aid.attack+(fortifiedSite(s,id)?0:formationBonus(party,true));
      const site=fortifiedSite(s,id)?9:guardedDeposit(id)?5:0;
      const extraAttack=Math.max(0,offense-party.reduce((n,a)=>n+forceSize(a),0));
      const clash=armyClash({units:partyUnits(party),extra:extraAttack},rivalSpec(enemy,Math.max(1,militia+aid.defense)),site);
      const won=clash.attackerWon;
      // A close assault after a breach wears down the paid watch.
      if(enemy.city&&homeGuard(enemy,id)&&offense>=militia+aid.defense-4){
        enemy.city.guards=won?0:enemy.city.guards-1;
      }
      enemy.power=Math.max(0,enemy.power-Math.min(strength(id),won?6:2));
      note('Raids',(won?'Captured ':'Repelled at ')+id+' against '+enemy.name+' · '+offense+' vs '+(militia+aid.defense)+' · '+clashLine(clash,'You'));
      const spent=war.assaults.find(a=>a.id===id).lost||0;
      fieldLosses(party,Math.max(0,Math.min(clash.attackerLost,party.reduce((n,a)=>n+forceSize(a),0))-spent));
      if(!won){retreat(id);continue}
      party.forEach(a=>commanderVictory(a));
    }
    capture(id,0);
    if(war.winner>=0)break;
  }
  // Ordinary field arrivals still resolve before rival battles.
  const pending=[];
  const rivalAttack=key=>3+Math.floor(s.factions[key-1].power/8)+Math.min(12,Math.floor(score.totals[key]/75));
  for(const [index,move] of (war.marches||[]).entries()){
    if(arriving.has(move))continue;
    const {key,from,id,eta}=move,ai=s.factions[key-1];
    if(war.winner>=0)break;
    if(land[from]!==key||ai.power<2)continue;
    if(lateRelief.has(move)){if(land[id]===key)pending.push({...move,eta:s.tick+1});continue}
    if(assaults.some(a=>a.id===from&&a.def===key)&&move.def===undefined)continue;
    if(move.def!==undefined&&move.def!==land[id])continue;
    // Understrength forces cannot damage the capital gates on a failed rush.
    if(land[id]!==key&&fortifiedSite(s,id)&&ai.power<38&&
       (move.def!==undefined||eta<=s.tick)){
      ai.regroup=true;delete ai.objective;continue;
    }
    if(move.def===0&&fortifiedSite(s,id)&&!siegeProgress(move,ai.power)&&eta<=s.tick){
      ai.regroup=true;delete ai.objective;
      ai.power=Math.max(0,ai.power-5);
      note('Raids','Siege repelled at '+id+' · Town Hall protected');
      continue;
    }
    if(eta>s.tick){
      if(move.def===0){
        const recalled=assaults.some(a=>a.id===from&&a.def===key);
        const overwhelmed=eta-s.tick<=move.duration/3&&strength(id)>=2*rivalAttack(key)+4&&
          !move.aid?.some(a=>a.side===key);
        if(recalled||overwhelmed){
          ai.withdrawUntil=s.tick+24;
          delete ai.objective;
          note('Raids',ai.name+' withdraws from '+id+(recalled?' to defend '+from:' · Outnumbered'));
          continue;
        }
      }
      if(move.def===0)fieldRound(move,groups.get(id));
      pending.push(move);continue;
    }
    const def=land[id];
    if(def===key){ai.fieldAt=id;continue}

    if(guardedDeposit(id)&&ai.power<20){
      ai.regroup=true;delete ai.objective;continue;
    }
    if(def===-1&&guardedDeposit(id))ai.power-=2;
    if(def>=0){
      if(move.def===undefined){
        if(siegeCooling(war,id,s.tick)){ai.regroup=true;delete ai.objective;continue}
        // Merge compatible columns even when both arrive this hour.
        if(def===0&&ai.relation<60&&ai.fieldAt===from){
          const matches=b=>b.def===0&&b.id===id&&b.key!==key&&battleArrivalAllowed(b.id,s.tick+6,b.eta)&&
            land[b.from]===b.key&&s.factions[b.key-1].alignment===ai.alignment;
          const lead=pending.find(matches)||war.marches.find((b,i)=>i>index&&matches(b)&&
            s.factions[b.key-1].power>=2&&!assaults.some(a=>a.id===b.from&&a.def===b.key));
          if(lead){
            (lead.aid??=[]).push({key,side:lead.key,from,eta:s.tick+6});
            note('Raids',ai.name+' reinforces '+conquestName(lead.key)+' at '+id);
            continue;
          }
        }
        const duration=battleHours(s,id);
        pending.push({...move,def,duration,eta:s.tick+duration});
        if(def===0)note('Raids',ai.name+(fortifiedSite(s,id)?' besieges ':' attacks ')+id+' · Reinforce within '+duration+' hours');
        continue;
      }
      const rival=s.factions[def-1];
      const aid=battleAid(move);
      const attack=aid.attack+rivalAttack(key);
      const garrison=def===0&&id===capital?capitalGarrison():null;
      const defense=(garrison?garrison.watch+garrison.count:0)+aid.defense+(rival?1+commitReserve(rival,id)+Math.ceil(homeGuard(rival,id)/3)+Math.min(11,Math.floor(score.totals[def]/80))+(rival.fieldAt===id?Math.floor(rival.power/8):0):2+guard(id)+strength(id)+(fortifiedSite(s,id)?0:formationBonus(groups.get(id),false)))+(fortifiedSite(s,id)?(def===0&&id===capital?2:5):guardedDeposit(id)?2:0);
      const site=fortifiedSite(s,id)?(def===0&&id===capital?2:5):guardedDeposit(id)?2:0;
      const defenders=[...(groups.get(id)||[])];
      if(garrison?.count)defenders.push({units:garrison.units});
      const realDefenders=rival?{}:partyUnits(defenders);
      const clash=armyClash(rivalSpec(ai,attack),rival?rivalSpec(rival,Math.max(1,defense)):
        {units:realDefenders,extra:Math.max(0,defense-Object.values(realDefenders).reduce((n,v)=>n+v,0)),style:'Defensive',day:warDay(),seed:id,faction:'Defenders'},site);
      const attackerWon=clash.attackerWon;
      ai.power=Math.max(0,ai.power-(attackerWon?(defense>=4?1:0):5));
      if(rival&&rival.fieldAt===id)rival.power=Math.max(0,rival.power-5);
      if(!rival){
        // Use a temporary allocation for the reserves. fieldLosses updates the
        // actual roster and serving citizens once, as it does for field armies.
        const engaged=strength(id)+(garrison?.count||0)+(move.lost||0);
        const casualties=Math.min(engaged,clash.defenderLost);
        fieldLosses(defenders,Math.max(0,casualties-(move.lost||0)));
      }
      if(!rival)note('Raids',ai.name+(attackerWon?' took ':' was stopped at ')+id+' · '+attack+' vs '+defense+' · '+clashLine(clash,ai.name));
      if(!attackerWon){ai.regroup=true;delete ai.objective;continue}
      if(!rival)retreat(id);
    }
    ai.fieldAt=id;
    capture(id,key);

  }
  for(const [i,ai] of s.factions.entries()){
    if(ai.fieldAt!=null&&land[ai.fieldAt]!==i+1){
      ai.power=0;delete ai.fieldAt;
    }
    if(ai.fieldAt==null&&score.totals[i+1])ai.fieldAt=land.indexOf(i+1);
  }
  war.assaults=assaults.filter(a=>land[a.id]===a.def);
  war.marches=pending.filter(m=>(m.def===undefined||land[m.id]===m.def)&&land[m.from]===m.key);
  const battles=activeBattles(war);
  // A withdrawn or otherwise ended siege also starts its city's cooldown.
  for(const b of previousSieges)if(!battles.some(a=>a.id===b.id)&&!siegeCooling(war,b.id,s.tick))closeCitySiege(war,b.id,s.tick);
  for(const battle of battles)if(battle.aid){
    battle.aid=battle.aid.filter(a=>land[a.from]===a.key&&(a.key?
      s.factions[a.key-1].fieldAt===a.from:
      forces.some(f=>f.id===a.army&&playerSupportCommitted(a,f,battle))));
  }
  moveReserves(war,battles);
  // Resolve one adjacent frontier advance per realm every six game hours.
  if(war.winner<0&&s.tick%6===0){
    const fronts=score.totals.map(()=>new Set());
    land.forEach((key,id)=>{
      if(key<0)return;
      for(const next of adjacentRegions(id))
        if(land[next]>=-1&&land[next]!==key)fronts[key].add(next);
    });
    for(let j=0;j<fronts.length&&war.winner<0;j++){
      const key=(j+s.tick/6)%fronts.length,ai=s.factions[key-1];
      if(!score.totals[key]||ai&&(ai.power<16||ai.wealth<1))continue;
      {
        const free=[...fronts[key]].filter(id=>land[id]===-1&&!s.generation.deposits?.[id]&&!war.marches.some(m=>m.id===id));
        if(free.length)capture(free[(s.tick/6+key*13)%free.length],key);
        if(!ai||war.winner>=0)continue;
      }
      if(war.marches.some(m=>m.key===key)||battles.some(b=>b.aid?.some(a=>a.key===key)))continue;
      if(ai.regroup&&ai.power<Math.min(48,38+ai.land*2))continue;
      delete ai.regroup;
      const from=ai.fieldAt;
      const relief=war.assaults.find(a=>a.def===key)||
        war.marches.find(m=>m.def===key);
      if(!relief&&ai.withdrawUntil>s.tick)continue;
      if(!relief&&ai.wealth>=3){
        const fight=battles.filter(b=>canBackBattle(ai,key,b)&&
          battleArrivalAllowed(b.id,s.tick+6,b.end??b.eta)&&adjacentRegions(from).includes(b.id)).sort((a,b)=>
            Number(fortifiedSite(s,b.id))-Number(fortifiedSite(s,a.id))||
            (a.aid?.length||0)-(b.aid?.length||0)||(a.end??a.eta)-(b.end??b.eta))[0];
        if(fight){
          const attacker=fight.key??0;
          const side=attacker===0||fight.def===0?
            (ai.relation>=60?0:attacker||fight.def):
            (ai.alignment===s.factions[attacker-1].alignment?attacker:fight.def);
          (fight.aid??=[]).push({key,side,from,eta:s.tick+6});
          ai.wealth-=3;
          if(!attacker||!fight.def)note('Raids',ai.name+' supports '+conquestName(side)+' at '+fight.id);
          continue;
        }
      }
      // Stay committed to the first front unless the homeland or a
      // player-led assault needs relief. Chasing every raid can loop forever.
      const threats=relief?battles.filter(b=>b.def===key&&
        (b===relief||s.generation.homes[b.id]===key-1||s.generation.deposits?.[b.id]||b.key==null)):[];
      let id=reliefStep(war,key,from,threats);
      if(id===from)continue;
      if(id==null&&!relief&&ai.wealth>=4){
        // Stage one friendly hop away when there is time to join next turn.
        for(const b of battles){
          if(!battleArrivalAllowed(b.id,s.tick+12,b.end??b.eta)||!canBackBattle(ai,key,b))continue;
          const step=adjacentRegions(from).find(i=>land[i]===key&&adjacentRegions(i).includes(b.id));
          if(step!=null){id=step;break}
        }
      }
      if(ai.lostHub!=null&&(!guardedDeposit(ai.lostHub)||land[ai.lostHub]===key))delete ai.lostHub;
      // Stagger raids so renewable deposits leave time for city campaigns.
      if((s.tick/6+key)%4===2)
        id??=resourceStep(war,key,from);
      id??=rivalStep(war,key,from,score.totals);
      if(id==null||land[id]!==key&&siegeCooling(war,id,s.tick))continue;
      const duration=land[id]<0||land[id]===key?6:12,eta=s.tick+duration;
      ai.wealth--;
      war.marches.push({key,from,id,eta,duration});
      if(land[id]===0){
        const warning=ai.name+' marching on region '+id+' · 12 hours to reinforce';
        note('Raids',warning);say(warning);
      }
    }
  }
  s.factions.forEach((a,i)=>a.land=score.totals[i+1]);
  if(war.winner>=0){
    speed=0;
    note('Raids',conquestStatus());
    say(conquestStatus());
  }
}

function drawRivalMarches(c,visible,point,k,fraction=0,time=0){
  if(!s.conquest?.marches)return;
  c.save();
  for(const {id,end} of s.conquest.assaults||[]){
    if(!visible.has(id))continue;
    const [x,y]=point(id);
    c.beginPath();c.arc(x,y,Math.min(19,k*.43),0,Math.PI*2);
    c.strokeStyle='#ffe080';c.lineWidth=2;c.stroke();
    if(k>=38){
      c.fillStyle='#342318';c.fillRect(x-15,y+11,30,15);
      c.fillStyle='#ffe080';c.textAlign='center';c.textBaseline='middle';
      c.font='bold 11px sans-serif';c.fillText((end-s.tick)+'h',x,y+18);
    }
  }
  const moving=new Set(s.conquest.marches.map(m=>m.key));
  for(const [i,ai] of s.factions.entries()){
    for(const r of [ai.reserve,ai.third]){
    if(r&&visible.has(r.at)&&(r.to==null||visible.has(r.to))){
      const [x,y]=point(r.at),[u,v]=point(r.to??r.at);
      const t=r.to==null?0:Math.max(0,Math.min(1,1-(r.eta-s.tick-fraction)/(r.raid!=null?12:6)));
      c.save();c.translate(x+(u-x)*t+k*(r===ai.third?-.24:.21),y+(v-y)*t+k*.18);
      if(k>=34&&typeof drawCampaignSoldier==='function'){
        c.scale(k/58,k/58);
        drawCampaignSoldier(c,0,0,'Guard',factionColor(i),r.to==null?0:2*Math.sin(time*12),
          {action:r.to==null?'idle':'walk',direction:u<x?'SW':v<y?'NE':'SE',time});
      }
      c.drawImage(realmFlag(i+1),-7,-21,15,10);
      c.fillStyle='#201912';c.fillRect(-7,6,15,12);
      c.textAlign='center';c.font='bold 10px system-ui';c.fillStyle='#ffe4ab';c.fillText(String(r.troops),0,16);
      c.restore();
    }
    }
    if(ai.fieldAt==null||!ai.power||moving.has(i+1)||!visible.has(ai.fieldAt))continue;
    const [x,y]=point(ai.fieldAt);
    c.drawImage(realmFlag(i+1),x-8,y-14,16,11);
  }
  for(const {from,id,key,eta,duration,def} of s.conquest.marches){
    if(!visible.has(from)||!visible.has(id))continue;
    const [x,y]=point(from),[u,v]=point(id);
    const remaining=eta-s.tick;
    const t=def!==undefined?1:Math.max(0,Math.min(1,1-(remaining-fraction)/duration));
    const a=x+(u-x)*t,b=y+(v-y)*t,r=Math.min(10,Math.max(3,k*.17));
    if(def!==undefined){c.beginPath();c.arc(u,v,r+5,0,Math.PI*2);c.strokeStyle="#f54";c.lineWidth=2;c.stroke()}
    c.beginPath();c.moveTo(a,b);c.lineTo(u,v);
    c.strokeStyle='#491d19';c.lineWidth=3;c.stroke();
    c.strokeStyle='#ffc394';c.lineWidth=1;c.stroke();
    if(k>=28&&def===undefined&&typeof drawCampaignSoldier==='function'){
      const direction=u<x?'SW':v<y?'NE':'SE';
      c.save();c.translate(a,b);c.scale(k/54,k/54);
      for(const offset of [-1,1]){
        const phase=time+(offset+1)*.12;
        drawCampaignSoldier(c,offset*6,offset*2,'Raider',factionColor(key-1),2*Math.sin(phase*12),
          {action:'walk',direction,time:phase});
      }
      c.restore();
    }else{
    c.save();c.translate(a,b);c.rotate(Math.atan2(v-y,u-x));
    artPoly(c,[[r,0],[-r,-r*.8],[-r*.5,0],[-r,r*.8]],factionColor(key-1),'#311914',1.5);
    c.restore();
    }
    if(k>=38){
      c.drawImage(realmFlag(key),a-10,b-23,20,13);
      c.font='bold 11px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='#391f19';c.fillRect(a-13,b+10,26,14);
      c.fillStyle='#fff1c7';c.fillText(remaining+'h',a,b+17);
    }
  }
  c.restore();
}
