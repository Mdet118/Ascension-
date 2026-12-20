const assert=require('node:assert/strict');
const sim=require('../game/siege/siege');
const advance=(s,n)=>{for(let i=0;i<n;i++)sim.tick(s,1/30);};
const drill=sim.create();
assert.deepEqual(drill.score,[200,200]);
assert.equal(drill.units.length,400);
for(let q=0;q<8;q++)assert.equal(drill.units.filter(a=>a.squad===q).length,sim.sizes[q]);
assert.equal(new Set(drill.units.map(a=>a.squad)).size,16);
assert(!sim.order(drill,9,1));assert(!sim.order(drill,0,7));
assert(!sim.rally(drill,7,0,-43));assert(!sim.rally(drill,0,NaN,0));
drill.held.fill(true);
assert.deepEqual(sim.rally(drill,0,-38,35),{zone:0,x:-38,z:35});
advance(drill,230);
const troops=drill.units.filter(a=>a.squad===0);
for(const a of troops.filter(a=>a.hp>0))assert(Math.abs(a.x-(-38+a.dx*1.15))<.1&&Math.abs(a.z-35-a.rank*1.1)<.1);
assert.equal(drill.units[24].z,21);
assert(sim.order(drill,0,2));assert.equal(drill.targets[0],null);
assert.deepEqual(sim.rally(drill,0,90,-90),{zone:2,x:10,z:-62});
advance(drill,180);
assert(troops.every(a=>a.z>0));
function play(hold=false){
 const s=sim.create();s.held.fill(hold);
 const stages=new Set();let shots=0,inner=false;
 for(let n=0;n<5500&&!s.winner;n++){
  sim.tick(s,1/30);shots+=s.arrows.length;
  if(!s.gates[0]&&s.gates[1])inner=true;
  if(n%10===0)for(const u of s.units){
   stages.add(u.stage);
   assert(Number.isFinite(u.x+u.y+u.z));
   assert(u.y>=0&&u.y<=5);
   if(!u.team&&s.gates[1])assert(u.z>-36);
   if(!u.team&&s.gates[0]&&u.stage==='field')assert(u.z>0);
  }
 }
 for(let i=0;i<2;i++)assert.equal(s.score[i],s.units.filter(a=>a.team===i&&a.hp>0).length);
 const snapshot=JSON.stringify(s);sim.tick(s,1/30);assert.equal(JSON.stringify(s),snapshot);
 assert(!sim.order(s,0,1));assert(!sim.rally(s,0,0,0));
 if(!hold){
  assert(inner&&shots>0);
  for(const name of ['gate','climb','wall','down','street'])assert(stages.has(name));
  assert.deepEqual(s.gates,[0,0]);assert.equal(s.control,100);
 }
 return s;
}
const first=play();assert.equal(first.winner,'Keep captured');
assert.deepEqual(first,play());assert.equal(play(true).winner,'Defenders hold');
console.log('PASS 400 troops, 16 squads, rally, gates, ladders, victory, defeat and deterministic replay');
for(let side=0;side<4;side++){
 const s=sim.create(side);
 assert.equal(s.side,side);
 assert(!sim.deploy(s,0,0,21)); // occupied
 assert(!sim.deploy(s,0,4,-10));
 assert(!sim.deploy(s,8,Infinity,0));
 assert.equal(s.units[0].x,-26-2.5*1.19);
 assert(sim.deploy(s,3,38,26));
 assert.equal(s.units[84].z,26);
 assert.equal(s.units[24].z,21);
 assert(sim.deploy(s,8,-40,53));
 assert.equal(s.time,0);
 assert(s.units.filter(a=>!a.team).every(a=>Math.abs(a.x)<=52&&a.z>=12&&a.z<=55));
 sim.tick(s,1/30);assert(!sim.deploy(s,0,0,40));
 const battle=sim.create(side);advance(battle,5400);
 console.log(sim.fronts[side].name,battle.winner,battle.time);
 assert(battle.winner);assert(!battle.gates[0]);
}
assert.throws(()=>sim.create(4));
assert.equal(sim.range,32);
const duel=sim.create();
const archer=duel.units[84],wall=duel.units[200];
assert.equal(sim.bowRange(archer),32);
assert.equal(sim.bowRange(wall),40);
assert.equal(sim.arrowDamage(25,wall),17.5);
assert.equal(sim.arrowDamage(25,archer),25);
const fired=new Map();
for(let n=0;n<600;n++){
 sim.tick(duel,1/30);
 const wave=duel.arrows.filter(v=>v.life===0);
 for(const v of wave){
  const key=n+'-'+v.squad;
  fired.set(key,(fired.get(key)||0)+1);
  if(v.b.high)assert.equal(v.damage,17.5);
 }
}
for(const q of [3,7,8,9])assert([...fired].some(([key,count])=>key.endsWith('-'+q)&&count>=10));
console.log('PASS synced volleys on both teams, elevated bow range and arrow-only protection');
