const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const env=vm.createContext({assert,console});
vm.runInContext(""+require('./tests/war-modules.cjs')(),env);
for(const file of ['world-data','factions','march','conquest'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),env);
const view=fs.readFileSync('world-view.js','utf8');
vm.runInContext(view.slice(view.indexOf('const armySightRadius'),view.indexOf('function visibleRegions')),env);
vm.runInContext(`
let s,speed=1,army;
const worldWidth=()=>s.generation.size,capitalIndex=()=>24*48+24,note=()=>{},say=()=>{};
fieldArmies=()=>s.frontier.armies;
function setup(count=10){
  s={generation:{...fixedWorld(count),size:48},tick:1,frontier:{armies:[]},factions:newRoster(count)};
  startConquest();
}
for(const key of [0,1,9]){
 const land=Array(101).fill(-1);land[100]=-2;land.fill(key,0,79);
 assert.equal(conquestScore(land,9).winner,-1);
 land[79]=key;assert.equal(conquestScore(land,9).winner,key);
}
setup();
const fogEnabled=false,mapSight=()=>new Set(s.conquest.land.keys()),updateWorldView=()=>{};
marchBusy=()=>false;chartMarch=()=>{};
const first=s.conquest.land.findIndex(x=>x===1);
army={armyAt:first,units:{Guard:1},level:1,victories:0};
s.frontier.armies=[army];conquestTick();assert.equal(s.conquest.assaults.length,1);
s.tick+=18;conquestTick();assert.equal(army.armyAt,first);assert.equal(army.goal,capitalIndex());clearMarch(army);
army.armyAt=first;s.frontier.armies.push({...army,units:{Guard:40}});
conquestTick();assert.equal(s.conquest.assaults.length,0);
s.tick+=6;conquestTick();assert.equal(s.conquest.assaults.length,1);s.tick+=17;conquestTick();assert.equal(s.conquest.land[first],1);
s.tick++;conquestTick();assert.equal(s.conquest.land[first],0);
assert.equal(army.victories,1);
assert.equal(s.frontier.towns[0].id,first);
assert.equal(s.factions[0].land,0);
const check=x=>assert(x);
validateConquest(JSON.parse(JSON.stringify(s)),check);
s.conquest.winner=2;assert.throws(()=>validateConquest(s,check));
for(const count of [10,25,50,100]){
setup(count);speed=1;
for(let i=1;i<=120000&&s.conquest.winner<0;i++){
 s.tick=i;conquestTick();
 resourceHour();
 if(i%24===0)for(const a of s.factions){
 fundRivalArmy(a)}
}
console.log('AI simulation',s.tick,s.conquest.winner,s.factions.slice(0,5).map(a=>a.land));
assert(s.conquest.winner>0);assert.equal(speed,0);
validateConquest(JSON.parse(JSON.stringify(s)),check);
}
setup();
const open=s.conquest.land.flatMap((x,i)=>x===-2?[]:[i]);
const goal=Math.ceil(open.length*.8);
for(const id of open.slice(0,goal-1))s.conquest.land[id]=0;
s.frontier.armies=[{...army,armyAt:open[goal-1],units:{Guard:10}}];
conquestTick();assert.equal(s.conquest.winner,0);
validateConquest(JSON.parse(JSON.stringify(s)),check);
army=s.frontier.armies[0];army.armyAt=capitalIndex();army.goal=army.armyAt+1;army.travel=2;
orderMarch(army.armyAt+2,army);assert.equal(army.travel,2);
orderMarch(army.armyAt-1,army);assert.equal(army.travel,undefined);
setup();s.tick=6;conquestTick();
const move=s.conquest.marches[0];
assert.equal(move.eta,12);assert.equal(s.conquest.land[move.id],-1);
validateConquest(JSON.parse(JSON.stringify(s)),check);
const broken=JSON.parse(JSON.stringify(s));broken.conquest.marches[0].id=move.from;
assert.throws(()=>validateConquest(broken,check));
s.tick=11;conquestTick();assert.equal(s.conquest.land[move.id],-1);
s.tick=12;conquestTick();assert.equal(s.conquest.land[move.id],move.key);
for(const mode of ['intercept','reinforce','undefended']){
 setup();s.tick=5;
 const from=capitalIndex()+2,id=from-1;
 s.conquest.land[from]=1;s.conquest.land[id]=0;
 s.conquest.marches=[{from,id,key:1,eta:5,duration:12}];
 if(mode!=='undefended')s.frontier.armies=[{...army,armyAt:mode==='intercept'?from:id,units:{Guard:10}}];
 conquestTick();assert.equal(s.conquest.land[id],0);
 s.tick=17;conquestTick();assert.equal(s.conquest.land[id],mode==='undefended'?1:0);
 assert.equal(s.conquest.marches.length,0);
}
setup();s.frontier.armies=[{...army,armyAt:first}];conquestTick();
validateConquest(JSON.parse(JSON.stringify(s)),check);
s.frontier.armies=[];s.tick++;conquestTick();assert.equal(s.conquest.assaults.length,0);
for(const relief of [false,true]){
 setup();const id=capitalIndex()+1,from=id+1;
 s.factions[0].power=56;s.frontier.towns=[{id}];s.conquest.land[id]=0;s.conquest.land[from]=1;
 s.conquest.marches=[{key:1,id,from,eta:1,duration:12}];conquestTick();
 assert.equal(s.conquest.land[id],0);assert.equal(s.conquest.marches[0].eta,19);
 s=JSON.parse(JSON.stringify(s));validateConquest(s,check);
 s.tick=18;conquestTick();assert.equal(s.conquest.land[id],0);
 if(relief)s.frontier.armies=[{...army,armyAt:id,units:{Guard:10}}];
 s.tick=19;conquestTick();assert.equal(s.conquest.land[id],relief?0:1);
}
setup();
const field=capitalIndex()+1;
s.conquest.land[field]=1;
s.frontier.armies=[{...army,armyAt:field,units:{Guard:1}}];
conquestTick();assert.equal(s.conquest.assaults[0].end,13);
s=JSON.parse(JSON.stringify(s));validateConquest(s,check);
s.tick=12;conquestTick();assert.equal(s.conquest.land[field],1);
s.frontier.armies.push({...army,armyAt:field,units:{Guard:16}});
s.tick=13;conquestTick();assert.equal(s.conquest.land[field],0);
assert.equal(s.conquest.assaults.length,0);
setup();
for(const reinforce of [false,true]){
 setup();s.tick=2;
 const from=field+1;
 s.conquest.land[from]=1;s.conquest.land[field]=0;
 s.conquest.marches=[{key:1,from,id:field,eta:2,duration:12}];
 conquestTick();
 assert.equal(s.conquest.marches[0].eta,14);
 s=JSON.parse(JSON.stringify(s));validateConquest(s,check);
 s.tick=13;conquestTick();assert.equal(s.conquest.land[field],0);
 if(reinforce)s.frontier.armies=[{...army,armyAt:field,units:{Guard:16}}];
 s.tick=14;conquestTick();assert.equal(s.conquest.land[field],reinforce?0:1);
}
setup();
const recruit={wealth:0,land:1,power:16};
fundRivalArmy(recruit);assert.equal(recruit.power,16);
recruit.wealth=10;fundRivalArmy(recruit);assert.equal(recruit.power,18);assert.equal(recruit.wealth,8);
const classes=['Guard'],troops=()=>s.realm.units;
s.realm={army:6,units:{Guard:6}};
s.frontier.armies=[{units:{Guard:6},armyAt:capitalIndex(),level:1}];
fieldLosses(s.frontier.armies,2);
s=JSON.parse(JSON.stringify(s));validateConquest(s,check);
assert.equal(s.realm.army,4);assert.equal(s.realm.units.Guard,4);
assert.equal(forceSize(s.frontier.armies[0]),4);
for(const side of [1,2]){
 setup();s.tick=1;
 const id=capitalIndex()+1,from=id+1;
 s.conquest.land[id]=2;s.conquest.land[from]=1;
 const fight={id,from,key:1,def:2,duration:12,eta:13};
 s.conquest.marches=[fight];
 const help={id:1,level:1,armyAt:capitalIndex(),units:{Guard:8}};
 s.frontier.armies=[help];s.realm={army:8,units:{Guard:8}};
 assert(!offerSupport(fight,help,4));
 assert(offerSupport(fight,help,side));
 assert(!offerSupport(fight,help,side));
 s=JSON.parse(JSON.stringify(s));validateConquest(s,check);
 s.tick=13;conquestTick();
 assert.equal(s.conquest.land[id],side);
 assert.equal(s.realm.army,7);
}
setup();
const seat=s.conquest.land.indexOf(1);
const nextStep=rivalStep(s.conquest,1,seat,conquestScore(s.conquest.land,9).totals);
assert(adjacentRegions(seat).includes(nextStep));
assert(worldPassable(nextStep));
const goalId=s.factions[0].objective;
const distances=seatDistances(s.generation,goalId);
assert.equal(distances[goalId],0);
assert.equal(distances[nextStep],distances[seat]-1);
validateConquest(s,check);
s.factions[0].objective=-1;
assert.throws(()=>validateConquest(s,check));
// At four hours infantry has travelled 4/6 and the rival has travelled 4/12.
setup();
const road=capitalIndex()+1,origin=road+1;
const column={id:1,level:1,armyAt:road,units:{Guard:10}};
s.realm={army:10,units:{Guard:10}};
s.frontier.armies=[column];
s.conquest.land[road]=0;s.conquest.land[origin]=1;
s.conquest.marches=[{from:origin,id:road,key:1,duration:12,eta:13}];
s.factions[0].fieldAt=origin;
assert(pursueRival(column,1));
for(s.tick=2;s.tick<=5;s.tick++){
  advanceArmy();conquestTick();
  if(s.tick<5)assert.equal(s.conquest.marches[0].def,undefined);
}
assert.equal(column.armyAt,road);
assert.equal(column.goal,undefined);assert.equal(column.pursuit,undefined);
assert.equal(s.conquest.marches[0].def,0);
assert.equal(s.conquest.marches[0].eta,17);
validateConquest(JSON.parse(JSON.stringify(s)),check);
column.formation='Square';
assert.equal(formationBonus([column],false),2);
assert.equal(formationBonus([column],true),0);
s.tick=9;conquestTick();
assert.equal(forceSize(column),9);
conquestTick();assert.equal(forceSize(column),9);
s.tick=13;conquestTick();
assert.equal(s.conquest.marches[0].round,2);
validateConquest(JSON.parse(JSON.stringify(s)),check);
s.tick=17;conquestTick();
assert.equal(s.conquest.land[road],0);
assert.equal(s.conquest.marches.length,0);
setup();
const sortie={id:1,level:1,armyAt:road,units:{Guard:20},formation:'Wedge'};
s.realm={army:20,units:{Guard:20}};s.frontier.armies=[sortie];
s.conquest.land[road]=1;
assert.equal(formationBonus([sortie],true),3);
conquestTick();assert.equal(s.conquest.assaults.length,1);
s.tick=5;conquestTick();assert(forceSize(sortie)>=10&&forceSize(sortie)<=19,'sortie losses '+forceSize(sortie));
assert(orderMarch(capitalIndex(),sortie));
for(let hour=6;hour<=11;hour++){
 s.tick=hour;advanceArmy();conquestTick();
 assert.equal(s.conquest.assaults.length,0);
}
assert.equal(sortie.armyAt,capitalIndex());
assert.equal(s.conquest.land[road],1);
setup();
const fleeing={id:1,level:1,armyAt:origin,units:{Guard:2}};
s.realm={army:2};s.frontier.armies=[fleeing];
s.conquest.land[origin]=s.conquest.land[road]=1;
s.factions[0].power=80;
conquestTick();s.tick=19;conquestTick();
assert.equal(fleeing.goal,capitalIndex());
for(let i=1;i<=12;i++){
 s.tick++;advanceArmy();conquestTick();
 assert.equal(fleeing.armyAt,i<6?origin:i<12?road:capitalIndex());
 assert.equal(s.conquest.assaults.length,0);
}
assert.equal(fleeing.withdrawing,undefined);
setup();
s.realm={army:8};
const reliefColumn={id:1,level:1,armyAt:capitalIndex(),goal:origin,travel:5,units:{Guard:8}};
s.frontier.armies=[reliefColumn];
s.conquest.land[road]=0;s.conquest.land[origin]=1;
s.factions[0].fieldAt=origin;
s.conquest.marches=[{key:1,from:origin,id:road,eta:13,duration:12}];
s.tick=13;advanceArmy();conquestTick();
assert.equal(reliefColumn.goal,undefined);
assert.equal(reliefColumn.armyAt,road);
assert.equal(s.conquest.marches[0].def,0);
setup();
const levy=s.factions[0],keep=s.conquest.land.indexOf(1);
Object.assign(levy,{power:10,wealth:14,land:1});
s.conquest.assaults=[{def:1,id:keep,end:19}];
fundRivalArmy(levy);
assert.equal(levy.power,14);assert.equal(levy.wealth,8);
fundRivalArmy(levy);assert.equal(levy.power,14);
levy.wealth=14;
// A captured capital does not trigger the original homeland's emergency levy.
s.conquest.assaults=[{def:1,id:capitalIndex(),end:19}];
fundRivalArmy(levy);assert.equal(levy.power,16);
const post=capitalIndex()+1,home=capitalIndex(),remote=post+2;
for(const id of [home,post,post+1,remote])s.conquest.land[id]=1;
const threatened=[{def:1,id:remote,end:s.tick+6},{def:1,id:home,eta:s.tick+7}];
assert.equal(reliefStep(s.conquest,1,post,threatened),home);
assert.equal(reliefStep(s.conquest,1,home,threatened),home);
threatened[1].eta--;
assert.equal(reliefStep(s.conquest,1,post,threatened),null);
threatened[0].end+=6;
assert.equal(reliefStep(s.conquest,1,post,threatened),post+1);
s.conquest.land[post+1]=2;
assert.equal(reliefStep(s.conquest,1,post,threatened),null);
setup();
s.r={gold:0,stone:0};
const hub=first+1,quarry=first+48;
s.frontier.hubs=[hub];s.conquest.land[hub]=0;
s.tick=6;conquestTick();
const raid=s.conquest.marches.find(m=>m.key===1);
assert.equal(raid.id,hub);assert.equal(s.conquest.land[hub],0);
s.tick=raid.eta;conquestTick();
assert.equal(s.conquest.land[hub],0);
s.tick+=12;conquestTick();
assert.equal(s.conquest.land[hub],1);
assert(!sightSources().some(x=>x.id===hub));
const before=s.factions[0].wealth;
resourceHour();assert.equal(s.r.gold,0);assert.equal(s.factions[0].wealth,before+1);
assert.equal(s.generation.deposits[hub].remaining,16);
s.frontier.armies=[{id:1,armyAt:hub,level:1,units:{Guard:20}}];
s.tick++;conquestTick();s.tick+=12;conquestTick();
assert.equal(s.conquest.land[hub],0);
assert(sightSources().some(x=>x.id===hub));
resourceHour();assert.equal(s.r.gold,1);
assert.equal(s.generation.deposits[hub].remaining,16);
setup();s.conquest.marches=[];
s.generation.deposits[hub].remaining=0;
s.conquest.land[quarry]=1;
assert.equal(resourceStep(s.conquest,1,first),hub);
s.conquest.land[hub]=0;s.frontier.hubs=[hub];s.r={gold:0};
for(let i=0;i<48;i++)resourceHour();
assert.equal(s.r.gold,48);
const ranks=campaignStandings({land:[0,1,1,1,1,-2]},1);
assert.equal(ranks[0].key,1);assert.equal(ranks[0].percent,80);
assert.equal(ranks[1].needed,3);
console.log('passed');
`,env);
const html=fs.readFileSync('index.html','utf8');
const day=html.slice(html.indexOf('function townDay()')).split('\nfunction ')[0];
vm.runInContext(`
  setup();
  const occupied={id:100,pop:2,stock:{food:10}};
  s.frontier.towns=[occupied];s.conquest.land[100]=1;
  const frontier=()=>s.frontier;
  ${day}
  townDay();
  assert.equal(occupied.stock.food,10);
`,env);

