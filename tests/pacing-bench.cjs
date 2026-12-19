const assert=require('node:assert/strict');
const X=require('../tools/pacing-bench');
const a=X.run();
assert.deepEqual(a,X.run());
assert.equal(a.seconds.firstCommander,0);
assert.ok(a.seconds.firstFight>0);
assert.ok(a.seconds.firstTown===null||a.seconds.firstTown>a.seconds.firstFight);
assert.ok(Object.values(a.seconds).every(t=>t===null||t>=0&&t<=7200));

