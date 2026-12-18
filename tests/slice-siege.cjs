// Sieges: walls and gate have hit points, battering breaks them, sealed defenders hold, wall archers, auto commanders, determinism.
const assert=require('node:assert/strict');const S=require('../slice/squads.js'),City=require('../slice/city.js');let n=0;const ok=(c,m)=>{assert(c,m);n++};
const mk=(kind,att,def,o)=>{const c=City.create(kind,7),L=City.toLayout(c),b=S.create(att,def,undefined,L,Object.assign({siege:true},o));b.setup=0;
  const keep=b.blocks.find(r=>r.t==='keep'),fs=b.squads.filter(q=>q.side==='foe'&&!q.onWall);fs.forEach((q,i)=>{const p=S.openNear(b,keep.x-3.2,keep.y+keep.h/2+(i-(fs.length-1)/2)*3.4);q.x=p.x;q.y=p.y});return b};
const run=(b,secs,f)=>{for(let i=0;i<secs*20&&!b.over;i++){S.step(b,.05);if(f)f(b)}return b};
const gateIdx=b=>b.blocks.findIndex(r=>r.t==='gate'&&r.closed&&Math.abs(r.x-21.7)<2);
// the city is sealed: the walls are cut into sections with hit points and the gates are shut
{const b=mk('castle',[{type:'infantry',count:200}],[{type:'infantry',count:60}]);
 ok(b.siege&&b.blocks.some(r=>r.seg&&r.hp>0),'wall sections have hp');ok(b.blocks.filter(r=>r.t==='gate'&&r.closed).length===2,'both gates are shut');
 const g=b.blocks[gateIdx(b)];ok(g&&g.hp===g.max&&g.hp>0,'gate hp');
 ok(!S.clearLine(b,g.x-1,g.y+g.h/2,g.x+g.w+1,g.y+g.h/2),'a shut gate blocks the way');
 // the city is walled all round: no way through, so the defenders hold and do not walk through stone
 const f0=b.squads.filter(q=>q.side==='foe').map(q=>[q.x,q.y]);run(b,20);
 b.squads.filter(q=>q.side==='foe').forEach((q,i)=>ok(Math.hypot(q.x-f0[i][0],q.y-f0[i][1])<.5,'a sealed defender holds ('+q.id+')'));
 ok(b.squads.filter(q=>q.side==='you').every(q=>!S.blocked(b,q.x,q.y)),'attackers stay out of stone')}
// orders: battering the gate breaks it, then everyone can pass
{const b=mk('castle',[{type:'infantry',count:200}],[{type:'infantry',count:20}],{auto:[]});const gi=gateIdx(b);ok(S.setStruct(b,'you-1',gi),'order accepted');
 ok(!S.setStruct(b,'you-1',b.blocks.findIndex(r=>r.t==='house')),'a house is not a siege target');
 let t=0;run(b,120,x=>{if(x.blocks[gi].broken&&!t)t=x.t});const g=b.blocks[gi];
 ok(g.broken&&t>5&&t<90,'gate breaks in a sensible time ('+t.toFixed(1)+'s)');ok(S.clearLine(b,g.x-1,g.y+g.h/2,g.x+g.w+1,g.y+g.h/2),'a broken gate lets squads through');
 ok(b.breaches===1&&b.log.includes('The gate is broken'),'breach logged');ok(b.squads[0].struct==null,'the order ends when the target falls')}
// infantry break stone faster than cavalry or archers, a Siege Engineer breaks it faster still
{const time=(type,mul)=>{const b=mk('town',[{type,count:100}],[{type:'infantry',count:10}],{auto:[]});b.squads[0].siegeMul=mul||1;const gi=gateIdx(b);S.setStruct(b,'you-1',gi);let t=null;run(b,600,x=>{if(x.blocks[gi].broken&&t==null)t=x.t});return t==null?999:t};
 const inf=time('infantry'),cav=time('cavalry'),arc=time('archers'),eng=time('infantry',2);ok(inf<cav&&cav<arc,'infantry '+inf.toFixed(0)+' < cavalry '+cav.toFixed(0)+' < archers '+arc.toFixed(0));ok(eng<inf*.8,'Siege Engineer speeds the work ('+eng.toFixed(0)+' vs '+inf.toFixed(0)+')')}