const district=fs.readFileSync('districts.js','utf8');
vm.runInContext(district.slice(0,district.indexOf('\n}',district.indexOf('function neighbors('))+2),env);
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
vm.runInContext([
  section('function damageAfterArmor(', 'function raidAttack('),
  section('function raidPassable(', 'function raidSight('),
  section('function route(start,end,friendly','function battleTick(')
].join('\n'),env);
vm.runInContext(`
const walls=['Wall','Gate','Watchtower'],tier=t=>t.level||1;
for(const kind of ['Wall','Gate','Reinforced','Open']){
  setup();
  s.tiles=Array.from({length:144},()=>({terrain:'grass'}));
  s.tiles[cityHall].building='Hall';
  for(let i=60;i<72;i++)s.tiles[i].building='Wall';
  if(kind!=='Wall')s.tiles[66]={terrain:'grass',building:'Gate',level:kind==='Reinforced'?2:1};
  if(kind==='Open')s.tiles[65].building=null;
  const siege={key:1,id:capitalIndex(),def:0,eta:19};
  s.tick=7;siegeProgress(siege,24);
  if(kind==='Gate'){
    assert.equal(siege.gate,60);
    siegeProgress(siege,24);assert.equal(siege.gate,60);
  }
  s.tick=13;
  assert.equal(siegeProgress(siege,24),kind==='Gate'||kind==='Open');
  assert.equal(s.tiles[60].building,'Wall');
  if(kind==='Gate')assert.equal(s.tiles[66].building,null);
  if(kind==='Open')assert.equal(gateHP(s.tiles[66]),240);
}
console.log('Capital siege checks passed');
for(const mode of ['join','withdraw','recall']){
  setup();
  const w=s.conquest;
  w.marches=[];w.land[road]=0;
  s.tick=13;
  for(const key of mode==='join'?[1,2]:[1]){
    const from=key===1?origin:road+48;
    w.land[from]=key;
    Object.assign(s.factions[key-1],{fieldAt:from,power:24,alignment:'Evil',relation:-10});
    w.marches.push({key,from,id:road,duration:12,eta:13});
  }
  conquestTick();
  assert.equal(w.marches.length,1);
  if(mode==='join'){
    assert.deepEqual(w.marches[0].aid,[{key:2,side:1,from:road+48,eta:19}]);
    validateConquest(JSON.parse(JSON.stringify(s)),check);
    s.tick=25;conquestTick();
    assert.equal(s.factions[1].power,22);
  }else{
    s.frontier.armies=[{id:1,armyAt:mode==='recall'?origin:road,units:{Guard:30},level:5,victories:0}];
    s.tick=mode==='recall'?14:21;conquestTick();
    assert.equal(w.marches.length,0);
    assert.equal(w.land[road],0);
    assert.equal(s.factions[0].withdrawUntil,s.tick+24);
    assert.equal(s.factions[0].fieldAt,origin);
    if(mode==='withdraw'){
      s.tick=24;conquestTick();
      assert(!w.marches.some(m=>m.key===1));
    }
  }
}
console.log('Rival coordination checks passed');
`,env);

