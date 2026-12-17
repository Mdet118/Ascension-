'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),source=fs.readFileSync('battle-test.js','utf8');
const stats=html.match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0];
const result=new Function('assert',stats+'\n'+source+`
let checks=0;
const eq=(a,b)=>{assert.equal(a,b);checks++};
const b=createBattleTest(unitStats);eq(b.units.length,200);
const u={id:0,side:0,type:'Cavalry',x:0,y:0,range:24,hp:130,maxHP:130},
 guard={id:1,side:1,type:'Guard',x:40,y:0,hp:100,maxHP:100},
 archer={id:2,side:1,type:'Archer',x:60,y:0,hp:70,maxHP:70};
eq(battleTestTarget(u,[guard,archer],[]).id,2);
const g={...u,type:'Guard'},friendly={...archer,side:0,x:110},
 other={...guard,id:3,x:45},threat={...guard,id:4,x:65};
eq(battleTestTarget(g,[other,threat],[friendly]).id,4);
const sample=createBattleTest(unitStats),cav=sample.units.find(v=>v.type==='Cavalry'&&v.side===0),oldX=cav.x;
stepBattleTest(sample);eq(cav.x>oldX,true);
const ranged={...archer,id:0,side:0,x:200,y:200,range:96,pace:4,damage:14,cooldown:3,armor:12},
 foe={...guard,id:1,side:1,x:210,y:200,range:24,pace:4,damage:18,cooldown:3,armor:35};
stepBattleTest({units:[ranged,foe],tick:21,done:false,result:''});eq(ranged.x<200,true);
const a={...u,id:0,x:300,y:200,hp:1,maxHP:1,damage:20,armor:0,pace:8,cooldown:0},z={...a,id:1,side:1,x:310};
const duel={units:[a,z],tick:21,done:false,result:''};stepBattleTest(duel);
eq(duel.result,'Draw');eq(a.hp,0);eq(z.hp,0);
const space={...a,x:400,y:200,pace:4},mate={...space,id:5,x:402};
const [,mx,my]=battleTestMove(space,400,200,[space,mate]);eq(mx<400,true);eq(Math.hypot(mx-400,my-200)<=4,true);
let attacks=0,types=new Set(),stale=0;
for(let i=0;i<1800&&!b.done;i++){
 const dead=new Set(b.units.filter(u=>u.hp<=0).map(u=>u.id));
 stepBattleTest(b);
 for(const v of b.units){
  assert(Number.isFinite(v.hp)&&v.hp>=0&&v.hp<=v.maxHP&&v.x>=12&&v.x<=788&&v.y>=12&&v.y<=488);
  if(v.attack>=0){attacks++;types.add(v.type);if(dead.has(v.id))stale++}
 }
}
eq(b.done,true);eq(attacks>0,true);eq(types.size,4);eq(stale,0);
const final=JSON.stringify(b);stepBattleTest(b);eq(JSON.stringify(b),final);
return {checks,rounds:b.tick,survivors:battleTestCounts(b),result:b.result};
`)(assert);
console.log(result.checks+' tactical battle checks passed',result);
