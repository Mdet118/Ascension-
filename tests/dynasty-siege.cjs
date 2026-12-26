const assert=require('node:assert/strict'),D=require('../game/dynasty-preview'),A=require('../game/alliance'),K=require('../game/kingdoms'),T=require('../slice/terrain'),City=require('../slice/city'),Places=require('../slice/places'),Roster=require('../game/rival-lords'),lore=require('../game/rival-lore'),C=require('../game/commanders'),CB=require('../game/siege/campaign'),E={S:require('../game/siege/siege'),L:require('../game/siege/settlement')}
const w=T.generate(7,384)
function simulate(kind,defence){
 const p={...T.nearestWalkable(w,{x:175,y:193}),name:'Seat',kind,id:'seat',owner:'you',max:150,garrison:120}
 const base={...T.nearestWalkable(w,{x:80,y:100}),id:'keep',owner:'rival'}
 const k={id:'rival',name:'Aldmere',empire:'aldmere',met:true,style:'Aggressive',capital:{x:base.x,y:base.y},al:{on:true,trust:42}}
 const S={time:0,armies:[],kingdoms:{kingdoms:[k]},places:[{id:'home',owner:'you'},base,p]}
 Roster.assign(S.kingdoms,lore,7)
 const cmd=C.make(C.POOL[0]);cmd.army='main'
 const G={S,T,w,K:{commanders:[cmd],playerLordId:'founder',res:{gold:100}},Kingdoms:K,you:()=>({id:'founder',name:cmd.name}),kingOf:id=>S.kingdoms.kingdoms.find(x=>x.id===id),kingEnv:()=>({T,w,...S,makeId:()=>1}),defendersAt:()=>[],cityOf:()=>City.create(kind,7)}
 assert(D.marry(G,A,k.id));assert(D.appoint(G,p.id))
 const fork={...G,...structuredClone({S,K:G.K})},sp=G.K.lineage.spouse
 assert(D.inherit(fork));assert.equal(fork.K.commanders[0].lord,sp.id);assert.equal(fork.K.commanders[0].army,'main');assert.equal(fork.K.playerLordId,sp.id);assert.deepEqual(fork.K.ancestors,['founder'])
 assert(D.dispute(G,A));S.time=121
 assert(D.tick(G,A))
 const foe=S.armies[0]
 assert(foe?.path.length>=2);assert.equal(foe.target,p.id)
 const squad=(side,count,type)=>({side,count,start:count,type})
 const b={defend:p,siege:true,me:{x:p.x,y:p.y},foe,blocks:[],squads:[squad('you',defence,'infantry'),squad('you',defence,'archers'),...Object.entries(foe.troops).map(([type,n])=>squad('foe',n,type))]}
 const r=CB.resolve(G,b,E)
 assert(r&&r.time>0)
 if(!r.won){
 Places.capture(p,k.id);assert(D.tick(G,A));assert.equal(p.owner,foe.kid)
 assert(G.kingOf(p.owner).rebellion);assert.equal(G.kingOf(p.owner).lords[0].id,sp.id)
 assert.equal(S.kingdoms.kingdoms.length,2);assert(!D.tick(G,A))
 }else{foe.target='home';assert(D.tick(G,A));assert.equal(p.owner,'you')}
 console.log(kind,defence,r.won?'held':'fell',Math.round(r.time),'battle seconds')
 return r.won
}
for(const kind of ['village','town','fort']){
 const weak=simulate(kind,2);if(kind==='village')assert.equal(weak,false)
 assert.equal(simulate(kind,240),true)
}
