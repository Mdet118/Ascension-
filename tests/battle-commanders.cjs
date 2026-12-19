'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('classic.html','utf8'),source=fs.readFileSync('battle-test.js','utf8');
const stats=html.match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0];
const result=new Function('assert',stats+'\n'+source+`
const b=createBattleTest(unitStats);let checks=0;
const ok=v=>{assert(v);checks++};
const commanders=b.units.filter(u=>u.commander);
ok(commanders.length===2);ok(commanders.every(u=>u.hp===150));ok(battleTestCommanderScale===1.25);ok(battleTestCounts(b).join()==='100,100');
stepBattleTest(b);ok(commanders.every(u=>u.shout==='Cavalry, flank!'));ok(b.units.filter(u=>u.type==='Cavalry').every(u=>u.order==='Cavalry, flank!'));ok(b.units.filter(u=>u.type==='Archer').every(u=>!u.order));
const lead=commanders[0],near={...lead,x:lead.x+20,commander:false};
ok(battleTestMorale(near,lead)===1.1);ok(battleTestMorale({...near,x:lead.x+150},lead)===1);ok(battleTestMorale(near,{...lead,hp:0})===1);
const wounded=b.units.find(u=>u.side===0&&!u.commander&&u.type==='Guard');wounded.hp=1;const x=wounded.x;b.tick=32;stepBattleTest(b);
ok(wounded.order==='Retreat!');ok(wounded.x<x);ok(lead.shout==='Retreat!');
const fresh=createBattleTest(unitStats),orders=new Set();
for(let i=0;i<1800&&!fresh.done;i++){stepBattleTest(fresh);for(const u of fresh.units){if(u.commander&&u.shout)orders.add(u.shout);assert(Number.isFinite(u.hp)&&u.hp>=0&&u.hp<=u.maxHP)}}
ok(fresh.done);ok(orders.size===5);
return {checks,rounds:fresh.tick,result:fresh.result,survivors:battleTestCounts(fresh)};
`)(assert);
console.log(result.checks+' commander checks passed',result);
