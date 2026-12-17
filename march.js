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
function armyDisplayName(a){return a?.name||armyNames[(a?.id||1)-1]}
function validArmyName(name){return typeof name==='string'&&name.trim()===name&&name.length>=1&&name.length<=32&&!/[\x00-\x1f\x7f]/.test(name)}
function renameArmy(a,name){if(!fieldArmies().includes(a)||typeof name!=='string')return false;name=name.trim();if(!validArmyName(name))return false;a.name=name;return true}
function transferArmy(a,type,delta){if(!Number.isSafeInteger(delta)||delta===0)return false;return delta>0?assignReserve(a,type,delta):releaseReserve(a,type,-delta)}
function emptyArmyUnits(){return {Guard:0,Archer:0,Cavalry:0,Mage:0}}
// An army can fill every group slot its commander has: 3 groups of 30 at level 1, 6 groups of 100 at level 10.
function commanderCapacity(a){return typeof groupSlots==='function'?groupSlots(a.level)*groupLimit(a.level):10*a.level}
function commanderVictory(a){
 if(!a||forceSize(a)<=0)return;
 a.victories++;const before=a.level;a.level=Math.min(commanderMax,a.level+1);
 if(a.level>before)note('Raids',armyDisplayName(a)+' commander reached level '+a.level+' · '+commanderCapacity(a)+' soldier capacity.')
}
function makeCommander(id,size=0,at=capitalIndex()){
 return {id,level:Math.max(1,Math.ceil(size/10)),victories:0,units:emptyArmyUnits(),armyAt:at}
}
function ensureCommanders(){
 const f=frontier();
 if(Array.isArray(f.armies)){if(typeof reconcileGroups==='function')for(const a of f.armies)reconcileGroups(a);return f.armies}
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
 if(typeof reconcileGroups==='function')for(const a of f.armies)reconcileGroups(a);
 return f.armies
}
function fieldArmies(){return ensureCommanders()}
function selectedArmy(){
 const list=fieldArmies();return list.find(a=>a.id===strategic.armyId)||list[0]
}
function forceSize(force){return force?Object.values(force.units||{}).reduce((n,x)=>n+x,0):0}
function armyHP(a){
  return Object.entries(a.units).reduce((sum,[type,count])=>sum+unitStats[type].hp*count,0);
}
function deployed(a){return a.goal!=null||forcePosition(a)!==capitalIndex()}
function forcePosition(force){return force?.armyAt??capitalIndex()}
function engagedArmy(){const f=s.frontier;return fieldArmies().find(a=>a.id===(f?.band?.force||1))}
function stationed(id){return fieldArmies().reduce((sum,a)=>sum+(forcePosition(a)===id?forceSize(a):0),0)}
function reserveUnits(){
 const r={...troops()};for(const a of fieldArmies())for(const k of classes)r[k]-=a.units[k];return r
}
// The watch is local militia. Unassigned trained troops also defend the capital.
function capitalGarrison(){
 const hall=s.tiles?.find(t=>t.building==='Hall');
 const watch=hall?.building==='Hall'?1+(hall.level||1):2;
 const units=s.realm?.units?reserveUnits():{};
 return {watch,units,count:Object.values(units).reduce((sum,n)=>sum+n,0)};
}
function reconcileForces(){
 const list=fieldArmies(),pool={...troops()};
 for(const a of list){
  for(const k of classes){a.units[k]=Math.min(a.units[k],Math.max(0,pool[k]));pool[k]-=a.units[k]}
  if(!forceSize(a)){clearMarch(a);delete a.blockade;a.armyAt=capitalIndex();if(s.frontier?.band?.force===a.id){s.frontier.band.round=0;delete s.frontier.band.surround;delete s.frontier.band.force}}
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
 if(a){const label=armyDisplayName(a)+' · Lv '+a.level+' · '+forceSize(a)+'/'+commanderCapacity(a)+' ⇄';if(select.textContent!==label)select.textContent=label;select.setAttribute('aria-label',label+' Switch armies');}
}
function reorganize(){showArmyManagement()}
function showArmyManagement(){
 const list=fieldArmies(),world=s;
 let dialog=$('commanderDialog');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='commanderDialog';dialog.setAttribute('aria-label','Army commanders');dialog.style.cssText='width:min(92vw,460px);max-height:85vh;overflow:auto;background:#20352b;color:#f3e6c9;border:1px solid #89906b;border-radius:12px;padding:14px';document.body.append(dialog)}
 dialog.dataset.snapshot=commandSnapshot();
 dialog.replaceChildren();
 const title=document.createElement('h2');title.textContent='Town Hall · Armies '+list.length+'/'+armyLimit;dialog.append(title);
 const g=capitalGarrison();
 const header=document.createElement('h3');
 header.textContent='Capital garrison · '+(g.watch+g.count);
 const reserves=document.createElement('p');
 reserves.textContent='Town watch '+g.watch+' · '+Object.entries(g.units).map(([k,n])=>k+' '+n).join(' · ')+
   '. Unassigned troops defend the city. Stationed armies join them. Upgrade the Hall to grow the watch. Commanders gain a level per victory (max 10).';
 dialog.append(header,reserves);
 const queue=document.createElement('section');queue.className='trainingQueue';dialog.append(queue);
 const add=(root,label,fn,disabled=false)=>{const b=button(root,label,()=>{if(s!==world){dialog.close();return}fn()});b.disabled=disabled;return b};
 dialog.append('Train troops at the Barracks, Archery Range, Stable or Mage Tower. Completed troops join the garrison first.');
 add(dialog,'Create army · Level 1 / 10 soldiers',()=>{if(createCommander()){stats();showArmyManagement()}},list.length>=armyLimit);
 for(const a of list){
  const row=document.createElement('section');row.style.cssText='border-top:1px solid #76846b;padding:10px 0';dialog.append(row);
  const h=document.createElement('strong');h.textContent=armyDisplayName(a)+' · Commander Lv '+a.level+' · '+forceSize(a)+'/'+commanderCapacity(a)+' soldiers';row.append(h);
  const nameField=document.createElement('input');nameField.type='text';nameField.maxLength=32;nameField.value=armyDisplayName(a);nameField.setAttribute('aria-label','Army name');nameField.style.cssText='width:95%;min-height:36px';row.append(nameField);
  add(row,'Save army name',()=>{if(renameArmy(a,nameField.value)){stats();showArmyManagement()}else say('Enter a name of 1–32 characters.')});
  const p=document.createElement('p');p.textContent=a.victories+' victories · '+(forcePosition(a)===capitalIndex()?'Capital':'Region '+forcePosition(a))+(a.goal!=null?' · Marching':'')+' · '+Object.entries(a.units).map(([k,n])=>k+' '+n).join(' · ');row.append(p);
  if(typeof groupSummary==='function'&&forceSize(a)){
   const head=document.createElement('div');head.textContent='Groups '+groupSummary(a).length+'/'+groupSlots(a.level)+' · up to '+groupLimit(a.level)+' soldiers each';row.append(head);
   for(const text of groupSummary(a)){const line=document.createElement('div');line.textContent=text;row.append(line)}
  }
  add(row,'Select on World map',()=>{strategic.armyId=a.id;dialog.close();setWorldView(true);updateWorldView(true)},!forceSize(a));
  if(!canManageArmy(a)){row.append('Return to the Town Hall to change this roster.');continue}
  for(const type of classes){
   const line=document.createElement('div');line.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:2px';line.append(type+' ');
   const room=commanderCapacity(a)-forceSize(a),available=reserveUnits()[type],max=Math.max(0,Math.min(room,available)),min=-a.units[type];
   const range=document.createElement('input'),quantity=document.createElement('input'),label=document.createElement('span');
   range.type='range';range.min=quantity.min=String(min);range.max=quantity.max=String(max);range.step=quantity.step='1';range.value=quantity.value='0';range.style.width='100%';range.setAttribute('aria-label',type+' transfer; left returns to garrison, right adds to army');
   quantity.type='number';quantity.inputMode='numeric';quantity.setAttribute('aria-label',type+' transfer quantity');quantity.style.width='80px';
   const apply=add(line,'Confirm transfer',()=>{if(transferArmy(a,type,Number(quantity.value))){stats();showArmyManagement()}else say('Check garrison availability and commander capacity.')},true);
   const sync=value=>{const n=Math.max(min,Math.min(max,Math.trunc(Number(value)||0)));range.value=quantity.value=String(n);label.textContent=n>0?'Add '+n+' from garrison':n<0?'Return '+(-n)+' to garrison':'No change · '+available+' available';apply.disabled=!n;};
   range.oninput=()=>sync(range.value);quantity.onchange=()=>sync(quantity.value);
   range.disabled=quantity.disabled=min===max;line.append(range,quantity,label,apply);sync(0);row.append(line)
  }
 }
 add(dialog,'Close',()=>dialog.close());renderTraining();if(!dialog.open)dialog.showModal()
}
function marchPath(goal,force=selectedArmy()){
  const start=forcePosition(force),land=fogEnabled?new Set(s.frontier?.known||[]):mapSight();
  const queue=[start],prev=new Map([[start,null]]);
  for(const id of queue){
    if(id===goal){
      const path=[];
      for(let i=id;i!==start;i=prev.get(i))path.push(i);
      return path.reverse();
    }
    for(const next of adjacentRegions(id)){
      if(!land.has(next)||prev.has(next)||!worldPassable(next))continue;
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
function clearMarch(force){if(force){delete force.goal;delete force.travel;delete force.patrolFrom;delete force.pursuit;delete force.withdrawing}}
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
      if(prev.has(next)||known.has(next)&&!worldPassable(next))continue;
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
    const next=path[0];if(!worldPassable(next)){scout.returning=true;continue}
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

function marchBusy(force=selectedArmy()){
  const q=s.realm;
  return !forceSize(force)||q?.expedition||(q?.battle&&!q.battle.done)||(s.frontier?.band?.round&&force===engagedArmy());
}
// Save only a committed itinerary so its destination and route remain valid
// if the player restores fog while troops are travelling.
function chartMarch(path){
  if(fogEnabled||!path)return;
  const f=frontier(),known=new Set(f.known);
  for(const id of path)if(!known.has(id))f.known.push(id);
}
function orderMarch(id,force=selectedArmy(),patrol=false){
  if(!fieldArmies().includes(force)||marchBusy(force))return false;
  const path=marchPath(id,force);
  if(!path)return false;
  if(path.length&&!deployed(force))force.departureHP=armyHP(force);
  chartMarch(path);
  delete force.patrolFrom;
  delete force.pursuit;
  if(patrol&&path.length)force.patrolFrom=forcePosition(force);
  if(id===forcePosition(force))clearMarch(force);
  else if(force.goal!==id){
    // Redirecting farther along the same road preserves partial travel.
    const next=force.goal==null?null:marchPath(force.goal,force)?.[0];
    if(next!==path[0])delete force.travel;
    delete force.blockade;
    force.goal=id;
  }
  updateWorldView(true);return true;
}
function sendArmyChoices(id){
  return fieldArmies().filter(a=>!marchBusy(a)&&marchPath(id,a)&&(forcePosition(a)!==id||a.goal!=null));
}
function showSendArmy(id){
  const world=s;let dialog=$('sendArmyDialog');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='sendArmyDialog';dialog.setAttribute('aria-label','Send army');dialog.style.cssText='width:min(92vw,420px);max-height:80vh;overflow:auto;background:#20352b;color:#f3e6c9;border:1px solid #89906b;border-radius:12px;padding:14px';document.body.append(dialog)}
  dialog.replaceChildren();
  const title=document.createElement('h2');title.textContent='Send army · Region '+id;dialog.append(title);
  const choices=sendArmyChoices(id);
  for(const a of fieldArmies()){
    const available=choices.includes(a),eta=marchETA(id,a);
    const label=armyDisplayName(a)+' · '+forceSize(a)+' troops · '+(available?(forcePosition(a)===id?'Halt here':journeyLabel(eta)):forcePosition(a)===id&&a.goal==null?'Already here':marchBusy(a)?'Unavailable':'No route');
    const control=button(dialog,label,()=>{if(s!==world){dialog.close();return}if(!sendArmyChoices(id).includes(a))return showSendArmy(id);strategic.armyId=a.id;if(orderMarch(id,a))dialog.close()});
    control.style.cssText='display:block;width:100%;min-height:44px;margin:6px 0';control.disabled=!available;
  }
  if(!choices.length){const msg=document.createElement('p');msg.textContent='No available army has a known land route to this region.';dialog.append(msg)}
  button(dialog,'Cancel',()=>dialog.close());if(!dialog.open)dialog.showModal();
}
const warCampCost={wood:30,stone:15};
const warCampDefenseMultiplier=1.1;
function hasWarCamp(id){return (s.frontier?.camps||[]).includes(id)}
function campStaffed(id){
  return (s.frontier?.armies||[]).some(a=>a.goal==null&&a.armyAt===id&&forceSize(a)>0);
}
function stationedForces(id){return fieldArmies().filter(a=>forceSize(a)>0&&forcePosition(a)===id&&a.goal==null)}
function blockadingForces(id){
  return isChokepoint(id)?stationedForces(id).filter(a=>a.blockade===true):[];
}
function isBlockaded(id){return blockadingForces(id).length>0}
function toggleBlockade(id){
  if(!isChokepoint(id)||!s.frontier?.known.includes(id))return false;
  const armies=stationedForces(id),active=isBlockaded(id);
  if(!armies.length||(!active&&s.frontier.band?.id===id))return false;
  for(const a of armies){if(active)delete a.blockade;else a.blockade=true}
  note('Raids',worldLandmark(id)+(active?' blockade lifted.':' blockaded by stationed armies.'));
  stats();return true;
}
function forceDefense(force){
  const base=Object.entries(force?.units||{}).reduce((n,[type,count])=>n+count*unitStats[type].hp*raidArmor(type)/100/10,0);
  return base*(force?.goal==null&&hasWarCamp(forcePosition(force))?warCampDefenseMultiplier:1);
}
function openCampLand(id){
  const f=s.frontier,biome=s.generation?.cells[id];
  return !!f&&f.known.includes(id)&&id!==capitalIndex()&&!!biome&&worldPassable(id)&&biome!=='Bridge'&&!f.towns.some(t=>t.id===id)&&!f.hubs?.includes(id)&&s.generation?.homes?.[id]==null;
}
function campBlock(id){
  if(!openCampLand(id))return 'Choose unoccupied explored land';
  if(hasWarCamp(id))return 'War camp already built';
  if(!isRegionVisible(id))return 'Scout or send an army first';
  if(s.frontier.band?.id===id)return 'Clear hostile troops first';
  if(!stationedForces(id).length)return 'Station an army here first';
  if(!TEST_UNLIMITED&&(s.r.wood<warCampCost.wood||s.r.stone<warCampCost.stone))return 'Need 30 wood and 15 stone';
  return '';
}
function buildWarCamp(id){
  if(campBlock(id)||!spend(warCampCost))return false;
  (s.frontier.camps??=[]).push(id);note('Raids','War camp established in region '+id+' · stationed army defense +10%.');stats();return true;
}
// Track only flags visible under the same rules as drawRivalMarches.
function rivalTrack(key,visible){
  const ai=s.factions?.[key-1];
  if(!ai?.power||!s.conquest)return null;
  const m=s.conquest.marches?.find(move=>move.key===key);
  const from=m?.from??ai.fieldAt,to=m?.id??from;
  if(from==null||!visible.has(from)||!visible.has(to))return null;
  return {from,to};
}
function pursuitGoal(a,track){
  // Meet an oncoming column on its road rather than ordering a zero-length march.
  return track.to===forcePosition(a)?track.from:track.to;
}
function pursueRival(a,key){
  const track=rivalTrack(key,fogEnabled?currentSight():mapSight());
  if(!track||!a)return false;
  const goal=pursuitGoal(a,track);
  if(goal===forcePosition(a)||!orderMarch(goal,a))return false;
  a.pursuit=key;
  return true;
}
function interceptMarch(a,next){
  const war=s.conquest,at=forcePosition(a);
  if(!war||war.land[at]!==0)return false;
  const m=war.marches?.find(r=>r.def===undefined&&r.from===next&&r.id===at&&
    war.land[next]===r.key&&s.factions[r.key-1].power>=2);
  if(!m)return false;
  // Opposite directions on one edge. Compare combined progress without rounding.
  if(a.travel*m.duration<(m.eta-s.tick)*marchHours(a))return false;
  // Conquest resolves arrivals immediately after movement. Anchor contact on
  // friendly ground so the normal defense and reinforcement rules apply.
  m.eta=s.tick;
  clearMarch(a);
  say(armyDisplayName(a)+' intercepted '+conquestName(m.key)+' at '+at);
  return true;
}
function advanceArmy(){
  const f=s.frontier;
  if(!f)return;
  const recall=!s.realm.army||s.realm.expedition||s.realm.battle&&!s.realm.battle.done;
  for(const army of fieldArmies()){
    if(recall||!forceSize(army)){clearMarch(army);delete army.blockade;army.armyAt=capitalIndex();continue}
    if(army.goal==null){delete army.travel;continue}
    delete army.blockade;
    if(army.pursuit!=null){
      const track=rivalTrack(army.pursuit,fogEnabled?currentSight():mapSight());
      if(!track){
        clearMarch(army);say(armyDisplayName(army)+' lost sight of the target. Holding position.');continue;
      }
      const target=pursuitGoal(army,track);
      if(target!==army.goal){
        const path=marchPath(target,army);
        if(!path?.length){clearMarch(army);continue}
        if(marchPath(army.goal,army)?.[0]!==path[0])delete army.travel;
        chartMarch(path);
        army.goal=target;
      }
    }
    const path=marchPath(army.goal,army);
    if(!path?.length){clearMarch(army);continue}
    army.travel=(army.travel||0)+1;
    if(interceptMarch(army,path[0]))continue;
    if(army.travel<marchHours(army))continue;
    // A siege's outcome is final before a deadline-equal column enters the city.
    if(typeof siegeArrivalDeferred==='function'&&siegeArrivalDeferred(s.conquest,path[0],s.tick)){
      army.travel=marchHours(army)-1;continue;
    }
    delete army.travel;army.armyAt=path[0];
    if(army.withdrawing!=null)army.withdrawing=army.armyAt;
    // A column cannot march through a friendly region under active attack.
    const contact=s.conquest?.land[army.armyAt]===0&&s.conquest.marches?.find(m=>
      m.id===army.armyAt&&(m.def===0||m.eta<=s.tick)&&
      s.conquest.land[m.from]===m.key&&s.factions[m.key-1].power>=2);
    if(contact){
      clearMarch(army);
      say(armyDisplayName(army)+' intercepted '+conquestName(contact.key)+' at '+army.armyAt);
      continue;
    }
    if(path.length===1){
      if(army.patrolFrom==null)clearMarch(army);
      else [army.goal,army.patrolFrom]=[army.patrolFrom,army.goal];
    }
  }
}
function canReplaceCamp(id){
  return hasWarCamp(id)&&s.frontier.band?.id!==id&&
    stationedForces(id).some(a=>!marchBusy(a));
}
function confirmCampChange(id,kind,cost){
  return canReplaceCamp(id)&&confirm('Replace camp with a '+kind+'? The 10% defense bonus will be lost. '+
    (TEST_UNLIMITED?'Free in test mode.':'Costs '+cost.wood+' wood and '+cost.stone+' stone.'));
}
function placeHub(id,replaceCamp=false){
  const f=s.frontier,vein=s.generation?.deposits[id];
  if((s.conquest&&s.conquest.land[id]!==0)||!f||marchBusy()||forcePosition(selectedArmy())!==id||!vein||f.hubs?.includes(id)||
     (hasWarCamp(id)&&(!replaceCamp||!canReplaceCamp(id)))||
     f.towns.some(t=>t.id===id)||f.band?.id===id||s.generation.homes?.[id]!=null)return;
  if(!spend({wood:15,stone:5}))return;
  if(hasWarCamp(id))f.camps=f.camps.filter(site=>site!==id);
  (f.hubs??=[]).push(id);
  note('Towns','Claimed region '+id+' and opened a '+vein.kind+' hub.');
  stats();
}
// Preserve legacy remaining counts in saves, but deposits are renewable.
function resourceHour(){
  const deposits=s.generation?.deposits;
  if(!deposits)return;
  if(s.conquest)for(const id in deposits){
    const owner=s.conquest.land[id];
    if(owner>0)s.factions[owner-1].wealth++;
  }
  for(const id of s.frontier?.hubs||[]){
    if(deposits[id]&&!(s.conquest?.land[id]>0))s.r[deposits[id].kind]++;
  }
  for(const town of s.frontier?.towns||[]){
    if(deposits[town.id]&&!(s.conquest?.land[town.id]>0))town.stock[deposits[town.id].kind]++;
  }
}
function territory(id){
  const owner=s.conquest?.land[id];
  if(owner>0&&s.generation.deposits?.[id])
    return {color:factionColor(owner-1),name:s.factions[owner-1].name};
  const f=s.frontier;
  if(id===capitalIndex()||f?.towns.some(t=>t.id===id)||f?.hubs?.includes(id))
    return {color:s.kingdom?.color||'#ffcf6a',name:s.kingdom?.name||'Capital'};
  const ai=s.generation?.homes?.[id];
  if(ai!=null)return {color:'hsl('+((ai*137+8)%360)+' 76% 59%)',name:s.factions[ai].name};
}
function worldOrders(id){
  armyControls();
  const f=s.frontier,army=selectedArmy(),local=id===forcePosition(army);
  const button=$('march'),hub=$('claimHub'),camp=$('buildWarCamp'),blockade=$('blockadeCrossing'),vein=s.generation?.deposits[id];
  const known=strategic.pending===null, visible=!fogEnabled||isRegionVisible(id);
  const land=(known||!fogEnabled)&&worldPassable(id);
  for(const slot of ['attack','defend']){
    const aidId='support-'+slot;
    let control=$(aidId);
    if(!control){
      control=document.createElement('button');control.id=aidId;
      control.className=button.className;button.parentNode.append(control);
    }
    const battle=visible&&s.conquest?.marches?.find(m=>m.id===id&&m.def>0);
    control.hidden=!battle;
    if(!battle)continue;
    const side=slot==='attack'?battle.key:battle.def;
    const plan=supportPlan(battle,army,side);
    control.disabled=!plan;
    control.textContent='Join '+conquestName(side)+(plan?' · '+(plan.eta-s.tick)+'h ETA':' · Unavailable');
    control.title=plan?'Arrive before the battle ends':'Select an uncommitted army with a timely friendly route';
    control.onclick=()=>{
      const ok=offerSupport(battle,selectedArmy(),side);
      say(ok?'Support committed. Keep the assigned route and staging position.':'No eligible army or timely friendly route.');
      updateWorldView(true);
    };
  }
  button.hidden=!land||(visible&&id===f?.band?.id);
  if(!button.hidden){button.disabled=false;button.textContent='Send Army'}
  if(blockade){blockade.hidden=!known||!isChokepoint(id);if(!blockade.hidden){const active=isBlockaded(id);blockade.textContent=active?'Lift Blockade':'Blockade Crossing';blockade.disabled=!stationedForces(id).length||(!active&&f?.band?.id===id);blockade.title=blockade.disabled?'Station an army here and clear hostiles first':'Blocks hostile passage; friendly armies can cross';}}
  const block=campBlock(id);
  camp.hidden=!known||(!hasWarCamp(id)&&!openCampLand(id));
  if(!camp.hidden){
    camp.disabled=!!block;
    camp.textContent=hasWarCamp(id)?'War Camp · +10% defense':'Build War Camp';
    camp.title=block||'30 wood, 15 stone · +10% stationed army defense';
  }
  hub.hidden=!!(s.conquest&&s.conquest.land[id]!==0)||!known||!visible||!local||!vein||(hasWarCamp(id)&&!canReplaceCamp(id))||!!territory(id)||!!marchBusy()||id===f?.band?.id;
  if(!hub.hidden){
    hub.disabled=!TEST_UNLIMITED&&(s.r.wood<15||s.r.stone<5);
    hub.textContent=hasWarCamp(id)?'Camp → Hub':TEST_UNLIMITED?'Claim hub':'Hub · 15 wood + 5 stone';
  }
  if(!known)return !fogEnabled&&vein?' · '+vein.kind+' · 1/hour':'';
  const info=[];
  if(visible&&id===capitalIndex()&&s.conquest?.land[id]===0){
    const g=capitalGarrison();
    info.push('Capital garrison · '+g.watch+' watch · '+g.count+' trained');
  }
  if(visible&&s.conquest&&s.conquest.land[id]!==0){
    if(fortifiedSite(s,id)){
      const enemy=s.factions[s.conquest.land[id]-1];
      info.push('Walled city · 12 troops minimum'+(enemy?
        ' · Defense '+rivalDefenseEstimate(enemy,id)+' before reinforcements':''));
    }
    else if(vein)info.push('Guarded resource · 8+ troops required');
  }
  if(isChokepoint(id))info.push(isBlockaded(id)?'BLOCKADED · hostile passage closed':'Strategic crossing · '+(stationedForces(id).length?'Ready to blockade':'Station an army to blockade'));
  if(hasWarCamp(id))info.push(campStaffed(id)?
    'Garrisoned · +10% defense'+(s.generation?.mapId===fixedWorldId?' · Extends influence':''):
    'Empty camp · Station an army');
  else if(!camp.hidden&&block)info.push('Camp: '+block);
  if(visible&&strategic.scale<=36)info.push('Territory · '+(territory(id)?.name||'Unclaimed'));
  if(visible&&vein){
    const owner=s.conquest?.land[id];
    info.push((owner>0?conquestName(owner)+' · ':f?.hubs?.includes(id)?'Hub · ':'')+vein.kind+' · 1/hour');
  }
  if(army){const u=armyComposition(army);info.push(armyDisplayName(army)+' · Lv '+army.level+' · '+forceSize(army)+'/'+commanderCapacity(army)+' · '+u.Cavalry+' mounted · '+marchHours(army)+'h/region');}
  if(army?.goal!=null)info.push((army.pursuit!=null?'Pursuing · ':army.patrolFrom!=null?'Patrolling · ':'Marching · ')+journeyLabel(marchETA(army.goal,army))+' remaining');
  else if(army&&hasWarCamp(forcePosition(army)))info.push('Camp defense '+forceDefense(army).toFixed(1)+' (+10%)');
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
      if(a.name!==undefined)check(validArmyName(a.name));
      if(a.groups!==undefined&&typeof validateArmyGroups==='function')validateArmyGroups(a,check);
      if(a.departureHP!==undefined)check(Number.isSafeInteger(a.departureHP)&&a.departureHP>0&&a.departureHP<=13000);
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
    for(const id of [a.goal,a.armyAt])if(id!==undefined)check(region(id)&&f.known.includes(id)&&worldPassable(id,g));
    if(a.withdrawing!==undefined)check(region(a.withdrawing));
    if(a.formation!==undefined)check(['Line','Square','Wedge'].includes(a.formation));
    if(a.pursuit!==undefined)check(Number.isInteger(a.pursuit)&&a.pursuit>0&&a.pursuit<=v.factions.length&&a.goal!=null&&a.patrolFrom==null);
    if(a.patrolFrom!==undefined)check(f.armies!==undefined&&a.goal!=null&&a.patrolFrom!==a.goal&&
      region(a.patrolFrom)&&f.known.includes(a.patrolFrom)&&worldPassable(a.patrolFrom,g)&&forceSize(a)>0);
    if(a.travel!==undefined)check(a.goal!=null&&Number.isInteger(a.travel)&&a.travel>=0&&a.travel<6);
    if(a.blockade!==undefined)check(a.blockade===true&&a.goal==null&&forceSize(a)>0&&isChokepoint(a.armyAt,g));
  }
  if(f.band?.surround!==undefined)check(f.band.surround===true&&f.band.round>0);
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
    for(const a of f.scouts)check(a&&region(a.at)&&region(a.goal)&&f.known.includes(a.at)&&worldPassable(a.at,g)&&typeof a.returning==='boolean'&&[3,3.25,3.5].includes(a.radius)&&(a.progress==null||Number.isInteger(a.progress)&&a.progress>=0&&a.progress<3));}
  if(f.camps!==undefined){
    check(Array.isArray(f.camps)&&new Set(f.camps).size===f.camps.length);
    for(const id of f.camps)check(region(id)&&f.known.includes(id)&&id!==(g?.size?((g.size+1)*g.size/2):210)&&!!g?.cells[id]&&worldPassable(id,g)&&g.cells[id]!=='Bridge'&&g.homes?.[id]==null&&!f.towns.some(t=>t.id===id)&&!f.hubs?.includes(id));
  }
  if(f.hubs!==undefined){
    check(Array.isArray(f.hubs)&&new Set(f.hubs).size===f.hubs.length);
    for(const id of f.hubs)check(region(id)&&f.known.includes(id)&&!!g?.deposits[id]&&g.homes?.[id]==null&&!f.towns.some(t=>t.id===id));
  }
}
