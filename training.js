'use strict';
// "12s", "5m 30s", "2h 10m", "3d 4h": a length of time given in work ticks.
function spanText(ticks){
  const sec=Math.max(0,Math.ceil(ticks*(typeof CLOCK==='undefined'?1000:CLOCK.workMs)/1000-1e-9));
  if(sec<60)return sec+'s';
  if(sec<3600)return Math.floor(sec/60)+'m'+(sec%60?' '+sec%60+'s':'');
  if(sec<86400)return Math.floor(sec/3600)+'h'+(Math.floor(sec%3600/60)?' '+Math.floor(sec%3600/60)+'m':'');
  return Math.floor(sec/86400)+'d'+(Math.floor(sec%86400/3600)?' '+Math.floor(sec%86400/3600)+'h':'');
}
// Work ticks (real seconds) to train one soldier: five soldiers a minute for every class.
const trainingHours={Guard:12,Archer:12,Cavalry:12,Mage:12};
const trainingBuilding={Guard:'Barracks',Archer:'Archery Range',Cavalry:'Stable',Mage:'Mage Tower'};
function facilityType(site,world=s){return Object.keys(trainingBuilding).find(type=>world.tiles?.[site]?.building===trainingBuilding[type]&&!world.tiles[site].remaining)}
// Military housing: 25 soldiers for every level of every training building.
const soldiersPerLevel=25;
function trainingCapacity(){return Object.values(trainingBuilding).reduce((n,b)=>n+levels(b)*soldiersPerLevel,0)}
function facilityQueue(site){return (s.training||[]).filter(j=>j.site===site)}
function queueHours(jobs){return jobs.reduce((n,j)=>n+j.left,0)}
function queueTotal(jobs){return jobs[0]?.queueTotal??jobs.reduce((n,j)=>n+trainingHours[j.type],0)}
function facilityLimit(site){
 const type=facilityType(site);if(!type)return 0;
 const queued=s.training||[],reserved=new Set(queued.map(j=>j.person));
 const volunteers=s.people.filter(p=>!p.service&&!reserved.has(p.id)&&p.health>=60&&p.mood>=50&&p.age>=18).length;
 const cost=recruitCost(type);
 const funds=TEST_RECRUIT?Infinity:Math.min(...Object.entries(cost).map(([k,n])=>Math.floor(s.r[k]/n)));
 return Math.max(0,Math.min(volunteers,civilians()-queued.length-1,trainingCapacity()-realm().army-queued.length,funds));
}
function recruitAt(site,n){
 const type=facilityType(site);
 if(!type||!Number.isSafeInteger(n)||n<1||n>facilityLimit(site))return false;
 const reserved=new Set((s.training||[]).map(j=>j.person));
 const volunteers=s.people.filter(p=>!p.service&&!reserved.has(p.id)&&p.health>=60&&p.mood>=50&&p.age>=18);
 if(!TEST_RECRUIT&&!spend(recruitCost(type,n)))return false;
 const total=queueTotal(facilityQueue(site))+n*trainingHours[type];
 s.training??=[];
 for(const p of volunteers.slice(0,n))s.training.push({person:p.id,type,left:trainingHours[type],army:null,site,...(TEST_RECRUIT?{free:true}:{})});
 facilityQueue(site)[0].queueTotal=total;
 return true;
}
function relocateTraining(from,to){for(const job of s.training||[])if(job.site===from)job.site=to}
function cancelFacilityTraining(site){for(const job of facilityQueue(site))cancelTraining(job)}
function validateTraining(v,check){
 if(v.training===undefined)return;
 check(Array.isArray(v.people));
 check(Array.isArray(v.training)&&v.training.length<=(v.people?.length||0));
 const available=new Set((v.people||[]).filter(p=>!p.service).map(p=>p.id)),sites=new Map();
 for(const job of v.training){
   check(job&&typeof job.type==='string'&&Object.hasOwn(trainingHours,job.type)&&available.delete(job.person));
   check(Number.isInteger(job.left)&&job.left>0&&job.left<=trainingHours[job.type]);
   check(job.army==null||[1,2,3].includes(job.army));
   if(job.site!==undefined){check(Number.isSafeInteger(job.site)&&job.site>=0&&job.army==null&&facilityType(job.site,v)===job.type);check(job.free===undefined||job.free===true);if(!sites.has(job.site))sites.set(job.site,[]);else check(job.queueTotal===undefined);sites.get(job.site).push(job)}
   else check(job.free===undefined&&job.queueTotal===undefined);
 }
 for(const jobs of sites.values())if(jobs[0].queueTotal!==undefined)check(Number.isSafeInteger(jobs[0].queueTotal)&&jobs[0].queueTotal>=queueHours(jobs));
}
function cancelTraining(job){
 const index=s.training?.indexOf(job)??-1;
 if(index<0)return;
 const total=job.site===undefined?null:queueTotal(facilityQueue(job.site))-job.left;
 s.training.splice(index,1);
 if(total!==null){const head=facilityQueue(job.site)[0];if(head)head.queueTotal=total}
 if(!job.free)for(const [k,n] of Object.entries(recruitCost(job.type)))s.r[k]+=n;
}
function trainingDelay(job){
 if(job.site!==undefined){
  if(facilityType(job.site)!==job.type)return 'Need training facility';
  if(realm().army>=trainingCapacity())return 'Need military capacity';
 }else if(realm().army>=levels('Barracks')*4)return 'Need barracks space';
 if(job.type==='Cavalry'&&!count('Stable'))return 'Need a stable';
 if(civilians()<=1)return 'Need another civilian';
 return '';
}
// A facility trains one soldier at a time per tier: tier I one, tier II two, tier III three.
function trainingSlots(site){const x=s.tiles?.[site];return x&&Number.isInteger(x.level)?Math.max(1,Math.min(3,x.level)):1}
function trainingTick(n=1){
 const active=new Map();
 for(const job of [...(s.training||[])]){
  const list=active.get(job.site)||[];
  if(list.length<trainingSlots(job.site)){list.push(job);active.set(job.site,list)}
 }
 for(const list of active.values())for(const job of list)trainOne(job,n);
}
function trainOne(job,n=1){
 if(job.site!==undefined&&facilityType(job.site)!==job.type){cancelTraining(job);return}
 const p=s.people.find(p=>p.id===job.person);
 if(!p||p.service){cancelTraining(job);return}
 if(trainingDelay(job)||(job.left-=n)>0)return;
 const army=job.army&&fieldArmies().find(a=>a.id===job.army);
 const assign=army&&canManageArmy(army)&&forceSize(army)<commanderCapacity(army);
 const total=job.site===undefined?null:queueTotal(facilityQueue(job.site));
 s.training.splice(s.training.indexOf(job),1);
 if(total!==null){const head=facilityQueue(job.site)[0];if(head)head.queueTotal=total}
 p.service=job.type;
 const units=troops();
 units[job.type]++;realm().army++;
 if(assign)army.units[job.type]++;
 realm().last=job.type+' trained · '+(assign?(typeof armyDisplayName==='function'?armyDisplayName(army):armyNames[army.id-1]):'Capital reserves');
 note('Population',realm().last);
}
function renderTraining(){
 for(const box of document.querySelectorAll('.trainingQueue')){
   const queue=box.dataset.site===undefined?s.training||[]:facilityQueue(Number(box.dataset.site));
   box.hidden=!queue.length;
   // Keep cancel buttons mounted across countdown ticks.
   if(box.jobs?.length===queue.length&&queue.every((j,i)=>box.jobs[i]===j)){
     if(queue.length){
       const job=queue[0];
       box.querySelector('span').textContent=(trainingDelay(job)||'Training')+' · '+job.type+' · '+spanText(job.left);
       box.querySelector('progress').value=trainingHours[job.type]-job.left;
     }
     continue;
   }
   box.jobs=queue.slice();
   box.replaceChildren();
   if(!queue.length)continue;
   const title=document.createElement('strong');
   title.textContent='Training · '+queue.length+' ordered';
   box.append(title);
   queue.forEach((job,i)=>{
     const row=document.createElement('div'),duration=trainingHours[job.type];
     const state=i?'Queued':trainingDelay(job)||'Training';
     const label=document.createElement('span');
     label.textContent=state+' · '+job.type+' · '+spanText(job.left);
     row.append(label,' · '+(job.army?(typeof armyDisplayName==='function'?armyDisplayName(fieldArmies().find(a=>a.id===job.army)||{id:job.army}):armyNames[job.army-1]):'Reserves')+' ');
     if(!i){
       const bar=document.createElement('progress');
       bar.max=duration;bar.value=duration-job.left;bar.setAttribute('aria-label',job.type+' training');
       row.append(bar);
     }
     button(row,'Cancel & refund',()=>{cancelTraining(job);stats()});
     box.append(row);
   });
 }
}