const art=fs.readFileSync('city-art.js','utf8'),title=fs.readFileSync('title.js','utf8');
vm.runInContext(art.slice(art.indexOf('function districtPlotCells'),art.indexOf('function releaseDistrictPlot')),env);
vm.runInContext(title.slice(title.indexOf('function premadeTestingCity'),title.indexOf('function foundKingdom')),env);
vm.runInContext(`
setup();
s.tiles=Array.from({length:288},()=>({terrain:'grass',building:null}));
s.kingdom={difficulty:'Normal'};
premadeTestingCity(s);
assert.equal(s.realm.army,6);
assert.equal(s.tiles.filter(t=>t.building==='Gate').length,2);
assert.equal(s.tiles.filter(t=>t.districtOwner!=null).length,12);
assert(!s.tiles.some(t=>t.districtOwner!=null&&t.building));
for(let side=1;side<=4;side++)assert(hallApproach(side)>=0);
{
  const TEST_RECRUIT=false,TEST_UNLIMITED=false,people=()=>{},stats=()=>{},realm=()=>s.realm;
  ${section('const recruitRates=', 'function recruitCost(')}
  ${(()=>{const src=fs.readFileSync('training.js','utf8');return src.slice(src.indexOf('function spanText('),src.indexOf('function renderTraining('))})()}
  ${section('function recruitCost(', 'function recruitPrice(')}
  ${section('function levels(n)', 'function beds(')}
  ${section('function shortage(cost)', 'function cancelSite(')}
  ${section('function spend(cost', 'function outpostCredits(')}
  ${section('function enlist(', 'function disband(')}
  ${html.match(/function civilians.*$/m)[0]}
  const starter=s.frontier.armies[0];
  assert(enlist('Guard',2,null,starter));
  // Normal economy: recruits are paid for now and queued; they join the army only when training completes.
  assert.equal(forceSize(starter),6);assert.equal(s.training.length,2);
  assert.equal(s.r.food,100);assert.equal(s.r.gold,25);
  // One recruit trains at a time per queue, so two Guards take two training periods.
  for(let i=0;i<trainingHours.Guard*2;i++)trainingTick();
  assert.equal(s.training.length,0);assert.equal(forceSize(starter),8);
  s.generation.deposits[hub].remaining=0;
  starter.armyAt=hub;conquestTick();
  assert.equal(s.conquest.land[hub],0);
  starter.armyAt=first;s.tick++;conquestTick();s.tick+=18;conquestTick();
  assert.equal(s.conquest.land[first],1);
  assert.equal(starter.goal,capitalIndex());
}
for(const [n,city,win] of [[6,false,false],[8,false,true],[10,true,false],[24,true,true]]){
  setup();
  const target=city?first:hub;
  if(!city)s.generation.deposits[hub].remaining=0;
  s.frontier.armies=[{id:1,level:1,armyAt:target,units:{Guard:n}}];
  s.realm={army:n,units:{Guard:n}};
  conquestTick();
  if(city){s.tick+=18;conquestTick()}
  assert.equal(s.conquest.land[target]===0,win);
  if(!city&&win)assert.equal(s.realm.army,7);
}
for(const power of [36,56]){
  setup();const id=capitalIndex(),from=id+1;
  s.conquest.land[from]=1;
  Object.assign(s.factions[0],{fieldAt:from,power});
  s.conquest.marches=[{key:1,from,id,eta:1,duration:12}];
  conquestTick();
  assert.equal(s.conquest.marches.length,power===36?0:1);
}
console.log('Walled town and capture thresholds passed');
`,env);

