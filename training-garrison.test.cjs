const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const recruit=html.slice(html.indexOf('const recruitRates='),html.indexOf('function disband()',html.indexOf('const recruitRates=')));
const env=vm.createContext({assert});
vm.runInContext(`
let s,TEST_RECRUIT=false,army,hasStable=true;
const classes=['Guard','Archer','Cavalry','Mage'],armyNames=['First'];
const realm=()=>s.realm, troops=()=>s.realm.units, fieldArmies=()=>army?[army]:[],people=()=>{},stats=()=>{},say=()=>false,note=()=>{},levels=()=>2,count=()=>hasStable?1:0;
const civilians=()=>s.people.filter(p=>!p.service).length,canManageArmy=a=>!a.away,forceSize=a=>Object.values(a.units).reduce((x,y)=>x+y,0),commanderCapacity=()=>10;
const spend=cost=>{if(Object.entries(cost).some(([k,n])=>s.r[k]<n))return false;for(const [k,n] of Object.entries(cost))s.r[k]-=n;return true};
const price=()=> '';
function setup(){TEST_RECRUIT=false;hasStable=true;army={id:1,units:{Guard:0,Archer:0,Cavalry:0,Mage:0}};s={r:{food:100,gold:100},realm:{army:0,units:{Guard:0,Archer:0,Cavalry:0,Mage:0}},people:Array.from({length:5},(_,id)=>({id,health:100,mood:100,age:30}))}}
`+fs.readFileSync('training.js','utf8')+recruit+`
Object.assign(trainingHours,{Guard:4,Archer:6,Cavalry:10,Mage:10}); // these checks are about queues, so they keep the old short timings
setup();assert.equal(enlist('Guard',1),true);assert.equal(s.r.food,90);assert.equal(s.r.gold,95);assert.equal(realm().army,0);
for(let i=0;i<3;i++)trainingTick();assert.equal(realm().army,0);
s=JSON.parse(JSON.stringify(s));validateTraining(s,assert);trainingTick();assert.equal(realm().army,1);assert.equal(troops().Guard,1);trainingTick();assert.equal(realm().army,1);
setup();enlist('Archer',1);let job=s.training[0];cancelTraining(job);cancelTraining(job);assert.equal(s.r.gold,100);assert.equal(s.r.food,100);
setup();enlist('Guard',1,null,army);army.away=true;for(let i=0;i<4;i++)trainingTick();assert.equal(army.units.Guard,0);assert.equal(troops().Guard,1);
setup();enlist('Guard',1,null,army);for(let i=0;i<4;i++)trainingTick();assert.equal(army.units.Guard,1);
setup();hasStable=false;assert.equal(enlist('Cavalry',1),false);assert.equal(s.r.food,100);
setup();enlist('Guard',1,s.people[0]);assert.equal(enlist('Archer',1,s.people[0]),false);assert.equal(s.training.length,1);
setup();TEST_RECRUIT=true;enlist('Guard',100);assert.equal(troops().Guard,100);assert.equal(s.r.food,100);assert.equal(s.training,undefined);
`,env);
console.log('Recruitment, garrison, save/reload, cancellation and test-mode checks passed');
