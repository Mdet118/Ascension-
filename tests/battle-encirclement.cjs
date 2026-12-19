'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const stats=fs.readFileSync('classic.html','utf8').match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0],source=fs.readFileSync('battle-test.js','utf8');
const result=new Function('assert',stats+'\n'+source+`
let checks=0;const ok=v=>{if(!v)throw Error('check '+(checks+1));checks++};
const b=createBattleTest(unitStats),u=b.units[0],v=b.units[100];v.x=400;v.y=200;v.defenseFacing=-1;u.x=420;u.y=200;
ok(battleTestFlank(u,v)===1.25);battleTestStrike(u,v,null,10,new Map());ok(v.turnAt===15);battleTestStrike(u,v,null,12,new Map());ok(v.turnAt===15);battleTestTurn(v,b.units,14);ok(battleTestFlank(u,v)===1.25);battleTestTurn(v,b.units,15);ok(battleTestFlank(u,v)===1);ok(v.facing===1);
let blocked=false;for(let t=16;t<=25;t++){const dmg=new Map();battleTestStrike(u,v,null,t,dmg);if(u.attackBlocked){blocked=true;ok(!dmg.has(v.id))}}ok(blocked);
const foes=[0,2*Math.PI/3,4*Math.PI/3].map((angle,i)=>({...u,id:i,x:v.x+25*Math.cos(angle),y:v.y+25*Math.sin(angle),hp:100}));ok(battleTestEncircled(v,foes));ok(!battleTestEncircled(v,foes.slice(0,2)));ok(!battleTestEncircled(v,foes.map(a=>({...a,x:v.x+Math.abs(a.x-v.x)}))));ok(!battleTestEncircled(v,foes.map(a=>({...a,x:v.x+3*(a.x-v.x),y:v.y+3*(a.y-v.y)}))));ok(!battleTestEncircled(v,foes.map((a,i)=>i===0?{...a,hp:0}:a)));
const base=battleTestSpirit(v,[v],null,1,false);v.surrounded=true;ok(battleTestSpirit(v,[v],null,1,false)===base-15);
const striker=b.units[40],victim=b.units[140];striker.x=300;striker.y=200;victim.x=330;victim.y=200;victim.defenseAngle=Math.PI;const d1=new Map(),d2=new Map();battleTestStrike(striker,victim,null,30,d1);striker.surrounded=true;battleTestStrike(striker,victim,null,30,d2);ok(Math.abs(d2.get(victim.id)/d1.get(victim.id)-.85)<1e-9);
const local={units:[...foes.map((a,i)=>({...a,id:i,side:0,cooldown:5,squad:null,turnAt:null,guardUntil:0})),{...v,id:3,side:1,squad:null,cooldown:5}],tick:0,done:false,result:'',lastDamage:0};stepBattleTest(local);ok(local.units[3].surrounded);ok(local.units[3].spirit===85);local.units[0].hp=0;stepBattleTest(local);ok(!local.units[3].surrounded);
const fresh=createBattleTest(unitStats);let surrounded=0;for(let i=0;i<1800&&!fresh.done;i++){stepBattleTest(fresh);surrounded+=fresh.units.filter(u=>u.hp>0&&u.surrounded).length}ok(fresh.done);return {checks,rounds:fresh.tick,result:fresh.result,survivors:battleTestCounts(fresh),surroundedUnitRounds:surrounded};
`)(assert);console.log(result.checks+' facing and encirclement checks passed',result);
