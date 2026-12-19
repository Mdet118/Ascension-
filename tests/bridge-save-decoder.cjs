// Isolated fixed-world bridge combat with the real save decoder; no browser/storage UI.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('classic.html','utf8');
function section(a,b){const p=html.indexOf(a),q=html.indexOf(b,p);assert(p>=0&&q>p);return html.slice(p,q)}
const env=vm.createContext({assert,console});
const adapters=`
let s,speed=1;
const document={addEventListener(){}},classes=['Guard','Archer','Cavalry','Mage'],worldSizes=[14,20,30,48],realm=()=>s.realm,frontier=()=>s.frontier,troops=()=>s.realm.units,note=()=>{},say=()=>{},fogEnabled=false,mapSight=()=>new Set(s.frontier.known),worldWidth=()=>s.generation.size,capitalIndex=()=>24*48+24,defs={};
`;
const game=['city-art.js','districts.js','factions.js','march.js','conquest.js','training.js','civilization.js','world-data.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+'\n'+require('./war-modules.cjs')();
const test=`
let checks=0;
const eq=(a,b)=>{assert.equal(a,b);checks++};
const bridge=4*48+18,rival=bridge+1;
const reload=()=>{s=decodeSave(JSON.stringify(s))};
function setup(){
 const generation={...fixedWorld(10),size:48,kingdoms:10,version:1,seed:'bridge-test'};
 s={tick:4,pop:12,generation,r:{food:100,gold:100,stone:0,wood:0},tiles:Array.from({length:144},()=>({terrain:'grass'})),people:Array.from({length:12},(_,id)=>({id,name:'Citizen '+id,...(id<10?{service:'Guard'}:{})})),realm:{army:10,xp:0,units:{...emptyArmyUnits(),Guard:10}},frontier:{position:bridge,known:[bridge,rival],towns:[],armies:[{id:1,level:1,victories:0,armyAt:bridge,goal:rival,travel:2,units:{...emptyArmyUnits(),Guard:10}}]},factions:createFactions(9)};
 s.tiles[78].building='Hall';startConquest();s.conquest.land[bridge]=0;s.conquest.land[rival]=1;
 s.factions.forEach(a=>{a.power=0;a.wealth=0});Object.assign(s.factions[0],{power:10,fieldAt:rival});
 s.conquest.marches=[{key:1,from:rival,id:bridge,eta:12,duration:12}];reload();
}
setup();eq(s.generation.cells[bridge],'Bridge');advanceArmy();conquestTick();eq(s.frontier.armies[0].travel,3);eq(s.conquest.marches[0].eta,12);
reload();s.tick=5;advanceArmy();conquestTick();eq(s.conquest.marches.length,1);eq(s.conquest.marches[0].def,0);eq(s.conquest.marches[0].eta,17);eq(s.frontier.armies[0].goal,undefined);eq(s.frontier.armies[0].armyAt,bridge);
reload();advanceArmy();conquestTick();eq(s.conquest.marches.length,1);eq(s.conquest.marches[0].eta,17);eq(s.realm.army,10);
s.tick=9;advanceArmy();conquestTick();eq(s.realm.army,9);eq(s.conquest.marches[0].round,1);reload();conquestTick();eq(s.realm.army,9);eq(s.conquest.marches[0].round,1);
s.tick=13;conquestTick();eq(s.realm.army,9);eq(s.conquest.marches[0].round,2);reload();conquestTick();eq(s.realm.army,9);
s.tick=17;conquestTick();eq(s.conquest.marches.length,0);eq(s.conquest.land[bridge],0);const survivors=s.realm.army;reload();conquestTick();eq(s.conquest.marches.length,0);eq(s.realm.army,survivors);eq(forceSize(fieldArmies()[0]),survivors);
console.log(checks+' fixed-world bridge save decoder assertions passed');
`;
vm.runInContext([adapters,game,section('const landscapes=','// Version 1 uses'),section('function validateResearch(','function startResearch('),section('function decodeSave(','function notice('),test].join('\n'),env);
