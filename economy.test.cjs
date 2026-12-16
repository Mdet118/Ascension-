const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const fn=name=>part('function '+name+'(', '\n}')+'\n}';
vm.runInNewContext([
  'let TEST_UNLIMITED=false,TEST_RECRUIT=false,s={r:{gold:10,food:20}};const say=()=>{},levels=()=>0;',
  part('const recruitRates=', 'function enlist('),
  part('const technologies=', 'function validateResearch('),
  html.match(/function capacity.*$/m)[0],fn('shortage'),fn('price'),fn('spend'),
  'const tier=t=>t.level,districtNames={},upgradeable=new Set(["Wall","Hall"]),defs={Wall:{cost:{stone:5}}};',
  fn('buildingUpgradeCost'),
  `
  assert.equal(recruitPrice('Guard'),'10 food, 5 gold');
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
