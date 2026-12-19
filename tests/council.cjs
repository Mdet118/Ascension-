const assert=require('node:assert/strict'),C=require('../game/council'),O=require('../game/opinions'),L=require('../game/lore');
function world(B,M){
  const clans=L.clans.slice(0,6),lords=L.lords.slice(0,24).map(l=>({...l,personality:{...l.personality,B,M,G:3}}));
  return {reunited:true,empire:'aldmere',clans,lords,places:L.places,opinions:O.create(L),ruler:lords[0].id,influence:{[lords[0].id]:500}};
}
function seed(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
const w=world(1,5),r=w.ruler,p=C.propose(w,r,'raid'),t=C.tally(p,w,seed(7));
assert(!t.passed&&t.margin>0);
const before=O.opinion(w.opinions,w.lords[1].id,r);
assert.throws(()=>C.resolve(p,w,seed(7),'stranger'));
assert(C.resolve(p,w,seed(7),r).passed);
assert.equal(w.influence[r],500-C.cost-t.margin);
assert(O.opinion(w.opinions,w.lords[1].id,r)<before);
assert.throws(()=>C.resolve(p,w,seed(7)));
function run(kind){
  const b=world(5,2);
  return C.tally(C.propose(b,r,kind),b,seed(23));
}
assert(run('declare-war').passed);
for(const kind of C.kinds) assert.deepEqual(run(kind),run(kind));
w.reunited=false;
assert.throws(()=>C.propose(w,r,'policy'));
