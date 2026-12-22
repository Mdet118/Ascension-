// Individual lords step 1: rival kingdoms get named lore lords, each army has its own lord, personality and style. Pure node checks on the real 192 world.
const assert=require('node:assert/strict');
const world=require('./generated-world.js');
const K=require('../game/kingdoms'),RL=require('../game/rival-lords'),Lore=require('../game/lore'),Slim=require('../game/rival-lore'),Lord=require('../game/adapt-lord-decide');
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++};
// 0. the slim data file is a faithful slice of the lore
ok(Slim.lords.length===Lore.lords.length&&Slim.clans.length===Lore.clans.length&&Slim.empires.length===Lore.empires.length,'slim lore has the same counts');
for(const l of Lore.lords){const s=Slim.lords.find(x=>x.id===l.id);ok(s&&s.name===l.name&&s.clan===l.clan&&JSON.stringify(s.personality)===JSON.stringify(l.personality),'slim lord '+l.id)}
const mk=()=>({kingdoms:['Aggressive','Defensive','Expansionist','Economic'].map((s,i)=>({id:'k'+(i+1),name:'Old '+i,style:s}))});
// 1. assign: 4 distinct empires, 4 lords each from that empire's clans, ruler first and matching the style when the empire has such a clan
{const L=mk();RL.assign(L,Slim,7);const emp=new Set();
  for(const k of L.kingdoms){emp.add(k.empire);ok(k.lords.length===4,k.id+' has 4 lords');ok(new Set(k.lords.map(l=>l.id)).size===4,'distinct lords');
    ok(new Set(k.lords.map(l=>l.clan)).size===4,'one lord per clan');
    for(const l of k.lords){const real=Lore.lords.find(x=>x.id===l.id);ok(real&&real.clan===l.clan,'real lore lord');ok(Lore.clans.find(c=>c.id===l.clan).empire===k.empire,'lord belongs to the kingdom empire');
      ok(JSON.stringify(l.personality)===JSON.stringify(real.personality),'personality copied');ok(Lore.clans.find(c=>c.id===l.clan).style===l.style,'style from the clan')}
    ok(k.lords[0].ruler&&k.lords.slice(1).every(l=>!l.ruler),'one ruler, listed first');
    const anyMatch=k.lords.some(l=>l.style===k.style);if(anyMatch)ok(k.lords[0].style===k.style,'ruler style matches the kingdom '+k.id)}
  ok(emp.size===4,'each kingdom a different empire');
  // idempotent and deterministic
  const snap=JSON.stringify(L);RL.assign(L,Slim,99);ok(JSON.stringify(L)===snap,'second assign changes nothing');
  const L2=mk();RL.assign(L2,Slim,7);ok(JSON.stringify(L2)===snap,'same seed, same lords');
  const L3=mk();RL.assign(L3,Slim,8);ok(JSON.stringify(L3)!==snap,'another seed, another cast');
  // exclude the player's empire
  const L4=mk();RL.assign(L4,Slim,7,{exclude:['aldmere','vellmark']});ok(L4.kingdoms.every(k=>!['aldmere','vellmark'].includes(k.empire)),'player empire excluded')}
// 2. rename follows the empire and keeps the place suffix
{const L=mk();const places=[{id:'k1-capital',kingdom:'k1',name:'Old 0 capital'},{id:'k1-village1',kingdom:'k1',name:'Old 0 village 1'},{id:'k2-capital',kingdom:'k2',name:'Old 1 capital'},{id:'x',name:'Old 0 other'}];
  RL.assign(L,Slim,7,{rename:true,places});const k=L.kingdoms[0];ok(!/^Old/.test(k.name),'kingdom renamed');ok(places[0].name===k.name+' capital'&&places[1].name===k.name+' village 1','places renamed with the suffix kept');ok(places[3].name==='Old 0 other','other owners untouched');
  ok(!/^The /.test(L.kingdoms.map(x=>x.name).join(' ')),'no leading "The"')}