vm.runInContext(`
setup();
const builder=s.factions[3],warden=s.factions[1];
delete builder.city;
fundRivalArmy(builder);fundRivalArmy(warden);
assert.equal(builder.city.farms,2);
assert.equal(warden.city.guards,3);
const seatId=s.conquest.land.indexOf(2);
warden.fieldAt=seatId+1;
assert.equal(homeGuard(warden,seatId),3);
assert.equal(homeGuard(warden,seatId+1),0);
for(let day=1;day<=12;day++)fundRivalArmy(builder);
assert(builder.city.pop>12&&builder.power>23);
setup();
s.factions[0].city.guards=999;
assert.throws(()=>validateConquest(s,check));
setup();
s.conquest.marches=[];
s.factions[0].lostHub=quarry;
s.generation.deposits[quarry].remaining=1;
assert.equal(resourceStep(s.conquest,1,first),quarry);
// A friendly column two tiles away can stage, then support before resolution.
setup();
const support=s.factions[0],fightAt=capitalIndex();
support.relation=80;support.fieldAt=fightAt+2;
s.conquest.land[fightAt+1]=s.conquest.land[fightAt+2]=1;
s.conquest.land[fightAt-1]=2;s.factions[1].fieldAt=fightAt-1;
s.factions[1].power=48;
s.conquest.marches=[{key:2,from:fightAt-1,id:fightAt,def:0,eta:22,duration:18}];
s.tick=6;conquestTick();
assert.equal(s.conquest.marches.find(m=>m.key===1)?.id,fightAt+1);
s.tick=12;conquestTick();
assert(s.conquest.marches.find(m=>m.key===2).aid.some(a=>a.key===1&&a.side===0&&a.eta===18));
validateConquest(JSON.parse(JSON.stringify(s)),check);
console.log('Kingdom growth, garrison, reclamation and staging passed');
`,env);