function renderRecruitment(root,site){
 const type=facilityType(site);if(!type)return;
 const world=s,section=document.createElement('section');
 section.style.cssText='border-top:1px solid #76846b;padding:12px 0';
 const heading=document.createElement('strong');heading.textContent='Train '+type+'s for town garrison';section.append(heading);
 const range=document.createElement('input'),number=document.createElement('input'),info=document.createElement('p');
 range.type='range';range.min='1';range.step='1';range.setAttribute('aria-label','Troop quantity');range.style.width='100%';
 number.type='number';number.min='1';number.step='1';number.inputMode='numeric';number.setAttribute('aria-label','Enter troop quantity');number.style.width='90px';
 const submit=button(section,'Queue troops',()=>{if(s!==world||!recruitAt(site,Number(number.value)))return say('Check available citizens, resources and military capacity.');stats();showBuilding(site)});
 const sync=value=>{const max=facilityLimit(site),n=Math.min(max||1,Math.max(1,Math.floor(Number(value)||1)));
  range.max=number.max=String(max||1);range.value=number.value=String(n);range.disabled=number.disabled=submit.disabled=!max;
  info.textContent=max?(TEST_RECRUIT?'Free':price(recruitCost(type,n)))+' · '+spanText(Math.ceil(n/trainingSlots(site))*trainingHours[type])+' for this order · '+max+' available':'No available recruits or military capacity';
 };
 range.oninput=()=>sync(range.value);number.onchange=()=>sync(number.value);number.oninput=()=>{if(number.value!=='')sync(number.value)};
 // Quick amounts: tap to fill the box with 10, 25, 50 or every recruit you can afford.
 const quick=document.createElement('div');quick.className='quickRecruit';quick.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:6px 0';
 for(const amount of [10,25,50,'Max']){const q=button(quick,amount==='Max'?'Max':'+'+amount,()=>sync(amount==='Max'?facilityLimit(site):Math.min(facilityLimit(site),amount)));q.dataset.amount=String(amount);q.style.minHeight='40px'}
 section.append(range,number,quick,info,submit);
 const queue=document.createElement('div');queue.className='trainingQueue';queue.dataset.site=String(site);section.append(queue);
 root.append(section);sync(1);renderTraining();
}
function renderFacilityProgress(){
 const map=$('map');if(!map)return;
 const queues=new Map();
 for(const j of s.training||[])if(j.site!==undefined){if(!queues.has(j.site))queues.set(j.site,[]);queues.get(j.site).push(j)}
 for(const el of map.querySelectorAll('.troop-progress'))if(!queues.has(Number(el.dataset.site)))el.remove();
 for(const [site,jobs] of queues){
  const tile=map.children[site];if(!tile)continue;
  let el=tile.querySelector('.troop-progress');
  if(!el){el=document.createElement('div');el.className='troop-progress';el.dataset.site=String(site);el.style.cssText='position:absolute;top:0;left:3%;width:94%;z-index:8;pointer-events:none;background:#172b24;color:#fff;font-size:10px;text-align:center;border-radius:4px';el.append(document.createElement('span'),document.createElement('progress'));el.lastChild.style.cssText='display:block;width:100%;height:6px';tile.append(el)}
  const hours=queueHours(jobs),total=queueTotal(jobs);
  const label=jobs.length+' · '+(trainingDelay(jobs[0])||hours+'h');
  if(el.firstChild.textContent!==label)el.firstChild.textContent=label;
  el.lastChild.max=total;el.lastChild.value=total-hours;
 }
}
