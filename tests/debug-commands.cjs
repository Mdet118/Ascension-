const assert=require('node:assert/strict');
const X=require('../game/debug-commands');
const s={gold:0,tick:1,N:2,armies:[],seen:[0,0,0,0],lords:[1,2],opinions:[]};
const before=JSON.stringify(s);
for(const [c,patch] of [
 [{kind:'give-gold',value:2},{gold:2}],
 [{kind:'spawn-army',id:'1',x:1,y:0,value:5},{armies:[{x:1,y:0,id:'1',count:5}]}],
 [{kind:'jump-time',value:10},{tick:11}],
 [{kind:'reveal-map'},{seen:[1,1,1,1]}],
 [{kind:'set-opinion',from:1,to:2,value:-10},{opinions:[{from:1,to:2,value:-10}]}]
]){
 assert.throws(()=>X.apply(s,c));
 assert.deepEqual(X.apply(s,c,true),{...s,...patch});
 assert.equal(JSON.stringify(s),before);
}
assert.throws(()=>X.apply(s,{kind:'jump-time',value:-1},true));