vm.runInContext(`
setup();
const host=s.factions[0];
Object.assign(host,{power:26,wealth:40});
host.city.pop=19;host.city.farms=2;
musterReserve(host);assert.equal(host.reserve,undefined);
host.city.pop=20;musterReserve(host);
assert.deepEqual(host.reserve,{at:first,troops:6});
assert.equal(host.wealth,22);
for(const second of [false,true]){
  setup();
  const w=s.conquest,leader=s.factions[0];
  s.factions.forEach(a=>a.wealth=0);
  leader.power=24;
  w.land[hub]=w.land[quarry]=1;
  leader.fieldAt=quarry;
  if(second)leader.reserve={at:first,troops:6};
  const away=adjacentRegions(quarry).find(i=>w.land[i]===-1);
  w.marches=[{key:1,from:quarry,id:away,eta:12,duration:6}];
  s.frontier.armies=[{id:1,level:1,armyAt:hub,units:{Guard:14}}];
  s.tick=6;conquestTick();
  assert.equal(w.marches.find(m=>m.key===1).id,away);
  if(second){
    assert.equal(leader.reserve.to,hub);
    const bad=JSON.parse(JSON.stringify(s));
    bad.factions[0].reserve.to=capitalIndex();
    assert.throws(()=>validateConquest(bad,check));
  }
  s=JSON.parse(JSON.stringify(s));validateConquest(s,check);
  s.tick=12;conquestTick();
  assert.equal(s.factions[0].fieldAt,away);
  if(second)assert.equal(s.factions[0].reserve.at,hub);
  s.tick=18;conquestTick();
  assert.equal(s.conquest.land[hub],second?1:0);
  if(second){
    assert.equal(s.factions[0].reserve.troops,4);
    assert.equal(s.factions[0].reserve.to,first);
  }
}
console.log('Independent army defense passed');
`,env);

