const assert=require('node:assert/strict'),P=require('../game/world-plan'),T=require('../slice/terrain'),L=require('../game/lore');
const layouts=new Set();
for(const [seed,N] of [[7,384],[11,384],[23,384],[7,512]]){
  const start=performance.now(),{places,volcano,centres,fitScores}=P.layout(seed,N);
  console.log(seed,N,'layout ms',Math.round(performance.now()-start));
  console.log('Fit %',Object.entries(fitScores).map(([id,n])=>id+' '+Math.round(n*100)).join(', '));
  assert.equal(centres.length,8);
  if(N===384) layouts.add(JSON.stringify(centres.map(c=>[c.x,c.y])));
  assert.equal(places.length,152);
  assert.equal(new Set(places.map(p=>p.id)).size,152);
  if(seed===7&&N===384) assert.deepEqual(P.plan(seed,N),places);
  assert.equal(P.zone(volcano.x,volcano.y,centres),'emberfell');
  const w=T.generate(seed,N),regions=T.regions(w),home=regions[places[0].y*N+places[0].x];
  assert(home>=0);
  for(const e of L.empires){
    const rows=places.filter(p=>p.empire===e.id);
    assert(fitScores[e.id]>=0&&fitScores[e.id]<=1);
    assert(rows.every(row=>row.zoneFit===fitScores[e.id]));
    assert.equal(rows.filter(p=>p.capital).length,1);
    assert.deepEqual(['town','castle','village'].map(k=>rows.filter(p=>p.kind===k).length),[3,4,12]);
  }
  for(const [i,p] of places.entries()){
    assert.equal(P.zone(p.x,p.y,centres),p.empire);
    if(p.empire==='fenmoor') assert.equal(p.plannedBiome,'swamp');
    if(p.id==='karrogs-watch') assert(Math.hypot(p.x-volcano.x,p.y-volcano.y)<30);
    assert(!['river','ocean','mountain'].includes(w.biomeAt(p.x,p.y)));
    assert(T.cellSpeed(w,p.x,p.y)>0);
    assert.equal(regions[p.y*N+p.x],home);
    let nearest=null,min=Infinity;
    for(const q of places.slice(0,i)){
      const d=Math.hypot(p.x-q.x,p.y-q.y);
      assert(d>=9);
      if(d<min){nearest=q;min=d;}
    }
    // The links to earlier sites form a spanning tree rooted at the first capital.
    if(nearest) assert(T.findPath(w,nearest,p));
  }
}
assert.equal(layouts.size,3);
