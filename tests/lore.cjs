const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../game/lore'),'utf8');
assert.equal(source,require('../tools/lore.cjs'),'Regenerate with node tools/lore.cjs');
const d=require('../game/lore');
const window={};
require('node:vm').runInNewContext(source,{window});
assert.equal(JSON.stringify(window.Lore),JSON.stringify(d));
const {empires,places,clans,lords,freeClans,freeLeaders,bandits,attributeFamilies}=d;
const people=lords.concat(freeLeaders), groups=clans.concat(freeClans,bandits);
const has=(rows,id)=>rows.some(r=>r.id===id);
assert.deepEqual([empires,places,clans,lords,freeClans,freeLeaders,bandits,attributeFamilies,d.timeline].map(a=>a.length),
  [8,154,48,192,8,17,3,17,14]);
const ids=new Set();
for(const {id} of [...empires,...places,...groups,...people]){
  assert.match(id,/^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert(!ids.has(id),id);
  ids.add(id);
}
for(const e of empires){
  assert.equal(clans.filter(c=>c.empire===e.id).length,6);
  assert.equal(places.filter(p=>p.empire===e.id&&p.capital).length,1);
  assert(e.history&&e.howItBroke&&e.reunitedWhen);
}
for(const c of clans.concat(freeClans)){
  const members=people.filter(l=>l.clan===c.id);
  assert.equal(members.length,c.seat?4:2,c.name);
  assert.equal(members.filter(l=>l.isHead).length,1);
  if(c.seat) assert(places.some(p=>p.id===c.seat&&p.empire===c.empire));
  else for(const id of c.holds) assert(places.some(p=>p.id===id&&p.holder===c.id));
}
for(const p of places){
  assert(has(empires,p.empire));
  if(p.holder) assert(has(groups,p.holder));
  else if(p.holders) assert.equal(p.holders.filter(id=>has(clans,id)).length,3);
  else assert(['village','ruin'].includes(p.kind)&&!p.tenure);
}
for(const l of people){
  assert(has(groups,l.clan)&&l.age>0&&l.wants[0]&&l.bonds.length&&l.says.length>=2,l.name);
  assert.equal(Object.keys(l.personality).join(''),'HBGLMAC');
  for(const n of Object.values(l.personality)) assert(Number.isInteger(n)&&n>=1&&n<=5);
  for(const b of l.bonds) assert(b.lord!==l.id&&has(people,b.lord)&&['family','friend','rival','enemy'].includes(b.kind)&&b.text);
}
assert(has(lords,'aveline-merrow'));
assert.equal(places.find(p=>p.id==='kald-tower').holder,'the-great-pack');
for(const p of people) for(const b of p.bonds){
  const target=people.find(q=>q.id===b.lord);
  if(!b.source) assert(target.mentionedBy.includes(p.id));
  if(b.kind==='family') assert(target.bonds.some(r=>r.lord===p.id&&r.kind==='family'));
}
assert.match(lords.find(p=>p.name==='Lord Cassius Ashbourne').ties,/Father of Livia Ashbourne; brother of Marek and Petra/);
assert.match(lords.find(p=>p.name==='Gorm the Elder').ties,/nine more sons/);
