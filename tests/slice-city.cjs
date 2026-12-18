const City=require('../slice/city.js'),Squads=require('../slice/squads.js');let n=0;const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);n++};
const castle=City.create('castle',7),village=City.create('village',7);
ok(castle.tiles.length===288,'12x24 tiles');
ok(castle.tiles.filter(t=>t.building==='Gate').length===2&&castle.tiles.filter(t=>t.building==='Watchtower').length===4,'gates and towers like the real city');
ok(castle.tiles.filter(t=>t.building==='Hall').length===1,'one hall');
ok(village.wood&&!castle.wood,'villages are wooden');
ok(JSON.stringify(City.create('town',3))===JSON.stringify(City.create('town',3)),'deterministic');
const L=City.toLayout(castle),f=Squads.create([{type:'infantry',count:10}],[{type:'infantry',count:10}],undefined,L);
ok(L.some(b=>b.t==='keep')&&L.some(b=>b.t==='tower'),'keep and towers in layout');
ok(L.every(b=>b.x>=-1&&b.y>=-1&&b.x+b.w<=41&&b.y+b.h<=25),'layout stays on the field');
// attackers from the west reach the interior only through the south gate (a gap in the wall)
const gate=L.find(b=>b.t==='gate'),gy=gate.y+gate.h/2,gx=gate.x+gate.w/2;
ok(Squads.clearLine(f,gx-3,gy,gx+3,gy),'the gate is open');
const wallPt=L.find(b=>b.t==='wall'&&b.h>3);ok(!Squads.clearLine(f,wallPt.x-2,wallPt.y+wallPt.h/2,wallPt.x+wallPt.w+2,wallPt.y+wallPt.h/2),'walls block');
console.log('slice city tests passed ('+n+')');
