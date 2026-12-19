const assert=require('node:assert/strict');
const X=require('../game/siege-engines');
const keys=Object.keys(X.tools),winners=new Set();
assert.equal(keys.length,8);
for(const key of keys){
 const t=X.tools[key],base=X.resolve(key,t.hp),hit=X.resolve(key,t.hp,t.counter);
 assert.ok(t.cost>0&&t.seconds>0&&t.hp>0&&X.tools[t.counter]);
 assert.ok(hit.hp<base.hp);
 for(const k of ['wall','gate','troops','access']){
  if(t[k]) assert.ok(hit[k]<base[k]);
  assert.equal(X.resolve(key,0)[k],0);
 }
}
for(const opponent of [null,'oil','sally','stakes']) for(const field of ['wall','gate','troops','access']){
 const row=keys.slice(0,5).map(k=>[k,X.resolve(k,X.tools[k].hp,opponent)[field]]);
 const best=Math.max(...row.map(x=>x[1]));
 winners.add(row.find(x=>x[1]===best)[0]);
}
assert.ok(winners.size>=4);

