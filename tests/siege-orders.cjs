const assert=require('node:assert/strict'),S=require('../game/siege/siege');
const trial=()=>S.trial(S.create());
function run(s,n){for(let i=0;i<n;i++)S.tick(s,1/30)}
const s=trial();
assert.deepEqual(s.engines.map(e=>e.range),[50,64,65,83.2,65,83.2]);
assert(!S.bombard(s,0,0));assert(S.bombard(s,1,1));
assert(S.stance(s,0,true));run(s,1100);
assert.equal(s.units[0].z,56);assert.equal(s.walls[1].hp,0);
assert.deepEqual(s.arrived,[160,24]);assert(!S.stance(s,30,true));assert(!S.attack(s,40,8));
assert(s.units.some(u=>u.ally&&u.team));assert(S.attack(s,0,11));assert.equal(s.focus[0],11);
S.stance(s,0,true);assert.equal(s.focus[0],undefined);
const h=trial();h.enabled=false;h.pending=[];h.inner='wall';h.gates[0]=0;
const a=h.units[0],b=h.units[160];
Object.assign(b,{zone:0,high:false,x:a.x,z:a.z-1,bow:false});
S.stance(h,0,true);run(h,1);assert(b.hp<84);assert(h.hot[0]>0);assert.equal(a.z,56);
run(h,1800);assert.equal(h.gates[1],100);
const full=trial();run(full,4500);assert.equal(full.winner,'Keep captured');assert.deepEqual(full.arrived,[320,48]);
console.log('PASS siege orders, live aid, siege range, held combat, wall damage and full siege');
