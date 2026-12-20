const assert=require('node:assert/strict');
const B=require('../tools/balance-sweep');
const r=B.run();
assert.equal(r.economy.length,9);
assert.ok(r.economy.some(x=>x.deficit)&&r.economy.some(x=>!x.deficit));
assert.equal(r.fights.length,3);
assert.ok(r.fights[0].count>r.fights[2].count);
for(const f of r.fights) assert.ok(f.wins>=0&&f.wins<=1);
assert.deepEqual(r.fights,B.fights());
