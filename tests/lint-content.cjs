const assert=require('node:assert/strict');
const X=require('../tools/lint-content');
for(const s of ['a  b','color','TODO','{missing}','{name','x'.repeat(181)]) assert.ok(X.lint(s).length);
assert.deepEqual(X.lint('Good day, {name}.',180,['name']),[]);
const findings=X.run();
assert.ok(!findings.some(x=>['missing id','placeholder','banned'].includes(x.issue)),JSON.stringify(findings.slice(0,2)));

assert.deepEqual(findings,[]);