vm.runInContext(`
// The same breached gate falls with an outbound army, but a paid garrison
// holds it. Only the soldiers actually left in town can take casualties.
for(const mode of ['away','outbound','garrison','stationed','upgraded']){
  setup();
  s.tiles=Array.from({length:288},()=>({terrain:'grass',building:null}));
  s.kingdom={difficulty:'Normal'};
  premadeTestingCity(s);
  const w=s.conquest,capital=capitalIndex(),from=capital+1,a=s.frontier.armies[0];
  a.units={Guard:6};s.realm.units={Guard:6};
  if(mode==='upgraded')s.tiles[cityHall].level=3;
  if(mode==='garrison'){
    assert(releaseReserve(a,'Guard',6));
    assert.equal(capitalGarrison().count,6);
    assert(assignReserve(a,'Guard',1));
    assert.equal(capitalGarrison().count,5);
    assert(releaseReserve(a,'Guard',1));
  }else if(mode==='outbound')a.goal=capital-1;
  else if(mode!=='stationed'){a.armyAt=capital-1;w.land[a.armyAt]=0}
  w.land[from]=1;
  for(let i=0,n=0;i<w.land.length&&n<75;i++)if(w.land[i]===-1){w.land[i]=1;n++}
  Object.assign(s.factions[0],{fieldAt:from,power:['away','outbound'].includes(mode)?56:40});
  w.marches=[{key:1,from,id:capital,duration:12,eta:1}];
  conquestTick();
  assert.equal(w.marches[0].eta,19);
  for(const t of [7,13,19]){s.tick=t;conquestTick()}
  assert.equal(w.land[capital],['away','outbound'].includes(mode)?1:0,mode);
  if(['garrison','stationed'].includes(mode))assert(s.realm.army>=1&&s.realm.army<=5,mode+' casualties '+s.realm.army);else assert.equal(s.realm.army,6,mode);
  if(mode==='garrison')assert.equal(forceSize(a),0);
}
for(const size of [12,19,40]){
  setup();
  Object.assign(s.factions[0],{power:56,fieldAt:first,reserve:{at:first,troops:10}});
  s.factions[0].city.guards=5;
  assert.equal(rivalDefenseEstimate(s.factions[0],first),25);
  assert.equal(s.factions[0].reserve.troops,10);
  s.frontier.armies=[{id:1,level:3,armyAt:first,units:{Guard:size}}];
  conquestTick();s.tick=19;conquestTick();
  assert.equal(s.conquest.land[first],size===40?0:1);
  assert.equal(s.factions[0].city.guards,size===12?5:size===19?4:0);
}
console.log('Capital garrison and reinforced siege checks passed');
`,env);
vm.runInContext(`
for(const defended of [true,false]){
  setup();s.tick=6;
  const w=s.conquest,seat=capitalIndex(),base=seat+1;
  w.land[base]=1;w.land[hub]=0;
  Object.assign(s.factions[0],{power:50,fieldAt:base,reserve:{at:first,troops:8}});
  w.marches=[{id:seat,key:1,from:base,def:0,eta:24,duration:18}];
  moveReserves(w,activeBattles(w));
  assert.equal(s.factions[0].reserve.to,hub);
  assert.equal(s.factions[0].reserve.eta,18);
  s=JSON.parse(JSON.stringify(s));validateConquest(s,check);
  if(defended)s.frontier.armies=[{id:1,level:1,armyAt:hub,units:{Guard:3}}];
  s.tick=18;conquestTick();
  assert.equal(s.conquest.land[hub],defended?0:1);
  assert.equal(s.factions[0].reserve.troops,defended?5:7);
  assert.equal(s.conquest.land[seat],0);
}
console.log('Secondary raid checks passed');
`,env);
vm.runInContext(`
setup();
const three=s.factions[0];
Object.assign(three,{wealth:100,power:40,fieldAt:first});
Object.assign(three.city,{pop:32,farms:3});
for(let i=0;i<4;i++)musterReserve(three);
assert.equal(three.reserve.troops,10);
assert.equal(three.third.troops,8);
assert.equal(three.wealth,46);
const front=capitalIndex()+1;
s.tick=6;
s.conquest.land[front]=1;three.fieldAt=front;
s.conquest.land[hub]=s.conquest.land[quarry]=0;
s.conquest.marches=[{key:1,from:front,id:capitalIndex(),def:0,eta:24,duration:18}];
moveReserves(s.conquest,activeBattles(s.conquest));
assert.deepEqual(new Set([three.reserve.to,three.third.to]),new Set([hub,quarry]));
s=JSON.parse(JSON.stringify(s));validateConquest(s,check);
s.tick=18;conquestTick();
assert.equal(s.conquest.land[hub],1);
assert.equal(s.conquest.land[quarry],1);
assert.equal(s.conquest.marches.find(m=>m.key===1).id,capitalIndex());
console.log('Three simultaneous army orders passed');
`,env);
