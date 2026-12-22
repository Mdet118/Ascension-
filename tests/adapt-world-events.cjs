const assert=require('node:assert/strict');
const X=require('../game/adapt-world-events');
const world=require('./generated-world.js');
const {K,home}=world(),E=require('../game/economy');
const last=new Map();
assert.ok(X.offer(home,0,()=>0,last));
assert.equal(X.offer(home,0,()=>0,last),null);
for(let day=0;day<360;day++){
 for(let h=0;h<24;h++){
  E.tick(K,3600);
  const e=X.adjust(K,day,3600,h?null:['plague','bandit raid','good harvest','festival'][day%4],day%4===1?1:0);
  Object.assign(K,e.patch);
  for(const k of E.RES) assert.ok(K.res[k]>=0&&(k==='gold'||K.res[k]<=E.storage(K)));
  assert.ok(E.morale(K)>=0&&E.morale(K)<=1.2);
 }
}
K.res.gold=0;K.res.food=0;K.fielded=1000;
const e=X.adjust(K,359,60,'festival');
assert.ok(!e.affordable&&e.hungry);
assert.equal(e.patch.res.gold,0);