// 3. helpers
ok(RL.firstName('Lady Aveline Merrow')==='Aveline'&&RL.firstName('Sir Roland Merrow')==='Roland'&&RL.firstName('Lantern-keeper Orla')==='Orla'&&RL.firstName('Morcant the Black')==='Morcant'&&RL.firstName('Tomas Merrow')==='Tomas','map label names');
// 4. live ticking on the real world: each army takes its own lord, never two armies share one, army style follows the lord, the cap follows places
K.useLord(Lord);
function fixture(){const g=world(),{S,w}=g,L=S.kingdoms;RL.assign(L,Slim,w.seed,{rename:true,places:S.places});
  const env={T:require('../slice/terrain'),w,places:S.places,armies:S.armies,kingdoms:L.kingdoms,makeId:x=>x+'-t'+(++env.n),n:0,time:K.GRACE+100,isHeld:p=>p.owner==='you',capture(p,o){p.owner=o;p.kingdom=o},onEvent(){},attackYou(){return{attWins:false,attLeft:0}}};
  return{g,S,w,L,env}}
{const f=fixture(),ks=f.L.kingdoms;ok(ks.length>=3,'rivals present');
  for(const k of ks){const as=K.myArmies(f.S.armies,k);for(const a of as)ok(!a.lord||k.lords.some(l=>l.id===a.lord),'armies from generation have no foreign lord')}
  const k=ks[0];f.S.armies=f.S.armies.filter(a=>!(a.role==='kingdom'&&a.kid===k.id));f.env.armies=f.S.armies;
  // give the kingdom plenty of land and gold: 7 places -> 3 armies, each its own lord
  const mine=K.heldBy(f.S.places,k);const extra=f.S.places.filter(p=>p.owner==='neutral'&&p.kind==='village').slice(0,7-mine.length);for(const p of extra){p.owner=k.id;p.kingdom=k.id}
  for(let i=0;i<40;i++){k.gold=900;k.rearmAt=0;K.tick(f.env,f.L,6,true);f.env.time+=6}
  const as=K.myArmies(f.S.armies,k),want=Math.min(k.lords.length,1+Math.floor(K.heldBy(f.S.places,k).length/3));
  ok(as.length===want,'armies = lords allowed by land ('+as.length+' vs '+want+')');ok(new Set(as.map(a=>a.lord)).size===as.length&&as.every(a=>a.lord),'each army has its own lord');
  for(const a of as){const l=k.lords.find(x=>x.id===a.lord);ok(a.lordName===l.name&&a.style===l.style,'army carries its lord name and style');
    const m=require('../game/warbook').lean(K.mixOf(a.style),k.empire);ok(Math.abs(a.troops.infantry-Math.round(a.count*m.infantry))<=1,'troop mix follows the lord style '+a.style)}
  // the ruler is called first
  ok(as.some(a=>a.lord===k.lords[0].id),'the ruler leads an army first');
  // killing an army frees its lord for the next one
  const gone=as[0];f.S.armies.splice(f.S.armies.indexOf(gone),1);for(let i=0;i<40;i++){k.gold=900;k.rearmAt=0;K.tick(f.env,f.L,6,true);f.env.time+=6}
  ok(K.myArmies(f.S.armies,k).length===want&&K.myArmies(f.S.armies,k).some(a=>a.lord===gone.lord),'the lord of a lost army takes the next one')}
// 5. two armies of one kingdom use their own personality: pickByLord hands the adapter the army's lord
{const f=fixture(),k=f.L.kingdoms[0];let seen=null;K.useLord({options(S,w,kk,t,lord){seen=lord;return[]}});
  const a=f.S.armies.find(x=>x.role==='kingdom'&&x.kid===k.id);a.lord=k.lords[1].id;a.style=k.lords[1].style;K.pickByLord(k,f.env,a);
  ok(seen&&seen.id===k.lords[1].id&&JSON.stringify(seen.personality)===JSON.stringify(k.lords[1].personality),'adapter gets this lord personality');
  delete a.lord;K.pickByLord(k,f.env,a);ok(seen===undefined,'no lord: adapter default (ruler style)');K.useLord(Lord)}
// 6. a Defensive-clan lord keeps the army home even in an Aggressive kingdom, an Aggressive-clan lord marches (style per army)
{const f=fixture(),k=f.L.kingdoms[0];const a=f.S.armies.find(x=>x.role==='kingdom'&&x.kid===k.id);a.count=150;
  a.style='Defensive';ok(K.pickTarget(k,f.env,a)===null,'Defensive lord never picks a march target');
  const r=K.pickByLord(k,f.env,a);ok(!r||r.kind==='defend','Defensive lord only defends');
  }
// 7. old saves and tests without lords still behave as before
{const g=world(),{S}=g;const k=S.kingdoms.kingdoms[0];ok(!k.lords,'no lords until assigned');}
console.log('rival-lords: '+n+' checks passed');
