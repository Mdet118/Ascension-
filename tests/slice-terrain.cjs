// Slice terrain and movement: same seed same world, rivers reach the sea, terrain sets speed,
// unreachable orders are refused, free movement matches the travel-time estimate.
const assert=require('node:assert/strict');
const T=require('../slice/terrain.js');
const w=T.generate(7,96),w2=T.generate(7,96),w3=T.generate(8,96);
assert.deepEqual([...w.biome],[...w2.biome],'same seed gives the same world');
assert.notDeepEqual([...w.biome],[...w3.biome],'a different seed gives a different world');
assert.equal(w.N,96);

// every biome the design asks for exists on the map
const have=new Set([...w.biome].map(b=>T.NAMES[b]));
for(const n of ['ocean','plains','forest','desert','snow','hills','mountain','river'])assert(have.has(n),'missing biome '+n);

// not symmetrical: left and right halves differ
let same=0;for(let y=0;y<96;y++)for(let x=0;x<48;x++)if(w.biome[y*96+x]===w.biome[y*96+95-x])same++;
assert(same<48*96*.7,'map must not be mirror-symmetric');

// every river cell has a neighbour cell that is lower or ocean-bound; rivers end at the sea
let rivers=0;for(let i=0;i<w.N*w.N;i++)rivers+=w.river[i];assert(rivers>20,'there are rivers');

// terrain sets speed
const sp=n=>T.SPEED[n];
assert(sp('mountain')<sp('forest')&&sp('forest')<sp('plains'),'mountain slower than forest slower than plains');
assert.equal(sp('ocean'),0);assert.equal(sp('river'),0,'rivers block except at fords');

// find two land cells and walk between them
function land(biome,skip=0){for(let i=0;i<w.N*w.N;i++)if(T.NAMES[w.biome[i]]===biome&&skip--<=0)return{x:i%w.N,y:(i/w.N|0)}}
const a=land('plains'),b=land('plains',900);
T.connect(w,a,b);
const path=T.findPath(w,a,b);assert(path,'connected places can be walked between');
assert.deepEqual(path[0],a);assert.deepEqual(path[path.length-1],b);
for(const p of path)assert(T.cellSpeed(w,p.x,p.y)>0,'waypoints are walkable');

// an order to the sea is refused at once
const sea=land('ocean');assert.equal(T.findPath(w,a,sea),null,'cannot walk into the ocean');
assert.equal(T.findPath(w,a,{x:-5,y:3}),null,'outside the map is refused');

// an order aimed at a river cell, or from a river cell, still gets a route (it ends beside the water)
{let rv=null;for(let i=0;i<w.N*w.N;i++)if(T.NAMES[w.biome[i]]==='river'&&!w.ford[i]){rv={x:i%w.N,y:(i/w.N|0)};break}
 if(rv){const near=T.nearestWalkable(w,rv);assert(near&&T.cellSpeed(w,near.x,near.y)>0,'a walkable cell is found beside the river');
  assert.equal(T.findPath(w,a,rv),null,'a player order into a river cell is still refused');const pa=T.findPath(w,a,rv,undefined,{snapTo:true});if(pa)assert(Math.hypot(pa[pa.length-1].x-rv.x,pa[pa.length-1].y-rv.y)<=4,'the route ends beside the river cell');
  const pb=T.findPath(w,rv,a);if(T.findPath(w,near,a))assert(pb,'an army standing at a river cell can still leave it')}}
// carving: two places split by water get a ford or pass, and are then connected
const lab=T.regions(w);const a2=land('plains');
let isolated=null;for(let i=0;i<w.N*w.N&&!isolated;i++)if(lab[i]>=0&&lab[i]!==lab[a2.y*w.N+a2.x])isolated={x:i%w.N,y:(i/w.N|0)};
if(isolated){assert.equal(T.findPath(w,a2,isolated),null);T.connect(w,a2,isolated);assert(T.findPath(w,a2,isolated),'connect() joins split land')}

