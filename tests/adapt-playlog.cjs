const assert=require('node:assert/strict');
const X=require('../game/adapt-playlog');
const world=require('./generated-world.js');
const {S,army}=world(),off=X.create(),log=X.create(true);
for(const kind of X.stages){
 S.time+=2.5;
 const event={kind,confirmed:true,army,secret:'excluded'};
 assert.ok(!off.record(S,event));
 assert.ok(log.record(S,event));
 assert.ok(!log.record(S,event));
}
assert.equal(log.summary().reached.length,7);
assert.equal(log.summary().missing.length,0);
assert.equal(off.summary().reached.length,0);
assert.match(log.exportText(),/5\torder\n7\tmove/);
assert.doesNotMatch(log.exportText(),/excluded|army-/);
log.clear();
assert.deepEqual(log.summary().first,{});
