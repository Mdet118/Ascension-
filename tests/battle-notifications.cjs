'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const stats=fs.readFileSync('classic.html','utf8').match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0],source=fs.readFileSync('battle-test.js','utf8');
const result=new Function('assert',stats+'\n'+source+`
let checks=0;const ok=v=>{assert(v);checks++};
const b=createBattleTest(unitStats),u=b.units[0],v=b.units[1],enemy=b.units[100];b.tick=1;ok(battleTestAlerts(b).length===0);
u.surrounded=v.surrounded=true;let a=battleTestAlerts(b);ok(a.length===1&&a[0].type==='SURROUNDED!'&&a[0].count===2);ok(battleTestAlerts(b).length===0);
u.surrounded=v.surrounded=false;b.tick=2;battleTestAlerts(b);u.surrounded=true;b.tick=3;ok(battleTestAlerts(b).length===0);
u.surrounded=false;b.tick=30;battleTestAlerts(b);u.surrounded=true;b.tick=31;ok(battleTestAlerts(b).length===1);
enemy.attack=u.id;enemy.flanking=true;b.tick=32;a=battleTestAlerts(b);ok(a.length===1&&a[0].type==='FLANKED!'&&a[0].side===0);ok(battleTestAlerts(b).length===0);
u.routing=true;b.tick=33;a=battleTestAlerts(b);ok(a.some(x=>x.type==='ROUTING!'));
const leader=b.units.find(x=>x.commander&&x.side===1);leader.hp=0;b.tick=34;a=battleTestAlerts(b);ok(a.some(x=>x.type==='COMMANDER FALLEN!'&&x.side===1));ok(battleTestAlerts(b).length===0);
const fresh=createBattleTest(unitStats);let count=0;for(let i=0;i<1800&&!fresh.done;i++){stepBattleTest(fresh);const alerts=battleTestAlerts(fresh);assert(alerts.length<=4);count+=alerts.length}ok(fresh.done);ok(count>0);return {checks,count,rounds:fresh.tick};
`)(assert);console.log(result.checks+' tactical notification checks passed',result);
