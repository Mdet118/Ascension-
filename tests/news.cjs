const assert=require('node:assert/strict');
const X=require('../game/news');
const place=require('../game/lore').places[0].name;
assert.ok(Object.keys(X.templates).length>=40);
for(const [kind,t] of Object.entries(X.templates)){
 for(const line of t.lines) assert.deepEqual([...line.matchAll(/\{(\w+)\}/g)].map(m=>m[1]),t.fields);
 const a=X.pick(kind,{place}),b=X.pick(kind,{place},a);
 assert.notEqual(a,b);
 assert.equal(X.pick(kind,{place},'','colourful'),b);
 assert.ok(!b.includes('{'));
 assert.throws(()=>X.pick(kind,{}));
}

