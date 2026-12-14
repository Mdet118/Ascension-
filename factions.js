'use strict';
// The player lives in the settlement state, never in the AI roster.
const kingdomTotals=[10,25,50,100];
const legacyAiCount=100;
const factionsPerPage=10;

function createFactions(length){
  const names=['Ash','Silver','Iron','Dawn','Storm','Jade','Ember','Frost','Moon','Thorn'];
  const titles=['League','Crown','Order','Clans','Dominion','Pact','Circle','Host','Houses','Empire'];
  return Array.from({length},(_,id)=>({
    id,name:names[id%names.length]+' '+titles[Math.floor(id/names.length)],
    alignment:['Good','Neutral','Evil'][id%3],power:20+id%17,wealth:30+id%23,
    land:1,relation:0
  }));
}

function newRoster(total){
  if(!kingdomTotals.includes(total))throw Error('Unsupported kingdom count');
  return createFactions(total-1);
}

// Only pre-faction saves may omit the roster. Never repair a truncated
// list by replacing it with freshly generated kingdoms.
function validateRoster(save,check){
  const total=save.generation?.kingdoms;
  if(total===undefined && save.factions===undefined){
    save.factions=createFactions(legacyAiCount);
    return;
  }
  if(total!==undefined)check(kingdomTotals.includes(total));
  const expected=total===undefined?legacyAiCount:total-1;
  check(Array.isArray(save.factions)&&save.factions.length===expected);
  check(save.factions.every((a,i)=>a?.id===i&&
    ['power','wealth','land','relation'].every(key=>Number.isFinite(a[key]))));
}

function world(){return s.factions}
function factionPages(){return Math.ceil(world().length/factionsPerPage)}
function kingdomLabel(){
  const n=world().length;
  return (n+1)+' kingdoms · You + '+n+' AI';
}
function setupKingdoms(){
  for(const n of kingdomTotals)$('kingdoms').add(new Option(n+' total · You + '+(n-1)+' AI',n));
  $('worldpanel').ontoggle=worldRender;
  $('worldprev').onclick=()=>{worldPage=Math.max(0,worldPage-1);worldRender()};
  $('worldnext').onclick=()=>{worldPage=Math.min(factionPages()-1,worldPage+1);worldRender()};
}
