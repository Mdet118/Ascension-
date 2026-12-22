const assert=require('node:assert/strict');
const X=require('../game/sound-map');
const S=require('../game/sfx');
for(const action of Object.keys(X.actions)){
 const c=X.cue(action);
 assert.ok(S.effects.includes(c.sound));
 assert.ok(c.gain>0&&c.gain<=1);
 assert.equal(X.cue(action,{muted:true}),null);
 assert.equal(X.cue(action,{[c.group]:0}).gain,0);
}
const fs=require('fs');
for(const name of ['game','economy','commanders']){
 const src=fs.readFileSync(require.resolve('../game/'+name+'.js'),'utf8');
 for(const [,key] of src.matchAll(/register\('([^']+)'/g)) assert.ok(X.actions[key],key);
}