// a section of wall can be broken too, and a village palisade is weaker than a castle wall
{const w=m=>mk(m,[{type:'infantry',count:100}],[{type:'infantry',count:10}]).blocks.find(r=>r.seg).max;ok(mk('village',[{type:'infantry',count:1}],[{type:'infantry',count:1}]).blocks.find(r=>r.seg).t==='palisade','villages have palisades');
 ok(mk('village',[{type:'infantry',count:1}],[{type:'infantry',count:1}]).blocks.find(r=>r.seg).max<mk('castle',[{type:'infantry',count:1}],[{type:'infantry',count:1}]).blocks.find(r=>r.seg).max,'palisade weaker than stone');
 const b=mk('castle',[{type:'infantry',count:200}],[{type:'infantry',count:20}],{auto:[]}),wi=b.blocks.findIndex(r=>r.seg&&r.t==='wall'&&r.x<22&&r.w>r.h&&false)<0?b.blocks.findIndex(r=>r.seg&&r.t==='wall'&&r.h>r.w&&r.x<24):0;
 ok(S.setStruct(b,'you-1',wi),'wall section can be ordered');run(b,200);ok(b.blocks[wi].broken,'wall section falls');ok(b.blocks.filter(r=>r.seg&&!r.broken).length>5,'only that section falls')}
// auto commanders: attackers with no orders break the gate, rush in and take the city
{const b=mk('town',[{type:'infantry',count:260},{type:'archers',count:60}],[{type:'infantry',count:60},{type:'archers',count:30}],{auto:['foe','you']});run(b,600);
 ok(b.over,'an unattended siege ends');ok(b.breaches>=1,'the gate or a wall was broken first');ok(b.over.winner==='you','a big army takes a small town')}
// wall archers: placed on the wall, shoot farther, hold until their wall falls
{const b=mk('castle',[{type:'infantry',count:150}],[{type:'archers',count:80},{type:'infantry',count:40}],{auto:[]});const wa=b.squads.find(q=>q.type==='archers'&&q.side==='foe');
 ok(wa.onWall&&b.blocks[wa.wallIdx].seg,'defending archers stand on a wall section');ok(!S.blocked(b,wa.x,wa.y),'and are placed on open ground');
 const a=b.squads.find(q=>q.side==='you');a.x=wa.x-10;a.y=wa.y;const gx0=a.x;S.setPath(b,'you-1',[{x:a.x,y:a.y}]);
 run(b,2);ok(a.count<150,'wall archers shoot at ten cells ('+(150-a.count).toFixed(1)+' lost)');
 // the same archers on open ground would not reach farther than their normal range
 ok(S.TYPES.archers.range*S.WALL_RANGE>S.TYPES.archers.range,'wall bonus');
 const x0=wa.x,y0=wa.y;run(b,10);ok(Math.hypot(wa.x-x0,wa.y-y0)<.1,'wall archers do not leave the wall');
 }
{const b=mk('castle',[{type:'infantry',count:150}],[{type:'archers',count:80}],{auto:[]}),wa=b.squads.find(q=>q.side==='foe');ok(wa.onWall,'on the wall');S.breach(b,wa.wallIdx);S.step(b,.05);ok(!wa.onWall,'when their wall falls they come down')}
// archers on a wall take less from arrows than archers in the open
{const dmgTo=onWall=>{const b=S.create([{type:'archers',count:100}],[{type:'archers',count:100}]);b.setup=0;const [y,f]=b.squads;y.x=10;y.y=12;f.x=18;f.y=12;f.onWall=onWall;f.wallIdx=0;b.blocks=[{t:'wall',x:0,y:0,w:1,h:1,hp:5,max:5}];S.step(b,1);return 100-f.count};
 const open=dmgTo(false),wall=dmgTo(true);ok(wall<open*.9,'cover: '+wall.toFixed(2)+' vs '+open.toFixed(2))}
