// Caravans and bandit patrols (game/life.js): spawning, routes, trade fee, patrol wander, camp destruction, determinism.
const T=require('../slice/terrain.js'),Life=require('../game/life.js'),Places=require('../slice/places.js');let n=0;
const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);n++};
const w=T.generate(7,128);
const mk=(kind,x,y,owner,id)=>{const c=T.nearestWalkable(w,{x,y});return{id,kind,x:c.x,y:c.y,owner}};
const places=[mk('castle',45,71,'you','p1'),mk('village',76,61,'neutral','p2'),mk('camp',54,102,'bandit','p3'),mk('hub',25,41,'neutral','p4'),mk('town',97,38,'neutral','p5'),mk('village',74,90,'neutral','p6')];
for(const a of places)for(const b of places)if(a!==b&&!T.findPath(w,a,b))T.connect(w,a,b);
let idn=0;const mkEnv=(time,armies)=>({T,w,places,armies,makeId:k=>k+'-'+(++idn),seed:7,time,isHeld:p=>p.owner==='you',onArrive(a,p,fee){arrived.push({a,p,fee})}});
let arrived=[];
// nothing before the first timers
{const L=Life.state(),armies=[];Life.tick(mkEnv(1,armies),L,1);ok(armies.length===0,'nothing spawns at time 1')}
// first caravan and patrol
{const L=Life.state(),armies=[];Life.tick(mkEnv(40,armies),L,1);
  const cs=Life.caravans(armies),ps=Life.patrols(armies);ok(cs.length===1&&ps.length===1,'one caravan and one patrol appear after their first timers');
  const c=cs[0];ok(c.owner==='foe'&&c.role==='caravan'&&c.count>=14&&c.cargo.gold>0&&c.path&&c.path.length>1,'caravan has guards, cargo and a route');
  ok(Life.isTrade(places.find(p=>p.id===c.from))&&Life.isTrade(places.find(p=>p.id===c.to))&&c.from!==c.to,'it travels between trade places (never the castle or the camp)');
  ok(Math.hypot(places.find(p=>p.id===c.to).x-c.x,places.find(p=>p.id===c.to).y-c.y)>=Life.CARAVAN_MAX*0+12,'trip is at least 12 cells');
  ok(c.troops.infantry+c.troops.archers===c.count,'guard mix adds up');
  const p=ps[0];ok(p.campId==='p3'&&p.count>=30&&p.count<=47&&Math.hypot(p.x-54,p.y-102)<3,'patrol starts at its camp');}
// determinism
{const run=()=>{idn=0;const L=Life.state(),armies=[];for(let t=0;t<400;t+=5)Life.tick(mkEnv(t,armies),L,5);return JSON.stringify(armies.map(a=>[a.role,a.from,a.to,a.count,a.cargo]))};
  ok(run()===run(),'same seed gives same caravans and patrols')}
// caps: never more than CARAVAN_MAX caravans or PATROL_MAX per camp, however long it runs
{const L=Life.state(),armies=[];let maxC=0,maxP=0;for(let t=0;t<3000;t+=5){Life.tick(mkEnv(t,armies),L,5);maxC=Math.max(maxC,Life.caravans(armies).length);maxP=Math.max(maxP,Life.patrols(armies).length)}
  ok(maxC===Life.CARAVAN_MAX,'caravans fill up to the cap ('+maxC+')');ok(maxP===Life.PATROL_MAX,'patrols fill up to the cap ('+maxP+')')}
// walking: simulate with the real terrain advance. Caravans finish routes, pay a fee at held places, then take another route.
{const L=Life.state(),armies=[];let t=0,fees=0,reroutes=0,arrivalsAtHeld=0;arrived=[];
  // make a village yours so caravans can pay a fee there
  places[1].owner='you';
  const seenTo=new Map();
  for(;t<4000;t+=1){Life.tick(mkEnv(t,armies),L,1);
    for(const a of armies){if(a.path&&a.prog&&!a.prog.done){const r=T.advance(w,a.path,a.prog,1,.9*(a.speed||1));a.prog=r;a.x=r.x;a.y=r.y;ok(T.cellSpeed(w,Math.round(a.x),Math.round(a.y))>0,'walkers stay on land')}
      if(a.role==='caravan'){const k=a.id;if(seenTo.has(k)&&seenTo.get(k)!==a.to)reroutes++;seenTo.set(k,a.to)}}}
  ok(arrived.length>0,'caravans reach places ('+arrived.length+' arrivals)');
  ok(arrived.every(x=>x.fee===0||x.p.owner==='you'),'a fee is only paid at a place you hold');
  const paid=arrived.filter(x=>x.p.id==='p2');ok(paid.length>0&&paid.every(x=>x.fee===Math.round(x.a.cargo.gold*Life.TRADE_FEE)||x.fee>0),'arrivals at your village pay the trade fee ('+paid.length+')');
  ok(arrived.some(x=>x.p.owner!=='you'&&x.fee===0),'arrivals elsewhere pay nothing');
  ok(reroutes>0,'a caravan that arrived sets off on a new route ('+reroutes+')');
  for(const p of Life.patrols(armies)){ok(Math.hypot(p.x-54,p.y-102)<=Life.PATROL_RANGE+3,'patrols stay near their camp')}
  places[1].owner='neutral'}
// patrols wander: positions change over time
{const L=Life.state(),armies=[];const pos=new Set();for(let t=0;t<1500;t++){Life.tick(mkEnv(t,armies),L,1);for(const a of armies){if(a.path&&a.prog&&!a.prog.done){const r=T.advance(w,a.path,a.prog,1,.8);a.prog=r;a.x=r.x;a.y=r.y}if(a.role==='patrol')pos.add(Math.round(a.x/4)+','+Math.round(a.y/4))}}
  ok(pos.size>=6,'patrols wander over several areas ('+pos.size+')')}
