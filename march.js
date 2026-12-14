'use strict';

// New worlds only. Home regions are explicit save data, never inferred from
// current faction counts when a legacy world is loaded.
function seedHomes(cells,n,count,random){
  const land=[];
  cells.forEach((type,id)=>{
    if(!['Ocean','Lake'].includes(type)&&Math.max(Math.abs(id%n-n/2),Math.abs(Math.floor(id/n)-n/2))>2)land.push(id);
  });
  const homes={};
  for(let i=0;i<count&&land.length;i++){
    homes[land.splice(Math.floor(random()*land.length),1)[0]]=i;
  }
  return homes;
}
function adjacentRegions(id){
  const n=worldWidth(),out=[];
  if(id>=n)out.push(id-n);
  if(id+n<n*n)out.push(id+n);
  if(id%n)out.push(id-1);
  if(id%n<n-1)out.push(id+1);
  return out;
}
// Army I retains the legacy frontier coordinates. Army II is an allocation
// of the same roster, never an additional source of soldiers.
function fieldArmies(){
  const f=s.frontier;
  return f?.second?[f,f.second]:[f];
}
function selectedArmy(){
  return strategic.second&&s.frontier?.second||s.frontier;
}
function forceSize(force){
  const detached=s.frontier?.second;
  return detached&&force===detached?detached.size:(s.realm?.army||0)-(detached?.size||0);
}
function forcePosition(force){
  return force?.armyAt??capitalIndex();
}
function engagedArmy(){
  return s.frontier?.band?.force===2?s.frontier.second:s.frontier;
}
function stationed(id){
  return fieldArmies().reduce((sum,a)=>sum+(forcePosition(a)===id?forceSize(a):0),0);
}
function reconcileForces(){
  const f=s.frontier;
  if(!f)return;
  if(!s.realm.army){
    delete f.armyAt;delete f.goal;
    if(f.band){f.band.round=0;delete f.band.force}
  }
  if(!f.second)return;
  if(s.realm.army>=2){
    f.second.size=Math.min(f.second.size,s.realm.army-1);
    return;
  }
  if(f.band?.force===2){f.band.round=0;delete f.band.force}
  delete f.second;
  strategic.second=false;
}
function canReorganize(){
  const f=s.frontier;
  return s.realm?.army>=2&&!marchBusy()&&!f?.band?.round&&f?.goal==null&&
    (!f?.second||(f.second.goal==null&&forcePosition(f)===forcePosition(f.second)));
}
function reorganize(){
  if(!canReorganize())return;
  const f=frontier();
  if(f.second)delete f.second;
  else f.second={size:Math.floor(s.realm.army/2),armyAt:forcePosition(f)};
  strategic.second=!!f.second;
  updateWorldView(true);
}
function armyControls(){
  const split=$('splitArmy'),select=$('selectArmy'),second=s.frontier?.second;
  split.hidden=!(s.realm?.army>=2);
  split.disabled=!canReorganize();
  const action=second?'Reunite':'Split army';
  if(split.textContent!==action)split.textContent=action;
  select.hidden=!second;
  if(second){
    const a=selectedArmy();
    const label=(a===second?'II':'I')+' · '+forceSize(a)+' ⇄';
    if(select.textContent!==label)select.textContent=label;
    select.setAttribute('aria-label','Army '+(a===second?'II':'I')+', '+forceSize(a)+' troops. Switch armies');
  }
}
function marchPath(goal,force=selectedArmy()){
  const start=forcePosition(force),land=new Set(s.frontier?.known||[]);
  const queue=[start],prev=new Map([[start,null]]);
  for(const id of queue){
    if(id===goal){
      const path=[];
      for(let i=id;i!==start;i=prev.get(i))path.push(i);
      return path.reverse();
    }
    for(const next of adjacentRegions(id)){
      if(!land.has(next)||prev.has(next)||['Ocean','Lake'].includes(s.generation?.cells[next]))continue;
      prev.set(next,id);queue.push(next);
    }
  }
  return null;
}
function marchBusy(){
  const q=s.realm;
  return !q?.army||q.expedition||(q.battle&&!q.battle.done)||(s.frontier?.band?.round&&selectedArmy()===engagedArmy());
}
function orderMarch(id){
  if(marchBusy()||!marchPath(id))return;
  const f=selectedArmy()||frontier();
  if(id===(f.armyAt??capitalIndex()))delete f.goal;
  else f.goal=id;
  updateWorldView(true);
}
function advanceArmy(){
  const f=s.frontier;
  if(!f)return;
  const recall=!s.realm.army||s.realm.expedition||s.realm.battle&&!s.realm.battle.done;
  for(const army of fieldArmies()){
    if(recall){delete army.goal;delete army.armyAt;continue}
    if(army.goal==null)continue;
    const path=marchPath(army.goal,army);
    if(path?.length)army.armyAt=path[0];
    if(!path||path.length<=1)delete army.goal;
  }
}
function placeHub(id){
  const f=s.frontier,vein=s.generation?.deposits[id];
  if(!f||marchBusy()||forcePosition(selectedArmy())!==id||!vein?.remaining||f.hubs?.includes(id)||
     f.towns.some(t=>t.id===id)||f.band?.id===id||s.generation.homes?.[id]!=null)return;
  if(!spend({wood:15,stone:5}))return;
  (f.hubs??=[]).push(id);
  note('Towns','Claimed region '+id+' and opened a '+vein.kind+' hub.');
  stats();
}
function hubDay(){
  for(const id of s.frontier?.hubs||[]){
    const vein=s.generation.deposits[id];
    if(vein.remaining>0){
      s.r[vein.kind]++;
      if(!--vein.remaining)note('Towns','Hub '+id+' exhausted its deposit.');
    }
  }
}
function territory(id){
  const f=s.frontier;
  if(id===capitalIndex()||f?.towns.some(t=>t.id===id)||f?.hubs?.includes(id))
    return {color:s.kingdom?.color||'#ffcf6a',name:s.kingdom?.name||'Capital'};
  const ai=s.generation?.homes?.[id];
  if(ai!=null)return {color:'hsl('+((ai*137+8)%360)+' 76% 59%)',name:s.factions[ai].name};
}
function worldOrders(id){
  armyControls();
  const f=s.frontier,army=selectedArmy(),local=id===forcePosition(army);
  const button=$('march'),hub=$('claimHub'),vein=s.generation?.deposits[id];
  const known=strategic.pending===null, visible=isRegionVisible(id);
  button.hidden=!known||!!marchBusy()||(local&&army?.goal==null)||(visible&&id===f?.band?.id);
  if(!button.hidden){
    button.disabled=!marchPath(id);
    button.textContent=local?'Stop':button.disabled?'No route':'Move';
  }
  hub.hidden=!known||!visible||!local||!vein?.remaining||!!territory(id)||!!marchBusy()||id===f?.band?.id;
  if(!hub.hidden){
    hub.disabled=!TEST_UNLIMITED&&(s.r.wood<15||s.r.stone<5);
    hub.textContent=TEST_UNLIMITED?'Claim hub':'Hub · 15 wood + 5 stone';
  }
  if(!known)return '';
  const info=[];
  if(visible&&strategic.scale<=36)info.push('Territory · '+(territory(id)?.name||'Unclaimed'));
  if(visible&&vein)info.push((f?.hubs?.includes(id)?'Hub · ':'')+vein.kind+' '+vein.remaining);
  if(s.realm?.army&&local)info.push('Army '+forceSize(army));
  if(army?.goal===id)info.push('Marching');
  return info.length?' · '+info.join(' · '):'';
}
function validateMarch(v,check,region){
  const g=v.generation,f=v.frontier;
  if(g?.homes!==undefined){
    check(g.homes&&typeof g.homes==='object'&&!Array.isArray(g.homes));
    for(const [id,ai] of Object.entries(g.homes))
      check(String(Number(id))===id&&region(+id)&&Number.isInteger(ai)&&!!v.factions[ai]);
  }
  if(!f)return;
  if(f.second!==undefined){
    check(f.second&&Number.isSafeInteger(f.second.size)&&f.second.size>0&&f.second.size<v.realm?.army);
  }
  if(f.band?.force!==undefined)check(f.band.force===2&&!!f.second&&f.band.round>0);
  for(const id of [f.goal,f.armyAt,f.second?.goal,f.second?.armyAt])if(id!==undefined)check(region(id)&&f.known.includes(id)&&!['Ocean','Lake'].includes(g?.cells[id]));
  if(f.hubs!==undefined){
    check(Array.isArray(f.hubs)&&new Set(f.hubs).size===f.hubs.length);
    for(const id of f.hubs)check(region(id)&&f.known.includes(id)&&!!g?.deposits[id]&&g.homes?.[id]==null&&!f.towns.some(t=>t.id===id));
  }
}
