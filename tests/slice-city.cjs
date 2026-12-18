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
{const City=require('../slice/city.js'),Squads=require('../slice/squads.js');const c=City.create('town',2),U=City.toLayout(c,40,24,{upright:true}),fs=City.fieldSize(c,{upright:true});
 if(!(fs.w===24&&fs.h===40))throw new Error('upright field is tall');
 const hall=c.tiles.findIndex(t=>t.building==='Hall'),hb=U.find(b=>b.t==='keep');if(hb.ti!==hall)throw new Error('hall block keeps its tile');
 for(let i=0;i<c.tiles.length;i+=7){const r=Math.floor(i/c.w),cc=i%c.w;if(City.tileAt(c,(cc+.5)*2,(r+.5)*40/24,40,24,{upright:true})!==i)throw new Error('upright tap maps to tile '+i);
   if(City.tileAt(c,(c.rows-1-r+.5)*40/24,(cc+.5)*2)!==i)throw new Error('landscape tap maps to tile '+i)}
 const f=Squads.create([{type:'infantry',count:5}],[{type:'infantry',count:5}],fs,U),g=U.filter(b=>b.t==='gate').sort((a,z)=>z.y-a.y)[0];
 if(!Squads.clearLine(f,g.x+g.w/2,g.y-2,g.x+g.w/2,g.y+g.h+2))throw new Error('upright gate open');
 const wl=U.find(b=>b.t==='wall'&&b.w>3);if(Squads.clearLine(f,wl.x+wl.w/2,wl.y-2,wl.x+wl.w/2,wl.y+wl.h+2))throw new Error('upright wall blocks');
 console.log('upright city tests passed')}
// roads like the main game's: every building reaches the road network, roads never run through buildings or walls, same city same roads
{const City=require('../slice/city.js');for(const kind of['village','town','city','castle']){const c=City.create(kind,5),R=City.roads(c),T=c.tiles,W=c.w;
  const hall=T.findIndex(t=>t.building==='Hall');if(!R.paths.some(p=>p.main&&p.tiles[p.tiles.length-1]===hall))throw new Error(kind+': a main street reaches the hall');
  for(const p of R.paths)p.tiles.forEach((i,k)=>{const b=T[i].building;if(k>0&&k<p.tiles.length-1&&b&&b!=='Gate')throw new Error(kind+': road through '+b);if(k>0&&Math.abs(i-p.tiles[k-1])!==1&&Math.abs(i-p.tiles[k-1])!==W)throw new Error(kind+': roads step to neighbours')});
  const reached=new Set(R.paths.map(p=>p.tiles[0]));T.forEach((t,i)=>{if(t.building&&!['Wall','Gate','Watchtower','Hall'].includes(t.building)&&!reached.has(i))throw new Error(kind+': '+t.building+' at '+i+' has no road')});
  if(JSON.stringify(City.roads(City.create(kind,5)).paths)!==JSON.stringify(R.paths))throw new Error(kind+': roads deterministic');
  for(let i=0;i<T.length;i+=5){const q=City.tileCenter(c,i);if(City.tileAt(c,q.x,q.y)!==i)throw new Error('tileCenter inverts tileAt');const u=City.tileCenter(c,i,{upright:true});if(City.tileAt(c,u.x,u.y,40,24,{upright:true})!==i)throw new Error('upright tileCenter')}}
 console.log('city roads tests passed')}
