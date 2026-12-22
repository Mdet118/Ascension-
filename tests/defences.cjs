// Walls, gates, towers and platforms you place yourself: the rules, and that a battle really uses them.
const a=require('node:assert/strict'),E=require('../game/economy'),C=require('../slice/city'),P=require('../game/city-plan'),Sim=require('../sim-core'),S=require('../game/siege/siege'),T=require('../game/siege/settlement'),D=require('../game/siege/defense');
const k=E.newKingdom(),c=C.create('castle',7);c.id='x';k.cities.push(c);const s=Sim.createCommands(()=>k);E.install(s,()=>k);for(const r in k.res)k.res[r]=9999;
const at=(r,q)=>r*c.w+q,go=(type,tile,name)=>s.dispatch({type,city:'x',tile,name});
a.equal(P.report(c).open.length,0,'a castle starts closed');a.ok(!P.canPlace(c,at(14,3),'Wall'),'no walls out in the fields');a.ok(P.canPlace(c,at(5,4),'Wall')||c.tiles[at(5,4)].building);
// no builder is needed and a line goes up at once
const free=c.tiles.map((t,i)=>i).filter(i=>P.canPlace(c,i,'Wall')&&!c.tiles[i].building).slice(0,6);for(const i of free)a.ok(go('build',i,'Wall').ok);a.equal(E.busyBuilders(k),0);E.tick(k,5);a.ok(free.every(i=>!(c.tiles[i].remaining>0)));
a.deepEqual(P.line(c,at(3,3),at(3,6)),[at(3,3),at(3,4),at(3,5),at(3,6)]);a.deepEqual(P.line(c,at(5,3),at(3,3)).length,3);
// a wall can become a gate, a tower or a platform; a house cannot
const w=at(10,4);a.equal(c.tiles[w].building,'Wall');for(const n of ['Gate','Watchtower','Platform','Wall','Platform'])a.ok(go('build',w,n).ok,n);const h=c.tiles.findIndex(t=>t.building==='House');a.ok(!go('build',h,'Wall').ok);E.tick(k,5);
a.ok(go('demolish',at(10,8)).ok);a.deepEqual(P.report(c).open,['south']);
// the battle: the platform fights from its own spot, four at most, and the taken-down wall is gone
const start=c=>{const b=S.trial(S.create(0));T.initialize(b,c);return b},b0=start(C.create('castle',7)),b=start(c);a.equal(b.engines.length,b0.engines.length+1);const e=b.engines.at(-1);a.equal(e.id,b.engines.length-1);a.equal(Math.round(e.z),-36);a.equal(Math.round(e.x),-19);a.ok(!b.city.some(q=>q.t==='platform'));
c.tiles[w].weapon='stone';a.equal(start(c).engines.at(-1).type,'stone');for(const q of [3,5,7,9])go('build',at(4,q),'Platform');const many=C.create('castle',7);for(let q=3;q<10;q++)Object.assign(many.tiles[at(10,q)],{building:'Platform'});a.equal(start(many).engines.length,b0.engines.length+4);
const bare=C.create('castle',7);for(let q=2;q<11;q++)delete bare.tiles[at(10,q)].building;const open=start(bare);a.equal(open.inner,'open');a.equal(open.gates[1],0);
// a tower of your own is a post for archers
const tw=C.create('castle',7);Object.assign(tw.tiles[at(10,5)],{building:'Watchtower'});const p1=start(tw);D.init(p1);const p0=start(C.create('castle',7));D.init(p0);a.ok(p1.posts.filter(p=>p.zone===2&&p.y>5).length>p0.posts.filter(p=>p.zone===2&&p.y>5).length);
// it shoots and hurts someone
{const q=start(many);q.pending=[];S.order(q,1,1);let t=0;while(!q.winner&&t<90){S.tick(q,.05);t+=.05}const shots=q.engines.filter(e=>e.built).length;a.equal(shots,4);a.ok(q.units.filter(u=>!u.team&&u.hp<=0).length>0)}
console.log('defences OK');
