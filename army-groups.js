'use strict';
// Army groups. Each army (commander) is arranged into groups, the unit you will
// command in battle. `army.units` stays the source of truth for how many soldiers
// of each class the army holds, so recruiting, training, casualties and transfers
// keep working unchanged. Groups only record how those soldiers are arranged and
// are reconciled whenever armies are read, so old saves migrate on first load and
// a soldier can never be lost or duplicated by the grouping.

const groupClassOrder=['Guard','Archer','Cavalry','Mage'];

// Slots unlock with commander level: 3 at levels 1-2, up to 6 from level 7.
function groupSlots(level){return Math.min(6,3+Math.floor((Math.max(1,level|0)-1)/2))}
// Group size limit grows with commander level: 30 at level 1 up to 100 at level 10.
function groupLimit(level){return Math.min(100,30+Math.round((Math.max(1,level|0)-1)*70/9))}
function groupSize(g){return groupClassOrder.reduce((n,k)=>n+(g.units[k]||0),0)}
function groupEmptyUnits(){return {Guard:0,Archer:0,Cavalry:0,Mage:0}}

// True when the groups already describe the army exactly, so reads stay cheap.
function groupsConsistent(a){
  const gs=a.groups;
  if(!Array.isArray(gs)||gs.length>groupSlots(a.level))return false;
  const ids=new Set(),sum=groupEmptyUnits(),limit=groupLimit(a.level);
  for(const g of gs){
    if(!g||typeof g!=='object'||!g.units||!Number.isSafeInteger(g.id)||g.id<1||ids.has(g.id))return false;
    ids.add(g.id);
    for(const k of groupClassOrder){
      const n=g.units[k];
      if(!Number.isSafeInteger(n)||n<0)return false;
      sum[k]+=n;
    }
    const size=groupSize(g);
    if(size===0||size>limit)return false;
  }
  return groupClassOrder.every(k=>sum[k]===(a.units[k]||0));
}

// Makes a.groups match a.units. Returns true if anything changed. Deterministic.
function reconcileGroups(a){
  if(!a||!a.units||groupsConsistent(a))return false;
  const slots=groupSlots(a.level),limit=groupLimit(a.level),before=JSON.stringify(a.groups??null);
  let work=[];const seen=new Set();
  for(const g of Array.isArray(a.groups)?a.groups:[]){
    if(!g||typeof g!=='object'||!g.units||work.length>=slots)continue;
    const units=groupEmptyUnits();
    for(const k of groupClassOrder){const n=g.units[k];units[k]=Number.isSafeInteger(n)&&n>0?n:0}
    const id=Number.isSafeInteger(g.id)&&g.id>0&&!seen.has(g.id)?g.id:0;
    if(id)seen.add(id);
    work.push({...g,id,units});
  }
  const nextId=()=>{let i=1;while(seen.has(i))i++;seen.add(i);return i};
  for(const g of work)if(!g.id)g.id=nextId();
  // Soldiers lost since the groups were saved: take them from the largest holding, later groups first on ties.
  for(const k of groupClassOrder){
    let have=work.reduce((n,g)=>n+g.units[k],0);const want=a.units[k]||0;
    while(have>want){
      let pick=null;
      for(const g of work)if(g.units[k]>0&&(!pick||g.units[k]>=pick.units[k]))pick=g;
      const take=Math.min(pick.units[k],have-want);pick.units[k]-=take;have-=take;
    }
  }
  work=work.filter(g=>groupSize(g)>0);
  // New soldiers: join a group of their own class, else found a class group, else any group with room.
  for(const k of groupClassOrder){
    let have=work.reduce((n,g)=>n+g.units[k],0);const want=a.units[k]||0;
    while(have<want){
      const room=g=>limit-groupSize(g);
      let target=work.find(g=>g.units[k]>0&&room(g)>0);
      if(!target&&work.length<slots){target={id:nextId(),units:groupEmptyUnits()};work.push(target)}
      if(!target)target=work.find(g=>room(g)>0);
      // Unreachable while army capacity stays at or under slots x limit, but never drop a soldier.
      if(!target)target=work.reduce((best,g)=>room(g)>room(best)?g:best,work[0]);
      const free=Math.max(0,room(target)),put=free>0?Math.min(free,want-have):want-have;
      target.units[k]+=put;have+=put;
    }
  }
  work=work.filter(g=>groupSize(g)>0);
  if(JSON.stringify(work)===before)return false;
  a.groups=work;return true;
}

// Move n soldiers of one class between groups of the same army. toId null opens a new group.
function moveGroupUnits(a,fromId,toId,type,n){
  if(!a||!groupClassOrder.includes(type)||!Number.isSafeInteger(n)||n<1||fromId===toId)return false;
  reconcileGroups(a);
  const from=a.groups.find(g=>g.id===fromId);
  if(!from||from.units[type]<n)return false;
  const limit=groupLimit(a.level);let to;
  if(toId==null){
    if(a.groups.length>=groupSlots(a.level))return false;
    let id=1;while(a.groups.some(g=>g.id===id))id++;
    to={id,units:groupEmptyUnits()};
  }else{
    to=a.groups.find(g=>g.id===toId);
    if(!to)return false;
  }
  if(groupSize(to)+n>limit)return false;
  from.units[type]-=n;to.units[type]+=n;
  if(toId==null)a.groups.push(to);
  if(!groupSize(from))a.groups.splice(a.groups.indexOf(from),1);
  return true;
}

// One short line per group for army panels.
function groupSummary(a){
  reconcileGroups(a);
  const limit=groupLimit(a.level);
  return (a.groups||[]).map(g=>'Group '+g.id+' · '+groupClassOrder.filter(k=>g.units[k]>0).map(k=>g.units[k]+' '+k).join(', ')+' · '+groupSize(g)+'/'+limit);
}

// Save validation: shape only. Counts that disagree with army.units are repaired on load.
function validateArmyGroups(a,check){
  const gs=a.groups;
  check(Array.isArray(gs)&&gs.length<=6);
  const ids=new Set();
  for(const g of gs){
    check(g&&typeof g==='object'&&Number.isSafeInteger(g.id)&&g.id>0&&!ids.has(g.id)&&g.units&&typeof g.units==='object');
    ids.add(g.id);
    check(Object.keys(g.units).length===4&&groupClassOrder.every(k=>Number.isSafeInteger(g.units[k])&&g.units[k]>=0));
  }
}

if(typeof module!=='undefined')module.exports={groupSlots,groupLimit,groupSize,reconcileGroups,moveGroupUnits,groupSummary,validateArmyGroups,groupsConsistent};
