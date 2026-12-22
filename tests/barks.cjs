const assert=require('node:assert/strict');
const X=require('../game/barks');
const all=new Set();
for(const key of 'HBGLMAC') for(const value of [1,5]) for(const m of ['sighted','siege','broken','level']){
 const pool=X.lines[key][value===5?'high':'low'][m];
 assert.equal(new Set(pool).size,8);
 for(let i=0;i<8;i++) {
  const line=X.pick(key,value,m,()=>i/8);
  assert.ok(line.length<=60);
  all.add(line);
 }
}
assert.equal(all.size,448);

