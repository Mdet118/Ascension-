'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('classic.html','utf8'),source=fs.readFileSync('battle-test.js','utf8');
const stats=html.match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0];
const result=new Function('assert',stats+'\n'+source+`
const b=createBattleTest(unitStats);let checks=0;const ok=v=>{assert(v);checks++};
const id=b.units.find(u=>u.side===0&&u.type==='Guard'&&!u.commander).squad,enemy=b.units.find(u=>u.side===1&&u.squad).squad;
const group=b.units.filter(u=>u.squad===id),before=group.map(u=>[u.x,u.y]);
ok(!battleTestCommand(b,enemy,'hold'));ok(!battleTestCommand(b,id,'move',NaN,40));ok(battleTestCommand(b,id,'hold'));
stepBattleTest(b);ok(group.every((u,i)=>u.x===before[i][0]&&u.y===before[i][1]));
ok(battleTestCommand(b,id,'move',0,900));ok(b.manual[id].x===24&&b.manual[id].y===476);
ok(battleTestCommand(b,id,'move',380,350));
const d=group.reduce((n,u)=>n+battleTestDist(u,battleTestManualGoal(u,b.manual[id])),0);
for(let i=0;i<10;i++)stepBattleTest(b);
ok(group.reduce((n,u)=>n+battleTestDist(u,battleTestManualGoal(u,b.manual[id])),0)<d);
ok(battleTestCommand(b,id,'auto'));ok(!b.manual[id]);ok(!battleTestCommand({...b,done:true},id,'hold'));
return checks;
`)(assert);
console.log(result+' squad command checks passed');
