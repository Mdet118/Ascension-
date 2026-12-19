const assert=require('node:assert/strict');
const X=require('../game/treaties');
const lore=require('../game/lore'),O=require('../game/opinions'),s=O.create(lore);
const a={...lore.lords[0],isHead:true},b=lore.lords.find(x=>x.clan!==a.clan);
assert.throws(()=>X.propose('peace',{...a,isHead:false,isRuler:false},b,0));
assert.equal(Object.keys(X.rules).length,7);
for(const [kind,[days,hit,events]] of Object.entries(X.rules)){
  const p=X.propose(kind,a,b,0),t=X.step(p,2,'accept',b.id);
  assert.ok(Number.isFinite(X.score(p,s)));
  assert.equal(X.step(t,days+1).status,'active');
  assert.equal(X.step(t,days+2).status,'expired');
  for(const e of events.split(' ')){
    assert.equal(X.step(t,3,e,a.id).opinionDelta,-hit);
    assert.equal(X.step(t,3,e).status,'active');
  }
}
const p=X.propose('trade-pact',a,b,0);
assert.ok(X.score(p,s,{},[{type:'trade',target:a.id,priority:2}])>X.score(p,s,{},[]));

