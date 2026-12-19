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
// attack order: tap an enemy squad and your squad chases it and fights it
{const b=S.create([{type:'infantry',count:300},{type:'archers',count:60}],[{type:'archers',count:30},{type:'infantry',count:30}]);b.setup=0;
 for(const q of b.squads)q.x=q.side==='you'?5:35;
 assert(S.setTarget(b,'you-1','foe-1'),'can target an enemy squad');assert.equal(S.setTarget(b,'you-1','you-2'),false,'cannot target your own squad');
 assert.equal(b.squads[0].attack,'foe-1');
 run(b,90);const tg=b.squads[2];assert(tg.dead||tg.routed,'the ordered squad fights its target until it falls or breaks')}
// walking away from a fight slows the squad; walking away before any fight does not
{const mk=()=>{const b=S.create([{type:'infantry',count:100}],[{type:'infantry',count:100}]);b.setup=0;b.squads[0].x=20;b.squads[1].x=21;return b};
 const a=mk();S.step(a,.5);S.setPath(a,'you-1',[{x:2,y:12}]);assert(a.squads[0].slow>0,'moving away from a fight in progress slows you');
 const x0=a.squads[0].x;S.step(a,1);const slowed=x0-a.squads[0].x;
 const c=mk();c.squads[1].x=38;S.step(c,.5);S.setPath(c,'you-1',[{x:2,y:12}]);assert.equal(c.squads[0].slow,0,'no slow when nobody is near');
 const y0=c.squads[0].x;S.step(c,1);const free=y0-c.squads[0].x;assert(slowed<free*.8,'slowed '+slowed+' vs free '+free);
 // the slow wears off
 for(let i=0;i<120;i++)S.step(a,.05);assert.equal(a.squads[0].slow,0)}
// auto-engage: a squad with no orders that has an enemy close by moves in and fights; one that is out of reach holds
{const b=S.create([{type:'infantry',count:100}],[{type:'infantry',count:100}]);b.setup=0;b.squads[0].x=10;b.squads[1].x=17;b.squads[1].path=[{x:17,y:b.squads[1].y}];b.squads[1].seg=0;
 run(b,6);assert(b.squads[0].x>10.5,'an unordered squad moves on an enemy that is close');assert(b.squads[0].count<100||b.squads[1].count<100,'and fights it')}
{const b=S.create([{type:'infantry',count:100}],[{type:'infantry',count:100}]);b.setup=0;b.squads[0].x=5;b.squads[1].x=35;b.squads[1].path=[{x:35,y:b.squads[1].y}];b.squads[1].seg=0;
 run(b,3);assert.equal(b.squads[0].x,5,'an enemy far away does not pull the squad out of position')}
// a squad that has finished its path then engages whatever is near
{const b=S.create([{type:'infantry',count:100}],[{type:'infantry',count:100}]);b.setup=0;b.squads[0].x=10;b.squads[1].x=30;b.squads[1].path=[{x:30,y:b.squads[1].y}];b.squads[1].seg=0;
 S.setPath(b,'you-1',[{x:14,y:b.squads[0].y}]);run(b,5);const q=b.squads[0];assert(q.seg>=1,'path finished');b.squads[1].x=q.x+6;run(b,4);assert(b.squads[1].count<100,'after arriving it engages the enemy that came close')}
// an enemy squad that is attacked drops its path and fights back
{const b=S.create([{type:'archers',count:100}],[{type:'infantry',count:100}]);b.setup=0;const a=b.squads[0],f=b.squads[1];a.x=10;f.x=30;f.y=a.y;f.path=[{x:60,y:a.y}];f.seg=0;
 run(b,1);assert(f.path,'not hit yet, still walking');a.x=f.x-5;run(b,1);assert(!f.path,'attacked: path dropped');assert.equal(f.attack,a.id,'and it turns on the attacker')}
// placement during setup
{const b=S.create([{type:'infantry',count:50}],[{type:'infantry',count:50}]);const q=b.squads[0];
 assert(S.place(b,q.id,8,5),'placed during setup');assert.equal(q.x,8);assert.equal(q.y,5);
 S.place(b,q.id,35,5);assert(q.x<=40*.4+1e-9,'cannot deploy past your zone');assert(!S.place(b,b.squads[1].id,10,5),'cannot move the enemy');
 b.setup=0;assert(!S.place(b,q.id,5,5),'no placing once the battle starts')}
// archers: range 12, shoot anyone in range by themselves, even while holding position or walking
{assert.equal(S.TYPES.archers.range,12);
 const b=S.create([{type:'archers',count:100}],[{type:'infantry',count:100}]);b.setup=0;const a=b.squads[0],f=b.squads[1];a.x=10;f.x=21;f.y=a.y;f.path=[{x:21,y:a.y}];f.seg=0;
 run(b,2);assert(f.count<100,'idle archers shoot an enemy 11 away');assert.equal(a.x,10,'and stay put')}
