// Uses original terrain for passability. Proposed scenery is separate from collision data.
// plan returns an array. layout also exposes the proposed Karrog landmark and marsh patches.
(function(T,L){
  const zones=['saltreach','vellmark','highcairn','saltreach','aldmere','thornwood','fenmoor','kharaz','emberfell'];
  function zone(x,y,N){
    return zones[Math.floor(x*3/N)+3*Math.floor(y*3/N)];
  }
  // GUESS: preferred biome order and normalized zone anchors.
  const prefs={
    aldmere:[.5,.5,'plains','forest'],vellmark:[.5,.16,'snow','hills','tundra'],
    highcairn:[.8,.18,'hills','tundra'],thornwood:[.81,.5,'forest','plains'],
    emberfell:[.8,.8,'badlands','hills','desert'],kharaz:[.5,.83,'desert','badlands'],
    fenmoor:[.21,.79,'swamp','coast','forest','plains'],saltreach:[.16,.5,'coast','plains']
  };
  function layout(seed,N=384){
    if(N!==384&&N!==512) throw new RangeError('Expected 384 or 512');
    const w=T.generate(seed,N),labels=T.regions(w),sizes=[];
    for(const r of labels) if(r>=0) sizes[r]=(sizes[r]||0)+1;
    const mainland=sizes.indexOf(Math.max(...sizes));
    const groups=Object.fromEntries(Object.keys(prefs).map(id=>[id,[]]));
    for(let i=0;i<labels.length;i++){
      if(labels[i]!==mainland||w.river[i]||w.stream[i]) continue;
      const x=i%N,y=Math.floor(i/N),b=w.biomeAt(x,y);
      if(x<3||y<3||x>=N-3||y>=N-3||['ocean','mountain','river'].includes(b)) continue;
      const id=zone(x,y,N),[cx,cy,...biomes]=prefs[id];
      const rank=biomes.indexOf(b);
      // GUESS scoring in map fractions. First choice is a central capital.
      const affinity=rank<0?0:rank===0?1:0.55/rank;
      let river=0;
      if(id==='aldmere') for(const d of [2,4,6,8]){
        if(w.river[i+d]||w.river[i-d]||w.river[i+N*d]||w.river[i-N*d]) river=0.32;
      }
      const central=Math.hypot(x/N-cx,y/N-cy);
      groups[id].push({x,y,b,central,fit:affinity+river,near:Infinity});
    }
    // Stock mountains often occur only in the north. Reserve a southeastern
    // scenic cone on high dry land in that case, without carving terrain.
    const natural=w.volcanoes.find(v=>zone(v.x,v.y,N)==='emberfell');
    const site=groups.emberfell.reduce((best,p)=>{
      const score=w.elev[p.y*N+p.x]+p.fit*1.4-p.central*2;
      return score>best.score?{x:p.x,y:p.y,score}:best;
    },{score:-Infinity});
    const volcano={x:natural?.x??site.x,y:natural?.y??site.y,proposed:!natural};
    const places=[],marshes=[];
    const blocked=new Uint8Array(N*N);
    for(const e of L.empires){
      const candidates=groups[e.id];
      const roster=L.places.filter(p=>p.empire===e.id&&p.kind!=='ruin')
        .sort((a,b)=>Number(b.capital)-Number(a.capital));
      let last=null;
      for(const record of roster){
        let best=null,top=-Infinity;
        for(const p of candidates){
          if(blocked[p.y*N+p.x]) continue;
          if(last) p.near=Math.min(p.near,(p.x-last.x)**2+(p.y-last.y)**2);
          let score=p.fit*1.6-6*p.central+(p.fit>=1?0.5:0); // GUESS
          if(!record.capital) score=p.fit*1.4+Math.min(1,p.near/(N*.083)**2)-p.central; // GUESS
          if(e.id==='emberfell'){
            const distance=Math.hypot(p.x-volcano.x,p.y-volcano.y);
            if(distance<9) continue;
            score-=distance/N*(record.id==='karrogs-watch'?45:3);
          }
          if(score>top){top=score;best=p;}
        }
        if(!best) throw new Error('No reachable site for '+record.name);
        const {x,y,b}=best;
        const plannedBiome=e.id==='fenmoor'?'swamp':e.id==='emberfell'&&b==='swamp'?'badlands':b;
        places.push({...record,x,y,biome:b,plannedBiome});
        if(e.id==='fenmoor'&&b!=='swamp') marshes.push({x,y});
        last=best;
        for(let j=-8;j<=8;j++) for(let i=-8;i<=8;i++)
          if(i*i+j*j<81&&w.inside(x+i,y+j)) blocked[(y+j)*N+x+i]=1;
      }
    }
    return {places,volcano,marshes};
  }
  const api={zone,layout,plan:(seed,N)=>layout(seed,N).places};
  if(typeof window!=='undefined') window.WorldPlan=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('../slice/terrain'):window.Terrain,
   typeof module!=='undefined'?require('./lore'):window.Lore);
