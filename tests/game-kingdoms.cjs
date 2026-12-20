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
// ---- diplomacy
{const L=K.state();L.kingdoms=JSON.parse(JSON.stringify(a.kingdoms));K.initRelations(L);const [g,n0,e]=L.kingdoms;
  ok(g.alignment==='Good'&&n0.alignment==='Neutral'&&e.alignment==='Evil','alignments follow id % 3 like the live game');
  ok(K.relBetween(g,e)===-40&&K.relBetween(e,g)===-40&&K.relBetween(g,n0)===0,'good and evil start at war with each other, others neutral');
  ok(K.statusOf({relation:0})==='Neutral'&&K.statusOf({relation:60})==='Ally'&&K.statusOf({relation:-30})==='War','status thresholds (ally 60, war -30)');
  const k={relation:0,gold:100};ok(K.sendEnvoy(k)===10&&K.sendEnvoy(k)===20,'an envoy adds 10');ok(K.canTrade(k)&&K.trade(k)&&k.gold===60,'trade at 20 takes gold from their treasury');
  k.relation=150;K.sendEnvoy(k);ok(k.relation===100,'relations cap at 100');ok(K.declareWar(k)===-50&&K.statusOf(k)==='War'&&!K.canTrade(k),'declaring war: -50, no trade');
  ok(K.hostile({relation:-95},20)===-100,'floor at -100');
  ok(K.allyIncome({kingdoms:[{relation:70},{relation:10},{relation:80,fallen:true}]})===K.ALLY_GOLD_PER_MIN/60,'only living allies pay trade')}
// an ally never raids you, even an aggressive one after the grace period
{const T2=K.GRACE+1400,ctl=sim(T2,{mutate:pl=>{pl.find(p=>p.id==='p6').owner='you'}});ok(ctl.ev.some(e=>e.type==='incoming'),'control: a neutral aggressive ruler does come for you in this time');
  const s=sim(T2,{mutate:(pl,L)=>{pl.find(p=>p.id==='p6').owner='you';L.kingdoms[0].relation=100}});
  ok(!s.yourHits.length&&!s.ev.some(e=>e.type==='incoming'),'an allied aggressive ruler leaves you alone');ok(K.statusOf(s.L.kingdoms[0])==='Ally','still an ally after about 38 minutes ('+s.L.kingdoms[0].relation+'), friendship fades slowly without envoys')}
// at war, even the expansionist ruler marches on you
{const s=sim(4000,{mutate:(pl,L)=>{pl.find(p=>p.id==='p2').owner='you';pl.find(p=>p.id==='p2').garrison=5;for(const k of L.kingdoms)if(k.style==='Expansionist'){k.relation=-100;k.alignment='Evil'}}});
  const ex=s.L.kingdoms.find(k=>k.style==='Expansionist');ok(s.yourHits.some(h=>h.arm===ex.id),'a ruler at war with you raids you whatever its style')}
// relations drift back toward the ruler's nature
{const s=sim(700,{mutate:(pl,L)=>{L.kingdoms[1].relation=50}});ok(s.L.kingdoms[1].relation<50&&s.L.kingdoms[1].relation>=38,'feelings cool off about a point a minute ('+s.L.kingdoms[1].relation+')')}
// rivals at war take each other's places over time
{const s=sim(12000);const between=s.ev.filter(e=>e.type==='taken'&&/^k/.test(e.from||''));ok(between.length>=1,'rivals at war capture each other\'s places ('+between.length+')');
  ok(between.every(e=>K.relBetween(e.kingdom,s.L.kingdoms.find(k=>k.id===e.from))<=-30),'only between kingdoms at war')}
// save shape survives JSON
{const s=sim(900);const r=JSON.parse(JSON.stringify({L:s.L,armies:s.armies,places:s.places}));ok(r.L.kingdoms.length===3&&r.armies.every(x=>x.kid),'state round-trips through JSON')}
// bigger map = more land per realm (7z-13): the real 192 map gives each rival a capital + 4 villages, 128 stays 2
{ok(K.villagesFor(128)===2&&K.villagesFor(160)===3&&K.villagesFor(192)===4,'villages per realm scale with the map');
  for(const seed of [7,11,23]){const W=T.generate(seed,192),c=T.nearestWalkable(W,{x:96,y:96}),g=K.generate(W,T,c,[{x:c.x,y:c.y}],seed),again=K.generate(W,T,c,[{x:c.x,y:c.y}],seed);
    ok(JSON.stringify(g)===JSON.stringify(again),'192 map is deterministic ('+seed+')');ok(g.kingdoms.length===4,'4 rivals on 192 ('+seed+')');
    for(const k of g.kingdoms){const mine=g.places.filter(p=>p.owner===k.id);ok(mine.length===5,k.id+' holds capital + 4 villages on seed '+seed+' (got '+mine.length+')');
      for(const p of mine.slice(1)){ok(Math.hypot(p.x-k.capital.x,p.y-k.capital.y)<=26,p.id+' stays near its capital');ok(!!T.findPath(W,k.capital,{x:p.x,y:p.y}),p.id+' reachable')}}
    for(const p of g.places)for(const q of g.places)if(p!==q)ok(Math.hypot(p.x-q.x,p.y-q.y)>=11,'places keep apart')}}
