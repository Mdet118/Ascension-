const assert=require('node:assert/strict');
const X=require('../game/renown');
let points=0;
const titles=[];
for(let i=0;i<100;i++){
  const r=X.earn(points,Object.keys(X.awards)[i%4]);
  assert.ok(r.points>=points);
  points=r.points;
  titles.push(...r.events.map(e=>e.title));
}
assert.deepEqual(titles,['Baron','Count','Duke','King']);
assert.equal(X.earn(-5,'quest',-1).points,0);
assert.equal(X.earn(0,'quest',100).events.length,4);
assert.equal(X.earn(60,'quest').events.length,0);

