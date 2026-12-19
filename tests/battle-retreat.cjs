'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const stats=fs.readFileSync('classic.html','utf8').match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0],source=fs.readFileSync('battle-test.js','utf8');
const result=new Function('assert',stats+'\n'+source+`
let checks=0;const ok=v=>{if(!v)throw Error('check '+(checks+1));checks++};
const b=createBattleTest(unitStats),u=b.units[0],v=b.units[1],e=b.units[100];
u.x=v.x=400;u.y=v.y=250;u.routing=v.routing=true;
const m=battleTestFleeMove(u,[u],1),n=battleTestFleeMove(v,[v],1);
ok(Math.abs(Math.hypot(m[1]-u.x,m[2]-u.y)-u.pace*1.35)<1e-9);ok(m[1]<u.x&&n[1]<v.x);ok(u.escapeY!==v.escapeY);
u.routing=false;u.withdrawing=true;const r=battleTestFleeMove(u,[u],1);ok(Math.abs(Math.hypot(r[1]-u.x,r[2]-u.y)-u.pace*1.2)<1e-9);
e.x=420;e.y=250;ok(battleTestPursuit(e,[u])===u);ok(battleTestPursuit(e,[u,{...v,routing:false,x:422,y:250}])===null);
const local={units:[{...u,id:0,squad:null,x:20,y:250,escapeY:250,hp:100,withdrawing:true},{...e,id:1,squad:null,x:90,y:250,cooldown:0}],tick:0,done:false,lastDamage:0,manual:{}};
stepBattleTest(local);ok(local.units[1].pursuing);ok(!local.done);for(let i=0;i<50&&!local.done;i++)stepBattleTest(local);ok(local.units[0].escaped);ok(local.units[0].hp>0);ok(local.done);ok(battleTestCounts(local)[0]===1);
const fresh=createBattleTest(unitStats);ok(battleTestRetreatArmy(fresh));ok(fresh.units.filter(a=>a.side===0).every(a=>a.withdrawing));ok(fresh.units.filter(a=>a.side===1).every(a=>!a.withdrawing));
for(let i=0;i<1800&&!fresh.done;i++)stepBattleTest(fresh);ok(fresh.done);ok(fresh.units.some(a=>a.escaped));return {checks,escaped:fresh.units.filter(a=>a.escaped).length,result:fresh.result};
`)(assert);console.log(result.checks+' retreat and pursuit checks passed',result);