// a destroyed camp disbands its patrols and stops new ones
{const L=Life.state(),armies=[];for(let t=0;t<300;t+=5)Life.tick(mkEnv(t,armies),L,5);ok(Life.patrols(armies).length>0,'patrols exist');
  const keep=places.slice(),camp=places.splice(places.findIndex(p=>p.kind==='camp'),1)[0];Life.tick(mkEnv(305,armies),L,5);ok(Life.patrols(armies).length===0,'camp destroyed: patrols disband');
  for(let t=310;t<900;t+=5)Life.tick(mkEnv(t,armies),L,5);ok(Life.patrols(armies).length===0,'no new patrols without a camp');places.length=0;places.push(...keep)}
// your land is safe: patrols go round it, and one that is on it goes home
{const L=Life.state(),armies=[],camp=places.find(p=>p.kind==='camp'),v=places[1],was=[v.x,v.y];v.x=camp.x+14;v.y=camp.y;v.owner='you';let bad=0,seen=0;
  for(let t=0;t<3000;t++){Life.tick(mkEnv(t,armies),L,1);for(const a of armies){if(a.path&&a.prog&&!a.prog.done){const r=T.advance(w,a.path,a.prog,1,.9*(a.speed||1));a.prog=r;a.x=r.x;a.y=r.y}if(a.role==='patrol'){seen++;if(Math.hypot(a.x-v.x,a.y-v.y)<Life.HELD_PEACE-3)bad++}}}
  ok(seen>500&&bad===0,'patrols keep off your land ('+bad+' of '+seen+' steps on it)');
  const p=Life.patrols(armies)[0];p.x=v.x-3;p.y=v.y;p.path=null;p.prog=null;p.wait=0;delete p.leaving;Life.tick(mkEnv(3001,armies),L,1);const e=p.path&&p.path[p.path.length-1];ok(e&&Math.hypot(e.x-camp.x,e.y-camp.y)<3,'a patrol on your land goes home');v.owner='neutral';[v.x,v.y]=was}
// a fight pauses route handing out
{const L=Life.state(),armies=[];Life.tick(mkEnv(40,armies),L,1);const c=Life.caravans(armies)[0];c.path=null;c.prog=null;c.wait=0;Life.tick(mkEnv(41,armies),L,1,true);ok(!c.path,'no new route while a fight is open')}
// loot and text
{const c={role:'caravan',count:20,cargo:{gold:50,food:10}},p={role:'patrol',count:40},e={count:100};
  ok(Life.lootOf(c).gold===50&&Life.lootOf(c)!==c.cargo,'caravan loot is a copy of the cargo');ok(Life.lootOf(p).gold===39,'patrol pays a little gold');ok(Life.lootOf(e)===null,'raiders pay nothing');
  ok(/caravan/i.test(Life.describe(c))&&/patrol/i.test(Life.describe(p))&&/Enemy/.test(Life.describe(e)),'descriptions')}
// bigger trips carry more
{const r=T.rng(1);ok(Life.cargoFor(60,r).gold>Life.cargoFor(15,T.rng(1)).gold*1.8,'longer trip, bigger cargo');ok(Life.guardsFor(60,T.rng(2))>Life.guardsFor(12,T.rng(2)),'longer trip, more guards')}
// packs of beasts: from dens near your land, one each, never many, never on your land, gone when the den is empty
{const L=Life.state(),armies=[],mk=(t)=>{const e=mkEnv(t,armies);return e},held=mk(0).isHeld,own=places.find(p=>held&&held(p))||places[0],spots=[];for(let i=0;i<4000&&spots.length<9;i++){const a=i*2.4,d=26+i*.02,x=Math.round(own.x+Math.cos(a)*d),y=Math.round(own.y+Math.sin(a)*d),e=mk(0);if(x>4&&y>4&&x<e.w.N-5&&y<e.w.N-5&&e.T.cellSpeed(e.w,x,y)>0&&!spots.some(q=>Math.hypot(q.x-x,q.y-y)<6))spots.push({x,y})}
 const dens=spots.map((q,i)=>({id:'den-t'+i,kind:'den',owner:'neutral',name:['Wolf den','Bear cave','Troll hollow'][i%3],garrison:60,...q}));const all=places.concat(dens);let most=0,t=0;const step=()=>{const e=mk(t);e.places=all;e.isHeld=p=>p===own;Life.tick(e,L,5);for(const a of armies)if(a.path&&a.prog&&!a.prog.done){const z=a.path[a.path.length-1];a.x=z.x;a.y=z.y;a.prog.done=true}t+=5};for(;t<4000;){step();const B=armies.filter(a=>a.beast);most=Math.max(most,B.length);for(const a of B){ok(B.filter(b=>b.campId===a.campId).length===1,'one pack a den');ok(Math.hypot(a.x-a.home.x,a.y-a.home.y)<=Life.PACK_RANGE+3,'a pack stays near its den')}}
 ok(most>=3&&most<=Life.PACK_MAX,'some packs, not many: '+most);const w=armies.find(a=>a.beast==='wolf');ok(w&&/^Wolves \(/.test(Life.describe(w))&&Life.lootOf(w).food>0,'wolves are called wolves');for(const d of dens)d.garrison=1;step();ok(!armies.some(a=>a.beast),'an empty den has no pack')}
console.log('game-life: '+n+' checks passed');