// archers on the move stop and shoot when an enemy comes into range, then carry on once it is gone
{const b=S.create([{type:'archers',count:100}],[{type:'infantry',count:10},{type:'infantry',count:100}]);b.setup=0;b.squads[2].x=39;b.squads[2].y=1;const a=b.squads[0],f=b.squads[1];a.x=5;a.y=f.y=12;f.x=20;f.path=[{x:20,y:12}];f.seg=0;
 S.setPath(b,a.id,[{x:35,y:12}]);run(b,2);const x1=a.x;assert(a.x>6,'on the way');run(b,3);assert(f.count<10||f.dead,'fired on the enemy');assert(a.x<20,'halted to shoot before reaching it');
 run(b,12);assert(f.dead||f.routed,'enemy gone');run(b,10);assert(a.x>x1+5,'archers resume their route afterwards')}
// but an order given while an enemy is in range is obeyed (retreat)
{const b=S.create([{type:'archers',count:100}],[{type:'infantry',count:100}]);b.setup=0;const a=b.squads[0],f=b.squads[1];a.x=10;a.y=f.y=12;f.x=18;f.path=[{x:18,y:12}];f.seg=0;
 S.setPath(b,a.id,[{x:2,y:12}]);run(b,2);assert(a.x<9.5,'retreat order is obeyed while an enemy is in range')}
console.log('slice squad tests passed');
// high ground: the same fight goes better for the army standing higher
{const S=require('../slice/squads.js');const run=h=>{const b=S.create([{type:'infantry',count:50}],[{type:'infantry',count:50}]);if(h)b.hfn=(x,y)=>x<20?h:0;b.setup=0;for(const q of b.squads){q.x=q.side==='you'?19:21;q.y=12}
  for(let i=0;i<200&&!b.over;i++)S.step(b,.1);return[S.total(b,'you'),S.total(b,'foe')]};
 const flat=run(0),high=run(.4);if(!(high[0]>flat[0]&&high[1]<flat[1]))throw new Error('high ground gives no edge '+flat+' vs '+high);console.log('high ground test passed')}
// commander bonuses: more damage and armour win the same fight
{const S=require('../slice/squads.js');const run=bonus=>{const b=S.create([{type:'infantry',count:50}],[{type:'infantry',count:50}]);b.setup=0;for(const q of b.squads){q.x=q.side==='you'?19:21;q.y=12;if(bonus&&q.side==='you'){q.mult=1.3;q.armor=1.2}}
  for(let i=0;i<300&&!b.over;i++)S.step(b,.1);return S.total(b,'you')-S.total(b,'foe')};if(!(run(true)>run(false)))throw new Error('commander bonus gives no edge');
 const b=S.create([{type:'archers',count:20}],[{type:'infantry',count:20}]);b.setup=0;b.squads[0].x=5;b.squads[1].x=5+13;b.squads[0].y=b.squads[1].y=12;b.squads[1].path=[{x:30,y:12}];
 b.squads[0].rangeMul=1.2;S.step(b,.1);if(b.squads[0].target!==b.squads[1].id)throw new Error('longer range reaches 13');console.log('commander squad tests passed')}
// big open field: deployment lines and spacing come from opts, the setup zone follows deployMax, and the fight still closes and ends
{const S=require('../slice/squads.js');const L=[{type:'infantry',count:60},{type:'archers',count:40},{type:'cavalry',count:30}];
 const b=S.create(L,L.map(x=>Object.assign({},x)),{w:96,h:56},undefined,{youX:34,foeX:62,gap:6,deployMax:46});
 const you=b.squads.filter(q=>q.side==='you'),foe=b.squads.filter(q=>q.side==='foe');
 if(!you.every(q=>q.x===34)||!foe.every(q=>q.x===62))throw new Error('deployment lines');
 if(Math.abs(you[1].y-28)>1e-9||Math.abs(you[2].y-you[1].y-6)>1e-9)throw new Error('squads centred 6 apart');
 S.place(b,you[0].id,80,10);if(you[0].x!==46)throw new Error('setup zone stops at deployMax, got '+you[0].x);
 S.place(b,you[0].id,5,50);if(you[0].x!==5||you[0].y!==50)throw new Error('the whole left side is yours to set up on');
 const d=S.create(L,L,{w:40,h:24});if(d.squads[0].x!==6||Math.abs(d.squads[0].y-6)>1e-9||d.deployMax!==16)throw new Error('default layout unchanged');
 const f=S.create(L,L.map(x=>Object.assign({},x)),{w:96,h:56},undefined,{youX:34,foeX:62,gap:6,deployMax:46});while(!f.over&&f.t<600)S.step(f,.1);if(!f.over)throw new Error('big field fight never ends');
 console.log('big field squad tests passed (ended at '+Math.round(f.t)+' s)')}
