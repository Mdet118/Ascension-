const assert=require('node:assert/strict');
const X=require('../game/adapt-market');
const world=require('./generated-world.js');
const {S,K,cmds}=world(),E=require('../game/economy'),hub=S.places.find(p=>p.kind==='hub');
const city=K.cities[0];
if(!E.allBuildings(K).some(t=>t.building==='Warehouse')){
 const tile=city.tiles.findIndex(t=>!t.building&&t.terrain==='grass');
 assert.equal(X.quote(K,hub,'buy','food',1),null);
 assert.ok(cmds.dispatch({type:'build',city:city.id,tile,name:'Warehouse'}).ok);
 E.tick(K,300);
}
for(const key of Object.keys(require('../game/market').base)){
 for(const side of ['buy','sell']) for(const count of [1,3,10]){
  const s=structuredClone(K),start=s.res.gold,qty=s.res[key];
  const trade=(direction,n)=>Object.assign(s,X.quote(s,hub,direction,key,n).patch);
  trade(side,count);
  for(let i=0;i<count;i++) trade(side==='buy'?'sell':'buy',1);
  assert.ok(s.res.gold<start);
  assert.equal(s.res[key],qty);
 }
}
assert.equal(X.quote(K,hub,'buy','wood',101),null);
assert.equal(X.quote(K,hub,'buy','wood',1,true),null);
K.res.food=E.storage(K);
assert.equal(X.quote(K,hub,'buy','food',1),null);
