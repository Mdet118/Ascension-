const assert=require('node:assert/strict');
const world=require('./generated-world.js');
const X=require('../game/adapt-tutorial'),{S,army,home}=world();
const before=JSON.stringify(S);
let g=X.guide(S);
assert.equal(g.target,army.id);
for(const kind of ['move','capture','build','win','hire']){
 const input=JSON.parse(JSON.stringify(g.state));
 const event={kind,confirmed:true,building:'Tavern'};
 g=X.guide(S,input,event);
 assert.deepEqual(X.guide(S,g.state,event),g);
 if(kind==='capture')assert.equal(g.target,home.id);
 if(kind==='build')assert.equal(g.target,null);
}
assert.ok(g.done);
assert.equal(JSON.stringify(S),before);
const skip=X.guide(S,{}, {kind:'skip'});
assert.ok(X.guide(S,skip.state).done);
assert.ok(!X.guide(S,{}, {kind:'hire'}).done);
