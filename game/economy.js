// Kingdom economy for the redesign. Pure code: no screen, no wall clock (time is passed in), commands go through Sim.
// Five resources (food, wood, stone, iron, gold), five building tiers, the Town Keep (Hall) as the tier cap,
// research with real-time timers, taxes and morale, soldier upkeep. Numbers marked GUESS are first guesses to tune in play.
(function(root){
'use strict';
const RES=['food','wood','stone','iron','gold'];
const PACE=5;                                              // GUESS: five times the first yields, so a play session has something to spend (2026-12-21)
const BASKET=900;                                          // GUESS: a harvest basket holds 15 minutes of work
const post=(k,n)=>(k.posts&&k.posts[n]&&k.posts[n].v)||0;  // a relative in a post (city-plan.js)
const TIERS=5,HOUR=3600;                                   // all timers and rates are in real seconds / per real hour
const TIER_COST=[1,4,15,60,250];                           // cost multiplier per tier (same climb as research)
const TIER_TIME_H=[1/120,1/30,.2,.5,1];                        // hours to build/upgrade INTO each tier: 30 s, 2 min, 12 min, 30 min, 60 min (ranges the owner approved, issue #66)
const TIER_OUT=[1,2.2,4.8,10,22];                          // production multiplier per tier (GUESS)
// base cost of tier 1 comes from the main game's building costs; iron appears where weapons and armour are made
const BUILDINGS={
  Hall:{cost:{wood:60,stone:60},keep:true},
  House:{cost:{wood:20,stone:5},housing:4},
  Farm:{cost:{wood:15},makes:{food:120}},
  Lumbermill:{cost:{wood:10,stone:10},makes:{wood:100}},
  Quarry:{cost:{wood:20},makes:{stone:80}},
  Mine:{cost:{wood:30,stone:15},makes:{iron:40,gold:30}},
  Warehouse:{cost:{wood:30,stone:15},store:4000},
  Well:{cost:{wood:10,stone:15},morale:.01},
  Garden:{cost:{wood:25,stone:20},morale:.015},
  Barracks:{cost:{wood:30,stone:30,iron:10},trains:true},
  Workshop:{cost:{wood:60,stone:40,iron:10},forge:true},   // builds siege engines
  Academy:{cost:{wood:30,stone:25},research:true},
  Tavern:{cost:{wood:30,stone:20,gold:20},tavern:true},
  Watchtower:{cost:{wood:15,stone:25},defense:true},
  Wall:{cost:{stone:5},defense:true},Gate:{cost:{stone:8,wood:6},defense:true},
  Platform:{cost:{wood:40,stone:30,iron:10},defense:true},   // carries a bolt or stone thrower into the battle from where it stands (siege/settlement.js)
};
// research: 4 branches x 4 techs, 5 levels each (the design doc's table)
const TECHS={Agriculture:'Economy',Forestry:'Economy',Masonry:'Economy',Mining:'Economy',Weaponry:'Military',Armor:'Military',Drill:'Military',Medicine:'Military',
  Fortification:'Defense',Archery:'Defense',Siegecraft:'Defense',Watchcraft:'Defense',Commerce:'Governance',Civics:'Governance',Engineering:'Governance',Logistics:'Governance'};
// what one level of each subject does. Every line here is true in the rules: rates(), tick(), morale() and storage() below, and learned() in the battles. GUESS on the sizes
const LEARN={Weaponry:.03,Armor:.03,Archery:.04,Fortification:.04,Siegecraft:.15,Medicine:.04,Watchcraft:.06,Commerce:.05};
const TECH_DOES={Agriculture:'+10% food',Forestry:'+10% wood',Masonry:'+10% stone',Mining:'+10% iron',Weaponry:'Guards and cavalry hit 3% harder',Armor:'All your soldiers take 3% more to bring down',Drill:'Soldiers train 8% faster',Medicine:'After a victory 4% of your fallen come back',Fortification:'Your men hold walls 4% better',Archery:'Archers hit 4% harder',Siegecraft:'Engines are built 15% faster',Watchcraft:'Your men see 6% farther',Commerce:'+5% gold from tax',Civics:'+2% mood, and tax hurts less',Engineering:'Building is 5% faster; tiers 4 and 5 need it',Logistics:'Warehouses hold 5% more'};
const techCost=(k,n)=>{const c={};for(const r in TECH_BASE)c[r]=TECH_BASE[r]*TECH_COST[Math.min(4,techLevel(k,n))];return c};
// your soldiers with what your scholars know: q.mult is how hard they hit, q.armor how much they take
function learned(k,squads,defending){const l=n=>LEARN[n]*techLevel(k,n);for(const q of squads)if(q.side==='you'){q.mult=(q.mult||1)*(1+(q.type==='archers'?l('Archery'):l('Weaponry')));q.armor=(q.armor||1)*(1+l('Armor'))*(defending?1+l('Fortification'):1)}}
const TECH_TIME_H=[1/60,.1,.35,1,2],TECH_COST=[1,4,15,60,250],TECH_BASE={gold:40,iron:10};
// troops: iron is spent only to train (design doc). Seconds per soldier at Barracks tier 1 (GUESS); Drill research trains faster.
const TROOPS={infantry:{label:'Guards',cost:{food:20,gold:10,iron:5},time:20},archers:{label:'Archers',cost:{food:20,gold:12,wood:10,iron:3},time:25},cavalry:{label:'Cavalry',cost:{food:40,gold:30,iron:12},time:45}};
// siege engines: built one after the other in the Workshop, they wait in its yard until an army takes them along. GUESS
const ENGINES={bolt:{label:'Ballista',cost:{wood:90,iron:15,gold:50},time:90},stone:{label:'Catapult',cost:{wood:140,stone:60,iron:15,gold:70},time:130}};
const forgeTier=k=>{let m=0;for(const b of allBuildings(k))if(b.building==='Workshop'&&ready(b))m=Math.max(m,bTier(b));return m},forgeSpeed=k=>{const t=forgeTier(k);return t?(1+.25*(t-1))*(1+LEARN.Siegecraft*techLevel(k,'Siegecraft')):0},forgeCap=k=>forgeTier(k)*2;
function forgeTick(k,dt){let left=dt*forgeSpeed(k);const Q=k.forge;if(!Q)return;while(left>0&&Q.length){const q=Q[0],need=ENGINES[q.type].time-q.prog;if(left<need){q.prog+=left;return}left-=need;Q.shift();k.engines=k.engines||{bolt:0,stone:0};k.engines[q.type]++;k.forged=(k.forged||0)+1}}
const MORALE_FLOOR=.5,BASE_STORE=3000,SOLDIER_UPKEEP={food:.25,gold:.12};

function newKingdom(){return{t:0,res:{food:600,wood:600,stone:600,iron:80,gold:300},tax:.3,moraleMods:[],soldiers:0,fielded:0,reserve:{infantry:0,archers:0,cavalry:0},training:[],tech:{},researching:[],cities:[],built:0}}
const bTier=b=>b.level||1;
// which tiles of a town have something on them. Open land has 10,000 tiles, so the list is kept until something is built (touch) or it has been read many times
function built(c){if(c.w<=12)return c.tiles.reduce((o,t,i)=>{if(t.building)o.push(i);return o},[]);let m=c.$built;if(!m||m.tiles!==c.tiles||++m.reads>150){const L=[],T=c.tiles;for(let i=0;i<T.length;i++)if(T[i].building)L.push(i);m={tiles:T,reads:0,L};Object.defineProperty(c,'$built',{value:m,writable:true,configurable:true,enumerable:false})}return m.L.filter(i=>c.tiles[i].building)}
const touch=c=>{if(c&&c.$built)c.$built=null};
function allBuildings(k){const out=[];for(const c of k.cities)if(c.w<=12){for(const t of c.tiles)if(t.building&&BUILDINGS[t.building])out.push(t)}else for(const i of built(c))if(BUILDINGS[c.tiles[i].building])out.push(c.tiles[i]);return out}
// a building may stand off the middle of its tile (ox, oz, in tiles) and be turned (rot): that is only where it is drawn and what it bumps into
const stand=(t,c)=>{for(const k of['ox','oz','rot'])if(Number.isFinite(c[k])&&c[k])t[k]=Math.round(c[k]*1000)/1000;else delete t[k]};
const ready=b=>!(b.remaining>0)||b.pending>0;               // while it is raised a tier a building goes on working as it was; only a new one has to wait
function keepTier(k){let m=0;for(const b of allBuildings(k))if(BUILDINGS[b.building].keep&&ready(b))m=Math.max(m,bTier(b));return m||1}
const techLevel=(k,n)=>k.tech[n]||0;
// a tier above 3 needs Engineering level 4 or 5 (design doc: research gates the top two tiers)
function tierAllowed(k,tier){if(tier>keepTier(k)+(tier===1?1:0))return'The Town Keep must be tier '+tier+' first';if(tier>=4&&techLevel(k,'Engineering')<tier)return'Needs Engineering level '+tier;return null}
// how many of a kind one town may have: one tavern and one academy are enough for anybody, the rest grows with the keep. Not listed: no limit. GUESS
const LIMIT={Tavern:()=>1,Workshop:()=>1,Academy:()=>1,Barracks:t=>2+(t>=3?1:0)+(t>=5?1:0),Warehouse:t=>1+t,Well:t=>2+2*t,Garden:t=>2+2*t};
const limitOf=(k,name)=>LIMIT[name]?LIMIT[name](keepTier(k)):Infinity;
const countIn=(c,name)=>c?built(c).reduce((n,i)=>n+(c.tiles[i].building===name?1:0),0):0;
function limitWhy(k,city,name){const m=limitOf(k,name);if(countIn(k.cities.find(c=>c.id===city),name)<m)return null;const next=[2,3,4,5].find(t=>t>keepTier(k)&&LIMIT[name](t)>m);return(m===1?'One '+(name==='Workshop'?'Siege Workshop':name)+' is all a town needs':'This town has its '+m+' '+(name==='Barracks'?name:name+'s'))+(next?'. More at keep tier '+next:'')}
// your people lend a hand with the first buildings, so a new game moves at once: six seconds each, then the usual time. The first step up is quick too. GUESS
const EARLY=6,EARLY_BUILD=6,EARLY_UP=30;
const buildTime=(k,name,tier)=>BUILDINGS[name]&&BUILDINGS[name].defense&&tier===1?QUICK:tier===1&&(k.raised||0)<EARLY?EARLY_BUILD:tier===2&&(k.lifted||0)<2?EARLY_UP:Math.max(1,TIER_TIME_H[tier-1]*HOUR);
const costOf=(name,tier)=>{const o={},m=TIER_COST[tier-1];for(const r in BUILDINGS[name].cost)o[r]=Math.round(BUILDINGS[name].cost[r]*m);return o};
function canPay(k,cost){for(const r in cost)if(k.res[r]<cost[r])return'Not enough '+r;return null}
function pay(k,cost){for(const r in cost)k.res[r]-=cost[r]}
function builders(k){return 1+keepTier(k)}   // GUESS: 2 builders at keep tier 1, one more with every tier (campaign-sim: stores ran over while everybody was busy)
const busyBuilders=k=>allBuildings(k).filter(b=>b.remaining>0&&!b.quick).length;   // walls and towers go up in seconds and need no builder, so you can draw a whole line
const QUICK=4;
// double shifts: once per step a building that is going up can take as much material again, and the work left shrinks to a quarter. Materials only, never money. GUESS
const SHIFT={from:60,left:.25};
const mod=(k,n)=>k.mods&&k.mods[n]!=null?k.mods[n]:n==='happy'?0:1;   // seasons, laws, monuments and rank (court.js)
function morale(k){let m=.8+Gov(k)+mod(k,'happy');for(const b of allBuildings(k))if(ready(b)&&BUILDINGS[b.building].morale)m+=BUILDINGS[b.building].morale*bTier(b);for(const x of k.moraleMods)m+=x.amount*Math.max(0,Math.min(1,(x.until-k.t)/x.span));
  m-=Math.max(0,k.tax-.2)*(0.9-.06*techLevel(k,'Civics'))*1.0;return Math.max(0,Math.min(1.2,m))}
const Gov=k=>techLevel(k,'Civics')*.02;
const moraleMult=k=>MORALE_FLOOR+(1-MORALE_FLOOR)*Math.min(1,morale(k));       // morale scales output, never below the floor
const TECH_FOR={food:'Agriculture',wood:'Forestry',stone:'Masonry',iron:'Mining',gold:'Mining'};
function housing(k){let h=0;for(const b of allBuildings(k))if(ready(b)&&BUILDINGS[b.building].housing)h+=Math.round(BUILDINGS[b.building].housing*bTier(b)*(1+(b.bonus||0)));return h}
function storage(k){let s=BASE_STORE;for(const b of allBuildings(k))if(ready(b)&&BUILDINGS[b.building].store)s+=BUILDINGS[b.building].store*TIER_OUT[bTier(b)-1]*(1+.05*techLevel(k,'Logistics'));return Math.round(s)}
// income per real hour, with upkeep taken out (this is what the screen shows)
function rates(k){const r={food:0,wood:0,stone:0,iron:0,gold:0},mm=moraleMult(k);
  for(const b of allBuildings(k)){if(!ready(b))continue;const mk=BUILDINGS[b.building].makes;if(!mk)continue;for(const x in mk)r[x]+=mk[x]*PACE*(1+(b.bonus||0))*TIER_OUT[bTier(b)-1]*(1+.1*techLevel(k,TECH_FOR[x]))*mm*mod(k,x)}
  r.gold+=k.tax*Math.min(popOf(k),housing(k)+10)*24*(1+post(k,'treasurer')+LEARN.Commerce*techLevel(k,'Commerce'))*mod(k,'gold');        // tax: gold per person per hour (GUESS)
  for(const x in (k.mods&&k.mods.plus)||{})r[x]+=k.mods.plus[x];                                // what the villages and towns you hold send in (lands.js)
  const men=soldierCount(k);for(const x in SOLDIER_UPKEEP)r[x]-=men*SOLDIER_UPKEEP[x];
  return r}
const soldierCount=k=>(k.soldiers||0)+(k.fielded||0)+Object.values(k.reserve||{}).reduce((a,b)=>a+b,0);
const popOf=k=>Math.min(housing(k)+10,k.pop??housing(k)+10);
// clearing land: a crew fells the trees and breaks the rocks you marked, one after the other. It needs no builder. GUESS: times and yields
const CLEAR={forest:{time:8,res:'wood',n:3},rock:{time:14,res:'stone',n:4}},CLEAR_MAX=600;
const clearAt=(k,q)=>{const c=k.cities.find(c=>c.id===q[0]),t=c&&c.tiles[q[1]];return t&&!t.building&&CLEAR[t.terrain]?{c,t,job:CLEAR[t.terrain]}:null};
const MOVE_IN=5;                                             // GUESS: seconds until the next newcomer finds a free home
function clearTick(k,dt){if(!k.clearing||!k.clearing.length)return;const cap=storage(k);k.clearT=(k.clearT||0)+dt;while(k.clearing.length){const x=clearAt(k,k.clearing[0]);if(!x){k.clearing.shift();continue}if(k.clearT<x.job.time)return;k.clearT-=x.job.time;k.clearing.shift();x.t.terrain='grass';x.c.cuts=(x.c.cuts||0)+1;k.cleared=(k.cleared||0)+1;k.res[x.job.res]=Math.max(k.res[x.job.res],Math.min(cap,k.res[x.job.res]+x.job.n))}k.clearT=0}
const clearLeft=k=>Math.max(0,(k.clearing||[]).reduce((a,q)=>{const x=clearAt(k,q);return a+(x?x.job.time:0)},0)-(k.clearT||0));
function tick(k,dt){clearTick(k,dt); // dt in real seconds; the caller passes whole sim ticks
  if(k.pop!=null){const top=housing(k)+10;k.pop=k.pop<top?Math.min(top,k.pop+dt/MOVE_IN*mod(k,'food')):top}          // families move in one after the other
  k.t+=dt;const rt=rates(k),cap=storage(k);
  for(const r of RES){const old=k.res[r],v=old+rt[r]*dt/HOUR;k.res[r]=Math.max(0,r==='gold'||v<=old?v:old>=cap?old:Math.min(cap,v))} // storage caps gains (never destroys what you hold); gold is uncapped
  for(const b of allBuildings(k))if(b.remaining>0){b.remaining=Math.max(0,b.remaining-dt*(1+.05*techLevel(k,'Engineering')+post(k,'steward'))*mod(k,'build'));if(!(b.remaining>0)){b.remaining=0;delete b.hurried;if(b.pending){b.level=b.pending;b.pending=0}k.built++}}
  for(const b of allBuildings(k))if(ready(b)&&BUILDINGS[b.building].makes)b.basket=Math.min(BASKET,(b.basket||0)+dt);
  for(const q of k.researching){q.remaining=Math.max(0,q.remaining-dt);if(q.remaining<=0){k.tech[q.tech]=q.level}}
  k.researching=k.researching.filter(q=>q.remaining>0);forgeTick(k,dt);
  {let left=dt*trainSpeed(k);k.training=k.training||[];while(left>0&&k.training.length){const q=k.training[0],need=q.per-q.prog;if(left>=need){left-=need;q.prog=0;q.count--;k.reserve[q.type]=(k.reserve[q.type]||0)+1;k.trained=(k.trained||0)+1;if(k.trainTo){k.owed=k.owed||{};k.owed[q.type]=(k.owed[q.type]||0)+1}if(q.count<=0)k.training.shift()}else{q.prog+=left;left=0}}}k.moraleMods=k.moraleMods.filter(x=>x.until>k.t);
  if(soldierCount(k)>0&&(k.res.food<=0||k.res.gold<=0))k.unpaid=(k.unpaid||0)+dt;else k.unpaid=0;
  if(k.unpaid>3*24*HOUR){for(const t in k.reserve)k.reserve[t]=Math.floor(k.reserve[t]*.95);k.deserted=(k.deserted||0)+1;k.unpaid=0}      // after a few days unpaid troops start to desert
  return k}
// catch-up after time away: capped, whole-hour steps so nothing explodes
function catchUp(k,seconds,step=60){seconds=Math.min(seconds,14*24*HOUR);while(seconds>0){const d=Math.min(step,seconds);tick(k,d);seconds-=d}return k}
function slots(k){let n=0;for(const b of allBuildings(k))if(ready(b)&&BUILDINGS[b.building].research)n=Math.max(n,bTier(b)>=5?3:bTier(b)>=3?2:1);return n}
// what a basket is worth: the work done since it was last emptied, on top of what comes in by itself
function harvest(k,b){const mk=BUILDINGS[b.building]&&BUILDINGS[b.building].makes,o={};if(!mk||!ready(b))return o;const share=(b.basket||0)/HOUR*(1+post(k,'reeve'));for(const x in mk){const v=Math.floor(mk[x]*PACE*(1+(b.bonus||0))*TIER_OUT[bTier(b)-1]*moraleMult(k)*share);if(v>0)o[x]=v}return o}
function barracksTier(k){let m=0;for(const b of allBuildings(k))if(b.building==='Barracks'&&ready(b))m=Math.max(m,bTier(b));return m}
const trainSpeed=k=>{const t=barracksTier(k);return t?(1+.25*(t-1))*(1+.08*techLevel(k,'Drill')+post(k,'marshal'))*mod(k,'train'):0};
const queueCap=k=>barracksTier(k)*20;                                             // soldiers waiting in the queue (GUESS)
const queued=k=>(k.training||[]).reduce((a,q)=>a+q.count,0);
const trainCost=(type,n)=>{const o={};for(const r in TROOPS[type].cost)o[r]=TROOPS[type].cost[r]*n;return o};
// two works for a town that has its walls: water before them, and one more wall close around the keep. They cost once and stay. GUESS
const WORKS={moat:{name:'Moat',tier:2,cost:{wood:250,stone:150,gold:100}},third:{name:'Keep wall',tier:3,cost:{stone:700,wood:200,iron:80,gold:250}}};
function install(cmds){
  cmds.register('works',{check(k,c){const w=WORKS[c.work],city=k.cities.find(x=>x.id===c.city);if(!w||!city)return'No such work';if(c.off)return city[c.work]?null:'It is not there';if(city[c.work])return'It is there already';if(keepTier(k)<w.tier)return'The Town Keep must be tier '+w.tier+' first';return canPay(k,w.cost)},
    apply(k,c){const w=WORKS[c.work],city=k.cities.find(x=>x.id===c.city);if(c.off){delete city[c.work];for(const r in w.cost)k.res[r]+=Math.floor(w.cost[r]/2);return false}pay(k,w.cost);city[c.work]=true;k.defended=(k.defended||0)+1;return true}});
  cmds.register('train',{check(k,c){if(!TROOPS[c.troop])return'Unknown troop type';const n=Math.floor(c.count);if(!(n>=1))return'Train at least one soldier';if(!barracksTier(k))return'Build a Barracks first';
    if(queued(k)+n>queueCap(k))return'The Barracks queue holds '+queueCap(k)+' soldiers at this tier';return canPay(k,trainCost(c.troop,n))},
    apply(k,c){const n=Math.floor(c.count);pay(k,trainCost(c.troop,n));const last=k.training[k.training.length-1];if(last&&last.type===c.troop)last.count+=n;else k.training.push({type:c.troop,count:n,per:TROOPS[c.troop].time,prog:0});return n}});
  cmds.register('forge',{check(k,c){if(!ENGINES[c.engine])return'Unknown engine';if(!forgeTier(k))return'Build a Siege Workshop first';if((k.forge||[]).length>=forgeCap(k))return'The workshop has work for now';return canPay(k,ENGINES[c.engine].cost)},
    apply(k,c){pay(k,ENGINES[c.engine].cost);(k.forge=k.forge||[]).push({type:c.engine,prog:0});return k.forge.length}});
  const tileOf=(k,c)=>{const city=k.cities.find(x=>x.id===c.city);return city&&city.tiles[c.tile]};
  cmds.register('build',{check(k,c){const t=tileOf(k,c);if(!t)return'No such tile';if(!BUILDINGS[c.name])return'Unknown building';if(t.building&&!(BUILDINGS[c.name].defense&&(BUILDINGS[t.building]||{}).defense&&t.building!==c.name))return'The tile is taken';if(t.terrain==='rock'&&!BUILDINGS[c.name].defense||t.terrain==='water')return'Cannot build there';
    if(c.name!=='Hall'&&!allBuildings(k).some(b=>b.building==='Hall'))return'Build the Town Keep first';
    const full=limitWhy(k,c.city,c.name);if(full)return full;
    if(!BUILDINGS[c.name].defense&&busyBuilders(k)>=builders(k))return'All builders are busy';return canPay(k,costOf(c.name,1))},
    apply(k,c){const t=tileOf(k,c);pay(k,costOf(c.name,1));const d=BUILDINGS[c.name].defense;t.building=c.name;t.level=1;t.remaining=buildTime(k,c.name,1);if(!d)k.raised=(k.raised||0)+1;delete t.gateWear;delete t.weapon;if(d)t.quick=true;else delete t.quick;if(!(d&&c.ox==null))stand(t,c);touch(k.cities.find(x=>x.id===c.city));return t}});
  cmds.register('upgrade',{check(k,c){const t=tileOf(k,c);if(!t||!t.building||!BUILDINGS[t.building])return'Nothing to upgrade';if(t.remaining>0)return'Still being built';const next=bTier(t)+1;if(next>TIERS)return'Already at the top tier';
    if(!BUILDINGS[t.building].keep){const why=tierAllowed(k,next);if(why)return why}else if(next>=4&&techLevel(k,'Engineering')<next)return'Needs Engineering level '+next;
    if(busyBuilders(k)>=builders(k))return'All builders are busy';return canPay(k,costOf(t.building,next))},
    apply(k,c){const t=tileOf(k,c),next=bTier(t)+1;pay(k,costOf(t.building,next));delete t.quick;t.pending=next;t.remaining=buildTime(k,t.building,next);if(next===2)k.lifted=(k.lifted||0)+1;return t}});
  cmds.register('hurry',{check(k,c){const t=tileOf(k,c);if(!t||!(t.remaining>0))return'Nothing is being built here';if(t.hurried)return'They work double shifts already';if(t.remaining<SHIFT.from)return'Almost done';return canPay(k,costOf(t.building,t.pending||bTier(t)))},
    apply(k,c){const t=tileOf(k,c);pay(k,costOf(t.building,t.pending||bTier(t)));t.remaining*=SHIFT.left;t.hurried=true;k.hurried=(k.hurried||0)+1;return t}});
  cmds.register('research',{check(k,c){if(!TECHS[c.tech])return'Unknown tech';const lv=techLevel(k,c.tech)+1;if(lv>5)return'Fully researched';if(k.researching.some(q=>q.tech===c.tech))return'Already researching';if(k.researching.length>=slots(k))return slots(k)?'All research slots are busy':'Build an Academy first';
    const cost={};for(const r in TECH_BASE)cost[r]=TECH_BASE[r]*TECH_COST[lv-1];return canPay(k,cost)},
    apply(k,c){const lv=techLevel(k,c.tech)+1,cost={};for(const r in TECH_BASE)cost[r]=TECH_BASE[r]*TECH_COST[lv-1];pay(k,cost);k.researching.push({tech:c.tech,level:lv,remaining:TECH_TIME_H[lv-1]*HOUR});return lv}});
  cmds.register('collect',{check(k,c){const t=tileOf(k,c);return t&&Object.keys(harvest(k,t)).length?null:'Nothing to collect yet'},
    apply(k,c){const t=tileOf(k,c),got=harvest(k,t),cap=storage(k);for(const x in got)k.res[x]=x==='gold'?k.res[x]+got[x]:Math.max(k.res[x],Math.min(cap,k.res[x]+got[x]));t.basket=0;k.collected=(k.collected||0)+1;return got}});
  cmds.register('move',{check(k,c){const t=tileOf(k,c),city=k.cities.find(x=>x.id===c.city),to=city&&city.tiles[c.to];if(!t||!t.building||!to)return'Nothing to move';if(t.building==='Hall')return'That stays where it is';if(t.remaining>0)return'Wait until it is finished';if(to.building||to.terrain!=='grass')return'That spot is taken';return null},
    apply(k,c){const city=k.cities.find(x=>x.id===c.city),a=city.tiles[c.tile],b=city.tiles[c.to];city.tiles[c.tile]={terrain:a.terrain};const n=Object.assign({},a,{terrain:b.terrain});stand(n,c);touch(city);city.tiles[c.to]=n;k.moved=(k.moved||0)+1;return n}});
  cmds.register('demolish',{check(k,c){const t=tileOf(k,c);if(!t||!t.building)return'Nothing there';if(t.building==='Hall')return'That stays where it is';return null},
    apply(k,c){const city=k.cities.find(x=>x.id===c.city),t=city.tiles[c.tile],back=costOf(t.building,1),spare=countIn(city,t.building)>limitOf(k,t.building);for(const x in back)k.res[x]+=spare?back[x]:Math.floor(back[x]/2);   // one too many gives everything back
      city.tiles[c.tile]={terrain:t.terrain};touch(city);return back}});
  // tiles: a list; first: do these before the rest (somebody is waiting to build there)
  cmds.register('clear',{check(k,c){const L=(c.tiles||[]).filter(i=>clearAt(k,[c.city,i]));if(!L.length)return'Nothing to clear here';return null},
    apply(k,c){const Q=k.clearing=k.clearing||[],has=i=>Q.findIndex(q=>q[0]===c.city&&q[1]===i),add=[];for(const i of new Set(c.tiles)){if(!clearAt(k,[c.city,i]))continue;const at=has(i);if(at>=0){if(!c.first)continue;if(at===0)continue;Q.splice(at,1)}add.push([c.city,i])}if(c.first)Q.unshift(...add);else Q.push(...add);Q.length=Math.min(Q.length,CLEAR_MAX);return add.length}});
  cmds.register('clearStop',{check(k){return k.clearing&&k.clearing.length?null:'Nobody is clearing land'},apply(k){const n=k.clearing.length;k.clearing=[];k.clearT=0;return n}});
  cmds.register('setTax',{check(k,c){return typeof c.value==='number'&&c.value>=0&&c.value<=1?null:'Tax must be between 0 and 1'},apply(k,c){k.tax=c.value;k.taxSet=true;return k.tax}});
}
const Economy={SHIFT,WORKS,LEARN,TECH_DOES,techCost,techLevel,learned,ENGINES,forgeTier,forgeSpeed,forgeCap,limitOf,countIn,limitWhy,buildTime,EARLY,CLEAR,clearLeft,built,touch,busyBuilders,PACE,BASKET,harvest,TROOPS,barracksTier,trainSpeed,queueCap,queued,trainCost,soldierCount,RES,TIERS,TIER_COST,TIER_TIME_H,TIER_OUT,BUILDINGS,TECHS,TECH_TIME_H,newKingdom,keepTier,tierAllowed,costOf,builders,morale,moraleMult,housing,storage,rates,tick,catchUp,slots,install,allBuildings};
if(typeof module!=='undefined'&&module.exports)module.exports=Economy;else root.Economy=Economy;
})(typeof globalThis!=='undefined'?globalThis:this);
