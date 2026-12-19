'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('classic.html','utf8');
const source=fs.readFileSync('battle-test.js','utf8');
const stats=html.match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0];
const result=new Function('assert',stats+'\n'+source+`
const b=createBattleTest(unitStats),initial=JSON.stringify(b);
let checks=0;
const eq=(a,b)=>{assert.equal(a,b);checks++};
eq(b.units.length,200);
eq(new Set(b.units.map(u=>u.id)).size,200);
for(const side of [0,1])for(const [type,num] of Object.entries(battleTestMix))
 eq(b.units.filter(u=>u.side===side&&u.type===type).length,num);
eq(b.units.every(u=>u.hp===u.maxHP&&u.hp>0),true);
for(let i=0;i<1800&&!b.done;i++){
 stepBattleTest(b);
 assert(b.units.every(u=>Number.isFinite(u.hp)&&u.hp>=0&&u.hp<=u.maxHP&&Number.isFinite(u.x)&&Number.isFinite(u.y)));
}
eq(b.done,true);
eq(battleTestCounts(b).some(x=>x<100),true);
const end=JSON.stringify(b);stepBattleTest(b);eq(JSON.stringify(b),end);
eq(JSON.stringify(createBattleTest(unitStats)),initial);
let TEST_UNLIMITED=false,closed=0;
const btn={hidden:false},dialog={open:true,close(){closed++;this.open=false}};
const document={getElementById(id){return id==='simulateBattle'?btn:dialog}};
syncBattleTestButton();eq(btn.hidden,false);eq(closed,1);
openBattleTest();eq(closed,1);
TEST_UNLIMITED=true;syncBattleTestButton();eq(btn.hidden,false);
return checks;
`)(assert);
assert(html.includes('id="simulateBattle" type="button" hidden'));
assert(html.includes('src="./battle-test.js?v=1"'));
assert(html.includes("$('simulateBattle').onclick=drillDialog;syncBattleTestButton()"));
assert(html.includes('body.world-view #simulateBattle'));
assert.equal(html.split('applyKingdom();syncBattleTestButton();draw();').length-1,2);
console.log((result+5)+' battle sandbox checks passed');
