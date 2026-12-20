const assert=require('node:assert/strict');
const X=require('../game/adapt-achievements');
const world=require('./generated-world.js');
const {K,S,army,save}=world(),A=require('../game/achievements');
const event={kind:'battle',confirmed:true,army,foe:S.armies[1],won:true};
assert.equal(X.watch(S,K,{...event,confirmed:false}).unlocked.length,0);
const result=X.watch(S,K,event);
assert.equal(result.unlocked[0].event,'battle-won');
Object.assign(K,result.patch);
assert.equal(X.watch(S,JSON.parse(save()).K,event).unlocked.length,0);
const p=S.places.find(x=>x.kind==='town');
const capture={kind:'capture',confirmed:true,place:p};
assert.equal(X.watch(S,K,capture).unlocked.length,0);
require('../slice/places').capture(p,'you');
assert.equal(X.watch(S,K,capture).unlocked[0].event,'town-taken');
for(const a of A.catalogue){
 const e={kind:'milestone',confirmed:true,event:a.event};
 Object.assign(K,X.watch(S,K,e).patch);
 assert.equal(X.watch(S,K,e).unlocked.length,0);
}
assert.equal(new Set(K.earned).size,60);
