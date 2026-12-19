const assert=require('node:assert/strict');
const X=require('../game/atmosphere');
assert.equal(Object.keys(X.tables).length,5);
for(const kind in X.tables){
 assert.equal(X.tables[kind].length,24);
 assert.deepEqual(X.sample(kind,24),X.sample(kind,0));
 for(let i=0;i<240;i++){
  const v=X.sample(kind,i/10),p=X.sample(kind,(i-1)/10);
  assert.ok([...v.rgb,v.fog].every(x=>x>=0&&x<=1));
  assert.ok(v.angle>=0&&v.angle<=90&&Math.abs(v.angle-p.angle)<2);
  assert.ok(v.rgb.every((c,j)=>Math.abs(c-p.rgb[j])<0.04));
  assert.ok(Math.abs(v.fog-p.fog)<0.02);
 }
}

