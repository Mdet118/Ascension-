const assert=require('node:assert/strict');
const X=require('../tools/economy-sim');
const r=X.run();
assert.equal(r.hours.length,720);
assert.equal(r.builds.length,7);
assert.deepEqual(r,X.run());
for(const h of r.hours) for(const k of require('../game/economy').RES)
 assert.ok(h.stock[k]>=0&&Number.isFinite(h.rates[k]));

