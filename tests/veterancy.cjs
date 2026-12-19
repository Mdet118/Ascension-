const assert=require('node:assert/strict');
const X=require('../game/veterancy');
for(let x=-1;x<=250;x++){
 const a=X.stats(x),b=X.stats(x+1);
 for(const k of ['attack','defence','morale','upkeep','xp']) assert.ok(a[k]<=b[k]);
 assert.ok(a.xp>=0&&a.xp<=180);
}
assert.deepEqual(X.thresholds.map(x=>X.stats(x).rank),X.ranks);
const team=[{hp:4,kills:2},{hp:1,xp:179},{hp:0,xp:4}];
assert.deepEqual(X.award(team,{victory:true,objectives:1}).map(u=>u.xp),[17,180,4]);
assert.deepEqual(X.award([]),[]);

