'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('battle-test.js','utf8');
const stats=fs.readFileSync('classic.html','utf8').match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0];
const result=new Function('assert',stats+'\n'+source+`
const b=createBattleTest(unitStats);let checks=0;const ok=v=>{assert(v);checks++};
const guard=b.units.find(u=>u.type==='Guard'&&!u.commander),archer=b.units.find(u=>u.type==='Archer'),cavalry=b.units.find(u=>u.type==='Cavalry');
ok(Math.abs(archer.pace/guard.pace-1.1)<1e-9);
ok(cavalry.pace/guard.pace===2);
for(const u of [guard,archer,cavalry]){const [,x,y]=battleTestMove(u,u.x+100,u.y,[u]);ok(Math.abs(Math.hypot(x-u.x,y-u.y)-u.pace)<1e-9)}
ok(b.units.every(u=>u.pace===battleTestPace[u.type]));
ok(b.units.filter(u=>u.type==='Mage').every(u=>u.pace===guard.pace));
return checks;
`)(assert);console.log(result+' movement speed checks passed');
