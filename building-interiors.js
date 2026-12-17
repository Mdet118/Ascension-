'use strict';
// Lightweight illustrated interiors; no network images or continuous rendering.
const interiorProfiles={
 'Barracks':['Captain','The recruits are ready for your orders.','arms','#8e5940','#c5a06b'],
 'Archery Range':['Master Archer','Our bowstrings are ready. Shall we train more archers?','archery','#47634f','#c1a273'],
 'Stable':['Stablemaster','The horses are rested and ready to train.','stable','#7f5a3c','#c8a77d'],
 'Mage Tower':['Archmage','The arcane chamber awaits your command.','magic','#514a75','#a7b8d9'],
 'Hall':['Steward','Welcome, my lord. How shall we manage the kingdom?','hall','#6e4547','#dabd83'],
 'Academy':['Scholar','What shall we study today?','books','#4c6269','#c9a976'],
 'Forge':['Blacksmith','The forge is hot. What do you need?','forge','#67443a','#e4a26d'],
 'Warehouse':['Quartermaster','Our supplies are accounted for.','stock','#685744','#c9a976'],
 'Farm':['Farm overseer','The harvest is in our hands.','farm','#59633c','#c6b36b'],
 'Temple':['Priest','May wisdom guide your decisions.','magic','#536e63','#c8c3a1']
};
function interiorProfile(name){
 return interiorProfiles[name]||['Caretaker','Welcome. What would you like to do here?','hall','#5a6356','#c9a976'];
}
function interiorScene(name){
 const [role,greeting,kind,accent,light]=interiorProfile(name);
 const objects={
 arms:'<path d="M75 56v86m-15-65h30M104 65l-31 66m-8-27 21 10M130 60v74" stroke="#d8c9aa" stroke-width="5"/><path d="M105 92l20 9-20 26-20-26Z" fill="#81513d" stroke="#d5be8a" stroke-width="3"/>',
 archery:'<circle cx="103" cy="100" r="31" fill="#ddc499" stroke="#60442c" stroke-width="5"/><circle cx="103" cy="100" r="21" fill="#963f36"/><circle cx="103" cy="100" r="12" fill="#e8ca9d"/><circle cx="103" cy="100" r="5" fill="#4e3930"/><path d="M146 55q-45 47 0 89V55" fill="none" stroke="#d0ae72" stroke-width="3"/>',
 stable:'<path d="M60 145V73h90v72M88 73v72m31-72v72M60 113h90" stroke="#b69261" stroke-width="7" fill="none"/><path d="M95 107l-10-22 8-20 12 11 16-4 13 19-10 12-18-6-3 20Z" fill="#bc9371" stroke="#493829" stroke-width="3"/>',
 magic:'<path d="M75 145h61l-9-14H84Z" fill="#8b809d"/><circle cx="106" cy="92" r="30" fill="#7889bd" opacity=".25"/><path d="M106 58l22 34-22 34-22-34Z" fill="#a9d9ed" stroke="#e8f3fa" stroke-width="2"/><path d="M106 58v68m-22-34h44" stroke="#6679a8" stroke-width="2"/>',
 hall:'<path d="M75 55h60v88H75Z" fill="#6b3438" stroke="#d0ad77" stroke-width="3"/><path d="M105 71l15 20-15 28-15-28Z" fill="#d0ad77"/>',
 books:'<path d="M63 65h86v78H63Z" fill="#795c3e" stroke="#b69b72" stroke-width="4"/><path d="M66 99h80" stroke="#c4a57a" stroke-width="4"/><path d="M74 71v25m12-25v25m12-25v25m13 5v36m14-36v36m12-36v36" stroke="#879b87" stroke-width="8"/>',
 forge:'<path d="M62 144v-42q0-42 44-42t44 42v42Z" fill="#574139" stroke="#997860" stroke-width="5"/><path d="M86 136q-10-24 13-41-1 18 13 16 8-13 8-25 24 30 8 50Z" fill="#edaa55"/><path d="M70 147h72" stroke="#cfba8d" stroke-width="4"/>',
 stock:'<path d="M60 96h44v45H60Zm43-22h44v67h-44Z" fill="#96724d" stroke="#d1b68a" stroke-width="3"/><path d="M60 96l44 45m0-45-44 45m43-67 44 67m0-67-44 67" stroke="#5b4835" stroke-width="3"/>',
 farm:'<path d="M62 137q42-24 88 0M80 137v-54m23 54V68m23 69V86" stroke="#bfa35f" stroke-width="5" fill="none"/><path d="M80 97l-13-12m13 24 15-13m8-14-13-12m13 27 15-15m8 23 14-12" stroke="#d3bc75" stroke-width="4"/>'
 };
 return '<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustrated room and resident" style="display:block;width:100%;height:auto"><rect width="360" height="200" fill="#302d2a"/><path d="M0 0h360v145H0Z" fill="'+accent+'"/><path d="M0 145h360v55H0Z" fill="#4b4033"/><path d="M0 145h360M0 172h360M40 200l80-55m200 55-80-55M180 145v55" stroke="#79664c" stroke-width="2"/><path d="M0 0l50 25v120L0 200M360 0l-50 25v120l50 55" fill="#292d29" opacity=".65"/><path d="M49 26h262M50 143h260M52 29v114M308 29v114" stroke="#c1a47c" opacity=".65" stroke-width="5"/><path d="M163 94V55q0-24 17-24t17 24v39Z" fill="'+light+'" opacity=".8"/><path d="M180 34v60m-16-35h32" stroke="#574b42" stroke-width="4"/>'+(objects[kind]||objects.hall)+'<ellipse cx="246" cy="178" rx="44" ry="9" fill="#201e1c" opacity=".5"/><path d="M216 170l-4-29 7-34 21-9h12l21 9 7 34-4 29Z" fill="#303c36" stroke="'+light+'" stroke-width="2"/><path d="M226 104l20 17 20-17 4 53h-48Z" fill="'+accent+'" stroke="'+light+'" stroke-width="2"/><path d="M234 120h24l-12 22Z" fill="'+light+'"/><path d="M224 83q0-24 22-24t22 24v10q-4 18-22 18t-22-18Z" fill="#c59a79" stroke="#49372b" stroke-width="2"/><path d="M224 82q-4-26 22-28 26 2 22 28l-12-11-22 1Z" fill="#44372f"/><path d="M234 87h4m16 0h4m-17 13q5 3 10 0" stroke="#593d33" stroke-width="2" stroke-linecap="round"/><path d="M215 137l-8 16m70-16 8 16" stroke="#c59a79" stroke-width="9" stroke-linecap="round"/></svg>';
}
function renderBuildingInterior(root,name){
 const profile=interiorProfile(name),room=document.createElement('section');
 room.className='building-interior';room.style.cssText='overflow:hidden;border:1px solid #8b8466;border-radius:10px;margin:8px 0;background:#2b342d';
 const scene=document.createElement('div');scene.innerHTML=interiorScene(name);
 const speech=document.createElement('div');speech.style.cssText='padding:10px 12px';
 const speaker=document.createElement('strong');speaker.textContent=profile[0];
 const greeting=document.createElement('p');greeting.textContent=profile[1];greeting.style.margin='4px 0';
 speech.append(speaker,greeting);room.append(scene,speech);root.append(room);
}
function renderTroopOptions(root,site){
 const type=facilityType(site);if(!type)return;
 const holder=document.createElement('section'),content=document.createElement('div');
 const choose=button(holder,'Train '+type+'s',()=>{content.replaceChildren();renderRecruitment(content,site)});
 const statsButton=button(holder,'View '+type+' stats',()=>{
  content.replaceChildren();const u=unitStats[type],p=document.createElement('p');
  p.textContent=type+' · '+u.hp+' HP · '+u.damage+' damage · '+u.armor+'% armor · '+u.range+' range · '+trainingHours[type]+' game hours to train';content.append(p);
 });
 for(const b of [choose,statsButton])b.style.cssText='width:100%;min-height:44px;margin:4px 0';
 holder.append(content);root.append(holder);
 if(facilityQueue(site).length)renderRecruitment(content,site);
}
