const assert=require('node:assert/strict');
const X=require('../game/tips');
const all=Object.values(X.tips).flat();
assert.equal(new Set(all).size,150);
for(const [k,p] of Object.entries(X.tips)){
 assert.equal(p.length,50);
 assert.equal(X.pick(k,()=>0),p[0]);
 for(const line of p){
   assert.ok(line.length<=100,line);
   assert.doesNotMatch(line,/undefined|poison|Ysmay|Rahim|Ragnvald|Hollow Brothers|Pyreth claim|Morra Vane|murder|surviv|dead|betray/i);
 }
}

