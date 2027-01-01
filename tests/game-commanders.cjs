const Sim=require('../sim-core.js'),E=require('../game/economy.js'),C=require('../game/commanders.js'),City=require('../slice/city.js');let n=0;const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);n++};
ok(C.POOL.length===23,'the design doc batch of 23');
ok(C.xpFor(2)===100&&Math.abs(C.xpFor(11)-1060)<20&&Math.abs(C.xpFor(30)/155000-1)<.05,'xp curve matches the doc (100, ~1060, ~155000)');
const c1=C.make(C.POOL[0]);C.addXp(c1,100);ok(c1.level===2,'100 xp makes level 2');
const lo=C.mods(C.make(C.POOL[0])),hi=C.make(C.POOL[0]);hi.level=30;const mh=C.mods(hi);
ok(lo.size===200&&mh.size===600,'army size 200 at level 1, 600 at level 30');ok(Math.abs(mh.dmg-1.29)<.001,'about 1 percent damage per level');
ok(mh.type.infantry>lo.type.infantry,'Guard Master grows with level');
const leg=C.make(C.POOL.find(p=>p[1]==='Legendary'));leg.level=30;const com=C.make(C.POOL.find(p=>p[1]==='Common'&&p[2][0]==='Guard Master'));com.level=30;ok(C.mods(leg).type.infantry>C.mods(com).type.infantry,'a Legendary is stronger than a Common at the same level');
ok(C.armiesAllowed(0)===3&&C.armiesAllowed(3)===6&&C.armiesAllowed(20)===8,'3 armies plus one per city, cap 8');
{const k={commanders:[]},a=C.enlist(k,C.captain(k));a.army='a1';const b=C.enlist(k,C.captain(k));b.army='a2';ok(a.name!==b.name&&a.id!==b.id&&C.mods(a).size===200&&C.mods(a).dmg===1,'captains lead when nobody is free, each with a name, none with skills');C.addXp(a,1e6);ok(a.level===C.CAPTAIN_MAX,'a captain learns only so much');C.tidy(k,id=>id==='a2');ok(k.commanders.length===1&&k.commanders[0]===b,'without an army he steps back')}
const k=E.newKingdom(),city=City.create('castle',7);city.id='p';k.cities.push(city);const cmds=Sim.createCommands(()=>k);E.install(cmds);C.install(cmds);
ok(cmds.can({type:'hire',name:'Aldric Vane'}).reason==='Build a Tavern first','hiring needs a Tavern');
const free=city.tiles.findIndex(t=>!t.building&&t.terrain==='grass');k.res.wood=k.res.stone=k.res.gold=1e6;cmds.dispatch({type:'build',city:'p',tile:free,name:'Tavern'});E.tick(k,600);
const sets=C.offers(k);ok(sets.length===1&&sets[0].names.length===3,'tier 1 Tavern shows 3 candidates');
ok(JSON.stringify(C.offers(k))===JSON.stringify(C.offers(k)),'offers are stable within a slot');
k.t+=C.SLOT;ok(C.offers(k).length===2,'the previous set is kept when a new one arrives');k.t+=C.SLOT*3;ok(C.offers(k).length===3,'at most 3 sets kept');
const name=C.offers(k)[2].names[0],g0=k.res.gold;ok(cmds.dispatch({type:'hire',name}).ok,'hire a candidate');ok(k.res.gold<g0,'hiring costs gold');
ok(!C.offers(k).some(s=>s.names.includes(name)),'a hired commander leaves the offers');
const cm=k.commanders[0];ok(cmds.dispatch({type:'assign',commander:cm.id,army:'army-1'}).ok&&cm.army==='army-1','assign to an army');
const c2=C.make(C.POOL[1]);k.commanders.push(c2);cmds.dispatch({type:'assign',commander:c2.id,army:'army-1'});ok(cm.army===null&&c2.army==='army-1','one commander per army');
console.log('game commanders tests passed ('+n+')');
// legendary uniques: Aurelian holds morale at half (his squads never shake or rout), Khaldun's cavalry charges a second, fresh target
{const S=require('../slice/squads.js');let m=0;const ok2=(c,t)=>{if(!c)throw new Error('FAIL '+t);m++};
 const au=C.make(C.POOL.find(p=>p[0]==='Aurelian the Unbroken')),kh=C.make(C.POOL.find(p=>p[0]==='Khaldun Swiftblade')),is=C.make(C.POOL.find(p=>p[0]==='Isolde of the Pass'));
 ok2(C.mods(au).moraleFloor===.5&&C.mods(kh).charges===2&&C.mods(C.make(C.POOL[0])).charges===1,'unique modifiers');
 ok2(C.UNIQUE_ACTIVE['Aurelian the Unbroken']&&C.UNIQUE_ACTIVE['Khaldun Swiftblade']&&C.UNIQUE_ACTIVE['Isolde of the Pass']&&C.mods(C.make(C.entryOf('Isolde of the Pass'))).wall===1.25,'Isolde active: wall archers +25% range');
 const rout=floor=>{const b=S.create([{type:'infantry',count:20}],[{type:'infantry',count:60}]);b.setup=0;for(const q of b.squads){q.x=q.side==='you'?19:21;q.y=12;if(floor&&q.side==='you')q.moraleFloor=floor}
   let routed=false;for(let i=0;i<3000&&!b.over;i++){S.step(b,.1);if(b.squads[0].routed)routed=true}return{routed,dead:b.squads[0].dead}};
 const plain=rout(0),held=rout(.5);ok2(plain.routed,'an outnumbered squad routs');ok2(!held.routed&&held.dead,'under Aurelian it fights to the last instead');
 const charge=n=>{const b=S.create([{type:'cavalry',count:20}],[{type:'archers',count:6},{type:'archers',count:30}]);b.setup=0;const[c,a1,a2]=b.squads;c.charges=n;c.x=10;c.y=12;a1.x=11;a1.y=12;a2.x=13;a2.y=12;
   for(let i=0;i<600&&!b.over;i++)S.step(b,.1);return{charged:c.charged,left:S.total(b,'you')}};
 const one=charge(1),two=charge(2);ok2(one.charged===1,'a normal charge happens once ('+one.charged+')');ok2(two.charged===2,'Khaldun charges a second target ('+two.charged+')');ok2(two.left>=one.left,'the second charge helps ('+one.left+' -> '+two.left+')');
 console.log('commander unique tests passed ('+m+')')}
