// Deterministic AI combat choices and conquest save validation, not a full campaign.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const env=vm.createContext({assert,console});
for(const path of ['world-data','factions','march','conquest'])vm.runInContext(fs.readFileSync(path+'.js','utf8'),env);
vm.runInContext(`
let s,speed=1;
const worldWidth=()=>s.generation.size,capitalIndex=()=>24*48+24,note=()=>{},say=()=>{},fogEnabled=false,mapSight=()=>new Set(s.conquest.land.keys()),frontier=()=>s.frontier,troops=()=>s.realm.units;
let checks=0;
const eq=(a,b)=>{assert.equal(a,b);checks++};
const check=x=>assert(x);
const road=capitalIndex()+1,origin=road+1,third=road+48;
function setup(){
 s={generation:{...fixedWorld(10),size:48},tick:13,frontier:{armies:[],towns:[]},realm:{army:0,units:emptyArmyUnits()},factions:createFactions(9)};
 startConquest();s.conquest.land[road]=0;s.conquest.land[origin]=1;
 s.factions.forEach(a=>{a.power=0;a.wealth=0});Object.assign(s.factions[0],{power:24,fieldAt:origin,alignment:'Evil',relation:-10});
 s.conquest.marches=[{key:1,from:origin,id:road,duration:12,eta:13}];
}
function reload(){s=JSON.parse(JSON.stringify(s));validateConquest(s,check)}
for(const [count,withdraw] of [[4,false],[30,true]]){
 setup();conquestTick();eq(s.conquest.marches[0].def,0);
 s.frontier.armies=[{id:1,armyAt:road,units:{...emptyArmyUnits(),Guard:count},level:3,victories:0}];s.realm.army=count;s.realm.units.Guard=count;
 s.tick=21;conquestTick();eq(s.conquest.marches.length,withdraw?0:1);
 eq(s.factions[0].withdrawUntil,withdraw?45:undefined);reload();
 eq(s.conquest.land[road],0);eq(s.factions[0].fieldAt,origin);
 if(withdraw){s.factions[0].wealth=5;s.tick=24;conquestTick();eq(s.conquest.marches.some(m=>m.key===1),false)}
}
for(const power of [24,48]){
 setup();s.frontier.towns=[{id:road}];s.factions[0].power=power;conquestTick();
 eq(s.conquest.marches.length,power<38?0:1);eq(!!s.factions[0].regroup,power<38);
 if(power>=38)eq(s.conquest.marches[0].eta,31);
 eq(s.conquest.land[road],0);reload();
}
for(const relation of [70,-20]){
 setup();s.tick=6;s.conquest.land[third]=2;s.conquest.marches[0]={key:1,from:origin,id:road,def:0,duration:12,eta:17};
 Object.assign(s.factions[1],{fieldAt:third,power:24,wealth:3,relation,alignment:'Evil'});
 conquestTick();const b=s.conquest.marches.find(m=>m.key===1);eq(b.aid[0].key,2);eq(b.aid[0].side,relation>=60?0:1);eq(b.aid[0].eta,12);eq(s.factions[1].wealth,0);reload();
 s.tick=12;conquestTick();eq(s.conquest.marches.find(m=>m.key===1).aid.length,1);eq(s.factions[1].wealth,0);
}
console.log(checks+' rival AI decision assertions passed');
`,env);
