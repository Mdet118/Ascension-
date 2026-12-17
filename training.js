'use strict';
const trainingHours={Guard:4,Archer:6,Cavalry:10,Mage:10};
function validateTraining(v,check){
 if(v.training===undefined)return;
 check(Array.isArray(v.people));
 check(Array.isArray(v.training)&&v.training.length<=(v.people?.length||0));
 const available=new Set((v.people||[]).filter(p=>!p.service).map(p=>p.id));
 for(const job of v.training){
   check(job&&typeof job.type==='string'&&Object.hasOwn(trainingHours,job.type)&&available.delete(job.person));
   check(Number.isInteger(job.left)&&job.left>0&&job.left<=trainingHours[job.type]);
   check(job.army==null||[1,2,3].includes(job.army));
 }
}
function cancelTraining(job){
 const index=s.training?.indexOf(job)??-1;
 if(index<0)return;
 s.training.splice(index,1);
 for(const [k,n] of Object.entries(recruitCost(job.type)))s.r[k]+=n;
}
function trainingDelay(job){
 if(realm().army>=levels('Barracks')*4)return 'Need barracks space';
 if(job.type==='Cavalry'&&!count('Stable'))return 'Need a stable';
 if(civilians()<=1)return 'Need another civilian';
 return '';
}
function trainingTick(){
 const job=s.training?.[0];
 if(!job)return;
 const p=s.people.find(p=>p.id===job.person);
 if(!p||p.service){cancelTraining(job);return}
 if(trainingDelay(job)||--job.left>0)return;
 const army=job.army&&fieldArmies().find(a=>a.id===job.army);
 const assign=army&&canManageArmy(army)&&forceSize(army)<commanderCapacity(army);
 s.training.shift();
 p.service=job.type;
 const units=troops();
 units[job.type]++;realm().army++;
 if(assign)army.units[job.type]++;
 realm().last=job.type+' trained · '+(assign?armyNames[army.id-1]:'Capital reserves');
 note('Population',realm().last);
}
function renderTraining(){
 for(const box of document.querySelectorAll('.trainingQueue')){
   const queue=s.training||[];
   box.hidden=!queue.length;
   // Keep cancel buttons mounted across countdown ticks.
   if(box.jobs?.length===queue.length&&queue.every((j,i)=>box.jobs[i]===j)){
     if(queue.length){
       const job=queue[0];
       box.querySelector('span').textContent=(trainingDelay(job)||'Training')+' · '+job.type+' · '+job.left+'h';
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
     label.textContent=state+' · '+job.type+' · '+job.left+'h';
     row.append(label,' · '+(job.army?armyNames[job.army-1]:'Reserves')+' ');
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
