const assert=require('node:assert/strict'),{chains}=require('../game/quests'),l=require('../game/lore');
const ids=new Set(l.lords.concat(l.freeLeaders).map(x=>x.id));
assert.equal(chains.length,7);
for(const c of chains){
  c.lords.forEach(id=>assert(ids.has(id),id));
  assert(c.steps.length>=4&&c.steps.length<=8&&c.endings.length>=2&&c.endings.length<=3);
  const nodes=new Map([...c.steps,...c.endings].map(x=>[x.id,x])),seen=new Set();
  assert.equal(nodes.size,c.steps.length+c.endings.length);
  function walk(id,path){
    assert(!path.includes(id));
    const n=nodes.get(id);
    seen.add(id);
    if(n.rewards){assert(path.length>=4&&n.text);return;}
    assert(n.clue&&n.trigger.when&&n.choices.length);
    if(n.trigger.place) assert(l.places.some(p=>p.id===n.trigger.place));
    if(n.trigger.lord) assert(c.lords.includes(n.trigger.lord));
    for(const choice of n.choices) walk(choice.next,[...path,id]);
  }
  walk(c.start,[]);
  assert.equal(seen.size,nodes.size);
}
