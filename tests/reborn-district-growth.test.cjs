'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../city-art.js'),'utf8');
const start=source.indexOf('function districtTier('),end=source.indexOf('function districtGrowthTick(');
assert.ok(start>=0&&end>start);
const {advanceDistrictGrowth:advance,districtGrowthCandidate:choose}=new Function(source.slice(start,end)+'return {advanceDistrictGrowth,districtGrowthCandidate}')();
const make=(pop,army,tiles,r={wood:100,stone:100})=>({pop,realm:{army},tiles,r,tick:12});
const costs={House:{wood:20,stone:0},Farm:{wood:20,stone:10},Barracks:{wood:30,stone:20}};
let checks=0;
for(const [type,pop,army] of [['House',18,0],['Farm',20,0],['Barracks',4,3]])for(const free of [false,true]){
 const w=make(pop,army,[{building:type}]),before={...w.r};
 assert.equal(choose(w),0);
 assert.equal(advance(w,costs,free,0).length,0);
 assert.equal(advance(w,costs,free,1)[0].kind,'started');
 assert.equal(w.tiles[0].districtWork,8);
 assert.equal(choose(w),null);
 assert.ok(free?w.r.wood===before.wood:w.r.wood<before.wood);
 // A save/reload mid-project retains progress.
 const reload=JSON.parse(JSON.stringify(w));
 for(let i=0;i<8;i++){reload.tick++;advance(reload,costs,free,1)}
 assert.equal(reload.tiles[0].level,2);assert.equal(reload.tiles[0].districtWork,undefined);
 checks++;
}
const poor=make(20,0,[{building:'House'}],{wood:0,stone:0});assert.equal(advance(poor,costs,false,1).length,0);
assert.equal(choose(make(100,100,[{building:'House',level:3},{building:'Farm',level:3},{building:'Barracks',level:3}])),null);
assert.equal(choose(make(4,0,[{building:'House'},{building:'Farm'},{building:'Barracks'}])),null);
assert.equal(choose(make(40,0,[{building:'House',remaining:1}])),null);
const second=make(24,0,[{building:'House',level:2}]);
assert.equal(advance(second,costs,true,1)[0].kind,'started');assert.equal(second.tiles[0].districtWork,16);
for(let i=0;i<16;i++){second.tick++;advance(second,costs,true,1)}
assert.equal(second.tiles[0].level,3);
console.log('District growth: '+(checks+5)+' scenarios passed, including serialized project progress.');
