const assert=require('node:assert/strict');
const X=require('../game/gear');
const C=require('../game/commanders');
let gear={};
for(const item of X.items){
 assert.ok(C.ORDER.includes(item.rarity));
 gear=X.equip(gear,item.id);
 assert.equal(gear[item.slot],item.id);
 assert.ok(X.bonuses(gear)[item.stat]>0);
 assert.equal(X.bonuses(gear,{[item.stat]:0.22})[item.stat],0.25);
 assert.equal(X.drop(item.source,()=>0),X.items.find(x=>x.source===item.source).id);
}
assert.equal(Object.keys(gear).length,4);
assert.equal(X.bonuses({mount:gear.weapon}).speed,0);
assert.throws(()=>X.equip(gear,'bad'));

