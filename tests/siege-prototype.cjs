const assert=require('node:assert/strict');
const sim=require('../game/siege/siege');
const advance=(s,n)=>{for(let i=0;i<n;i++)sim.tick(s,1/30);};
const drill=sim.create();
assert.deepEqual(drill.score,[160,200]);
assert.equal(drill.units.length,360);
for(let q=0;q<6;q++)assert.equal(drill.units.filter(a=>a.squad===q).length,sim.sizes[q]);
assert.equal(new Set(drill.units.map(a=>a.squad)).size,14);
assert(!sim.order(drill,9,1));assert(!sim.order(drill,0,7));
assert(!sim.rally(drill,3,0,-43));assert(!sim.rally(drill,0,NaN,0));
drill.held.fill(true);
assert.deepEqual(sim.rally(drill,0,-38,35),{zone:0,x:-38,z:35});
advance(drill,265);
const troops=drill.units.filter(a=>a.squad===0);
for(const a of troops.filter(a=>a.hp>0))assert(Math.abs(a.x-(-38+a.dx*1.15))<.1&&Math.abs(a.z-35-a.rank*1.1)<.1);
assert.equal(drill.units[24].z,56);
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
  assert.equal(s.gates[0],0);assert.equal(Math.round(s.gates[1]*1000),8807);assert.equal(s.control,0);
 }
 return s;
}
const first=play();assert.equal(first.winner,'Defenders hold');
assert.deepEqual(first,play());assert.equal(play(true).winner,'Defenders hold');
console.log('PASS 360 troops, 14 squads, rally, gates, ladders, victory, defeat and deterministic replay');
for(let side=0;side<4;side++){
 const s=sim.create(side);
 assert.equal(s.side,side);
 assert(!sim.deploy(s,0,0,56)); // occupied
 assert(!sim.deploy(s,0,4,-10));
 assert(!sim.deploy(s,6,Infinity,0));
 assert.equal(s.units[0].x,-26-2.5*1.19);
 assert(sim.deploy(s,3,38,66));
 assert.equal(s.units[84].z,66);
 assert.equal(s.units[24].z,56);
 assert(sim.deploy(s,6,-40,53));
 assert.equal(s.time,0);
 assert(s.units.filter(a=>!a.team).every(a=>Math.abs(a.x)<=52&&a.z>=50&&a.z<=92));
 sim.tick(s,1/30);assert(!sim.deploy(s,0,0,40));
 const battle=sim.create(side);advance(battle,5400);
 console.log(sim.fronts[side].name,battle.winner,battle.time);
 assert.equal(battle.winner,"Defenders hold");assert(!battle.gates[0]);
}
assert.throws(()=>sim.create(4));
assert.equal(sim.range,32);
const duel=sim.create();
const archer=duel.units[84],wall=duel.units[160];
assert.equal(sim.bowRange(archer),32);
assert.equal(sim.bowRange(wall),40);
assert.equal(sim.arrowDamage(25,wall),17.5);
assert.equal(sim.arrowDamage(25,archer),25);
const fired=new Map();
for(let n=0;n<900;n++){
 sim.tick(duel,1/30);
 const wave=duel.arrows.filter(v=>v.life===0);
 for(const v of wave){
  const key=n+'-'+v.squad;
  fired.set(key,(fired.get(key)||0)+1);
  if(v.b.high)assert.equal(v.damage,17.5);
 }
}
for(const q of [3,8,9])assert([...fired].some(([key,count])=>key.endsWith('-'+q)&&count>=10));
console.log('PASS synced volleys on both teams, elevated bow range and arrow-only protection');

