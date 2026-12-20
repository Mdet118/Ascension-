const assert=require('node:assert/strict');
const X=require('../game/time-skip');
assert.deepEqual(X.skipCost(60,0),{cost:0,skip:60});
assert.deepEqual(X.skipCost(61,0),{cost:0,skip:0});
assert.deepEqual(X.skipCost(600,1),{cost:1,skip:300});
assert.deepEqual(X.skipCost(62,1),{cost:1,skip:62});
assert.equal(X.skipCost(100,3,{battle:true}).skip,0);
assert.equal(X.skipCost(30,2,{kind:'march'}).skip,0);
assert.throws(()=>X.skipCost(-1,0));
