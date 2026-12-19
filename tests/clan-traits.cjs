const assert=require('node:assert/strict');
const {clans,attributeFamilies}=require('../game/lore');
const {families,modsFor}=require('../game/clan-traits');
assert.deepEqual(Object.keys(families).sort(),attributeFamilies.map(f=>f.name).sort());
for(const pair of Object.values(families)){
  assert.equal(pair.length,2);
  for(const mods of pair){
    assert(Object.keys(mods).length);
    for(const n of Object.values(mods)) assert(n>=0.85&&n<=1.25&&n!==1);
  }
}
for(const {id,strength,flaw} of clans){
  assert.notEqual(strength,flaw);
  const result=modsFor(id);
  assert.deepEqual(result,{...families[strength][0],...families[flaw][1]});
  for(const n of Object.values(result)) assert(n>=0.85&&n<=1.25);
}
const merrow=modsFor('house-merrow');
assert(merrow.gateHealth>1&&merrow.longMarchSpeed<1);
merrow.gateHealth=0;
assert(modsFor('house-merrow').gateHealth>1);
assert.throws(()=>modsFor(''),RangeError);
