// Rival AI kingdoms (game/kingdoms.js): placement, styles, expansion, raids on you, falling, determinism, save shape.
const T=require('../slice/terrain.js'),K=require('../game/kingdoms.js'),Places=require('../slice/places.js');let n=0;
const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);n++};
const w=T.generate(7,128),castle={x:45,y:71};
const mk=(kind,x,y,owner,id)=>{const c=T.nearestWalkable(w,{x,y});return{id,kind,x:c.x,y:c.y,owner,name:id}};
const base=()=>[mk('castle',45,71,'you','p1'),mk('village',76,61,'neutral','p2'),mk('hub',25,41,'neutral','p4'),mk('town',97,38,'neutral','p5'),mk('village',74,90,'neutral','p6')];
const a=K.generate(w,T,castle,base()),b=K.generate(w,T,castle,base());
ok(JSON.stringify(a)===JSON.stringify(b),'same world, same kingdoms');
ok(a.kingdoms.length===K.KINGDOMS,'three kingdoms');
ok(JSON.stringify(K.generate(T.generate(11,128),T,castle,base()))!==JSON.stringify(a),'another world differs');
ok(new Set(a.kingdoms.map(k=>k.name)).size===3&&new Set(a.kingdoms.map(k=>k.style)).size===3,'distinct names and styles ('+a.kingdoms.map(k=>k.name+'/'+k.style).join(', ')+')');
ok(a.kingdoms[0].style==='Aggressive'&&a.kingdoms[1].style==='Defensive'&&a.kingdoms[2].style==='Expansionist','ruler style = id % 4 like the live game');
for(const k of a.kingdoms){const cap=a.places.find(p=>p.id===k.id+'-capital');ok(cap&&cap.kind==='town'&&cap.owner===k.id,k.id+' has a capital');
  ok(Math.hypot(cap.x-castle.x,cap.y-castle.y)>=K.KINGDOMS*0+42,k.id+' is far from your castle');ok(!!T.findPath(w,castle,cap),k.id+' is reachable');
  ok(a.places.filter(p=>p.owner===k.id).length===3,k.id+' holds capital + 2 villages')}
for(const p of a.places){ok(T.cellSpeed(w,p.x,p.y)>0,p.id+' on land');for(const q of [...base(),...a.places])if(q!==p&&q.id!==p.id)ok(Math.hypot(p.x-q.x,p.y-q.y)>=11,p.id+' keeps away from '+q.id)}
for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)ok(Math.hypot(a.kingdoms[i].capital.x-a.kingdoms[j].capital.x,a.kingdoms[i].capital.y-a.kingdoms[j].capital.y)>=34,'capitals apart');
// armies and combat maths
ok(K.troopsFor(100,'Aggressive').cavalry>=40&&K.troopsFor(100,'Defensive').cavalry===0&&K.troopsFor(100,'Economic').archers>K.troopsFor(100,'Economic').infantry,'unit mix follows the style');
for(const s of K.STYLES){const t=K.troopsFor(77,s);ok(t.infantry+t.archers+t.cavalry===77,s+' mix adds up')}
{const r=K.resolve(100,60);ok(r.attWins&&r.attLeft===80&&r.defLeft===0,'square law: 100 v 60 leaves 80');const r2=K.resolve(60,100);ok(!r2.attWins&&r2.defLeft===80,'and the reverse');ok(!K.resolve(0,5).attWins&&K.resolve(5,0).attWins,'edges');
  ok(K.defenceOf({garrison:40,kind:'village'})>40&&K.defenceOf({garrison:40,kind:'village'},20)>K.defenceOf({garrison:40,kind:'village'}),'walls and helpers raise defence')}
// simulation harness: real walking, neutral places to grab, you with a village the aggressive one can raid
function sim(seconds,opts={}){const places=base().concat(JSON.parse(JSON.stringify(a.places))),L=K.state();L.kingdoms=JSON.parse(JSON.stringify(a.kingdoms));const armies=[];let idn=0;const ev=[],yourHits=[];
  if(opts.mutate)opts.mutate(places,L);
  for(const p of places)Places.init(p);
  const env={T,w,places,armies,makeId:k=>k+'-'+(++idn),time:0,isHeld:p=>p.owner==='you',capture:(p,o)=>Places.capture(p,o),onEvent:e=>ev.push(e),
    attackYou:(arm,pl)=>{const r=K.resolve(arm.count,K.defenceOf(pl));yourHits.push({arm:arm.kid,pl:pl.id,r});if(r.attWins){pl.garrison=Math.max(1,pl.max*.15);pl.owner=pl.kind==='castle'?'you':arm.kid}else pl.garrison=Math.max(1,r.defLeft/(K.WALLED[pl.kind]||1));return r}};
  for(let t=0;t<seconds;t+=1){env.time=t;Places.tick(places,1);K.tick(env,L,1,false);
    for(const arm of armies)if(arm.path&&arm.prog&&!arm.prog.done){const r=T.advance(w,arm.path,arm.prog,1,.9*(arm.speed||.85));arm.prog=r;arm.x=r.x;arm.y=r.y;ok(T.cellSpeed(w,Math.round(arm.x),Math.round(arm.y))>0,'rival armies stay on land')}}
  return{places,L,armies,ev,yourHits}}
{const s=sim(300);ok(s.armies.length>=1&&s.armies.every(x=>x.role==='kingdom'&&x.owner==='foe'&&x.kid&&x.count>=1&&x.count<=K.ARMY_MAX),'armies appear with sane sizes ('+s.armies.length+')');
  ok(s.armies.every(x=>x.troops.infantry+x.troops.archers+x.troops.cavalry===x.count),'troops add up');
  ok(s.L.kingdoms.every(k=>k.gold>=0),'gold never negative')}
{const d1=JSON.stringify(sim(2000).places.map(p=>[p.id,p.owner])),d2=JSON.stringify(sim(2000).places.map(p=>[p.id,p.owner]));ok(d1===d2,'simulation is deterministic')}
{const s=sim(6000);const taken=s.ev.filter(e=>e.type==='taken');ok(taken.length>=1,'rivals grab neutral places ('+taken.length+' taken)');
  ok(taken.every(e=>e.from==='neutral'||e.from!=='you'),'no unprovoked grabs of your places in the neutral phase');
  ok(s.L.kingdoms.find(k=>k.style==='Expansionist').id&&s.places.filter(p=>p.owner===s.L.kingdoms.find(k=>k.style==='Expansionist').id).length>3,'the expansionist ruler grew past its starting three');
  ok(s.armies.length<=s.L.kingdoms.length*2,'army count stays bounded ('+s.armies.length+')');
  const def=s.L.kingdoms.find(k=>k.style==='Defensive');ok(!s.ev.some(e=>e.type==='taken'&&e.kingdom.id===def.id)&&s.places.filter(p=>p.owner===def.id).length===3,'the defensive ruler stays home')}
