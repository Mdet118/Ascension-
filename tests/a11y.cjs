const assert=require('node:assert/strict');
const X=require('../game/a11y');
assert.equal(X.contrast('#ffffff','#000000'),21);
assert.equal(X.minimum.tap,44);
for(const pair of Object.values(X.pairs)) assert.ok(X.contrast(...pair)>=4.5);
for(const t of X.territories) assert.ok(X.contrast(t.fill,t.ink)>=4.5);
assert.equal(new Set(X.territories.map(t=>t.pattern)).size,8);
assert.equal(X.feedback({reduceMotion:true}).cameraShake,false);

