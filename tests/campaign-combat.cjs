const assert=require('node:assert/strict'),C=require('../game/siege/campaign'),S=require('../game/siege/siege'),L=require('../game/siege/settlement'),Q=require('../slice/squads'),City=require('../slice/city');
const roster=n=>[{type:'infantry',count:n},{type:'archers',count:15},{type:'cavalry',count:10}];
for(const kind of ['village','town','hub','city','castle','fort','camp','den',null]){
 const siege=!!kind&&!['camp','den'].includes(kind);
 const pl=kind?{id:'a',kind,x:40,y:30}:null,city=City.create(kind,1);
 for(const defense of siege?[false,true]:[false]){
  const b=Q.create(roster(245),roster(15),undefined,siege?City.toLayout(city):[],{siege,attacker:defense?'foe':'you'});
  Object.assign(b,{me:{x:40,y:35},foe:{x:40,y:30,place:defense?null:pl},defend:defense?pl:null,biome:'forest'});
  const c=C.encounter({cityOf:()=>city},b),s=siege?S.trial(S.create()):S.field({biome:c.biome});
  if(siege)L.initialize(s,c.city);
  C.populate(s,c,S);if(siege)S.loadDefense(s,{});
  assert.equal(!!c.city,siege);assert.equal(s.score[+defense],270);assert.equal(s.score[1-defense],40);assert(!s.pending.length);
  if(kind==='village'){assert.deepEqual(s.gates,[55,0]);assert(!s.engines.some(e=>e.team&&!e.removed));assert(s.posts.every(p=>p.zone===1));}
  assert(!C.apply(b,{won:true,counts:[]}));
  for(let i=0;i<9300&&!s.winner;i++)S.tick(s,1/30);
  assert(s.winner);const r=C.result(s,c);
  assert(C.apply(b,r));assert(!C.apply(b,r));
  assert.equal(Q.total(b,'you'),s.score[+defense]);assert.equal(Q.total(b,'foe'),s.score[1-defense]);
  console.log(kind,defense,r.won,s.time,s.score);
 }
}
