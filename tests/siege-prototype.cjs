const assert=require('node:assert/strict');
const sim=require('../game/siege/siege');
function play(lane,hold=false){
 const s=sim.create();
 assert.deepEqual(s.score,[100,100]);
 assert.equal(s.units.length,200);
 assert(!sim.order(s,9,1));assert(!sim.order(s,0,7));
 if(lane!==undefined)assert(sim.order(s,1,lane));
 const stages=new Set();let shots=0;
 s.held.fill(hold);
 for(let n=0;n<4500&&!s.winner;n++){
  sim.tick(s,1/30);
  shots+=s.arrows.length;
  for(const u of s.units){
   stages.add(u.stage);
   assert(Number.isFinite(u.x+u.y+u.z));
   assert(u.y>=0&&u.y<=5);
   if(s.gate>0&&u.team===0&&u.lane===0&&u.stage==='field')assert(u.z>0);
  }
 }
 assert(shots>0);
 for(let i=0;i<2;i++)assert.equal(s.score[i],s.units.filter(a=>a.team===i&&a.hp>0).length);
 const snapshot=JSON.stringify(s);sim.tick(s,1/30);assert.equal(JSON.stringify(s),snapshot);
 assert(!sim.order(s,0,1));
 return {s,stages};
}
const first=play();
for(const name of ['gate','climb','wall','down','street'])assert(first.stages.has(name),name);
assert.equal(first.s.gate,0);assert.equal(first.s.control,100);
assert.deepEqual(first.s,play().s);
for(const lane of [0,2]){
 const {s}=play(lane);
 assert.equal(s.gate,100);assert.equal(s.winner,'Keep captured');
}
assert.equal(play(1,true).s.winner,'Defenders hold');
console.log('PASS 200 troops, arrows, ladders, breach, street, victory, defeat and deterministic replay');
