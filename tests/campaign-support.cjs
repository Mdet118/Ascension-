const assert=require('node:assert/strict'),T=require('../slice/terrain'),C=require('../game/siege/campaign'),
 S=require('../game/siege/siege'),L=require('../game/siege/settlement'),City=require('../slice/city');
const w=T.generate(7,192),site=T.nearestWalkable(w,{x:95,y:95},null,50);
let start;
for(let d=10;d>1;d--){
 const p=T.nearestWalkable(w,{x:site.x+d,y:site.y});
 if(p&&T.findPath(w,p,site)?.length>1){start=p;break;}
}
assert(start);
const own={...start,id:1,owner:'you',count:41,troops:{infantry:18,archers:20,cavalry:3}};
const rival={...own,id:2,owner:'foe',kid:3,role:'kingdom'};
const game={T,w,BASE:.9,S:{armies:[own,rival,{...rival,id:3,kid:5},{...own,id:4,rush:true}]},
 kingOf:id=>({id}),Kingdoms:{statusOf:()=> 'Neutral'},defendersAt:()=>[own]};
const b={me:{id:6},foe:{id:7,kid:3}},support=C.routes(game,b,site);
assert.equal(support.length,2);assert.equal(C.routes(game,{...b,defend:site},site)[0].team,0);
const c={support,defending:false,groups:[0,1].map(team=>({team,index:team,type:'infantry',count:80,damage:1,armor:1,range:1,siege:1}))};
const s=C.populate(S.field({biome:'forest'}),c,S);
assert.equal(s.pending.length,1);
const r=s.available[0];assert.equal(r.id,1);assert(C.send(s,r));assert(!C.send(s,r));
s.time=r.eta/2;
const copy={...game,S:{armies:[{...own}]}};
C.settle(copy,C.result(s,c));assert(copy.S.armies[0].path);assert(!copy.S.armies[0].prog.done);
s.time=r.eta-.05;S.tick(s,.03);assert.equal(s.arrived[0],0);
S.tick(s,.03);assert.equal(s.arrived[0],41);assert(!S.stance(s,110,true));
assert(s.units.filter(u=>u.march===1).every(u=>u.ally));
for(const u of s.units)if(u.march===1&&u.bow)u.hp=0;
s.time=support[0].eta;S.tick(s,.03);assert.equal(s.arrived[1],41);
s.surrendered=true;
const result=C.result(s,c);assert.deepEqual(result.counts,[80,80]);
C.settle(game,result);assert.equal(own.count,21);assert.equal(own.troops.archers,0);assert(own.rush);
assert.equal(rival.count,41);assert.equal(rival.path,null);
const city=City.create('fort',7),before=JSON.stringify(city);
for(let i=0;i<4;i++){
 const layout=L.layout(city,i);
 assert.equal(layout.filter(b=>b.t==='tower').length,6);
 assert.equal(layout.filter(b=>b.t==='barracks').length,3);
 assert(!layout.some(b=>b.t==='house'||b.t==='farm'));
}
assert.equal(JSON.stringify(city),before);
console.log('PASS terrain marches, defense exclusions, timed support, survivors and military fort');
