// Uses original terrain for passability. Proposed scenery is separate from collision data.
// plan returns an array. layout also exposes the proposed Karrog landmark and marsh patches.
(function(T,L){
  // Score real biome patches near each compass anchor, then partition by nearest
  // selected centre (Voronoi). GUESS tuning: search radius, sample spacing,
  // landmark bonus, distance penalty and separation between centres.
  function zone(x,y,centres){
    let best=Infinity,id;
    for(const c of centres){
      const d=(x-c.x)**2+(y-c.y)**2;
      if(d<best){best=d;id=c.id;}
    }
    return id;
  }
  function affinity(id,b){
    const rank=prefs[id].indexOf(b)-2;
    if(id==='vellmark'&&b==='mountain') return 1;
    if(id==='aldmere'&&b==='river') return 1;
    return rank<0?0:rank===0?1:0.55/rank;
  }
  function chooseCentres(w,labels,mainland){
    const {N}=w,centres=[],stride=Math.round(N/55);
    for(const [id,[u,v]] of Object.entries(prefs)){
      let best=null,top=-Infinity;
      for(let y=4;y<N-4;y+=stride) for(let x=4;x<N-4;x+=stride){
        const dist=Math.hypot(x/N-u,y/N-v);
        if(dist>0.235||labels[y*N+x]!==mainland) continue;
        if(centres.some(c=>(c.x-x)**2+(c.y-y)**2<(N*.205)**2)) continue;
        let total=0,land=0;
        for(let j=-4;j<=4;j++) for(let i=-4;i<=4;i++){
          const a=x+i*stride,b=y+j*stride;
          if(!w.inside(a,b)) continue;
          total+=affinity(id,w.biomeAt(a,b));
          if(labels[b*N+a]===mainland) land++;
        }
        if(land<32) continue;
        const natural=id==='emberfell'&&w.volcanoes.some(p=>Math.hypot(p.x-x,p.y-y)<N*.09);
        const preferred=affinity(id,w.biomeAt(x,y));
        const bonus=id==='emberfell'&&preferred>0?0.45:preferred*0.18;
        const score=bonus+total/81+land/810-1.8*dist+(natural?1:0);
        if(score>top){top=score;best={id,x,y,patchFit:total/81};}
      }
      // A future terrain generator may leave an entire compass sector at sea.
      if(!best){
        let nearest=Infinity;
        for(let k=0;k<labels.length;k++) if(labels[k]===mainland){
          const x=k%N,y=Math.floor(k/N),d=(x/N-u)**2+(y/N-v)**2;
          if(d<nearest&&centres.every(c=>(c.x-x)**2+(c.y-y)**2>(N*.16)**2)){
            nearest=d;best={id,x,y,patchFit:affinity(id,w.biomeAt(x,y))};
          }
        }
      }
      if(!best) throw new Error('Insufficient connected land for '+id);
      centres.push(best);
    }
    return centres;
  }
  // GUESS: preferred biome order and normalized zone anchors.
  const prefs={
    aldmere:[.5,.5,'plains','forest'],vellmark:[.5,.16,'snow','hills','tundra'],
    highcairn:[.8,.18,'hills','tundra'],thornwood:[.81,.5,'forest','plains'],
    emberfell:[.8,.8,'badlands','hills','desert'],kharaz:[.5,.83,'desert','badlands'],
    fenmoor:[.21,.79,'swamp','coast','forest','plains'],saltreach:[.16,.5,'coast','plains']
  };
  // opts (the game passes them; the defaults plan an empty world): w = the world to use, taken = [{x,y}] spots already used, home = {x,y} the player's castle
  // with minHome = the least distance from it to a rival capital, gap = least distance between settlements, step = look at every step-th cell (faster).
  function layout(seed,N=384,opts={}){
    const gap=opts.gap||9,step=opts.step||1;
    if(N!==384&&N!==512) throw new RangeError('Expected 384 or 512');
    const w=opts.w||T.generate(seed,N),labels=T.regions(w),sizes=[];
    for(const r of labels) if(r>=0) sizes[r]=(sizes[r]||0)+1;
    const mainland=sizes.indexOf(Math.max(...sizes));
    const centres=chooseCentres(w,labels,mainland);
    const anchors=Object.fromEntries(centres.map(c=>[c.id,c]));
    const groups=Object.fromEntries(Object.keys(prefs).map(id=>[id,[]]));
    for(let i=0;i<labels.length;i++){
      if(labels[i]!==mainland||w.river[i]||w.stream[i]) continue;
      const x=i%N,y=Math.floor(i/N),b=w.biomeAt(x,y);
      if(step>1&&(x%step||y%step)) continue;
      if(x<3||y<3||x>=N-3||y>=N-3||['ocean','mountain','river'].includes(b)) continue;
      const id=zone(x,y,centres),c=anchors[id];
      let river=0;
      if(id==='aldmere') for(const d of [2,4,6,8]){
        if(w.river[i+d]||w.river[i-d]||w.river[i+N*d]||w.river[i-N*d]) river=0.32;
      }
      const central=Math.hypot(x-c.x,y-c.y)/N;
      // sailors want the sea: the sandy ring of an inland lake is not a harbour
      const pond=id==='saltreach'&&b==='coast'&&w.lakes.some(l=>Math.hypot(l.x-x,l.y-y)<l.r*2.6+3);
      groups[id].push({x,y,b,central,fit:pond?0.3:affinity(id,b)+river,near:Infinity});
    }
    // Stock mountains often occur only in the north. Reserve a southeastern
    // scenic cone on high dry land in that case, without carving terrain.
    const natural=w.volcanoes.find(v=>zone(v.x,v.y,centres)==='emberfell');
    const site=groups.emberfell.reduce((best,p)=>{
      const score=w.elev[p.y*N+p.x]+p.fit*1.4-p.central*2;
      return score>best.score?{x:p.x,y:p.y,score}:best;
    },{score:-Infinity});
    const volcano={x:natural?.x??site.x,y:natural?.y??site.y,proposed:!natural};
    const places=[],marshes=[];
    const blocked=new Uint8Array(N*N);
    const block=(x,y,r)=>{for(let j=-r+1;j<r;j++) for(let i=-r+1;i<r;i++)
      if(i*i+j*j<r*r&&w.inside(x+i,y+j)) blocked[(y+j)*N+x+i]=1;};
    for(const t of opts.taken||[]) block(Math.round(t.x),Math.round(t.y),Math.max(gap,11));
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
          if(record.capital&&opts.home&&Math.hypot(p.x-opts.home.x,p.y-opts.home.y)<(opts.minHome||0)) continue;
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
        block(x,y,gap);
      }
    }
    // Mean suitability of actual settlement cells, excluding proposed scenery.
    const fitScores={};
    for(const c of centres){
      const sites=places.filter(p=>p.empire===c.id);
      fitScores[c.id]=sites.reduce((sum,p)=>sum+affinity(c.id,p.biome),0)/sites.length;
      for(const p of sites) p.zoneFit=fitScores[c.id];
    }
    return {places,centres,fitScores,volcano,marshes};
  }
  const api={zone,layout,EMPIRES:Object.keys(prefs),plan:(seed,N)=>layout(seed,N).places};
  if(typeof window!=='undefined') window.WorldPlan=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('../slice/terrain'):window.Terrain,
   typeof module!=='undefined'?require('./lore'):window.RivalLore||window.Lore);
