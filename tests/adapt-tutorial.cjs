const assert=require('node:assert/strict');
const X=require('../game/adapt-tutorial');
const world=require('./generated-world.js');
const bench=require('../tools/pacing-bench'),C=require('../game/commanders'),E=require('../game/economy');
{const h=bench.run(7).seconds.firstHire;assert.ok(h===null||h>1800,'without the tutorial price the second commander takes half an hour')}
const {K,cmds}=world(),city=K.cities[0];
assert.equal(C.RARITY.Common.cost,500);
assert.ok(cmds.dispatch({type:'build',name:'Tavern',city:city.id,tile:city.tiles.findIndex(t=>!t.building&&t.terrain==='grass')}).ok);
for(let t=10;t<=7200;t+=10){
 E.tick(K,10);
 const name=C.offers(K).flatMap(s=>s.names).find(n=>X.quote(K,n));
 if(!name) continue;
 const before=K.res.gold;
 assert.ok(!X.hire(K,{dispatch:()=>({ok:false})},name).ok);
 assert.ok(Math.abs(K.res.gold-before)<1e-6);
 assert.ok(X.hire(K,cmds,name).ok);
 assert.ok(Math.abs(K.res.gold-(before-250))<1e-6);
 assert.equal(K.commanders.length,2);
 assert.ok(!X.hire(K,cmds,name).ok);
 console.log('Second hire',t,K.res.gold);
 break;
}
assert.ok(K.tutorialHireUsed);
