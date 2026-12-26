const assert=require('node:assert/strict'), D=require('../game/dynasty-preview'),A=require('../game/alliance'),Kd=require('../game/kingdoms'),L=require('../game/rival-lore'),R=require('../game/rival-lords')
for(const empire of L.empires){
 const k={id:'other',empire:empire.id,capital:{x:0,y:0},relation:59,name:empire.name,met:true}
 const S={time:0,armies:[],places:[{id:'home',owner:'you'},{id:'seat',kind:'village',name:'Seat',x:100,y:0,owner:'you',garrison:100},{id:'base',owner:k.id,x:0,y:0}],kingdoms:{kingdoms:[k]}}
 R.assign(S.kingdoms,L,4)
 const G={S,K:{res:{gold:200}},you:()=>null,Kingdoms:Kd,kingEnv:()=>({...S,makeId:()=>1,T:{findPath:()=>[{x:0,y:0},{x:100,y:0}],cellSpeed:()=>1},w:{}})}
 k.met=undefined;assert(!D.marry(G,A,k.id));k.met=true
 assert.equal(D.appoint(G,'base'),false)
 k.relation=-60;assert.equal(D.marry(G,A,k.id),false)
 k.relation=59
 if(A.canSeal(S,G.K,k))Object.assign(A.al(k),{on:true,trust:50})
 assert(D.marry(G,A,k.id));assert(!D.marry(G,A,k.id))
 assert(D.appoint(G,'seat'));assert(D.dispute(G,A))
 const before=G.K.res.gold
 assert(D.tick(G,A,true));assert.equal(G.K.res.gold,before-60)
 const fork={...G,S:JSON.parse(JSON.stringify(G.S)),K:JSON.parse(JSON.stringify(G.K))};assert(D.inherit(fork));assert.equal(fork.K.lineage.leader,G.K.lineage.spouse.name);assert(!D.inherit(fork))
 assert(D.dispute(G,A));G.K=JSON.parse(JSON.stringify(G.K));S.time=121
 G.battle={};assert(!D.tick(G,A));G.battle=null
 assert(D.tick(G,A));assert.equal(S.armies[0].target,'seat')
 assert(!A.on(k));assert(!D.tick(G,A));assert.equal(S.armies.length,1)
 S.armies=[];assert(D.tick(G,A));assert.equal(G.K.lineage.claim,null)
}
console.log('Passed all eight empire rosters, restoration, save roundtrip, battle gate and claimant dispatch')
