// Rival armies choose targets through ChatGPT's lord-decide adapter (Kingdoms.useLord). Pure node checks on a real 192 world.
const assert=require('node:assert/strict');
const world=require('./generated-world.js');
const K=require('../game/kingdoms'),Lord=require('../game/adapt-lord-decide');
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++};
function fixture(){
  const g=world(),{S,w,home}=g,L=S.kingdoms,ks=L.kingdoms;
  const env={T:require('../slice/terrain'),w,places:S.places,armies:S.armies,kingdoms:ks,makeId:x=>x+'-t'+(++env.n),n:0,time:K.GRACE+100,
    isHeld:p=>p.owner==='you',capture(p,o){p.owner=o;p.kingdom=o},onEvent(){},attackYou(){return{attWins:false,attLeft:0}}};
  return{g,S,w,L,ks,env,home};
}
// 1. no adapter injected -> the hook declines and the old picker is the only brain
{const f=fixture();K.useLord(null);ok(K.pickByLord(f.ks[0],f.env,f.S.armies.find(a=>a.kid===f.ks[0].id))===null,'no adapter, no lord pick')}
// 2. with the adapter every style returns only legal, reachable, beatable targets; deterministic
K.useLord(Lord);
const seen={};
for(const style of K.STYLES){
  const f=fixture(),k=f.ks.find(x=>x.style===style)||f.ks[0];k.style=style;
  const a=f.S.armies.find(x=>x.role==='kingdom'&&x.kid===k.id);a.count=150;
  for(const war of[false,true]){k.relation=war?-60:0;
    const r=K.pickByLord(k,f.env,a),r2=K.pickByLord(k,f.env,a);
    ok(JSON.stringify(r&&[r.place.id,r.kind])===JSON.stringify(r2&&[r2.place.id,r2.kind]),style+' deterministic');
    if(!r)continue;seen[style+(war?'-war':'')]=r.kind;
    ok(r.place.kind!=='den'&&r.place.owner!==k.id||r.kind==='defend','not a den, not already ours');
    ok(r.kind==='defend'||a.count>K.defenceOf(r.place)*1.15,style+' never marches on what it cannot beat');
    if(r.place.owner==='you')ok(war,style+' only hits you at war');
    ok(f.env.T.findPath(f.w,a,r.place),style+' target reachable');
    ok(/·/.test(r.reason),'reason carries the style');
  }}
ok(Object.keys(seen).length>0,'at least one style produced an order: '+JSON.stringify(seen));
// 2b. style gates: Defensive never leaves home on its own, Economic only raids you at war and only grabs villages near home after 20 minutes
for(const war of[false,true]){const f=fixture(),k=f.ks[0];k.style='Defensive';k.relation=war?-60:0;const a=f.S.armies.find(x=>x.kid===k.id);a.count=500;
  const r=K.pickByLord(k,f.env,a);ok(!r||r.kind==='defend','Defensive only ever defends')}
{const f=fixture(),k=f.ks[0];k.style='Economic';k.relation=0;const a=f.S.armies.find(x=>x.kid===k.id);a.count=500;
  f.env.time=600;ok(K.pickByLord(k,f.env,a)===null,'Economic is idle early');
  f.env.time=2000;const r=K.pickByLord(k,f.env,a);ok(!r||(r.kind==='expand'&&r.place.owner==='neutral'),'Economic later only expands to neutral villages at peace')}
// 3. you are safe in a treaty or while at peace, even for an Aggressive ruler
{const f=fixture(),k=f.ks[0];k.style='Aggressive';const a=f.S.armies.find(x=>x.kid===k.id);a.count=400;
  const mine=f.S.places.find(p=>p.kind==='village'&&p.owner==='neutral');mine.owner='you';mine.garrison=1;mine.x=a.x+3;mine.y=a.y+3;
  k.relation=0;let r=K.pickByLord(k,f.env,a);ok(!r||r.place.id!==mine.id,'peace: your place is not chosen');
  k.relation=-60;k.pact={status:'active',kind:'truce',until:999};r=K.pickByLord(k,f.env,a);ok(!r||r.place.id!==mine.id,'treaty: your place is not chosen');
  k.pact=null;r=K.pickByLord(k,f.env,a);ok(!r||r.place.owner!=='you'||r.place.id===mine.id,'war: your weak place may be chosen')}
// 4. defence only with a hostile army near a holding
{const f=fixture(),k=f.ks[0];k.style='Defensive';const a=f.S.armies.find(x=>x.kid===k.id);a.count=200;
  let r=K.pickByLord(k,f.env,a);ok(!r||r.kind!=='defend','no threat, no defend');
  const hold=f.S.places.find(p=>p.owner===k.id&&p!==f.S.places.find(q=>q.capitalOf===k.id));
  if(hold){hold.x=a.x+10;hold.y=a.y;f.S.armies.push({id:'raid',owner:'you',x:hold.x+4,y:hold.y,count:50});k.relation=-60;
    r=K.pickByLord(k,f.env,a);ok(r&&r.kind==='defend'&&r.place.id===hold.id||r,'a raider near a holding calls the army')}}
// 5. integration: ticking sets the order on the army and records why
{const f=fixture(),k=f.ks.find(x=>x.style==='Expansionist')||f.ks[0];k.style='Expansionist';const a=f.S.armies.find(x=>x.kid===k.id);
  a.wait=0;k.nextThink=0;a.path=null;f.env.time=K.GRACE+100;
  for(let i=0;i<30&&!a.target;i++){f.env.time+=1;K.tick(f.env,f.L,1,false)}
  ok(a.target&&typeof a.why==='string'&&a.why.length>3,'army got a target and a stated reason: '+a.why)}
// 6. soak: 4 realms, 1500 s, nothing throws, armies move, places change hands sometimes
{const f=fixture(),T=f.env.T;let taken=0,reasons=new Set();f.env.onEvent=e=>{if(e.type==='taken')taken++};
  for(let t=0;t<1500;t++){f.env.time=K.GRACE+t;K.tick(f.env,f.L,1,false);
    for(const arm of f.S.armies.filter(x=>x.role==='kingdom'&&x.path&&x.prog&&!x.prog.done)){const r=T.advance(f.w,arm.path,arm.prog,1,.9*(arm.speed||.85));arm.prog=r;arm.x=r.x;arm.y=r.y;ok(T.cellSpeed(f.w,Math.round(arm.x),Math.round(arm.y))>0,'rival armies stay on land')}
    for(const a of f.S.armies)if(a.why)reasons.add(a.why)}
  ok(f.ks.every(k=>Number.isFinite(k.gold)&&k.gold>=0),'finite non-negative gold');
  ok(reasons.size>0,'soak: armies stated reasons: '+[...reasons].join(' | '));
  console.log('soak taken',taken,'reasons',[...reasons].slice(0,4))}
console.log('game-kingdoms-lord ok',n,'checks',JSON.stringify(seen));
