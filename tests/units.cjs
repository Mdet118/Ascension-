const assert=require('node:assert/strict'),{units,counter}=require('../game/units');
const types=Object.keys(require('../slice/squads').TYPES);
assert.equal(new Set(units.map(u=>u.id)).size,units.length);
for(const e of require('../game/lore').empires){
  const group=units.filter(u=>u.empire===e.id);
  assert(group.length>=3&&group.length<=5);
  assert.deepEqual(new Set(group.map(u=>u.base)),new Set(types));
}
for(const u of units){
  assert(Object.keys(u.stats).length===9&&Object.values(u.stats).every(n=>n>0));
  assert(u.stats.cost>=0.75&&u.stats.cost<=1.5&&u.card.length<=60);
  assert(units.some(v=>v.base!==u.base&&counter(u,v)<=1));
  for(const v of units) assert(!(counter(u,v)>1&&counter(v,u)>1));
}
const vs=(a,b)=>counter(units.find(x=>x.role===a),units.find(x=>x.role===b));
assert(vs('spear','knight')>1&&vs('light','bow')>1&&vs('bow','wall')>1&&vs('bow','heavy')<1);
