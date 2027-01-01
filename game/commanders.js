// Commanders and the Tavern (design doc: "Armies and commanders"). Pure code: no screen, time passed in.
// Every army needs a commander. The Tavern shows a new set of candidates every 2 real hours and keeps the last 3 sets,
// so a missed check-in loses nothing. Rarity sets skills and hire cost; levels (1-30) come from experience.
(function(root){
'use strict';
const SLOT=2*3600,KEEP_SETS=3,MAX_LEVEL=30,ARMY_CAP=8;
const RARITY={Common:{odds:60,cost:500,mult:1},Uncommon:{odds:25,cost:2000,mult:1.05},Rare:{odds:10,cost:10000,mult:1.12},Epic:{odds:4,cost:50000,mult:1.25},Legendary:{odds:1,cost:250000,mult:1.4}};
const ORDER=['Common','Uncommon','Rare','Epic','Legendary'];
// what each skill does; 'active' says whether the game applies it yet (the rest are shown as coming later, never hidden)
const SKILLS={
  'Guard Master':{text:'Guard damage',active:true},'Bowmaster':{text:'Archer damage and range',active:true},'Horse Lord':{text:'Cavalry damage and charge',active:true},
  'Shieldwall Captain':{text:'Armor for the whole army',active:true},'Siege Engineer':{text:'Siege and wall damage',active:true},'Pathfinder':{text:'March speed, less slowdown on rough ground',active:true},
  'Quartermaster':{text:'Lower upkeep for this army',active:true},'Field Surgeon':{text:'Part of the fallen return after a battle',active:true},'Inspiring':{text:'Morale in battle',active:true},
  'Plunderer':{text:'More loot from fights',active:true},'Scout':{text:'Longer sight on the map',active:true}};
// the first batch from the design doc (a pool the Tavern draws from); minor skills are written with a leading '~'
const POOL=[['Aldric Vane','Common',['Guard Master']],['Brenna Ashford','Common',['Bowmaster']],['Corin Hale','Common',['Pathfinder']],['Dorrik Stone','Common',['Quartermaster']],['Edda Marsh','Common',['Field Surgeon']],['Fenn Tarrow','Common',['Scout']],
  ['Garrick Holt','Uncommon',['Guard Master','~Shieldwall Captain']],['Hilde Rooke','Uncommon',['Bowmaster','~Scout']],['Ivo Kestrel','Uncommon',['Horse Lord','~Pathfinder']],['Jorun Skald','Uncommon',['Inspiring','~Quartermaster']],['Kessa Wren','Uncommon',['Plunderer','~Pathfinder']],
  ['Lothar Brandt','Rare',['Siege Engineer','Guard Master']],['Mira Dunmore','Rare',['Horse Lord','Plunderer']],['Nils Ravensgate','Rare',['Bowmaster','Shieldwall Captain']],['Orsa Thorne','Rare',['Inspiring','Field Surgeon']],['Piers Calloway','Rare',['Pathfinder','Quartermaster']],
  ['Quenby Ironhart','Epic',['Shieldwall Captain','Guard Master','~Inspiring']],['Roderic Vale','Epic',['Horse Lord','Pathfinder','~Plunderer']],['Sigrun Hawke','Epic',['Bowmaster','Scout','~Field Surgeon']],['Tamsin Greaves','Epic',['Siege Engineer','Quartermaster','~Guard Master']],
  ['Aurelian the Unbroken','Legendary',['Guard Master','Shieldwall Captain'],'His army never routs before it is down to half'],['Isolde of the Pass','Legendary',['Bowmaster','Pathfinder'],'Archers on walls shoot farther'],['Khaldun Swiftblade','Legendary',['Horse Lord','Plunderer'],'His cavalry charge twice']];
const hash=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>13))*1274126177|0;return((h^(h>>16))>>>0)/4294967296};
// experience: 100 for level 2, each level about 30 percent more (design doc)
const xpFor=lvl=>lvl<=1?0:Math.round(100*Math.pow(1.3,lvl-2));
function addXp(c,xp){c.xp=(c.xp||0)+xp;while(c.level<(c.captain?CAPTAIN_MAX:MAX_LEVEL)&&c.xp>=xpFor(c.level+1)){c.xp-=xpFor(c.level+1);c.level++}return c}
function make(entry){const[name,rarity,skills,unique]=entry;return{id:name.toLowerCase().replace(/[^a-z]+/g,'-'),name,rarity,skills:skills.slice(),unique:unique||null,level:1,xp:0,army:null}}
function tavernTier(k){let m=0;for(const c of k.cities||[])for(const t of c.tiles)if(t.building==='Tavern'&&!(t.remaining>0))m=Math.max(m,t.level||1);return m}
// one set of candidates per 2-hour slot, the same for everyone who looks during that slot (seeded), Tavern tier = more and rarer
function setFor(k,slot){const tier=Math.max(1,tavernTier(k)),n=3+Math.floor((tier-1)/2),out=[],taken=new Set(k.hired||[]),boost=1+.25*(tier-1);
  const w=ORDER.map((r,i)=>RARITY[r].odds*(i>=2?boost:1)),tot=w.reduce((a,b)=>a+b,0);
  for(let i=0;i<n;i++){let x=hash((k.seed||7)+slot*31,i*97+13)*tot,ri=0;while(x>w[ri]&&ri<4){x-=w[ri];ri++}
    let cand=POOL.filter(p=>p[1]===ORDER[ri]&&!taken.has(p[0])&&!out.includes(p[0]));for(let d=ri-1;!cand.length&&d>=0;d--)cand=POOL.filter(p=>p[1]===ORDER[d]&&!taken.has(p[0])&&!out.includes(p[0]));
    if(!cand.length)break;out.push(cand[Math.floor(hash(slot+5,i*7+(k.seed||7))*cand.length)][0])}return out}
