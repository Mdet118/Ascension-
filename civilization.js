'use strict';
// Optional capital industries and living needs. No changes to AI economy.
// Keep starter services generous and apply changes only to normal play.
const civilizationStages=[
 {name:'Settlement',pop:0,buildings:[]},
 {name:'Village',pop:12,buildings:['Farm','Well']},
 {name:'Town',pop:25,buildings:['Inn','Warehouse']},
 {name:'City',pop:60,buildings:['Clinic','Trade Post']},
 {name:'Kingdom',pop:120,buildings:['Academy','Barracks']},
 {name:'Empire',pop:250,buildings:['Forge','Temple'],towns:2}
];
const civClamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function civilizationNeeds(v,testing=false){
 const pop=Math.max(1,v.pop),people=v.people||[],tiles=v.tiles||[];
 const num=b=>tiles.filter(t=>t.building===b&&!t.remaining).length;
 const cover=(base,per,b)=>Math.min(1,(base+per*num(b))/pop);
 const average=(k,fallback)=>people.length?people.reduce((sum,p)=>sum+(Number.isFinite(p[k])?p[k]:fallback),0)/people.length:fallback;
 const soldiers=people.filter(p=>p.service).length,consumption=v.pop*.45+Math.max(soldiers,v.realm?.army||0)*.25;
 const water=cover(16,24,'Well'),care=cover(16,30,'Clinic'),leisure=Math.min(1,(12+num('Garden')*18+num('Inn')*18)/pop);
 const beds=16+tiles.reduce((n,t)=>n+(!t.remaining?(t.building==='House'?4:t.building==='Inn'?2:0)*Math.max(1,Math.min(3,t.level||1)):0),0);
 const food=Number.isFinite(v.r?.food)?v.r.food:0,provisions=v.civilization?.provisions||0;
 const foodHours=consumption>0?(food+provisions)/consumption:Infinity;
 const health=average('health',100),mood=average('mood',75);
 const foodSecure=testing||food>5||provisions>0;
 return {water,care,leisure,beds,foodHours,consumption,health,mood,foodSecure};
}
function civilizationCitizenDelta(needs,testing=false){
 // Every starter has Hall water/care; service shortages matter as population grows.
 const health=needs.foodSecure?.15:-2,mood=needs.foodSecure?.1:-1;
 return testing?{health,mood}:{health:health-.38*(1-needs.water)+.08*needs.care-.18*(1-needs.care),mood:mood-.28*(1-needs.water)-.15*(1-needs.leisure)};
}
function civilizationProductivity(p,testing=false){
 if(testing)return 1;
 const health=civClamp((p.health??100)/100,0,1),mood=civClamp((p.mood??75)/100,0,1);
 // A well-fed, content starter produces exactly the old base rate.
 return civClamp(1-.35*(1-health)-.25*Math.max(0,.75-mood)+.16*Math.max(0,mood-.75),.45,1.04);
}
function civilizationStage(v){
 const built=b=>v.tiles.some(t=>t.building===b&&!t.remaining);
 let rank=0;
 for(let i=1;i<civilizationStages.length;i++){
   const st=civilizationStages[i];
   if(v.pop<st.pop||!st.buildings.every(built)||(v.frontier?.towns?.length||0)<(st.towns||0))break;
   rank=i;
 }
 const next=civilizationStages[rank+1];
 return {rank,name:civilizationStages[rank].name,next,missing:next?[...(v.pop<next.pop?[next.pop+' citizens']:[]),...next.buildings.filter(b=>!built(b)),...((v.frontier?.towns?.length||0)<(next.towns||0)?[next.towns+' frontier towns']:[])]:[]};
}
function civilizationCanMigrate(v,needs,testing=false){return testing||((v.r.food>20||v.r.food+(v.civilization?.provisions||0)>24)&&needs.water>=.65&&needs.health>=55&&needs.mood>=50)}
function civilizationState(v){return v.civilization??={provisions:0,goods:0,provisioning:false,workshops:false,rank:0}}
function validateCivilization(v,check){
 if(v.civilization===undefined)return;
 const c=v.civilization;
 check(c&&typeof c==='object'&&!Array.isArray(c)&&['provisioning','workshops'].every(k=>typeof c[k]==='boolean')&&['provisions','goods'].every(k=>Number.isFinite(c[k])&&c[k]>=0&&c[k]<=100000)&&Number.isInteger(c.rank)&&c.rank>=0&&c.rank<civilizationStages.length);
}
function civilizationCoverFood(v,delta,testing=false){
 if(testing||delta>=0||v.r.food+delta>=0||!v.civilization)return delta;
 const use=Math.min(v.civilization.provisions,-(v.r.food+delta));
 v.civilization.provisions-=use;return delta+use;
}
function civilizationIndustries(v,testing=false){
 const c=v.civilization,results={provisions:0,goods:0,sold:0};if(!c||testing)return results;
 const level=b=>v.tiles.reduce((n,t)=>n+(t.building===b&&!t.remaining?civClamp(t.level||1,1,3):0),0);
 const staffed=b=>(v.people||[]).some(p=>p.post===b&&!p.service&&!['Builder','Gatherer'].includes(p.job));
 const cap=24+24*level('Warehouse'),needs=civilizationNeeds(v,false),r=v.r;
 // Preserve at least one day of raw food and a construction reserve.
 if(c.provisioning&&staffed('Inn'))for(let i=0;i<Math.min(4,level('Inn'));i++){
   if(r.food<Math.max(20,needs.consumption*24)+4||r.wood<26||c.provisions+6>cap)break;
   r.food-=4;r.wood-=1;c.provisions+=6;results.provisions+=6;
 }
 if(c.workshops&&staffed('Trade Post')){
   // Existing Forge turns materials into trade crates; staffed trade posts sell.
   for(let i=0;i<Math.min(4,level('Forge'));i++){
     if(r.wood<28||r.stone<22||c.goods>=cap)break;
     r.wood-=3;r.stone-=2;c.goods++;results.goods++;
   }
   const sales=Math.min(c.goods,level('Trade Post')*2);
   if(sales>0){c.goods-=sales;r.gold+=sales*5;results.sold=sales}
 }
 return results;
}
function civilizationDay(){
 const st=civilizationStage(s),c=civilizationState(s);
 if(st.rank>c.rank){c.rank=st.rank;note('Population','Milestone reached: '+st.name+'.')}
 const p=civilizationIndustries(s,TEST_UNLIMITED);
 if(p.provisions||p.goods||p.sold)note('Building','Industry: '+p.provisions+' provisions packed; '+p.goods+' trade crates made; '+p.sold+' sold.');
}
function civilizationRender(e){
 const el=$('civilizationPanel');if(!el)return;
 const n=civilizationNeeds(s,TEST_UNLIMITED),stage=civilizationStage(s),c=s.civilization;
 const warnings=[];
 if(e.net.food<0)warnings.push('Food deficit: '+(-e.net.food).toFixed(1)+'/hour. Add staffed farms.');
 if(n.foodHours<24)warnings.push('Less than one day of food reserves.');
 if(n.water<1)warnings.push('Build Wells for water coverage.');
 if(n.care<1)warnings.push('Build Clinics for healthcare.');
 if(n.leisure<1)warnings.push('Build Gardens or Inns for happiness.');
 if(n.beds<=s.pop)warnings.push('Build housing to attract settlers.');
 if(n.mood<50||n.health<55)warnings.push('Low morale or health is blocking normal immigration.');
 const pct=x=>Math.round(x*100)+'%';
 $('civRank').textContent=stage.name+' · '+s.pop+' citizens'+(stage.next?' · Next: '+stage.next.name+' ('+stage.missing.join(', ')+')':' · Highest settlement tier');
 $('civNeeds').textContent='Water '+pct(n.water)+' · Healthcare '+pct(n.care)+' · Recreation '+pct(n.leisure)+' · Health '+Math.round(n.health)+' · Mood '+Math.round(n.mood)+' · Beds '+s.pop+'/'+n.beds+' · Food reserves '+(Number.isFinite(n.foodHours)?n.foodHours.toFixed(0)+'h':'—');
 $('civWarnings').textContent=(TEST_UNLIMITED?'Test mode: normal need/productivity penalties and industry conversion paused. ':'')+(warnings.length?warnings.join(' '):'No immediate shortages.');
 $('civStock').textContent='Provisions '+(c?.provisions||0).toFixed(1)+' · Trade crates '+(c?.goods||0);
 for(const [id,k,label] of [['civProvisions','provisioning','Pack provisions'],['civWorkshops','workshops','Craft & sell goods']]){
   const b=$(id);b.textContent=label+': '+(c?.[k]?'On':'Off');b.setAttribute('aria-pressed',String(!!c?.[k]));
 }
}
function setupCivilization(){
 for(const [id,k] of [['civProvisions','provisioning'],['civWorkshops','workshops']])$(id).onclick=()=>{const c=civilizationState(s);c[k]=!c[k];stats()};
}
