const assert=require('node:assert/strict');
const X=require('../game/perf-budget');
let t=0;
const rows=X.run(7,()=>t++);
assert.equal(rows.length,4);
assert.ok(rows.every(r=>r.ms===1));

