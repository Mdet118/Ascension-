'use strict';

// Local construction uses the same finite stores as the frontier's farm action.
// A town's region is its stable ID. Opening a board never migrates its save.
const townBuildings={
  Farm:{cost:{wood:6},resource:'food',yield:3},
  Lumbermill:{cost:{wood:4,stone:6},resource:'wood',yield:2},
  Quarry:{cost:{wood:8},resource:'stone',yield:1},
  Watchtower:{cost:{wood:8,stone:6},defense:5}
};
const townSide=5,townHall=12;
function validateTownPlots(t,check){
  if(t.layout===undefined)return;
  const layout=t.layout;
  check(layout?.version===1&&Array.isArray(layout.plots)&&layout.plots.length===townSide**2);
  check(layout.plots.every((b,i)=>b===null||
    (i!==townHall&&typeof b==='string'&&Object.hasOwn(townBuildings,b))));
  check(Number.isSafeInteger(t.farms)&&t.farms>=layout.plots.filter(b=>b==='Farm').length);
}

function townProduction(t){
  // The existing farms total includes placed farms and older outlying farms.
  t.stock.food+=t.farms*townBuildings.Farm.yield;
  if(!t.layout)return;
  for(const b of t.layout.plots){
    if(!b||b==='Farm')continue;
    const def=townBuildings[b];
    if(def.resource)t.stock[def.resource]+=def.yield;
  }
}

const townView={id:null,tool:'Farm',site:null};
function currentTown(){
  if(s.conquest?.land[townView.id]>0)return;
  return s.frontier?.towns.find(t=>t.id===townView.id);
}
function openTown(id){
  if(s.conquest?.land[id]>0)return;
  if(!s.frontier?.towns.some(t=>t.id===id))return;
  Object.assign(townView,{id,tool:'Farm',site:null});
  $('townTitle').textContent='Town '+id;
  $('townBoard').showModal();
  drawTown();
}
function townPlan(t){
  const {tool,site}=townView,def=townBuildings[tool];
  const building=t.layout?.plots[site];
  if(site===townHall)return {error:'Town Hall occupies this plot.'};
  if(tool==='Remove'){
    return building?{label:'Remove '+building+' without a refund?'}:
      {error:'Select a building to remove.'};
  }
  if(building)return {error:building+' occupies this plot.'};
  const need=Object.entries(def.cost).filter(([k,n])=>t.stock[k]<n)
    .map(([k,n])=>Math.ceil(n-t.stock[k])+' '+k);
  if(site!==null&&need.length)return {error:'Town needs '+need.join(' and ')+'. Send supplies in Manage.'};
  if(def.defense)return {label:tool+' · '+price(def.cost)+' · +5 defense'};
  return {label:tool+' · '+price(def.cost)+' · +'+def.yield+' '+def.resource+' daily'};
}
function confirmTownPlan(){
  const t=currentTown(),{tool,site}=townView;
  if(!$('townBoard').open||!t||site===null||townPlan(t).error)return;
  t.layout??={version:1,plots:Array(townSide**2).fill(null)};
  const plots=t.layout.plots;
  if(tool==='Remove'){
    if(plots[site]==='Farm')t.farms--;
    note('Towns','Town '+t.id+' removed a '+plots[site]+'.');
    plots[site]=null;
  }else{
    for(const [k,n] of Object.entries(townBuildings[tool].cost))t.stock[k]-=n;
    plots[site]=tool;
    if(tool==='Farm')t.farms++;
    note('Towns','Town '+t.id+' built a '+tool+'.');
  }
  townView.site=null;
  drawTown();
  stats();
}

function drawTown(){
  const t=currentTown();
  if(!t)return;
  for(const b of $('townTools').children)b.setAttribute('aria-pressed',String(b.textContent===townView.tool));
  for(const [i,b] of Array.from($('townPlots').children).entries()){
    const building=i===townHall?'Hall':t.layout?.plots[i];
    const selected=townView.site===i;
    const preview=selected&&!building&&townView.tool!=='Remove';
    const name=building||(preview?townView.tool:null);
    b.innerHTML=name?art({building:name},i):'';
    b.classList.toggle('preview',preview);
    if(!selected)b.classList.remove('blocked');
    b.setAttribute('aria-pressed',String(selected));
    b.setAttribute('aria-label','Plot '+(i+1)+' · '+(building||'Empty'));
  }
  updateTown();
}
function updateTown(){
  if(!$('townBoard').open)return;
  const t=currentTown();
  if(!t){$('townBoard').close();return}
  const stock=t.pop+' residents · '+t.farms+' farms · Day '+(1+Math.floor(s.tick/24))+
    '\n'+['wood','stone','food','gold'].map(k=>k+' '+Math.floor(t.stock[k])).join(' · ');
  if($('townStock').textContent!==stock)$('townStock').textContent=stock;
  const {tool,site}=townView;
  const plan=townPlan(t);
  const message=site===null&&tool==='Remove'?'Select a building to remove. No refund.':
    plan.error||plan.label;
  if($('townMessage').textContent!==message)$('townMessage').textContent=message;
  $('townConfirm').disabled=site===null||!!plan.error;
  $('townCancel').disabled=site===null;
  if(site!==null)$('townPlots').children[site].classList.toggle('blocked',!!plan.error);
  for(const b of $('townClock').children)b.setAttribute('aria-pressed',String(speed===Number(b.dataset.rate)));
}

function setupTowns(){
  for(const type of ['Farm','Lumbermill','Quarry','Remove','Watchtower']){
    button($('townTools'),type,()=>{townView.tool=type;townView.site=null;drawTown()});
  }
  for(let i=0;i<townSide**2;i++){
    button($('townPlots'),'',()=>{townView.site=i;drawTown()});
  }
  for(const value of [0,1,3]){
    const b=button($('townClock'),value?value+'×':'Pause',()=>{setSpeed(value);updateTown()});
    b.dataset.rate=value;
  }
  $('townConfirm').onclick=confirmTownPlan;
  $('townCancel').onclick=()=>{townView.site=null;drawTown()};
  $('townBack').onclick=()=>$('townBoard').close();
  $('townBoard').onclose=()=>{if($('townBoard').open)return;townView.id=null;townView.site=null};
  $('visitTown').onclick=()=>openTown(s.frontier?.position);
}
