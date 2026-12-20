const assert=require('node:assert/strict');
const X=require('../game/art-monsters');
assert.equal(new Set(X.kinds.map(k=>k[3])).size,8);
X.kinds.forEach(([name,size],i)=>{
 assert.ok(name&&size);
 for(const px of [24,48,96]) assert.ok(X.draw(i,px).includes('<title>'+name));
});