// aggressive ruler raids a held village after the grace period, not before; the castle is a last resort
{const mut=(pl)=>{pl.find(p=>p.id==='p6').owner='you'};
  const early=sim(K.GRACE-100,{mutate:mut});ok(!early.ev.some(e=>e.type==='incoming'),'no raid on you before the grace period');
  const s=sim(K.GRACE+2500,{mutate:mut});const inc=s.ev.filter(e=>e.type==='incoming');ok(inc.length>=1&&inc[0].place.id&&inc[0].eta>0,'an incoming warning with an ETA ('+inc.length+')');
  ok(s.yourHits.length>=1&&s.yourHits.every(h=>h.arm===s.L.kingdoms.find(k=>k.style==='Aggressive').id),'only the aggressive ruler raids you');}
// idle gold is spent on fortifying: garrison caps rise, at most five steps
{const s=sim(7200);const k=s.L.kingdoms[1];ok(k.fort===5,'spare gold fortifies five times ('+k.fort+')');const c=s.places.find(p=>p.id===k.id+'-capital');ok(c.max>Places.KINDS.town.garrison*1.5&&c.max<=Places.KINDS.town.garrison*1.61,'capital cap grew by 60% ('+c.max+')');}
// a kingdom without places falls and its armies vanish
{const s=sim(400,{mutate:(pl,L)=>{}});const k=s.L.kingdoms[1];for(const p of s.places)if(p.owner===k.id)p.owner='you';
  const env2={T,w,places:s.places,armies:s.armies,makeId:x=>x,time:500,isHeld:p=>p.owner==='you',capture(){},onEvent(){},attackYou(){}};K.tick(env2,s.L,1,false);
  ok(k.fallen&&!s.armies.some(x=>x.kid===k.id),'a kingdom that loses all its places falls and its armies disband')}
// a playable defence: attackYou returns null, the army waits (held) and takes no new orders until the game releases it
{const s=sim(K.GRACE+2500,{mutate:pl=>{pl.find(p=>p.id==='p6').owner='you'}});const ag=s.L.kingdoms.find(k=>k.style==='Aggressive');
  const places=s.places,armies=s.armies;let arm=armies.find(a=>a.kid===ag.id);if(!arm){arm=K.spawnArmy(Object.assign(ag,{gold:1e4}),{makeId:x=>'x1',armies},places.find(p=>p.id===ag.id+'-capital'))}
  const tgt=places.find(p=>p.owner==='you'&&p.kind!=='castle')||places.find(p=>p.id==='p1');arm.x=tgt.x;arm.y=tgt.y;arm.path=null;arm.prog=null;arm.wait=0;arm.target=tgt.id;arm.count=999;
  let calls=0;const env={T,w,places,armies,makeId:x=>x+'-z',time:K.GRACE+3000,isHeld:p=>p.owner==='you',capture(){},onEvent(){},attackYou(){calls++;return null}};
  K.tick(env,s.L,1,false);ok(calls===1&&arm.held===tgt.id,'a defence holds the army at the place');
  for(let i=0;i<50;i++){env.time++;K.tick(env,s.L,1,false)}ok(calls===1&&arm.held===tgt.id&&!arm.path,'a held army waits and is not asked again');
  arm.held=null;arm.target='home';arm.wait=0;env.time++;K.tick(env,s.L,1,false);ok(arm.path&&arm.path.length>1,'once released it walks home')}
// save shape survives JSON
{const s=sim(900);const r=JSON.parse(JSON.stringify({L:s.L,armies:s.armies,places:s.places}));ok(r.L.kingdoms.length===3&&r.armies.every(x=>x.kid),'state round-trips through JSON')}
console.log('game-kingdoms: '+n+' checks passed');
