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
const armyLimit=3, commanderMax=10;
const armyNames=['First Army','Second Army','Third Army'];
function emptyArmyUnits(){return {Guard:0,Archer:0,Cavalry:0,Mage:0}}
function commanderCapacity(a){return 10*a.level}
function commanderVictory(a){
 if(!a||forceSize(a)<=0)return;
 a.victories++;const before=a.level;a.level=Math.min(commanderMax,a.level+1);
 if(a.level>before)note('Raids',armyNames[a.id-1]+' commander reached level '+a.level+' · '+commanderCapacity(a)+' soldier capacity.')
}
function makeCommander(id,size=0,at=capitalIndex()){
 return {id,level:Math.max(1,Math.ceil(size/10)),victories:0,units:emptyArmyUnits(),armyAt:at}
}
function ensureCommanders(){
 const f=frontier();
 if(Array.isArray(f.armies))return f.armies;
 const roster={...troops()},total=s.realm.army,oldSecond=f.second;
 f.armies=[];
 // Old field formations retain their positions, their allocated soldiers and
 // their route when possible. Extra legacy troops stay in capital reserves.
 if(total>0){
  const old=[{size:Math.max(0,total-(oldSecond?.size||0)),at:f.armyAt,goal:f.goal,travel:f.travel},...(oldSecond?[{size:oldSecond.size,at:oldSecond.armyAt,goal:oldSecond.goal,travel:oldSecond.travel}]:[])];
  for(let k=0;k<old.length;k++){
   const data=old[k],size=Math.min(100,data.size);if(!size)continue;
   const a=makeCommander(k+1,size,data.at??capitalIndex());let left=size;
   // Preserve the former cavalry-first split assignment.
   const pool=k===0&&oldSecond?Object.fromEntries(Object.keys(roster).map(type=>[type,roster[type]])):roster;
   if(k===0&&oldSecond){
    let n=oldSecond.size;for(const type of ['Cavalry','Guard','Archer','Mage']){const reserved=Math.min(n,pool[type]);pool[type]-=reserved;n-=reserved}
   }
   for(const type of ['Cavalry','Guard','Archer','Mage']){const n=Math.min(left,pool[type]);a.units[type]=n;roster[type]-=n;left-=n}
   if(data.goal!=null){a.goal=data.goal;if(data.travel!=null)a.travel=data.travel}
   f.armies.push(a);
  }
  if(f.band?.round){const id=f.band.force===2?2:1;if(f.armies.some(a=>a.id===id))f.band.force=id;else{f.band.round=0;delete f.band.force}}
 }
 delete f.second;delete f.armyAt;delete f.goal;delete f.travel;
 return f.armies
}
function fieldArmies(){return ensureCommanders()}
function selectedArmy(){
 const list=fieldArmies();return list.find(a=>a.id===strategic.armyId)||list[0]
}
function forceSize(force){return force?Object.values(force.units||{}).reduce((n,x)=>n+x,0):0}
function forcePosition(force){return force?.armyAt??capitalIndex()}
function engagedArmy(){const f=s.frontier;return fieldArmies().find(a=>a.id===(f?.band?.force||1))}
function stationed(id){return fieldArmies().reduce((sum,a)=>sum+(forcePosition(a)===id?forceSize(a):0),0)}
function reserveUnits(){
 const r={...troops()};for(const a of fieldArmies())for(const k of classes)r[k]-=a.units[k];return r
}
function reconcileForces(){
 const list=fieldArmies(),pool={...troops()};
 for(const a of list){
  for(const k of classes){a.units[k]=Math.min(a.units[k],Math.max(0,pool[k]));pool[k]-=a.units[k]}
  if(!forceSize(a)){clearMarch(a);a.armyAt=capitalIndex();if(s.frontier?.band?.force===a.id){s.frontier.band.round=0;delete s.frontier.band.force}}
 }
}
function canManageArmy(a){return !!a&&fieldArmies().includes(a)&&forcePosition(a)===capitalIndex()&&a.goal==null&&!(s.frontier?.band?.round&&engagedArmy()===a)}
function createCommander(){
 const list=fieldArmies();if(list.length>=armyLimit)return false;
 const id=[1,2,3].find(n=>!list.some(a=>a.id===n));list.push(makeCommander(id));strategic.armyId=id;return true
}
function assignReserve(a,type,n){
 if(!canManageArmy(a)||!classes.includes(type)||!Number.isInteger(n)||n<=0||n>reserveUnits()[type]||forceSize(a)+n>commanderCapacity(a))return false;
 a.units[type]+=n;return true
}
function releaseReserve(a,type,n){
 if(!canManageArmy(a)||!classes.includes(type)||!Number.isInteger(n)||n<=0||n>a.units[type])return false;
 a.units[type]-=n;return true
}
function selectNextArmy(){
 const list=fieldArmies();if(list.length){const at=list.indexOf(selectedArmy());strategic.armyId=list[(at+1)%list.length].id}updateWorldView(true)
}
function armyControls(){
 const manage=$('splitArmy'),select=$('selectArmy'),list=fieldArmies(),a=selectedArmy();
 manage.hidden=false;manage.disabled=false;manage.textContent='Armies '+list.length+'/'+armyLimit;
 select.hidden=!a;
 if(a){const label=armyNames[a.id-1]+' · Lv '+a.level+' · '+forceSize(a)+'/'+commanderCapacity(a)+' ⇄';if(select.textContent!==label)select.textContent=label;select.setAttribute('aria-label',label+' Switch armies');}
}
function reorganize(){showArmyManagement()}
function showArmyManagement(){
 const list=fieldArmies(),world=s;
 let dialog=$('commanderDialog');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='commanderDialog';dialog.setAttribute('aria-label','Army commanders');dialog.style.cssText='width:min(92vw,460px);max-height:85vh;overflow:auto;background:#20352b;color:#f3e6c9;border:1px solid #89906b;border-radius:12px;padding:14px';document.body.append(dialog)}
 dialog.dataset.snapshot=commandSnapshot();
 dialog.replaceChildren();
 const title=document.createElement('h2');title.textContent='Town Hall · Armies '+list.length+'/'+armyLimit;dialog.append(title);
 const reserves=document.createElement('p');reserves.textContent='Capital reserves · '+Object.entries(reserveUnits()).map(([k,n])=>k+' '+n).join(' · ')+'. Each victory raises commander level by one (max 10).';dialog.append(reserves);
 const add=(root,label,fn,disabled=false)=>{const b=button(root,label,()=>{if(s!==world){dialog.close();return}fn()});b.disabled=disabled;return b};
 add(dialog,'Create army · Level 1 / 10 soldiers',()=>{if(createCommander()){stats();showArmyManagement()}},list.length>=armyLimit);
 for(const a of list){
  const row=document.createElement('section');row.style.cssText='border-top:1px solid #76846b;padding:10px 0';dialog.append(row);
  const h=document.createElement('strong');h.textContent=armyNames[a.id-1]+' · Commander Lv '+a.level+' · '+forceSize(a)+'/'+commanderCapacity(a)+' soldiers';row.append(h);
  const p=document.createElement('p');p.textContent=a.victories+' victories · '+(forcePosition(a)===capitalIndex()?'Capital':'Region '+forcePosition(a))+(a.goal!=null?' · Marching':'')+' · '+Object.entries(a.units).map(([k,n])=>k+' '+n).join(' · ');row.append(p);
  add(row,'Select on World map',()=>{strategic.armyId=a.id;dialog.close();setWorldView(true);updateWorldView(true)},!forceSize(a));
  if(!canManageArmy(a)){row.append('Return to the Town Hall to change this roster.');continue}
  for(const type of classes){
   const line=document.createElement('div');line.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:2px';line.append(type+' ');
   const room=commanderCapacity(a)-forceSize(a),available=reserveUnits()[type],n=Math.min(10,room,available),recruit=Math.min(10,room);
   add(line,'Assign '+(n||1),()=>{if(assignReserve(a,type,n)){stats();showArmyManagement()}},!n);
   add(line,'Recruit 1',()=>{enlist(type,1,null,a);showArmyManagement()},!room);
   if(TEST_RECRUIT&&recruit>1)add(line,'Recruit '+recruit,()=>{enlist(type,recruit,null,a);showArmyManagement()});
   add(line,'−1',()=>{if(releaseReserve(a,type,1)){stats();showArmyManagement()}},!a.units[type]);row.append(line)
  }
 }
 add(dialog,'Close',()=>dialog.close());if(!dialog.open)dialog.showModal()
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

