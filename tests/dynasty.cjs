const assert=require('node:assert/strict');
const X=require('../game/dynasty');
const l=require('../game/lore').lords, before=JSON.stringify(l),s=X.create(l);
const a=l[0].id,b=l.find(x=>X.propose(s,a,x.id)).id;
assert.equal(X.propose(s,a,l[1].id),false);
const kin=X.create([l[0],{...l.find(x=>x.id===b),bonds:[{kind:"family",lord:a}]}]);
assert.equal(X.propose(kin,a,b),false);
assert.ok(X.marry(s,a,b));
X.child(s,a,1);
X.advance(s,359);
assert.equal(X.age(s,1),0);
X.advance(s);
assert.equal(X.age(s,1),1);
X.child(s,a,2);
assert.equal(X.death(s,a),1);
assert.equal(X.death(s,a),null);
assert.equal(X.death(s,1),2);
assert.equal(JSON.stringify(l),before);

