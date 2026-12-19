'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const stats=fs.readFileSync('classic.html','utf8').match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0],source=fs.readFileSync('battle-test.js','utf8');
const result=new Function('assert',stats+'\n'+source+`
let checks=0;const ok=v=>{assert(v);checks++};
const b=createBattleTest(unitStats),u=b.units[0],v=b.units[100],leader=b.units.find(a=>a.side===0&&a.commander),team=b.units.filter(a=>a.side===0);
v.x=400;v.y=200;v.defenseFacing=-1;u.y=200;u.x=375;ok(battleTestFlank(u,v)===1);u.x=425;ok(battleTestFlank(u,v)===1.25);const damage=new Map();battleTestStrike(u,v,null,1,damage);ok(!u.attackBlocked&&u.flanking);ok(Math.abs(damage.get(v.id)-u.damage*(1-v.armor/100)*1.25)<1e-8);
ok(battleTestSpirit(u,team,leader)>battleTestSpirit(u,team,null));ok(battleTestSpirit(u,team,leader)>battleTestSpirit(u,team.slice(0,10),leader));
ok(battleTestSpirit(u,[u],null,1,false)===100);
const fresh=createBattleTest(unitStats);for(let i=0;i<1800&&!fresh.done;i++)stepBattleTest(fresh);ok(fresh.done);return {checks,rounds:fresh.tick,result:fresh.result,survivors:battleTestCounts(fresh)};
`)(assert);console.log(result.checks+' morale and flanking checks passed',result);
