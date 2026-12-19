const assert=require('node:assert/strict');
const X=require('../game/playlog');
const r=X.create(2);
r.record(1,'start');
r.record(3,'fight',12);
r.record(5,'win');
assert.equal(r.exportText(),'tick\tevent\tvalue\n3\tfight\t12\n5\twin\t0\n');
assert.throws(()=>r.record(6,'message'));
assert.throws(()=>r.record(6,'win','text'));
assert.throws(()=>X.create(0));
r.clear();
assert.equal(r.exportText(),'tick\tevent\tvalue\n');

