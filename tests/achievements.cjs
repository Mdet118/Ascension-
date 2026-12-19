const assert=require('node:assert/strict');
const X=require('../game/achievements');
assert.equal(X.catalogue.length,60);
assert.equal(new Set(X.catalogue.map(x=>x.id)).size,60);
for(const a of X.catalogue){
 assert.deepEqual(X.evaluate({events:[a.event,a.event]}),[a]);
 assert.deepEqual(X.evaluate({events:[a.event],earned:[a.id]}),[]);
}
assert.deepEqual(X.evaluate({events:[]}),[]);

