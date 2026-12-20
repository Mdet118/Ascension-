const assert=require('node:assert/strict');
const X=require('../game/music');
for(const k of ['map','city','battle','victory']){
 const s=X.score(k);
 assert.deepEqual(s,X.score(k));
 assert.equal(s.notes.length,16);
 for(const n of s.notes) assert.ok(n.hz>0&&n.at+n.length<=s.duration);
}
assert.throws(()=>X.score('bad'));
