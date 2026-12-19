'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('battle-test.js','utf8');
const stats=fs.readFileSync('classic.html','utf8').match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0];
const result=new Function('assert',stats+'\n'+source+`
let checks=0;const ok=v=>{assert(v);checks++};
const b=createBattleTest(unitStats),u=b.units.find(u=>u.type==='Guard'),v=b.units.find(u=>u.side===1&&u.type==='Guard');
let blocked=0,hits=0;const rhythms=new Set();
for(let t=1;t<=20;t++){const dmg=new Map();v.impact='';battleTestStrike(u,v,null,t,dmg);if(u.attackBlocked){blocked++;ok(v.impact==='block');ok(!dmg.has(v.id))}else{hits++;ok(dmg.get(v.id)===u.damage*(1-v.armor/100))}rhythms.add(u.cooldown)}
ok(blocked>0&&hits>0);ok(rhythms.size>1);
const mage=b.units.find(u=>u.type==='Mage');for(let t=1;t<=5;t++){const dmg=new Map();battleTestStrike(mage,v,null,t,dmg);ok(!mage.attackBlocked&&dmg.get(v.id)>0)}
const damage=new Map();let blockTick=1;while(((Math.imul(u.id+v.id+1,17)+blockTick*13)>>>0)%5!==0)blockTick++;
battleTestStrike(mage,v,null,blockTick,damage);const existing=damage.get(v.id);battleTestStrike(u,v,null,blockTick,damage);ok(damage.get(v.id)===existing);
const ar=b.units.find(u=>u.type==='Archer');ar.cooldown=2;ok(battleTestPose(ar,b).action==='draw');ar.attack=v.id;ok(battleTestPose(ar,b).action==='attack');
const fresh=createBattleTest(unitStats);let blocks=0,types=new Set();
for(let i=0;i<1800&&!fresh.done;i++){stepBattleTest(fresh);for(const a of fresh.units){if(a.attack>=0)types.add(a.type);if(a.attackBlocked)blocks++;assert(Number.isFinite(a.hp)&&a.hp>=0)}}
ok(fresh.done);ok(types.size===4);ok(blocks>0);
return {checks,blocks,rounds:fresh.tick,result:fresh.result,survivors:battleTestCounts(fresh)};
`)(assert);console.log(result.checks+' combat block and animation checks passed',result);
