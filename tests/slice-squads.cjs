// Slice battle: one type per squad, 12 s setup, counters, routing, orders move squads.
const assert=require('node:assert/strict');const S=require('../slice/squads.js');
const run=(b,secs)=>{for(let i=0;i<secs*20&&!b.over;i++)S.step(b,.05);return b};
// setup: nothing fights for 12 seconds
{const b=S.create([{type:'infantry',count:100}],[{type:'infantry',count:100}]);
 b.squads[0].x=20;b.squads[1].x=21;S.step(b,5);assert.equal(S.total(b,'you'),100,'no damage during setup');assert(b.setup>6&&b.setup<8);
 S.step(b,10);assert(b.setup===0);}
// one type per squad
{const b=S.create([{type:'infantry',count:50},{type:'archers',count:30}],[{type:'cavalry',count:40}]);
 for(const q of b.squads)assert(S.TYPES[q.type],'a squad has exactly one known type');assert.equal(b.squads.length,3)}
// counters: cavalry beats archers, archers beat infantry, infantry beats cavalry (same numbers)
function duel(a,b){const bt=S.create([{type:a,count:100}],[{type:b,count:100}]);bt.setup=0;bt.squads[0].x=20;bt.squads[1].x=26.5;run(bt,60);return bt}
assert.equal(duel('cavalry','archers').over.winner,'you');
assert.equal(duel('archers','infantry').over.winner,'you');
assert.equal(duel('infantry','cavalry').over.winner,'you');
assert.equal(duel('archers','cavalry').over.winner,'foe');
// orders move a squad along the drawn path
{const b=S.create([{type:'infantry',count:60}],[{type:'infantry',count:60}]);b.setup=0;
 S.setPath(b,'foe-1',[{x:39,y:23}]);S.setPath(b,'you-1',[{x:10,y:5},{x:10,y:15}]);run(b,12);const q=b.squads[0];assert(Math.hypot(q.x-10,q.y-15)<1.5,'squad followed its path, at '+q.x+','+q.y)}
// a lost squad routs and the battle ends with a winner
{const b=S.create([{type:'infantry',count:300}],[{type:'archers',count:40}]);b.setup=0;b.squads[0].x=20;b.squads[1].x=24;run(b,120);assert(b.over&&b.over.winner==='you')}
// deterministic
{const mk=()=>{const b=S.create([{type:'infantry',count:80},{type:'archers',count:50}],[{type:'cavalry',count:60},{type:'infantry',count:60}]);b.setup=0;return run(b,40)};
 assert.equal(JSON.stringify(mk().squads),JSON.stringify(mk().squads))}
// the enemy moves in on its own; your unordered squads hold until the enemy is close
{const b=S.create([{type:'infantry',count:80}],[{type:'infantry',count:80}]);b.setup=0;const y0=b.squads[0].x;run(b,5);
 assert.equal(b.squads[0].x,y0,'your unordered squad holds its ground');assert(b.squads[1].x<b.size.w*.85,'the enemy squad advances');
 run(b,120);assert(b.over,'the battle ends without any orders');}
console.log('slice squad tests passed');
