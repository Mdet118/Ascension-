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
s.frontier.armies=[army];conquestTick();assert.equal(army.armyAt,capitalIndex());
army.armyAt=first;s.frontier.armies.push({...army,units:{Guard:6}});
conquestTick();assert.equal(s.conquest.land[first],0);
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
console.log('passed');
`,env);