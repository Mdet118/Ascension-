const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const fn=name=>part('function '+name+'(', '\n}')+'\n}';
vm.runInNewContext([
  'let TEST_UNLIMITED=false,TEST_RECRUIT=false,s={r:{gold:10,food:20}};const say=()=>{},levels=()=>0;',
  fs.readFileSync('training.js','utf8'),
  part('const recruitRates=', 'function enlist('),
  part('const technologies=', 'function validateResearch('),
  html.match(/function capacity.*$/m)[0],fn('shortage'),fn('price'),fn('spend'),
  'const tier=t=>t.level,districtNames={},upgradeable=new Set(["Wall","Hall"]),defs={Wall:{cost:{stone:5}}};',
  fn('buildingUpgradeCost'),
  `
  assert.equal(recruitPrice('Guard'),'10 food, 5 gold · 4h');
  assert(!spend(recruitCost('Cavalry')));assert.equal(s.r.food,20);
  assert(spend(recruitCost('Guard',2)));assert.equal(s.r.gold+s.r.food,0);
  for(const name of Object.keys(technologies)){
    const first=techQuote(name);
    assert(first.gold<=capacity('gold'));
    const last=techQuote(name,{research:{levels:{[name]:2}}});
    assert.equal(last.ticks,3*first.ticks);assert.equal(last.gold,3*first.gold);
  }
  for(const building of upgradeable){
    const a=buildingUpgradeCost({building,level:1}),b=buildingUpgradeCost({building,level:2});
    assert(b.wood>a.wood&&b.stone>a.stone);
  }
  TEST_UNLIMITED=TEST_RECRUIT=true;
  assert(spend(recruitCost('Mage')));assert.equal(s.r.gold,0);
  assert.equal(recruitPrice('Mage'),'Free');
  `
].join('\n'),{assert});
console.log('Economy checks passed');

vm.runInNewContext([
  fs.readFileSync('training.js','utf8'),
  part('const recruitRates=', 'function disband('),
  fn('shortage'),fn('spend'),
  `
  const supply={food:60,gold:30},classes=['Guard','Cavalry'],test=x=>assert(x);
  let s={r:supply,people:[1,2,3].map(id=>({id,age:20,mood:70,health:80})),realm:{army:0,units:{Guard:0,Cavalry:0}}};
  let TEST_RECRUIT=false,TEST_UNLIMITED=false,stable=true,home=true;
  const army={id:1,units:{Guard:0}},fieldArmies=()=>[army],forceSize=()=>0,commanderCapacity=()=>1;
  const people=()=>{},stats=()=>{},note=()=>{},say=()=>{},levels=()=>1,count=()=>stable;
  const civilians=()=>s.people.filter(p=>!p.service).length,realm=()=>s.realm,canManageArmy=()=>home, troops=()=>s.realm.units;
  validateTraining(s,test);
  assert(enlist('Guard',1,null,army));
  assert(!enlist('Guard',1,null,army));
  assert(enlist('Cavalry',1));
  assert(!enlist('Guard',1));
  for(let i=0;i<3;i++)trainingTick();
  assert.equal(s.realm.army,0);
  s=JSON.parse(JSON.stringify(s));validateTraining(s,test);
  assert.throws(()=>validateTraining({...s,training:[s.training[0],s.training[0]]},test));
  home=false;trainingTick();assert.equal(s.realm.army,1);assert.equal(army.units.Guard,0);
  stable=false;trainingTick();assert.equal(s.training[0].left,10);
  const order=s.training[0];cancelTraining(order);cancelTraining(order);
  assert.equal(s.r.food,50);assert.equal(s.r.gold,25);
  TEST_RECRUIT=TEST_UNLIMITED=true;enlist('Guard',10);assert.equal(s.realm.army,11);
  `
].join('\n'),{assert});
console.log('Training checks passed');