// ---- Realms panel helpers
{const k={id:'k1',relation:0,gold:100,fallen:false,style:'Aggressive'};
  ok(K.envoysTo(k,K.ALLY_AT)===6&&K.envoysTo({relation:55},K.ALLY_AT)===1&&K.envoysTo({relation:90},K.ALLY_AT)===0,'envoysTo counts whole envoys');
  ok(/6 envoys \(240 gold\)/.test(K.outlook(k)),'outlook: 6 envoys to ally');
  ok(/1 envoy \(40 gold\)/.test(K.outlook({relation:55,gold:0})),'outlook singular');
  ok(/would end the war/.test(K.outlook({relation:-50}))&&/^3 envoys/.test(K.outlook({relation:-50})),'outlook at war: -50 needs 3 envoys to pass -30');
  ok(/pays you/.test(K.outlook({relation:70})),'outlook for an ally');ok(/fallen/.test(K.outlook({relation:0,fallen:true})),'outlook fallen');
  ok(/Needs relations 20.*2 envoys/.test(K.tradeBlock(k,500)),'trade blocked below 20 explains envoys');
  ok(K.tradeBlock({relation:-40,gold:99},99)==='Not while at war.','trade blocked at war');
  ok(/treasury/.test(K.tradeBlock({relation:30,gold:10},500)),'trade blocked by their treasury');
  ok(/60 food/.test(K.tradeBlock({relation:30,gold:100},10)),'trade blocked by your food');
  ok(K.tradeBlock({relation:30,gold:100},500)==='','trade open gives no reason');
  const L={kingdoms:[{id:'k1',relation:70},{id:'k2',relation:-60},{id:'k3',relation:0,fallen:true},{id:'k4',relation:0}]},sm=K.summary(L);
  ok(sm.allies===1&&sm.wars===1&&sm.fallen===1&&sm.income===K.ALLY_GOLD_PER_MIN,'summary counts allies, wars, fallen and income per minute');
  const places=[{id:'k1-capital',owner:'k1',garrison:20},{id:'k1-village1',owner:'k1',garrison:10.4},{id:'x',owner:'you',garrison:99}],armies=[{role:'kingdom',kid:'k1',count:70},{role:'kingdom',kid:'k1',count:30},{role:'kingdom',kid:'k2',count:9},{owner:'you',count:50}];
  const g=K.strength({id:'k1'},places,armies);ok(g.places===2&&g.armies===2&&g.soldiers===100&&g.garrison===30&&g.capital===true,'strength adds places, armies, soldiers, garrisons');
  ok(K.strength({id:'k9'},places,armies).places===0&&K.strength({id:'k9'},places,armies).capital===false,'strength of a kingdom with nothing');
  for(const st of K.STYLES)ok(!!K.STYLE_ICON[st],'icon for '+st)}
// ---- treaties with you
{const X=require('../game/adapt-treaties.js'),mk=r=>({id:'k1',relation:r,gold:100,fallen:false});
  ok(!K.pactActive(mk(0)),'no pact at first');
  ok(K.pactOffer(mk(0),'truce',999).reason==='A truce is only for war.','truce is for war only');
  ok(K.pactOffer(mk(-50),'truce',999).ok&&K.pactOffer(mk(-50),'truce',999).cost===60,'a truce can be bought at war (60)');
  ok(!K.pactOffer(mk(-90),'truce',999).ok&&/envoy/.test(K.pactOffer(mk(-90),'truce',999).reason),'they refuse a truce at -90 and name the envoys');
  ok(!K.pactOffer(mk(-50),'peace',999).ok&&/truce first/.test(K.pactOffer(mk(-50),'peace',999).reason),'no peace pact while at war');
  ok(!K.pactOffer(mk(-10),'peace',999).ok&&K.pactOffer(mk(0),'peace',999).ok,'peace needs relations 0');
  ok(!K.pactOffer(mk(10),'trade-pact',999).ok&&K.pactOffer(mk(20),'trade-pact',999).ok,'trade pact needs relations 20');
  ok(/Costs 120/.test(K.pactOffer(mk(5),'peace',50).reason),'price is explained');
  ok(!K.pactOffer({...mk(0),fallen:true},'peace',999).ok,'fallen realms sign nothing');
  const k=mk(-50);k.pact=X.propose(k,'truce',10);Object.assign(k,X.step(k,10,'accept','k1').patch);
  ok(K.pactActive(k)&&K.pactDaysLeft(k,12)===5&&k.pact.until===17,'truce lasts 7 days');
  ok(!K.pactOffer(k,'truce',999).ok,'one treaty at a time');ok(K.tradeBonus(k)===1,'no trade bonus from a truce');
  Object.assign(k,X.step(k,17).patch);ok(!K.pactActive(k)&&k.pact.status==='expired','truce expires on day 17');
  const t=mk(30);t.pact=X.propose(t,'trade-pact',0);Object.assign(t,X.step(t,0,'accept','k1').patch);ok(K.tradeBonus(t)===1.5,'trade pact pays +50%');
  const b=mk(30);b.pact=X.propose(b,'peace',0);Object.assign(b,X.step(b,0,'accept','k1').patch);Object.assign(b,X.step(b,1,'attack','you').patch);ok(!K.pactActive(b)&&b.relation<30,'attacking breaks it and costs relations ('+b.relation+')');
  // a raid is held back by a treaty
  const places=[{id:'k1-capital',kind:'town',x:10,y:10,owner:'k1',capitalOf:'k1',garrison:20,max:40},{id:'y',kind:'village',x:14,y:10,owner:'you',garrison:3,max:20}];
  const kk={id:'k1',style:'Aggressive',relation:-60,gold:0,alignment:'Neutral',num:1},army={x:10,y:10,count:140},env={places,time:5000,isHeld:p=>p.owner==='you',kingdoms:[kk]};
  ok(K.pickTarget(kk,env,army)&&K.pickTarget(kk,env,army).id==='y','at war an aggressive ruler targets your village');
  kk.pact={status:'active',kind:'truce',until:99};ok(K.pickTarget(kk,env,army)===null,'under a truce it does not');}
console.log('game-kingdoms: '+n+' checks passed');
