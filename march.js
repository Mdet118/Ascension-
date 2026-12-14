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
    delete f.armyAt;clearMarch(f);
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

const travelHours={infantry:2,cavalry:1,scout:.5};
function armyComposition(force){
  const roster=troops(),detached=s.frontier?.second;
  const second={Guard:0,Archer:0,Cavalry:0,Mage:0};
  let left=detached?.size||0;
  // Legacy split forces contain headcounts only. Cavalry is allocated to II first.
  for(const type of ['Cavalry','Guard','Archer','Mage']){
    second[type]=Math.min(left,roster[type]||0);left-=second[type]
  }
  if(detached&&force===detached)return second;
  return Object.fromEntries(Object.keys(second).map(type=>[type,Math.max(0,(roster[type]||0)-second[type])]))
}
function marchHours(force){
  const u=armyComposition(force);
  return u.Cavalry>0&&!u.Guard&&!u.Archer&&!u.Mage?travelHours.cavalry:travelHours.infantry
}
function clearMarch(force){if(force){delete force.goal;delete force.travel}}
function marchETA(goal,force=selectedArmy()){
  const path=marchPath(goal,force);if(!path)return null;
  return Math.max(0,path.length*marchHours(force)-(force?.goal===goal?(force.travel||0):0))
}
function journeyLabel(hours){
  if(hours==null)return 'No route';
  const minutes=Math.max(0,Math.round(hours*60)),days=Math.floor(minutes/1440),h=Math.floor(minutes%1440/60),m=minutes%60;
  return [days?days+'d':'',h?h+'h':'',m?m+'m':''].filter(Boolean).join(' ')||'0m'
}
function armyTravelPosition(force){
  const at=forcePosition(force),path=force?.goal!=null?marchPath(force.goal,force):null;
  const next=path?.[0],n=worldWidth(),t=next==null?0:Math.min(.95,(force.travel||0)/marchHours(force));
  return {x:at%n+.5+(next==null?0:(next%n-at%n)*t),y:Math.floor(at/n)+.5+(next==null?0:(Math.floor(next/n)-Math.floor(at/n))*t)}
}
function scoutCapacity(){return Math.min(12,levels('Scout Post'))}
function scoutRadius(){return 2.75+.25*Math.max(1,...s.tiles.filter(t=>t.building==='Scout Post'&&!t.remaining).map(tier))}
function scoutPath(start,goal){
  const n=worldWidth(),known=new Set(s.frontier?.known||[]);
  if(!Number.isInteger(goal)||goal<0||goal>=n*n)return null;
  const queue=[start],prev=new Map([[start,null]]);
  for(const id of queue){
    if(id===goal){const out=[];for(let j=id;j!==start;j=prev.get(j))out.push(j);return out.reverse()}
    for(const next of adjacentRegions(id)){
      if(prev.has(next)||known.has(next)&&['Ocean','Lake'].includes(s.generation?.cells[next]))continue;
      prev.set(next,id);queue.push(next)
    }
  }
  return null
}
function scoutTravelETA(start,goal){const path=scoutPath(start,goal);return path?path.length*travelHours.scout:null}
function scoutETA(goal){return scoutTravelETA(capitalIndex(),goal)}
function sendScout(goal){
  const f=frontier(),eta=scoutETA(goal);
  if(!scoutCapacity()||(f.scouts?.length||0)>=scoutCapacity()||!eta||!spend({food:5,gold:5}))return false;
  (f.scouts??=[]).push({at:capitalIndex(),goal,returning:false,radius:scoutRadius()});
  note('Towns','Scout dispatched toward region '+goal+'; estimated '+journeyLabel(eta)+' outbound.');
  stats();return true
}
function advanceScouts(){
  const f=s.frontier;if(!f?.scouts?.length)return;
  for(let j=f.scouts.length-1;j>=0;j--){
    const scout=f.scouts[j],home=capitalIndex();
    const finish=()=>{f.scouts.splice(j,1);note('Towns','Scout returned to the capital.')};
    if(scout.returning&&scout.at===home){finish();continue}
    if(!scout.returning&&scout.at===scout.goal)scout.returning=true;
    let path=scoutPath(scout.at,scout.returning?home:scout.goal);
    if(!path){scout.returning=true;path=scoutPath(scout.at,home)}
    if(!path?.length){if(scout.at===home)finish();continue}
    const next=path[0];if(['Ocean','Lake'].includes(s.generation?.cells[next])){scout.returning=true;continue}
    scout.at=next;refreshWorldSight();
    if(f.band?.id===next){f.scouts.splice(j,1);note('Raids','A scout was intercepted by bandits in region '+next+'.');continue}
    if(scout.at===scout.goal)scout.returning=true;
    if(scout.returning&&scout.at===home)finish()
  }
}
function scoutOrders(id){
  const button=$('sendScout'),active=s.frontier?.scouts||[],cap=scoutCapacity(),eta=scoutETA(id);
  button.hidden=id===capitalIndex();button.disabled=!cap||active.length>=cap||!eta||(!TEST_UNLIMITED&&(s.r.food<5||s.r.gold<5));
  button.textContent=!cap?'Build Scout Post':active.length>=cap?'Scouts busy':!eta?'No scout route':'Scout · ~'+journeyLabel(eta);
  if(!active.length)return '';
  return ' · Scouts '+active.length+'/'+cap+' · '+active.map(a=>(a.returning?'Returning':'Outbound')+' ~'+journeyLabel(scoutTravelETA(a.at,a.returning?capitalIndex():a.goal))).join(', ')
}

