const assert=require('node:assert/strict');
const X=require('../game/adapt-military');
const world=require('./generated-world.js');
const {K,S,army}=world(),Q=require('../slice/squads'),C=require('../slice/city');
const team=a=>Object.entries(a.troops).filter(([,count])=>count).map(([type,count])=>({type,count}));
const foe=S.armies[1];
const b=Q.create(team(army),team(foe),undefined,C.toLayout(K.cities[0]),{siege:true});
for(const [type,key,counter] of [['gate','ram','oil'],['wall','trebuchet','sally']]){
 const i=b.blocks.findIndex(r=>r.t===type&&r.hp>0),hp=b.blocks[i].hp;
 const hit=X.strike(b,i,key,100);
 assert.ok(hit.damage>X.strike(b,i,key,100,counter).damage);
 assert.equal(hit.remaining,hp-hit.damage);assert.equal(b.blocks[i].hp,hp);
}
const fight=Object.assign(Q.create(team(army),team(foe)),{me:army,foe});
for(let i=0;i<6000&&!fight.over;i++) Q.step(fight,.05);
assert.ok(fight.over);
for(const side of ['you','foe']){
 const r=X.veterans(fight,side);
 assert.equal(r.survivors+r.casualties,side==='you'?army.count:foe.count);
 assert.ok(r.survivors?r.patch.veteranXP>0:r.patch.veteranXP===0);
}
const cm=K.commanders[0];
assert.ok(X.equip(K,cm.id,'sword-0').patch.gear.weapon);
assert.ok(!cm.gear);
const p=S.places.find(p=>p.owner===foe.kid);
assert.equal(X.spy(S,p.id,'reveal',3,()=>.99).effect.garrison,p.garrison);
assert.ok(X.spy(S,p.id,'steal',3,()=>0).captured);
