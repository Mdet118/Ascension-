const A=require('assert'),F=require('../game/fort.js'),C=require('../slice/city.js'),E=require('../game/economy.js');
const city=()=>C.create('castle',3),c=city(),at=(r,q)=>r*c.w+q,strip=c=>{for(const t of c.tiles)if(F.isDef(t))delete t.building;return c},put=(c,m)=>{for(const i in m)c.tiles[i].building=m[i];return c};
A(F.rate(c).closed,'the castle you start with is closed');A(F.bonus(c).armor>1);
const o=strip(city());A.equal(F.rate(o).closed,false);A.equal(F.bonus(o).gate,.6);
for(const d of F.DESIGNS){const x=put(strip(city()),F.design(city(),d.id)),r=F.rate(x);A(r.closed,d.id);console.log(d.id,r.score,r.stars,r.layers,JSON.stringify(F.bonus(x)))}
const x=put(strip(city()),F.design(city(),'ring'));delete x.tiles[at(5,10)].building;let r=F.rate(x);A.equal(r.closed,false);A.equal(r.hole,'east');A.match(r.hints[0],/east/);
A(F.rate(put(strip(city()),F.design(city(),'double'))).layers===2);
// strokes: no holes when the finger is fast, going back erases, corners get towers, roads get gates
let p=F.extend(c,[],at(2,2));p=F.extend(c,p,at(2,6));A.equal(p.length,5);p=F.extend(c,p,at(6,6));A.equal(p.length,9);p=F.extend(c,p,at(5,6));A.equal(p.length,8);A.equal(F.extend(c,p,at(0,0)).length,8);
const e=strip(city());p=F.extend(e,F.extend(e,[],at(2,2)),at(2,10));p=F.extend(e,p,at(6,10));const m=F.dress(e,p,true,new Set([at(2,6)]));A.equal(m[at(2,10)],'Watchtower');A.equal(m[at(2,6)],'Gate');A.equal(m[at(2,4)],'Wall');A.equal(F.dress(e,p,false)[at(2,10)],'Wall');
// the way to another design and its price
const ch=F.changes(put(strip(city()),F.design(city(),'ring')),F.design(city(),'side'),true);A(ch.build.length&&ch.build.every(b=>F.KINDS.includes(b.name)));A(F.price(ch,E.costOf).stone>0);A.deepEqual(F.changes(x,F.read(x),true),{build:[],gone:[]});
// the battle front: what stands where, on every side
{const N=n=>{const s=strip(city());return n?put(s,F.design(city(),n)):s},f=F.front(N('ring'),0);A.equal(f.cells.length,9);A.equal(f.cells[4].type,'Gate');A.equal(f.cells[4].x,0);A.equal(f.cells[0].x,-74);A(!f.second&&!f.open&&!f.solid);A(F.front(N('ring'),1).solid,'the east side has no gate');A(F.front(N('double'),2).second.gate);A(F.front(N(),0).open);
 const h=N('ring');delete h.tiles[at(10,8)].building;const g=F.front(h,0);A(g.lanes[1].hole&&!g.lanes[0].hole);A.equal(F.weakest(h).name,'south');const e=N('ring');delete e.tiles[at(6,10)].building;A.equal(F.weakest(e).name,'east');A.equal(F.front(N('gatehouse'),0).guarded,true);
 const off=N('ring');off.tiles[at(10,6)].building='Wall';off.tiles[at(10,4)].building='Gate';const o=F.front(off,0);A.equal(o.cells.find(x=>x.type==='Gate').x,0,'they come to the gate wherever it is')}
console.log('fort OK');