// last stand at the hall: defenders around the keep hit harder and rout later
{const b=mk('town',[{type:'infantry',count:50}],[{type:'infantry',count:50}]),k=b.blocks.find(r=>r.t==='keep'),f=b.squads.find(q=>q.side==='foe');f.x=k.x+k.w/2+1;f.y=k.y+k.h/2;ok(S.lastStand(b,f),'at the hall');f.x=2;f.y=2;ok(!S.lastStand(b,f),'elsewhere no')}
// the defender can be you: the same rules with the roles swapped (an enemy army at your gates)
{const c=City.create('city',3),L=City.toLayout(c),b=S.create([{type:'archers',count:50},{type:'infantry',count:50}],[{type:'infantry',count:200}],undefined,L,{siege:true,attacker:'foe',auto:['foe']});b.setup=0;
 ok(b.defender==='you'&&b.squads.find(q=>q.type==='archers').onWall,'your archers man your wall when you are besieged');run(b,300);ok(b.breaches>=1,'the enemy army (commanded by the engine) battered its way in')}
// rules shared with the main game's city: gate hp grows with tier, gates have 25% armor, damage persists on the tile, walls shrug off ordinary troops
{const c=City.create('town',2),gi=c.tiles.findIndex(t=>t.building==='Gate'),hp=lv=>{c.tiles[gi].level=lv;const b=S.create([{type:'infantry',count:50}],[{type:'infantry',count:20}],undefined,City.toLayout(c),{siege:true});return b.blocks.find(r=>r.ti===gi).max};
 ok(hp(3)===hp(1)*3,'a tier 3 gate has three times the hit points of tier 1 (240 x tier in the main game)');c.tiles[gi].level=1;
 c.tiles[gi].gateWear=.4;const b=S.create([{type:'infantry',count:50}],[{type:'infantry',count:20}],undefined,City.toLayout(c),{siege:true}),g=b.blocks.find(r=>r.ti===gi);ok(Math.abs(g.hp/g.max-.6)<1e-9,'earlier damage (gateWear) carries into the next battle');
 const dps=(idx)=>{const bb=mk('town',[{type:'infantry',count:100}],[{type:'infantry',count:5}],{auto:[]});S.setStruct(bb,'you-1',idx(bb));bb.squads[0].x=18;bb.squads[0].y=12;const r=bb.blocks[idx(bb)];const h0=r.hp;run(bb,3);return (h0-r.hp)/r.max};
 const gate=dps(bb=>gateIdx(bb)),wall=dps(bb=>bb.blocks.findIndex(r=>r.seg&&r.t==='wall'&&r.h>r.w&&r.x<24&&r.y>13));ok(gate>0&&wall>0,'both take damage');
 const bw=mk('town',[{type:'infantry',count:100}],[{type:'infantry',count:5}],{auto:[]}),wi=bw.blocks.findIndex(r=>r.seg&&r.t==='wall'&&r.h>r.w&&r.x<24);bw.squads[0].siegeMul=2;S.setStruct(bw,'you-1',wi);
 ok(S.GATE_ARMOR===.75&&S.ORDINARY_VS_WALL<.5,'gate 25% armor; walls resist ordinary troops')}
// deterministic
{const f=()=>{const b=mk('town',[{type:'infantry',count:200}],[{type:'infantry',count:50},{type:'archers',count:30}],{auto:['foe','you']});run(b,200);return JSON.stringify([b.squads.map(q=>[q.id,Math.round(q.count*1e3),Math.round(q.x*1e3)]),b.blocks.map(r=>r.hp&&Math.round(r.hp)),b.over])};ok(f()===f(),'deterministic')}
// non-siege battles still work as before: the old gate gap is open
{const L=City.toLayout(City.create('castle',7)),b=S.create([{type:'infantry',count:10}],[{type:'infantry',count:10}],undefined,L);ok(!b.siege&&b.blocks.every(r=>!r.max),'plain battles have no siege state')}
console.log('siege tests passed ('+n+')');
