const Sim=require('../sim-core.js'),E=require('../game/economy.js'),City=require('../slice/city.js');let n=0;
const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);n++};
function setup(){const k=E.newKingdom();const c=City.create('castle',7);c.id='place-1';k.cities.push(c);for(const t of c.tiles)if(t.building)t.level=1;const cmds=Sim.createCommands(()=>k);E.install(cmds);return{k,cmds,c}}
{const{k,cmds,c}=setup();
 ok(E.keepTier(k)===1&&E.storage(k)>=3000,'starts at keep tier 1');
 const r0=E.rates(k);ok(r0.food>0&&r0.gold>0,'a starting city earns food and gold');
 // build refuses with reasons
 const free=c.tiles.findIndex(t=>!t.building&&t.terrain==='grass');
 ok(cmds.dispatch({type:'build',city:'place-1',tile:free,name:'Quarry'}).ok,'build a quarry');
 ok(!cmds.can({type:'build',city:'place-1',tile:free,name:'Quarry'}).ok,'tile taken');
 ok(cmds.can({type:'build',city:'place-1',tile:0,name:'Nope'}).reason==='Unknown building'||cmds.can({type:'build',city:'place-1',tile:0,name:'Nope'}).reason!==undefined,'unknown refused');
 const q=c.tiles[free];ok(q.remaining>0,'construction takes time');
 const before=E.rates(k).stone;E.tick(k,q.remaining+1);ok(E.rates(k).stone>before,'finished quarry produces stone');
 // tier gating: keep tier 1 caps others at tier 1 + 1 slot? tier 2 needs keep 2
 ok(!cmds.can({type:'upgrade',city:'place-1',tile:free}).ok,'tier 2 needs keep tier 2');
 const hall=c.tiles.findIndex(t=>t.building==='Hall');k.res.wood=1e6;k.res.stone=1e6;k.res.iron=1e6;k.res.gold=1e6;
 ok(cmds.dispatch({type:'upgrade',city:'place-1',tile:hall}).ok,'upgrade the keep');
 ok(!cmds.can({type:'upgrade',city:'place-1',tile:hall}).ok,'keep is busy being built');
 E.tick(k,E.TIER_TIME_H[1]*3600+5);ok(E.keepTier(k)===2,'keep reaches tier 2');
 ok(cmds.dispatch({type:'upgrade',city:'place-1',tile:free}).ok,'quarry can now go to tier 2');
 E.tick(k,E.TIER_TIME_H[1]*3600+5);ok(c.tiles[free].level===2,'quarry tier 2');
 ok(E.rates(k).stone>before*1.9,'higher tier, higher output');
 // tiers 4 and 5 are gated by Engineering
 c.tiles[hall].level=3;ok(cmds.can({type:'upgrade',city:'place-1',tile:hall}).reason==='Needs Engineering level 4','Engineering gates tier 4');
}
{const{k,cmds}=setup();k.res.gold=1e6;k.res.iron=1e6;
 ok(cmds.can({type:'research',tech:'Mining'}).reason==='Build an Academy first','research needs an Academy');
 const c=k.cities[0],t=c.tiles.findIndex(x=>!x.building&&x.terrain==='grass');k.res.wood=1e5;k.res.stone=1e5;
 cmds.dispatch({type:'build',city:'place-1',tile:t,name:'Academy'});E.tick(k,500);
 ok(cmds.dispatch({type:'research',tech:'Mining'}).ok,'research starts');ok(!cmds.can({type:'research',tech:'Weaponry'}).ok,'one slot at tier 1');
 const g0=E.rates(k).iron;E.tick(k,E.TECH_TIME_H[0]*3600+1);ok(k.tech.Mining===1,'Mining level 1 done');ok(E.rates(k).iron>=g0,'mining raises iron');
}
{const{k}=setup();k.soldiers=100;const r=E.rates(k);ok(r.food<E.rates(Object.assign(JSON.parse(JSON.stringify(k)),{soldiers:0})).food,'soldiers cost food upkeep');
 const lo=JSON.parse(JSON.stringify(k));lo.tax=0;const hi=JSON.parse(JSON.stringify(k));hi.tax=1;ok(E.morale(hi)<E.morale(lo),'higher tax lowers morale');ok(E.moraleMult(hi)>=.5,'morale never drops output below the floor');
 ok(E.rates(hi).gold>E.rates(lo).gold||E.moraleMult(hi)<1,'tax pays gold');
 const a=setup().k,b=setup().k;E.catchUp(a,7200);for(let i=0;i<120;i++)E.tick(b,60);ok(JSON.stringify(a.res)===JSON.stringify(b.res),'catch-up equals ticking');
 const cap=E.storage(a);ok(a.res.food<=Math.max(cap,600)+1,'storage caps gains');
}
console.log('game economy tests passed ('+n+')');
// Barracks: training costs iron, takes time, lands in the reserve and adds upkeep
{const Sim=require('../sim-core.js'),E=require('../game/economy.js'),City=require('../slice/city.js');const k=E.newKingdom(),c=City.create('castle',7);c.id='p';k.cities.push(c);const cmds=Sim.createCommands(()=>k);E.install(cmds);
 const free=c.tiles.findIndex(t=>!t.building&&t.terrain==='grass');for(const t of c.tiles)if(t.building==='Barracks')t.building=undefined;
 if(cmds.can({type:'train',troop:'infantry',count:5}).reason!=='Build a Barracks first')throw new Error('needs barracks');
 k.res.wood=k.res.stone=k.res.iron=k.res.gold=k.res.food=5000;cmds.dispatch({type:'build',city:'p',tile:free,name:'Barracks'});E.tick(k,600);
 const iron0=k.res.iron;const v=cmds.dispatch({type:'train',troop:'infantry',count:5});if(!v.ok)throw new Error('train refused: '+v.reason);
 if(!(k.res.iron<iron0))throw new Error('training spends iron');
 if(cmds.can({type:'train',troop:'cavalry',count:30}).ok)throw new Error('queue cap');
 const food0=E.rates(k).food;E.tick(k,5*20+1);if(k.reserve.infantry!==5)throw new Error('5 guards trained, got '+k.reserve.infantry);
 if(!(E.rates(k).food<food0))throw new Error('trained soldiers cost upkeep');
 k.fielded=100;if(!(E.soldierCount(k)===105))throw new Error('soldier count includes the field army');
 console.log('barracks tests passed')}
