'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('classic.html','utf8'),source=fs.readFileSync('battle-test.js','utf8');
const stats=html.match(/const unitStats=Object\.freeze\(\{[\s\S]*?\n\}\);/)[0];
const result=new Function('assert',stats+'\n'+source+`
const b=createBattleTest(unitStats),groups=battleTestSquads(b.units);let checks=0;const ok=v=>{assert(v);checks++};
ok(groups.size===40);ok([...groups.values()].every(g=>g.length<=5&&g.every(u=>u.side===g[0].side&&u.type===g[0].type)));ok([...groups.values()].flat().length===198);
const squad=[...groups.values()].find(g=>g[0].type==='Guard'&&g[0].side===0),enemies=b.units.filter(u=>u.side===1),allies=b.units.filter(u=>u.side===0),broken={};
const plan=battleTestSquadPlan(squad,enemies,allies,1,broken);ok(plan.size===squad.length);ok([...plan.values()].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
const nearby={...enemies[0],x:squad[0].x+2,y:squad[0].y};ok(battleTestSquadPlan(squad,[nearby],allies,1,broken)===null);ok(broken[squad[0].squad]);ok(battleTestSquadPlan(squad,enemies,allies,2,broken)===null);
const retreat=squad[0];retreat.order='Retreat!';ok(!battleTestSquads(b.units).get(retreat.squad).includes(retreat));
const match=createBattleTest(unitStats);for(let i=0;i<1800&&!match.done;i++){stepBattleTest(match);assert(match.units.every(u=>Number.isFinite(u.hp)&&Number.isFinite(u.x)&&Number.isFinite(u.y)&&u.hp>=0&&u.x>=12&&u.x<=788&&u.y>=12&&u.y<=488))}
ok(match.done);ok(Object.keys(match.brokenSquads).length>0);return {checks,rounds:match.tick,result:match.result,survivors:battleTestCounts(match),broken:Object.keys(match.brokenSquads).length};
`)(assert);
console.log(result.checks+' squad formation checks passed',result);
