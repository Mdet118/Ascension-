const assert=require('node:assert/strict');
const X=require('../game/save-migrate');
const E=require('../game/economy'),P=require('../slice/places');
const v1={v:1,savedAt:1000,ids:{place:1},S:{time:0,speed:1,
 places:[P.init({kind:'castle',id:'place-1',x:35,y:60})],armies:[],cities:{},ruins:[],coolUntil:0},
 K:{...E.newKingdom(),cityIds:[]}};
delete v1.K.cities;
const v2={...v1,v:2,N:192,fog:[0,192*192],S:{...v1.S,sites:[],nodes:[],kingdoms:{kingdoms:[]}}};
for(const [fixture,size] of [[v1,128],[v2,192]]){
 const before=JSON.stringify(fixture),d=X.forWorld(fixture,size);
 assert.equal(d.v,2);
 assert.deepEqual(X.migrate(JSON.parse(JSON.stringify(d))),d);
 assert.equal(JSON.stringify(fixture),before);
}
assert.deepEqual(X.forWorld(v2,192),v2);
assert.throws(()=>X.forWorld(v1,192),/different map/);
assert.throws(()=>X.migrate({...v2,v:3}),/Unsupported/);
assert.throws(()=>X.migrate({...v2,S:null}),/Malformed/);

