const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const env=vm.createContext({assert,console});
for(const file of ['world-data','factions','march','conquest'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),env);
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
const first=s.conquest.land.findIndex(x=>x===1);
army={armyAt:first,units:{Guard:1},level:1,victories:0};
s.frontier.armies=[army];conquestTick();assert.equal(s.conquest.assaults.length,1);
s.tick+=18;conquestTick();assert.equal(army.armyAt,capitalIndex());
army.armyAt=first;s.frontier.armies.push({...army,units:{Guard:6}});
conquestTick();s.tick+=17;conquestTick();assert.equal(s.conquest.land[first],1);
s.tick++;conquestTick();assert.equal(s.conquest.land[first],0);
assert.equal(army.victories,1);
const check=x=>assert(x);
validateConquest(JSON.parse(JSON.stringify(s)),check);
s.conquest.winner=2;assert.throws(()=>validateConquest(s,check));
for(const count of [10,25,50,100]){
setup(count);speed=1;
for(let i=6;i<=60000&&s.conquest.winner<0;i+=6){
 s.tick=i;conquestTick();
 if(i%24===0)for(const a of s.factions){
 a.wealth+=a.land*2;if(a.wealth>=12&&a.power<30+a.land*8){a.wealth-=4;a.power+=2}}
}
console.log('AI simulation',s.tick,s.conquest.winner);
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
const fogEnabled=false,mapSight=()=>new Set(open),updateWorldView=()=>{};
marchBusy=()=>false;chartMarch=()=>{};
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
 conquestTick();assert.equal(s.conquest.land[id],mode==='undefended'?1:0);
 assert.equal(s.conquest.marches.length,0);
}
setup();s.frontier.armies=[{...army,armyAt:first}];conquestTick();
validateConquest(JSON.parse(JSON.stringify(s)),check);
s.frontier.armies=[];s.tick++;conquestTick();assert.equal(s.conquest.assaults.length,0);
for(const relief of [false,true]){
 setup();const id=capitalIndex()+1,from=id+1;
 s.frontier.towns=[{id}];s.conquest.land[id]=0;s.conquest.land[from]=1;
 s.conquest.marches=[{key:1,id,from,eta:1,duration:12}];conquestTick();
 assert.equal(s.conquest.land[id],0);assert.equal(s.conquest.marches[0].eta,19);
 s=JSON.parse(JSON.stringify(s));validateConquest(s,check);
 s.tick=18;conquestTick();assert.equal(s.conquest.land[id],0);
 if(relief)s.frontier.armies=[{...army,armyAt:id,units:{Guard:10}}];
 s.tick=19;conquestTick();assert.equal(s.conquest.land[id],relief?0:1);
}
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