function marchBusy(){
  const q=s.realm;
  return !q?.army||q.expedition||(q.battle&&!q.battle.done)||(s.frontier?.band?.round&&selectedArmy()===engagedArmy());
}
function orderMarch(id){
  if(marchBusy()||!marchPath(id))return;
  const f=selectedArmy()||frontier();
  if(id===(f.armyAt??capitalIndex()))clearMarch(f);
  else if(f.goal!==id){f.goal=id;delete f.travel}
  updateWorldView(true);
}
function advanceArmy(){
  const f=s.frontier;
  if(!f)return;
  const recall=!s.realm.army||s.realm.expedition||s.realm.battle&&!s.realm.battle.done;
  for(const army of fieldArmies()){
    if(recall){clearMarch(army);delete army.armyAt;continue}
    if(army.goal==null){delete army.travel;continue}
    const path=marchPath(army.goal,army);
    if(!path?.length){clearMarch(army);continue}
    army.travel=(army.travel||0)+1;
    if(army.travel<marchHours(army))continue;
    delete army.travel;army.armyAt=path[0];
    if(path.length<=1)clearMarch(army);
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
    button.textContent=local?'Stop':button.disabled?'No route':'Move · '+journeyLabel(marchETA(id,army));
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
  if(s.realm?.army){const u=armyComposition(army);info.push('Army '+forceSize(army)+' · '+u.Cavalry+' mounted · '+marchHours(army)+'h/region');}
  if(army?.goal!=null)info.push('Marching · '+journeyLabel(marchETA(army.goal,army))+' remaining');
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
  for(const a of [f,f.second])if(a?.travel!==undefined)check(a.goal!=null&&Number.isInteger(a.travel)&&a.travel>=0&&a.travel<4);
  if(f.scouts!==undefined){check(Array.isArray(f.scouts)&&f.scouts.length<=12);
    for(const a of f.scouts)check(a&&region(a.at)&&region(a.goal)&&f.known.includes(a.at)&&!['Ocean','Lake'].includes(g?.cells[a.at])&&typeof a.returning==='boolean'&&[3,3.25,3.5].includes(a.radius));}
  if(f.hubs!==undefined){
    check(Array.isArray(f.hubs)&&new Set(f.hubs).size===f.hubs.length);
    for(const id of f.hubs)check(region(id)&&f.known.includes(id)&&!!g?.deposits[id]&&g.homes?.[id]==null&&!f.towns.some(t=>t.id===id));
  }
}
