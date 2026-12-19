const assert=require('node:assert/strict');
const X=require('../game/seasons');
let v={food:100,need:10,yieldPerDay:10};
for(let day=0;day<360;day++){
  v=X.feed(v,day);
  assert.equal(v.events.length,0);
}
assert.ok(v.food-100>=170&&v.food-100<=190);
assert.deepEqual(X.climate(360),X.climate(0));
assert.ok(X.climate(270,true).speed<X.climate(270).speed);
v={food:0,need:10,yieldPerDay:0};
for(let i=0;i<4;i++){
 v=X.feed(v,i);
 assert.equal(v.events.length,[0,0,2,1][i]);
}
assert.equal(X.feed({...v,food:30},5).famine,false);

