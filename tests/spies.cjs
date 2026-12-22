const assert=require('node:assert/strict');
const X=require('../game/spies');
const D=require('../game/dialogue'),topic=Object.keys(D.gossip)[0];
for(const kind in X.risk){
 for(const skill of [-100,0,100]) assert.ok(X.odds(kind,skill,2)>=0.05&&X.odds(kind,skill,2)<=0.95);
 for(const type of ['place','lord']){
  const m={kind,skill:3,topic,target:{type,id:1,gold:7,garrison:50,security:3}};
  const caught=X.send(m,()=>0);
  assert.equal(caught.opinionDelta,-25);
  assert.ok(!caught.effect);
  const {effect}=X.send(m,()=>0.99);
  if(kind==='rumour') assert.ok(D.gossip[topic].includes(effect.line));
  if(kind==='steal') assert.equal(effect.transferGold,7);
  if(kind==='reveal') assert.equal(effect.garrison,50);
  if(kind==='sabotage') assert.ok(effect.supplyDelayDays>0);
 }
}

