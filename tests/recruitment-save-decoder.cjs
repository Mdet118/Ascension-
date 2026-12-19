// Isolated game decoder integration: UI/storage adapters, not a browser or full load.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('classic.html','utf8');
function section(a,b){const p=html.indexOf(a),q=html.indexOf(b,p);assert(p>=0&&q>p);return html.slice(p,q)}
const env=vm.createContext({assert,console});
const adapters=`
let s,TEST_RECRUIT=false;
const document={addEventListener(){}},classes=['Guard','Archer','Cavalry','Mage'],realm=()=>s.realm,people=()=>{},stats=()=>{},note=()=>{},say=()=>false,frontier=()=>s.frontier,capitalIndex=()=>0,worldPassable=()=>true;
const civilians=()=>s.pop-s.people.filter(p=>p.service).length;
const count=n=>s.tiles.filter(t=>t.building===n&&!t.remaining).length,levels=n=>s.tiles.filter(t=>t.building===n&&!t.remaining).length;
const spend=cost=>{if(Object.entries(cost).some(([k,n])=>s.r[k]<n))return false;for(const [k,n] of Object.entries(cost))s.r[k]-=n;return true};
const defs={Barracks:{},Stable:{}};const price=()=>'';
`;
const game=['city-art.js','districts.js','factions.js','march.js','conquest.js','training.js','civilization.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
const test=`
Object.assign(trainingHours,{Guard:4,Archer:6,Cavalry:10,Mage:10}); // these checks are about queues, so they keep the old short timings
let checks=0;
const eq=(a,b)=>{assert.equal(a,b);checks++};
const reload=()=>{s=decodeSave(JSON.stringify(s))};
function setup(){
 s={tick:1,pop:6,r:{food:100,gold:100,stone:0,wood:0},tiles:Array.from({length:144},()=>({terrain:'grass'})),people:Array.from({length:6},(_,id)=>({id,name:'Citizen '+id,age:30,health:100,mood:100})),realm:{army:0,xp:0,units:emptyArmyUnits()},frontier:{position:0,known:[0,1],towns:[],armies:[makeCommander(1,0,0)]}};
 s.tiles[78].building='Hall';s.tiles[65].building='Barracks';s.tiles[66].building='Stable';reload();
}
setup();const a=fieldArmies()[0];
eq(enlist('Guard',1,null,a),true);eq(s.r.food,90);eq(s.r.gold,95);eq(capitalGarrison().count,0);
trainingTick();reload();eq(s.training[0].left,3);eq(s.realm.army,0);eq(forceSize(fieldArmies()[0]),0);
for(let i=0;i<3;i++)trainingTick();reload();
eq(s.realm.army,1);eq(forceSize(fieldArmies()[0]),1);eq(capitalGarrison().count,0);trainingTick();eq(s.realm.army,1);eq(s.r.gold,95);
setup();enlist('Archer',1);trainingTick();reload();const job=s.training[0];cancelTraining(job);cancelTraining(job);reload();
eq(s.r.gold,100);eq(s.r.food,100);eq(s.training.length,0);eq(s.realm.army,0);
setup();enlist('Guard',1,null,fieldArmies()[0]);fieldArmies()[0].armyAt=1;reload();
for(let i=0;i<4;i++)trainingTick();reload();
eq(forceSize(fieldArmies()[0]),0);eq(capitalGarrison().count,1);eq(s.realm.army,1);
console.log(checks+' real save decoder and recruitment assertions passed');
`;
vm.runInContext([adapters,game,section('function troops(){','function disband()'),section('function validateResearch(','function startResearch('),section('function decodeSave(','function notice('),test].join('\n'),env);
