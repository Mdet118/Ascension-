const S=require('../game/siege/siege'),C=require('../game/siege/settlement'),E=require('../game/siege/encounter'),T=require('../slice/terrain'),City=require('../slice/city'),assert=require('node:assert/strict');
const world=T.generate(7,192),samples=E.samples(world);
assert(samples.desert&&samples.forest);assert(!E.location(world,-1,30));
for(const p of Object.values(samples)){
 assert.equal(world.biomeAt(p.x,p.y),p.biome);
 const s=S.field(p);assert(s.units.every(a=>!a.high&&!a.zone));assert(!s.gates.some(Boolean));
 assert(S.direct(s,8,12,-50,true));assert(!S.direct(s,8,10,50,true));
 assert(S.direct(s,0,-20,0,false));assert(S.attack(s,1,11));assert(S.stance(s,8,true));
 S.tick(s,1/30);assert(!S.direct(s,8,10,-50,true));
}
for(const kind of ['village','town','hub','city','castle','fort']){
 for(let i=0;i<4;i++){
  const s=S.trial(S.create(i));C.initialize(s,City.create(kind,7));S.loadDefense(s,{});
  for(const q of [8,10,11,12]){
   assert(!S.placeGuard(s,q,20,19));assert(S.placeGuard(s,q,10,15));
   assert(s.units.filter(a=>a.squad===q).every(a=>!a.high&&a.zone===0&&a.z<=18&&a.z>=2));
  }
  S.loadDefense(s,S.saveDefense(s));assert(!s.units[160].high);
  S.switchDefense(s,'Automatic');assert(s.units[160].high);
  S.switchDefense(s,'Hybrid');assert(S.guardOrder(s,12,0,45));
  S.tick(s,1/30);assert(s.units.some(a=>a.squad===12&&a.moving));
 }
}
const f=S.field(samples.forest);
for(let i=0;i<4500&&!f.winner;i++)S.tick(f,1/30);
assert(f.winner);assert.deepEqual(f.arrived,[24,24]);assert(!f.control);
console.log('PASS terrain, field orders and victory, garrison deployment on six layout fixtures (fort uses generic City fallback)');
