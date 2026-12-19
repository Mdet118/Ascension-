const assert=require('node:assert/strict'),lore=require('../game/lore'),G=require('../game/goals');
const ids=new Set(Object.values(lore).flat().map(x=>x.id).filter(Boolean));
let count=0,other=0;
for(const lord of lore.lords.concat(lore.freeLeaders)){
  const goals=G.goalsFor(lord.id);
  assert(goals.length>=1&&goals.length<=3);
  assert.deepEqual(goals.map(g=>g.text),lord.wants);
  for(const g of goals){
    assert(g.type&&g.priority>=1&&g.priority<=3);
    assert(g.target===null||ids.has(g.target),g.target);
    if(g.type==='kill-lord') assert(g.target,lord.id);
    count++;
    if(g.type==='other') other++;
  }
}
console.log(count,other);
assert(other/count<=0.10);
const [take,kill]=G.goalsFor('ulric-varn');
assert.equal(G.served(take,{kind:'attack',place:'varnholt'}),1);
assert.equal(G.served(take,{kind:'attack',place:'kingsward'}),0);
assert.equal(G.served(kill,{kind:'execute',lord:'corbin-blackfeather'}),1);
assert.equal(G.served(G.goalsFor('aveline-merrow')[0],{kind:'vote',proposal:{kind:'elect-ruler',candidate:'tomas-merrow'}}),1);