const travelHours={infantry:6,cavalry:3,scout:1.5};
function armyComposition(force){return force?.units||emptyArmyUnits()}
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
    scout.progress=(scout.progress||0)+1;
    if(scout.progress<travelHours.scout*2)continue;
    scout.progress=0;scout.at=next;refreshWorldSight();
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
  return ' · Scouts '+active.length+'/'+cap+' · '+active.map(a=>(a.returning?'Returning':'Outbound')+' ~'+journeyLabel(Math.max(0,(scoutTravelETA(a.at,a.returning?capitalIndex():a.goal)||0)-(a.progress||0)/2))).join(', ')
}

function marchBusy(){
  const q=s.realm;
  return !forceSize(selectedArmy())||q?.expedition||(q.battle&&!q.battle.done)||(s.frontier?.band?.round&&selectedArmy()===engagedArmy());
}
function orderMarch(id){
  if(marchBusy()||!marchPath(id))return;
  const f=selectedArmy();if(!f)return;
  if(id===(f.armyAt??capitalIndex()))clearMarch(f);
  else if(f.goal!==id){f.goal=id;delete f.travel}
  updateWorldView(true);
}
function advanceArmy(){
  const f=s.frontier;
  if(!f)return;
  const recall=!s.realm.army||s.realm.expedition||s.realm.battle&&!s.realm.battle.done;
  for(const army of fieldArmies()){
    if(recall||!forceSize(army)){clearMarch(army);army.armyAt=capitalIndex();continue}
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
  if(army){const u=armyComposition(army);info.push(armyNames[army.id-1]+' · Lv '+army.level+' · '+forceSize(army)+'/'+commanderCapacity(army)+' · '+u.Cavalry+' mounted · '+marchHours(army)+'h/region');}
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
  if(f.armies!==undefined){
    check(Array.isArray(f.armies)&&f.armies.length<=3&&f.second===undefined&&f.goal===undefined&&f.armyAt===undefined&&f.travel===undefined);
    const sum=emptyArmyUnits(),ids=new Set();
    for(const a of f.armies){
      check(a&&[1,2,3].includes(a.id)&&!ids.has(a.id)&&Number.isInteger(a.level)&&a.level>=1&&a.level<=10&&Number.isSafeInteger(a.victories)&&a.victories>=0&&a.units&&classes.every(k=>Number.isSafeInteger(a.units[k])&&a.units[k]>=0)&&Object.keys(a.units).length===4);
      ids.add(a.id);check(forceSize(a)<=commanderCapacity(a));for(const k of classes)sum[k]+=a.units[k];
    }
    const roster=v.realm?.units||{Guard:v.realm?.army||0,Archer:0,Cavalry:0,Mage:0};
    check(classes.every(k=>sum[k]<=roster[k])&&Object.values(sum).reduce((a,b)=>a+b,0)<=(v.realm?.army||0));
    if(f.band?.force!==undefined)check(ids.has(f.band.force)&&f.band.round>0&&forceSize(f.armies.find(a=>a.id===f.band.force))>0);
    if(f.band?.round)check(ids.has(f.band.force));
  }else{
    if(f.second!==undefined)check(f.second&&Number.isSafeInteger(f.second.size)&&f.second.size>0&&f.second.size<v.realm?.army);
    if(f.band?.force!==undefined)check(f.band.force===2&&!!f.second&&f.band.round>0);
  }
  for(const a of f.armies||[f,f.second])if(a){
    for(const id of [a.goal,a.armyAt])if(id!==undefined)check(region(id)&&f.known.includes(id)&&!['Ocean','Lake'].includes(g?.cells[id]));
    if(a.travel!==undefined)check(a.goal!=null&&Number.isInteger(a.travel)&&a.travel>=0&&a.travel<6);
  }
  if(f.intel!==undefined){
    const q=f.intel;check(q&&typeof q==='object'&&!Array.isArray(q)&&q.homes&&typeof q.homes==='object'&&!Array.isArray(q.homes));
    for(const [id,o] of Object.entries(q.homes))check(String(+id)===id&&region(+id)&&f.known.includes(+id)&&o&&typeof o.name==='string'&&o.name.length<=120&&Number.isSafeInteger(o.ai)&&o.ai>=0&&o.ai<(v.factions?.length||0)&&Number.isSafeInteger(o.tick)&&o.tick>=0&&o.tick<=v.tick);
    if(q.deposits!==undefined){
      check(q.deposits&&typeof q.deposits==='object'&&!Array.isArray(q.deposits));
      for(const [id,o] of Object.entries(q.deposits))check(String(+id)===id&&region(+id)&&f.known.includes(+id)&&o&&['gold','stone'].includes(o.kind)&&Number.isSafeInteger(o.remaining)&&o.remaining>=0&&o.remaining<=24&&Number.isSafeInteger(o.tick)&&o.tick>=0&&o.tick<=v.tick);
    }
    if(q.band!=null)check(region(q.band.id)&&f.known.includes(q.band.id)&&Number.isSafeInteger(q.band.tick)&&q.band.tick>=0&&q.band.tick<=v.tick&&Number.isFinite(q.band.hp)&&q.band.hp>0);
  }
  if(f.scouts!==undefined){check(Array.isArray(f.scouts)&&f.scouts.length<=12);
    for(const a of f.scouts)check(a&&region(a.at)&&region(a.goal)&&f.known.includes(a.at)&&!['Ocean','Lake'].includes(g?.cells[a.at])&&typeof a.returning==='boolean'&&[3,3.25,3.5].includes(a.radius)&&(a.progress==null||Number.isInteger(a.progress)&&a.progress>=0&&a.progress<3));}
  if(f.hubs!==undefined){
    check(Array.isArray(f.hubs)&&new Set(f.hubs).size===f.hubs.length);
    for(const id of f.hubs)check(region(id)&&f.known.includes(id)&&!!g?.deposits[id]&&g.homes?.[id]==null&&!f.towns.some(t=>t.id===id));
  }
}
