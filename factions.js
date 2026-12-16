'use strict';
// The player lives in the settlement state, never in the AI roster.
const kingdomTotals=[10,25,50,100];
const legacyAiCount=100;
const factionsPerPage=10;

const rulerStyle=a=>['Aggressive','Defensive','Expansionist','Economic'][a.id%4];
const newRivalCity=()=>({pop:12,farms:1,food:12,guards:2});

function createFactions(length){
  const names=['Ash','Silver','Iron','Dawn','Storm','Jade','Ember','Frost','Moon','Thorn'];
  const titles=['League','Crown','Order','Clans','Dominion','Pact','Circle','Host','Houses','Empire'];
  return Array.from({length},(_,id)=>({
    id,name:names[id%names.length]+' '+titles[Math.floor(id/names.length)],
    alignment:['Good','Neutral','Evil'][id%3],power:20+id%17,wealth:30+id%23,
    land:1,relation:0,city:newRivalCity()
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
  if(total===undefined && save.factions==null){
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
  for(const n of kingdomTotals)$('kingdoms').add(new Option(n+' ('+(n-1)+' AI)',n));
  $('worldpanel').ontoggle=worldRender;
  $('worldprev').onclick=()=>{worldPage=Math.max(0,worldPage-1);worldRender()};
  $('worldnext').onclick=()=>{worldPage=Math.min(factionPages()-1,worldPage+1);worldRender()};
}

let worldPage=0;
function worldRender(){
  const f=world(),el=$('worldlist'),pages=factionPages();
  worldPage=Math.min(worldPage,pages-1);
  $('worldprev').disabled=worldPage===0;
  $('worldnext').disabled=worldPage===pages-1;
  $('worldsummary').textContent=kingdomLabel()+' · '+f.reduce((n,a)=>n+a.land,0)+
    ' AI territories · Page '+(worldPage+1)+'/'+pages;
  if(el.page!==worldPage||el.world!==f){
    el.replaceChildren();
    el.page=worldPage;
    el.world=f;
  }
  if(!$('worldpanel').open)return;
  const first=worldPage*factionsPerPage;
  for(const [i,a] of f.slice(first,first+factionsPerPage).entries()){
    const label=a.name+' · '+a.alignment+' · Land '+a.land+' · Power '+a.power+
      ' · '+rulerStyle(a)+(a.land&&a.city?' · Pop '+a.city.pop+' · Farms '+a.city.farms+' · Garrison '+a.city.guards:'')+
      (a.reserve?' · Second army '+a.reserve.troops+(a.reserve.to!=null?' marching':' stationed'):'')+
      (a.third?' · Third army '+a.third.troops+(a.third.to!=null?' marching':' stationed'):'')+
      ' · Relations '+a.relation+(a.relation>=60?' · Ally (daily trade with Trade Post) ':' ');
    const existing=el.children[i];
    if(existing){
      if(existing.firstChild.nodeValue!==label)existing.firstChild.nodeValue=label;
      continue;
    }
    const row=document.createElement('div');
    row.className='person';
    row.textContent=label;
    const flag=realmFlag(first+i+1);
    flag.uri??=flag.toDataURL();
    row.style.paddingLeft='44px';
    row.style.backgroundImage='url('+flag.uri+')';
    row.style.backgroundRepeat='no-repeat';
    row.style.backgroundPosition='3px 6px';
    row.style.backgroundSize='36px 24px';
    button(row,'Send envoy (5 gold)',()=>{
      if(!spend({gold:5}))return;
      a.relation=Math.min(100,a.relation+10);
      stats();
    });
    button(row,'Trade (10 food)',()=>{
      if(a.relation<20)return say('Need 20 relations.');
      if(!count('Trade Post'))return say('Build a Trade Post.');
      if(a.wealth<8)return say('Faction lacks funds.');
      if(!spend({food:10}))return;
      a.wealth-=8;
      s.r.gold+=8;
      say('Trade completed with '+a.name);
      stats();
    });
    el.append(row);
  }
}
