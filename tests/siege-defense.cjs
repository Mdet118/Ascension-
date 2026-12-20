const S=require('../game/siege/siege'),D=require('../game/siege/defense'),C=require('../game/siege/settlement'),assert=require('node:assert/strict');
for(let i=0;i<4;i++){
 const s=S.trial(S.create(i));C.initialize(s,C.sources()[0].city);S.defend(s);
 const squad=q=>s.units.filter(a=>a.squad===q);
 assert.equal(squad(8)[0].post,'-26/0/5');
 assert.equal(squad(9)[0].post,'26/0/5');
 assert.equal(new Set(s.posts.map(p=>p.key)).size,s.posts.length);
 for(const p of s.posts){
  const q=p.key===squad(9)[0].post?9:8;
  assert(S.placeGuard(s,q,p.x,p.z),p.key);
  assert(squad(q).every(a=>a.post===p.key&&a.y===p.y&&a.zone===p.zone));
  assert(!D.assign(s,q===8?9:8,p.key));
 }
 assert(S.placeGuard(s,10,0,-24));
 const plan=JSON.parse(JSON.stringify(s.pins));
 S.defend(s,plan);assert.deepEqual(s.pins,plan);
 S.defend(s,{8:'gone',9:'-26/0/5'});assert.equal(squad(8)[0].post,'26/0/5');
 S.defend(s);assert.deepEqual(s.pins,{});
 assert(S.placeGuard(s,8,7.35,0));assert.equal(squad(8)[0].y,12);
 for(let j=0;j<300;j++)S.tick(s,1/30);
 assert(s.hot[8]>0);assert(!S.defend(s));assert(!S.placeGuard(s,8,26,0));
 console.log(i,s.posts.length,'posts passed');
}
