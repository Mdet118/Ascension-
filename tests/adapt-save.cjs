const assert=require('node:assert/strict');
const X=require('../game/adapt-save');
const world=require('./generated-world.js');
const {S,K,save}=world();
const key='ascension-redesign-save',data=new Map();
const store={get:k=>data.get(k)??null,set:(k,v)=>!!data.set(k,v)};
const check=raw=>X.check(raw,store,key,2,192);
assert.ok(check(save()).ok);
assert.ok(S.places.length>20&&K.cityIds===undefined);
const old=JSON.parse(world(7,128).save());
old.v=1;delete old.N;
for(const raw of [JSON.stringify(old),world(7,128).save(),save().replace('"v":2','"v":3'),'{']){
 data.set(key,raw);
 const r=check(raw);
 assert.equal(r.ok,false);
 assert.equal(data.get(key),raw);
 assert.equal(data.get(r.backupKey),raw);
 assert.deepEqual(check(raw),r);
}
assert.equal(data.size,5);
assert.equal(X.check('bad',{...store,set:()=>false},key,2,192).backupKey,null);
assert.match(require('fs').readFileSync(require.resolve('../game/game.js'),'utf8'),/SAVE_V=2/);