assert(first.engines.every(e=>e.shots>0));
assert(first.engines.some(e=>e.team&&!e.hp));
assert(!sim.nextWave(sim.create()));
const unassisted=sim.nextWave(first,false);
assert.equal(unassisted.score[1],first.score[1]);
const second=sim.nextWave(first,true);
assert.equal(second.score[1],first.score[1]+24);
assert.deepEqual(second.gates,first.gates);
assert.deepEqual(second.engines.slice(2).map(e=>e.hp),first.engines.slice(2).map(e=>e.hp));
assert.equal(second.time,0);
assert(second.units.every((a,i)=>a.id===i));
advance(second,5400);
assert.equal(second.winner,'Keep captured');
const north=sim.create(1);advance(north,5400);
const northSecond=sim.nextWave(north,true);advance(northSecond,5400);
assert.equal(northSecond.winner,'Defenders hold');
const third=sim.nextWave(northSecond,true);
advance(third,5400);
assert.equal(third.winner,'Keep captured');
assert.equal(third.round,3);assert.equal(third.history.length,2);
assert(!sim.nextWave(third));
for(const mode of ['bolt','stone']){
 const s=sim.create();s.mode=mode;
 s.held.fill(true);advance(s,200);
 assert(!s.arrows.length&&!s.shells.length);
 assert.deepEqual(s.score,mode==='bolt'?[158,200]:s.initial); // Holding in wall ballista range still draws fire.
 s.held.fill(false);advance(s,1500);
 assert(s.engines.some(e=>e.type===mode&&e.shots>0));
 assert(s.engines.every(e=>e.type===mode||!e.shots));
}
console.log('PASS 18 squads, 8 defending, holding under fire, artillery, gate and platform persistence, relief and third-wave victory');
const hud=sim.create(),plans={2:true,3:true};
assert.deepEqual(sim.reserves(hud,plans),[{wave:2,attack:160,defense:24},{wave:3,attack:160,defense:24}]);
assert.equal(sim.formations(hud).filter(Boolean).length,14);
hud.units[0].hp-=55;
const wounded=sim.formations(hud)[0];
assert.equal(wounded.alive,24);assert.equal(wounded.percent,98);
hud.units[0].hp=-7;
assert.equal(sim.formations(hud)[0].hp,23*110);
assert.equal(sim.formations(hud)[0].alive,23);
assert.equal(sim.reserves(first,{2:false,3:true})[0].defense,0);
assert.equal(sim.reserves(northSecond,plans).length,1);
assert.deepEqual(sim.reserves(third,plans),[]);
assert.deepEqual(sim.reserves({...hud,winner:'Keep captured'},plans),[]);
assert.equal(sim.formations(sim.nextWave(first,true))[16].max,24*sim.fronts[0].guards);
const start=sim.create();start.units[160].hp=0;start.units[161].hp=42;start.winner='Defenders hold';
const survivors=sim.formations(sim.nextWave(start,false))[8];
assert.equal(survivors.alive,15);assert.equal(survivors.max,16*84);assert.equal(survivors.hp,14*84+42);
console.log('PASS squad wounds, casualties, survivors, fresh relief, reserves and early victory');
const bridge=require('../game/siege/settlement'),City=require('../slice/city');
const castle=City.create('castle',31);
castle.tiles[126].gateWear=.33;
const raw=JSON.stringify({v:2,K:{cityIds:['a']},S:{places:[{id:'a',name:'Varnholt'}],cities:{a:castle}}});
const input=bridge.sources(raw);
assert.equal(input.length,2);assert.equal(bridge.sources('bad').length,1);
const s=sim.create();bridge.initialize(s,input[0].city);
assert.equal(s.gates[1],67);assert(s.city.some(b=>b.t==='barracks'));
assert(s.city.some(b=>b.wall));assert.equal(JSON.stringify(input[0].city),JSON.stringify(castle));
assert(bridge.build(s,2,null));assert(s.engines[2].removed);
assert(bridge.build(s,2,'stone'));assert.equal(s.engines[2].type,'stone');
assert(!bridge.build(s,0,'bolt'));
assert(sim.placeGuard(s,8,-25,-36));assert.equal(s.units[160].zone,2);
assert(sim.placeGuard(s,8,-28,0));assert.equal(s.units[160].zone,1);
assert(sim.placeGuard(s,10,4,-21));assert(!sim.placeGuard(s,10,4,25));
assert(sim.aim(s,0,-10,50));assert.equal(s.engines[0].x,-10);
advance(s,2);assert(!sim.placeGuard(s,8,-25,-36));
assert(!sim.aim(s,0,300,20));assert(sim.aim(s,0,-10,10));
assert.equal(sim.kind(1),1);assert.equal(sim.kind(2),2);
assert(sim.rally(s,3,-26,8));advance(s,480);
assert.equal(s.targets[3],null);
const melee=sim.create();
const blue=melee.units[0],red=melee.units.find(a=>a.squad===10);
Object.assign(blue,{x:0,z:-10,zone:1,stage:'street',cool:0});
Object.assign(red,{x:1,z:-10,cool:0});
assert(sim.guardOrder(melee,10,10,-20));assert(sim.rally(melee,0,-10,-22));
advance(melee,1);assert(!melee.targets[0]&&!melee.guards[10]);assert(blue.hp<110&&red.hp<84);
assert(melee.engaged[0]&&melee.engaged[10]);
console.log('PASS campaign city, gate wear, platforms, wall posts, ranged and melee contact cancellation');
const more=sim.create();more.armies=5;more.winner='Defenders hold';
assert.equal(sim.reserves(more,{}).length,4);
const joined=sim.nextWave(more,true,true);
assert.deepEqual(joined.arrived,[24,24]);
assert.deepEqual(joined.score,[184,224]);
const outside=joined.units.filter(a=>a.team&&a.ally);
assert.equal(outside.length,24);assert(outside.every(a=>a.z>0&&a.zone===0));
advance(joined,120);assert(outside.some(a=>a.moving));
sim.surrender(joined,true);assert.equal(joined.winner,'Castle surrendered');assert(!sim.nextWave(joined,true));
const last=sim.create();last.armies=1;last.winner='Defenders hold';assert(!sim.nextWave(last));
console.log('PASS outside arrival, both allies, variable rounds, surrender and exhaustion');

const ranges=sim.create();
ranges.time=1;
assert(ranges.engines.every(e=>e.range>sim.wallRange));
assert.equal(sim.aim(ranges,0,-13,-4),false);
assert.equal(sim.aim(ranges,2,-14,65),true);
assert.equal(sim.aim(ranges,2,-14,65.01),false);
assert.equal(sim.aim(ranges,0,-13,-2),true);
assert.equal(sim.aim(ranges,0,-13,-2.01),false);
assert.deepEqual(ranges.contact,{});
advance(ranges,55);
assert(ranges.contact[22]>ranges.time);
bridge.initialize(ranges, input[0].city);
ranges.time=0;
assert(bridge.build(ranges,2,'bolt'));
assert.equal(ranges.engines[2].range,65);
console.log('PASS wall ballista reach, platform and combat indicator');
