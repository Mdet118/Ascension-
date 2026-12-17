const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env=vm.createContext({assert,console});
vm.runInContext(fs.readFileSync('conquest.js','utf8'),env);
vm.runInContext(`
let s={tick:10,generation:{size:4,homes:{1:0}},frontier:{},conquest:{land:[1,1,1,0],assaults:[],marches:[]},factions:[{fieldAt:0,power:24}]};
const adjacentRegions=id=>({0:[1,2],1:[0],2:[0],3:[]}[id]||[]);
const forcePosition=a=>a.armyAt,fieldArmies=()=>[],marchBusy=()=>false;
let checks=0;
for(const id of [1,2])for(const deadline of [15,16,17]){
 const expected=id===1?16<deadline:16<=deadline;
 assert.equal(reliefStep(s.conquest,1,0,[{id,def:1,end:deadline}]),expected?id:null);checks++;
}
for(const id of [1,2])for(const eta of [15,16,17]){
 s.tick=16;s.factions[0].power=24;
 const battle={id,key:2,def:1,eta:16,aid:[{key:1,side:1,from:0,eta}]};
 const expected=eta<=16&&(id!==1||eta<16);
 const result=battleAid(battle);
 assert.equal(result.defense,expected?2:0);checks++;
 assert.equal(s.factions[0].power,expected?22:24);checks++;
}
console.log(checks+' siege/field support assertions passed');
`,env);