function offers(k){const s=Math.floor((k.t||0)/SLOT),sets=[];for(let i=Math.max(0,s-KEEP_SETS+1);i<=s;i++)sets.push({slot:i,names:setFor(k,i).filter(n=>!(k.hired||[]).includes(n)),leaves:(i+KEEP_SETS)*SLOT});return sets}
const nextSetIn=k=>SLOT-((k.t||0)%SLOT);
const entryOf=name=>POOL.find(p=>p[0]===name);
// what a commander gives his army: level raises everything a little, skills add more (grow with level, capped)
function mods(c){const m={size:200,dmg:1,armor:1,morale:1,speed:1,upkeep:1,type:{infantry:1,archers:1,cavalry:1},range:1,charge:1,charges:1,moraleFloor:0,siege:1,wall:1,sight:1,loot:1,heal:0};if(!c)return m;
  const L=c.level||1,lv=(L-1)/(MAX_LEVEL-1),r=RARITY[c.rarity].mult;m.size=Math.round(200+400*lv);const g=1+.01*(L-1);m.dmg=g;m.armor=g;m.morale=g;m.speed=1+.005*(L-1);
  for(const raw of c.skills){const minor=raw[0]==='~',sk=minor?raw.slice(1):raw,amt=(.1+.2*lv)*r*(minor?.5:1);
    if(sk==='Guard Master')m.type.infantry+=amt;else if(sk==='Bowmaster'){m.type.archers+=amt;m.range+=amt*.5}else if(sk==='Horse Lord'){m.type.cavalry+=amt;m.charge+=amt}
    else if(sk==='Shieldwall Captain')m.armor+=amt;else if(sk==='Pathfinder')m.speed+=amt*.6;else if(sk==='Quartermaster')m.upkeep-=amt*.8;else if(sk==='Inspiring')m.morale+=amt;else if(sk==='Siege Engineer')m.siege+=amt*2.5;else if(sk==='Scout')m.sight+=amt*1.6;else if(sk==='Plunderer')m.loot+=amt*3;else if(sk==='Field Surgeon')m.heal+=amt*1.6}
  // legendary uniques (design doc): Aurelian's army morale never drops below half, Khaldun's cavalry charges twice, Isolde's archers on walls shoot 25% farther
  if(c.name==='Aurelian the Unbroken')m.moraleFloor=.5;if(c.name==='Khaldun Swiftblade')m.charges=2;if(c.name==='Isolde of the Pass')m.wall=1.25;
  return m}
const UNIQUE_ACTIVE={'Aurelian the Unbroken':true,'Khaldun Swiftblade':true,'Isolde of the Pass':true};
function armiesAllowed(holdings){return Math.min(ARMY_CAP,3+holdings)}
// nobody free to lead? A captain from the ranks takes the army: no skills and no wages, and he learns up to level CAPTAIN_MAX. He steps back when his army is no more
const CAPTAINS=['Alban','Berta','Conrad','Dagna','Eadric','Frida','Godwin','Hesta','Ingram','Jorike','Kerrin','Lambert'],CAPTAIN_MAX=8;
function captain(k){const used=new Set((k.commanders||[]).filter(c=>c.captain).map(c=>c.name)),n=CAPTAINS.map(q=>'Captain '+q).find(q=>!used.has(q))||'Captain '+CAPTAINS[0]+' '+(used.size+1);return{id:n.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:n,rarity:'Common',skills:[],unique:null,captain:true,level:1,xp:0,army:null}}
const enlist=(k,c)=>{k.commanders=k.commanders||[];if(!k.commanders.includes(c))k.commanders.push(c);return c},tidy=(k,has)=>{if(k.commanders)k.commanders=k.commanders.filter(c=>!c.captain||has(c.army))};
function install(cmds){
  cmds.register('hire',{check(k,c){if(!tavernTier(k))return'Build a Tavern first';const e=entryOf(c.name);if(!e)return'Unknown commander';if(!offers(k).some(s=>s.names.includes(c.name)))return'Not on offer at the Tavern now';
    const cost=RARITY[e[1]].cost;return k.res.gold<cost?'Not enough gold ('+cost+' needed)':null},
    apply(k,c){const e=entryOf(c.name),cm=make(e);k.res.gold-=RARITY[e[1]].cost;(k.hired=k.hired||[]).push(c.name);(k.commanders=k.commanders||[]).push(cm);return cm}});
  cmds.register('assign',{check(k,c){const cm=(k.commanders||[]).find(x=>x.id===c.commander);if(!cm)return'Unknown commander';if(!c.army)return'No army';return null},
    apply(k,c){for(const x of k.commanders)if(x.army===c.army)x.army=null;const cm=k.commanders.find(x=>x.id===c.commander);cm.army=c.army;return cm}});
}
const Commanders={UNIQUE_ACTIVE,SLOT,KEEP_SETS,MAX_LEVEL,ARMY_CAP,RARITY,ORDER,SKILLS,POOL,xpFor,addXp,make,tavernTier,setFor,offers,nextSetIn,entryOf,mods,armiesAllowed,captain,enlist,tidy,CAPTAIN_MAX,install};
if(typeof module!=='undefined'&&module.exports)module.exports=Commanders;else root.Commanders=Commanders;
})(typeof globalThis!=='undefined'?globalThis:this);
