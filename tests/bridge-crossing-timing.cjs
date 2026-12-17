const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../march.js'),'utf8');
const code=source.slice(source.indexOf('function interceptMarch('),source.indexOf('function advanceArmy('));
const bind=new Function('s','forcePosition','marchHours','clearMarch','say','armyNames','armyDisplayName','conquestName',code+';return interceptMarch');
for(const [tick,travel,expected] of [[3,1,false],[6,3,true],[5,2,false],[6,2,false],[5,4,true]]){
 const s={tick,conquest:{land:[0,1],marches:[{key:1,from:1,id:0,eta:12,duration:12}]},factions:[{power:10}]};
 const a={id:1,armyAt:0,travel,goal:1};
 const intercept=bind(s,a=>a.armyAt,()=>6,a=>{delete a.goal;delete a.travel},()=>{},['A'],()=> 'A',()=> 'R');
 assert.equal(intercept(a,1),expected);
 assert.equal(s.conquest.marches[0].eta,expected?tick:12);
 assert.equal(a.goal,expected?undefined:1);
}
console.log('Bridge edge timing: 15 assertions passed');
