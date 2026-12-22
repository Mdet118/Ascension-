const assert=require('node:assert/strict');
const X=require('../game/names');
const L=require('../game/lore'),reserved=new Set(L.places.map(x=>x.name.toLowerCase()));
for(const e of L.empires){
 assert.ok(X.roots[e.id].split(' ').length+X.tails.length>=30);
 for(const k in X.kinds){
  const a=X.generator(e.id,7),b=X.generator(e.id,7),seen=new Set();
  for(let i=0;i<500;i++){
   const n=a(k);
   assert.equal(n,b(k));
   assert.ok(!reserved.has(n.toLowerCase()));
   seen.add(n);
  }
  assert.equal(seen.size,500);
 }
}

