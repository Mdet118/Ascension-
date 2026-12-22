const assert=require('node:assert/strict');
const X=require('../game/events');
const p={id:1,kind:'village',tags:['river']},m=new Map();
for(const season of require('../game/seasons').seasons){
 const w=X.weights(p,season);
 assert.ok(Math.abs(w.reduce((a,b)=>a+b)-1)<1e-10);
 assert.ok(w.every(x=>x>0));
}
assert.equal(X.catalogue.length,8);
for(const e of X.catalogue){
 assert.equal(e.choices.length,2);
 for(const c of e.choices) for(const [k,v] of Object.entries(c.effects))
   assert.ok(X.effects.includes(k)&&Number.isFinite(v));
}
assert.ok(X.draw(m,p,1,'summer',()=>0));
assert.equal(X.draw(m,p,1,'summer',()=>0.5),null);
assert.ok(X.draw(m,p,2,'summer',()=>0.8));