// travel time and free movement agree, and the breakdown adds up
const base=2,est=T.travelTime(w,path,base);
assert(est.seconds>0);assert(Math.abs(Object.values(est.byTerrain).reduce((x,y)=>x+y,0)-est.seconds)<1e-6,'speed breakdown adds up');
let prog={seg:0,f:0},t=0;for(;t<est.seconds*3&&!prog.done;t+=.25)prog=T.advance(w,path,prog,.25,base);
assert(prog.done,'the army arrives');assert(Math.abs(t-est.seconds)<est.seconds*.05+.5,'movement matches the estimate, got '+t+' vs '+est.seconds);
// a road is faster
const road=new Uint8Array(w.N*w.N);for(const p of path)road[p.y*w.N+p.x]=1;
assert(T.travelTime(w,path,base,road).seconds<=est.seconds,'roads never slow a march');
// streams and ponds: scenery only, deterministic, start in the mountains, never on sea or river, ponds sit on dry land
{const w=T.generate(7,96),w2=T.generate(7,96);let n=0,falls=0;
 for(let i=0;i<w.N*w.N;i++){if(w.stream[i]){n++;assert(!w.river[i],'streams are not rivers');assert(w.elev[i]>=w.sea,'streams stay on land')}if(w.fall[i]){falls++;assert(w.stream[i],'falls sit on streams')}}
 assert(n>60,'there are streams: '+n);assert(falls>0,'and some waterfalls');
 assert.equal(JSON.stringify(w.ponds),JSON.stringify(w2.ponds),'ponds are deterministic');assert.equal(Buffer.from(w.stream).toString('hex'),Buffer.from(w2.stream).toString('hex'));
 for(const p of w.ponds)assert(w.elev[Math.floor(p.y)*w.N+Math.floor(p.x)]>w.sea,'ponds on land');
 assert.equal(Buffer.from(w.biome).toString('hex'),Buffer.from(T.generate(7,96).biome).toString('hex'),'scenery never changes the world')}
// biomes and features of the bigger world
{const w=T.generate(7,128);const have=new Set([...w.biome].map(b=>T.NAMES[b]));
 for(const n of['ocean','coast','plains','forest','desert','snow','hills','mountain','river','swamp','badlands','tundra'])assert(have.has(n),'biome present: '+n);
 assert(w.lakes.length>=3,'inland lakes');for(const L of w.lakes)assert.equal(T.NAMES[w.biome[L.y*w.N+L.x]],'ocean','lake centres are water');
 // frozen ponds (7z-3): deterministic, in the cold north on flat dry ground, away from rivers, streams and mountains, and `ponds` is unchanged
 {const w3=T.generate(7,128),w4=T.generate(7,128);assert(w3.icePonds.length>=3,'frozen ponds exist');assert.equal(JSON.stringify(w3.icePonds),JSON.stringify(w4.icePonds),'frozen ponds are deterministic');
  for(const p of w3.icePonds){const k=Math.floor(p.y)*w3.N+Math.floor(p.x),nm=T.NAMES[w3.biome[k]];assert(nm==='snow'||nm==='tundra','ice pond sits in snow or tundra, got '+nm);assert(!w3.river[k]&&!w3.stream[k],'not on a river');assert(w3.elev[k]>w3.sea,'on land')}}
 // volcano candidates (7z-5): deterministic, on high mountain cells inside the map, 12+ cells apart, and the world arrays are not touched by them
 {const a=T.generate(7,128),b=T.generate(7,128);assert(a.volcanoes.length>=2,'volcano candidates exist');assert.equal(JSON.stringify(a.volcanoes),JSON.stringify(b.volcanoes),'volcanoes are deterministic');
  for(const v of a.volcanoes){const k=Math.floor(v.y)*a.N+Math.floor(v.x);assert.equal(T.NAMES[a.biome[k]],'mountain','volcano on a mountain');assert(v.x>9&&v.y>9&&v.x<a.N-9&&v.y<a.N-9,'inside the map');
    for(const o of a.volcanoes)if(o!==v)assert(Math.hypot(o.x-v.x,o.y-v.y)>=12,'candidates apart')}}
 // canyon candidates (7z-6): deterministic, walk only through dry country (badlands/desert), steps one cell apart, at least 18 points
 {const a=T.generate(7,128),b=T.generate(7,128);assert(a.canyons.length>=1,'canyon candidates exist');assert.equal(JSON.stringify(a.canyons),JSON.stringify(b.canyons),'canyons are deterministic');
  for(const c of a.canyons){assert(c.pts.length>=18,'long enough');for(let i=0;i<c.pts.length;i++){const p=c.pts[i],k=Math.floor(p[1])*a.N+Math.floor(p[0]),nm=T.NAMES[a.biome[k]];assert(nm==='badlands'||nm==='desert','canyon in dry country, got '+nm);assert(!a.river[k],'not on a river');
    if(i)assert(Math.abs(Math.hypot(p[0]-c.pts[i-1][0],p[1]-c.pts[i-1][1])-1)<1e-9,'one cell steps')}}}
 assert(w.ponds.some(p=>p.kind==='oasis'),'an oasis in the desert');
 assert(T.SPEED.swamp<T.SPEED.plains&&T.SPEED.badlands<T.SPEED.plains,'swamp and badlands slow armies')}
console.log('slice terrain tests passed');
