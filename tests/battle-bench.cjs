const assert=require('node:assert/strict'),bench=require('../tools/battle-bench');
const rows=bench.matrix(2,11);
assert.deepEqual(rows,bench.matrix(2,11));
assert.equal(rows.length,12);
for(const r of rows){
  assert.equal(r.winRateA+r.winRateB+r.timeoutRate,1);
  assert(r.seconds>0&&r.survivorsA>=0&&r.survivorsB>=0&&r.routsA>=0&&r.routsB>=0);
}
const scenario={a:{infantry:72},b:{archers:24},highGround:'b'};
assert.deepEqual(bench.run(scenario,3,23),bench.run(scenario,3,23));
assert.throws(()=>bench.run(scenario,0));
