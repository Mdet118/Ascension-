// Slice terrain: a hand-shaped, asymmetric world made from a seed.
// Elevation first (ridge, hills, coast), then rivers that run downhill, then biomes from height,
// wetness and latitude. Also movement: speed per terrain, and pathfinding that refuses unreachable orders.
// Pure code, no screen. Cells are on a coarse hidden layer; units move freely between them.
(function(root){
'use strict';
const BIOME={ocean:0,coast:1,plains:2,forest:3,desert:4,snow:5,hills:6,mountain:7,river:8,swamp:9,badlands:10,tundra:11};
const NAMES=Object.keys(BIOME);
// Speed multipliers from the design doc (placeholders, tuned in play). 0 = cannot enter.
const SPEED={ocean:0,coast:.9,plains:1,forest:.7,desert:.7,snow:.6,hills:.7,mountain:.4,river:0,swamp:.5,badlands:.6,tundra:.8};
const FORD_SPEED=.5,ROAD_SPEED=1.25;

function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function noise2(seed,n){ // smooth value noise on an n-by-n lattice
  const r=rng(seed),g=[];for(let i=0;i<(n+1)*(n+1);i++)g.push(r());
  return(x,y)=>{const gx=x*n,gy=y*n,ix=Math.min(n-1,Math.floor(gx)),iy=Math.min(n-1,Math.floor(gy));
    const fx=gx-ix,fy=gy-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),w=n+1;
    const a=g[iy*w+ix],b=g[iy*w+ix+1],c=g[(iy+1)*w+ix],d=g[(iy+1)*w+ix+1];
    return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy}}

function generate(seed=7,N=96){
  const n1=noise2(seed,4),n2=noise2(seed+1,9),n3=noise2(seed+2,17),wet=noise2(seed+3,5);
  const R=rng(seed+9);
  // Big worlds (more than 256 cells a side) are a continent, not the small map stretched: the same broad land, plus finer hills and bays, more
  // mountain ranges, lakes and rivers, and wavy climate borders instead of straight ones. Smaller worlds are generated exactly as before.
  const BIG=N>256,n4=BIG?noise2(seed+41,34):null,n5=BIG?noise2(seed+42,64):null,wet2=BIG?noise2(seed+43,14):null,vary=BIG?noise2(seed+44,7):null,vary2=BIG?noise2(seed+45,19):null;
  // a mountain ridge that wanders across the north-west, not straight and not centred
  const ridge=[];let rx=.12+R()*.1,ry=.18+R()*.1;
  for(let i=0;i<14;i++){ridge.push([rx,ry]);rx+=.045+R()*.035;ry+=(R()-.35)*.07}
  // extra ranges for big worlds, as wandering lines: the Emberfell highlands in the south-east, a spine between the centre and the east, low ranges west and south
  const RANGES=[];if(BIG){const RR=rng(seed+47),walk=(x,y,a,n,st,w,h)=>{const p=[[x,y]];for(let i=0;i<n;i++){a+=(RR()-.5)*.9;x+=Math.cos(a)*st;y+=Math.sin(a)*st;p.push([x,y])}RANGES.push({p,w,h})};
    walk(.66+RR()*.03,.66+RR()*.03,.25,5,.045,.055,.52);walk(.55+RR()*.03,.28,1.25,5,.045,.036,.42);walk(.1+RR()*.03,.62,.2,4,.04,.034,.4);walk(.33,.9,-.35,4,.04,.034,.36)}
  const elev=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/(N-1),v=y/(N-1);
    let e=.5*n1(u,v)+.3*n2(u,v)+.2*n3(u,v);
    if(BIG)e+=(n3(u*.9+.05,v*.9+.05)-.5)*.16+(n4(u,v)-.5)*.13+(n5(u,v)-.5)*.05;
    // land mass: higher inland, sea to the east and a bay in the south
    const coast=1-Math.pow(u,2.4)*.9-Math.max(0,(v-.78))*1.6*(.4+.6*n1(u+.3,v));
    e=e*.55+coast*.55-.1;
    let d=9;for(const[px,py]of ridge)d=Math.min(d,Math.hypot(u-px,v-py));
    e+=Math.max(0,.17-d)*2.6*(BIG?.62+.6*n3(u,v)+.3*(n4(u,v)-.5):1);
    if(BIG){const wv=v+(n3(v,u)-.5)*.1,west=Math.max(0,.075+.05*n3(v,.3)-u)*Math.max(0,1-Math.pow(Math.abs(wv-.5)/.27,4));e-=west*6;e-=.13*Math.max(0,1-Math.hypot(u-.2,(v-.82)*1.15)/.23)}   // a western sea with bays (Saltreach), and low ground in the south-west (the fens)
    if(BIG)for(const r of RANGES){let q=9;for(let i=0;i<r.p.length-1;i++){const[ax,ay]=r.p[i],[bx,by]=r.p[i+1],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((u-ax)*dx+(v-ay)*dy)/(dx*dx+dy*dy)));q=Math.min(q,Math.hypot(u-ax-dx*t,v-ay-dy*t))}
      const rq=q*(.75+.5*n4(u,v));if(rq<r.w)e+=(1-rq/r.w)*r.h*(.65+.7*n3(v,u))}
    elev[y*N+x]=e;
  }
  const sea=.30;
  // inland lakes: bowls carved into the land (kept away from the mountain ridge)
  const LR=rng(seed+31),lakes=[];
  for(let t=0;t<(BIG?400:60)&&lakes.length<(BIG?Math.round(N/20):Math.max(3,Math.round(N/24)));t++){const u=.15+LR()*.6,v=.2+LR()*.65,x=Math.round(u*(N-1)),y=Math.round(v*(N-1)),r=BIG?N*(.011+LR()*LR()*.03):N*(.025+LR()*.03);
    let d=9;for(const[px,py]of ridge)d=Math.min(d,Math.hypot(u-px,v-py));
    if(d<.2||elev[y*N+x]<sea+.1||elev[y*N+x]>.7||lakes.some(l=>Math.hypot(l.x-x,l.y-y)<N*(BIG?.09:.14)))continue;
    lakes.push({x,y,r});
    const span=Math.ceil(r*2.7);
    for(let j=Math.max(0,y-span);j<Math.min(N,y+span);j++)for(let i=Math.max(0,x-span);i<Math.min(N,x+span);i++){
      const dd=Math.hypot(i-x,j-y);let e=elev[j*N+i];
      const fq=dd/(r*2.6);if(fq<1){const f=1-fq,sm=f*f*(3-2*f);e=e*(1-sm)+(sea+.045)*sm}        // ease the land down to a low basin first, so the lake is not a pit
      const q=dd/(r*1.4);if(q<1){const f=1-q,sm=f*f*(3-2*f);e=e*(1-sm)+(sea-.04)*sm}
      elev[j*N+i]=e}}
  // plateaus: in mesa country the land climbs in flat steps with short cliff walls between them
  {const pl=noise2(seed+5,5),STEP=.12;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=y*N+x,e=elev[k],g=pl(x/(N-1),y/(N-1));
    const th=y/(N-1)>.62?.4:.56;if(e<sea+.12||e>.92||g<th)continue;const wgt=Math.min(1,(g-th)/.06),t=e/STEP,fl=Math.floor(t),fr=t-fl,sm=Math.max(0,Math.min(1,(fr-.78)/.22)),q=(fl+sm*sm*(3-2*sm))*STEP;
    elev[k]=e*(1-wgt)+q*wgt}}
  // rivers: start at high points, follow the steepest way down to the sea
  const river=new Uint8Array(N*N),ford=new Uint8Array(N*N),riverChains=[];
  const starts=[];for(let i=0;i<(BIG?6000:400)&&starts.length<(BIG?14:4);i++){const x=Math.floor(R()*N),y=Math.floor(R()*N),e=elev[y*N+x];
    if(e>.6&&e<1.1&&starts.every(([a,b])=>Math.hypot(a-x,b-y)>N*(BIG?.085:.2)))starts.push([x,y])}
  for(const[sx,sy]of starts){let x=sx,y=sy,steps=0;const seen=new Set(),cells=[];let reached=false;
    while(steps++<N*3){const k=y*N+x;if(elev[k]<sea){reached=true;break}if(seen.has(k))break;seen.add(k);cells.push(k);
      let bx=-1,by=-1,be=Infinity;
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const nx=x+dx,ny=y+dy;
        if(nx<0||ny<0||nx>=N||ny>=N||seen.has(ny*N+nx))continue;const e=elev[ny*N+nx];if(e<be){be=e;bx=nx;by=ny}}
      if(bx<0)break;x=bx;y=by}
    if(reached){for(const k of cells)river[k]=1;riverChains.push(cells.concat([y*N+x]))}}
  // fords every so often along each river
  let run=0;for(let i=0;i<N*N;i++){if(river[i]){run++;if(run%11===5)ford[i]=1}}
  const biome=new Uint8Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const k=y*N+x,e=elev[k],U=x/(N-1),Y=y/(N-1),v=BIG?Y+(vary(U,Y)-.5)*.16+(vary2(U,Y)-.5)*.05:Y,w=BIG?wet(U,Y)*.72+wet2(U,Y)*.28+(vary2(Y,U)-.5)*.08+.34*Math.max(0,1-Math.hypot(U-.19,(Y-.82)*1.1)/.27):wet(U,Y);
    let b;
    if(e<sea)b=BIOME.ocean;
    else if(e<sea+.035)b=BIOME.coast;
    else if(e>.98)b=BIOME.mountain;
    else if(e>.8)b=BIOME.hills;
    else if(v<.2&&e>.45)b=BIOME.snow;                       // cold north
    else if(v>.7&&w<.42)b=BIOME.desert;                     // dry south
    else if(w>.52)b=BIOME.forest;
    else b=BIOME.plains;
    if(b===BIOME.desert&&e>.5)b=BIOME.badlands;                                     // red mesa country inland
    else if((b===BIOME.plains||b===BIOME.forest)&&e<sea+.16&&w>.5&&v>.25)b=BIOME.swamp;  // wet lowlands
    else if((b===BIOME.plains||b===BIOME.forest)&&v<.3&&e>.4)b=BIOME.tundra;           // cold, thin ground south of the snow
    if(river[k]&&b!==BIOME.ocean)b=BIOME.river;
    biome[k]=b;
  }
  // Streams and ponds are scenery only (a separate random stream, so the world itself never changes): thin creeks start high
  // in the mountains and run downhill until they meet a river or the sea, leaving ponds where they hollow out.
  const SR=rng((seed^0x5bd1e995)>>>0),stream=new Uint8Array(N*N),fall=new Uint8Array(N*N),ponds=[],links=[],streamChains=[];
  {const hi=[];for(let i=0;i<N*N;i++)if(elev[i]>.92&&biome[i]===BIOME.mountain)hi.push(i);
   const want=Math.min(hi.length,BIG?60:26);
   for(let n=0;n<want;n++){let k=hi[Math.floor(SR()*hi.length)],x=k%N,y=(k/N)|0,len=0;const seen=new Set(),chain=[];
     while(len++<70){const c=y*N+x;if(seen.has(c))break;seen.add(c);if(elev[c]<sea||river[c]){if(chain.length)chain.push(c);break}stream[c]=1;chain.push(c);
       let bx=-1,by=-1,be=elev[c]+.002;
       for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=N||ny>=N||seen.has(ny*N+nx))continue;const e=elev[ny*N+nx];if(e<be){be=e;bx=nx;by=ny}}
       if(bx<0){if(len>12&&elev[c]>sea+.04)ponds.push({x:x+.5,y:y+.5,r:1.1+SR()*.9});break}
       if(elev[c]-be>.045)fall[c]=1; // a steep drop: a small waterfall
       links.push([c,by*N+bx]);x=bx;y=by}
     if(chain.length>1)streamChains.push(chain)}}
  // oases: a pond and a few palms in the middle of the desert
  {const ds=[];for(let i=0;i<N*N;i++)if(biome[i]===BIOME.desert)ds.push(i);
   for(let n=0;n<3&&ds.length;n++){const k=ds[Math.floor(SR()*ds.length)],x=k%N,y=(k/N)|0;if(ponds.some(p=>p.kind==='oasis'&&Math.hypot(p.x-x,p.y-y)<N*.15))continue;ponds.push({x:x+.5,y:y+.5,r:1.5,kind:'oasis'})}}
  // frozen ponds: scenery in the cold north (snow and tundra), drawn as pale ice. A separate list so `ponds` stays as it was.
  const icePonds=[];
  {const cold=[];for(let i=0;i<N*N;i++){const b=biome[i];if((b===BIOME.snow||b===BIOME.tundra)&&elev[i]>sea+.08&&elev[i]<.75)cold.push(i)}
   for(let t=0;t<200&&icePonds.length<5&&cold.length;t++){const k=cold[Math.floor(SR()*cold.length)],x=k%N,y=(k/N)|0,r=1.7+SR()*1.1;
     let ok=x>4&&y>4&&x<N-5&&y<N-5&&!icePonds.some(q=>Math.hypot(q.x-x,q.y-y)<N*.12);
     for(let j=-3;ok&&j<=3;j++)for(let i=-3;i<=3;i++){const c=(y+j)*N+x+i;if(river[c]||stream[c]||biome[c]===BIOME.ocean||biome[c]===BIOME.mountain||biome[c]===BIOME.hills||Math.abs(elev[c]-elev[k])>.09){ok=false;break}}
     if(ok)icePonds.push({x:x+.5,y:y+.5,r})}}
  // volcano candidates (scenery, 7z-5): high mountain cells well inside the map with mostly mountain around them. The game picks the
  // first one that keeps clear of every place; the cone itself is only added to the drawn height, never to elev (the world is unchanged).
  const volcanoes=[];
  {const hi=[];for(let y=10;y<N-10;y++)for(let x=10;x<N-10;x++){const k=y*N+x;if(biome[k]!==BIOME.mountain||elev[k]<.95)continue;
     let m=0,t=0;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){t++;const b=biome[(y+j)*N+x+i];if(b===BIOME.mountain||b===BIOME.hills)m++;if(river[(y+j)*N+x+i])m-=3}
     if(m/t>=.75)hi.push(k)}
   for(let t=0;t<60&&volcanoes.length<6&&hi.length;t++){const k=hi[Math.floor(SR()*hi.length)],x=k%N,y=(k/N)|0;
     if(volcanoes.some(v=>Math.hypot(v.x-x-.5,v.y-y-.5)<12))continue;volcanoes.push({x:x+.5,y:y+.5,r:5.5+SR()*1.5})}}
  // canyon candidates (scenery, 7z-6): winding gorges walked through the dry country (badlands and desert), as float points one cell
  // apart. Like the volcano they only change the DRAWN height; the game drops any stretch that comes near a place.
  const canyons=[];
  {const dry=[];for(let y=8;y<N-8;y++)for(let x=8;x<N-8;x++){const b=biome[y*N+x];if(b===BIOME.badlands)dry.push(y*N+x)}
   for(let t=0;t<40&&canyons.length<3&&dry.length;t++){const k=dry[Math.floor(SR()*dry.length)];let x=k%N+.5,y=((k/N)|0)+.5,a=SR()*6.283,turn=(SR()-.5)*.2;const pts=[[x,y]];
     if(canyons.some(c=>c.pts.some(p=>Math.hypot(p[0]-x,p[1]-y)<16)))continue;
     for(let i=0;i<46;i++){turn=turn*.8+(SR()-.5)*.22;a+=turn;x+=Math.cos(a);y+=Math.sin(a);const cx=Math.floor(x),cy=Math.floor(y);
       if(cx<6||cy<6||cx>=N-6||cy>=N-6)break;const b=biome[cy*N+cx];if((b!==BIOME.badlands&&b!==BIOME.desert)||river[cy*N+cx])break;
       if(canyons.some(c=>c.pts.some(p=>Math.hypot(p[0]-x,p[1]-y)<10)))break;pts.push([x,y])}
     if(pts.length>=18)canyons.push({pts,w:1.4+SR()*.5})}}
  return {N,seed,elev,biome,river,ford,sea,ridge,lakes,stream,fall,ponds,icePonds,volcanoes,canyons,links,riverChains,streamChains,
    biomeAt:(x,y)=>NAMES[biome[y*N+x]],
    inside:(x,y)=>x>=0&&y>=0&&x<N&&y<N};
}

function cellSpeed(w,x,y,road){
  if(!w.inside(x,y))return 0;
  const k=y*w.N+x,name=NAMES[w.biome[k]];
  if(name==='river')return w.ford[k]?FORD_SPEED:0;
  let sp=SPEED[name];if(road&&road[k])sp=Math.max(sp,ROAD_SPEED);
  return sp;
}

// Connected-region labels (walking only), so an order to an unreachable place is refused at once.
// Connected land regions. Without roads the answer is cached on the world (findPath asks for it on every call, which on a
// 192 x 192 map cost seconds at start-up); connect() clears the cache because it carves passes and fords.
function regions(w,road){
  if(!road&&w._lab)return w._lab;
  const N=w.N,lab=new Int32Array(N*N).fill(-1);let id=0;
  for(let s=0;s<N*N;s++){
    if(lab[s]>=0||cellSpeed(w,s%N,(s/N)|0,road)<=0)continue;
    const q=[s];lab[s]=id;
    while(q.length){const k=q.pop(),x=k%N,y=(k/N)|0;
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;
        if(cellSpeed(w,nx,ny,road)>0&&lab[ny*N+nx]<0){lab[ny*N+nx]=id;q.push(ny*N+nx)}}}
    id++}
  if(!road)w._lab=lab;
  return lab;
}

// Make sure two places can be walked between: carve a pass or ford if the land splits them.
function connect(w,a,b){
  const lab=regions(w);if(lab[a.y*w.N+a.x]>=0&&lab[a.y*w.N+a.x]===lab[b.y*w.N+b.x])return false;
  let x=a.x,y=a.y;
  while(x!==b.x||y!==b.y){
    x+=Math.sign(b.x-x);y+=Math.sign(b.y-y);const k=y*w.N+x,name=NAMES[w.biome[k]];
    w._lab=null;w._sp=null;
    if(name==='river')w.ford[k]=1;
    else if(name==='ocean'||name==='mountain'){w.biome[k]=BIOME.hills;w.elev[k]=Math.min(w.elev[k],.8)}}
  return true;
}

// Cost-based pathfinding over the coarse layer. Returns null when no route exists.
// The nearest cell an army can stand on, looking outward a few cells. Orders aimed at a river or an army
// standing at the water's edge end beside it instead of failing, and an army whose rounded position falls
// in a river cell still gets a route out.
function nearestWalkable(w,p,road,maxR=4){
  const x0=Math.round(p.x),y0=Math.round(p.y);if(cellSpeed(w,x0,y0,road)>0)return{x:x0,y:y0};
  let best=null,bd=1e9;
  for(let r=1;r<=maxR&&!best;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=x0+dx,y=y0+dy;
    if(cellSpeed(w,x,y,road)>0){const d=Math.hypot(x-p.x,y-p.y);if(d<bd){bd=d;best={x,y}}}}
  return best;
}
// Walking speed of every cell without roads, cached beside the region labels (connect() clears both). Looking a cell up here is
// far cheaper than cellSpeed(), which goes through the biome names.
function speeds(w){if(w._sp)return w._sp;const N=w.N,sp=new Float64Array(N*N);for(let k=0;k<N*N;k++)sp[k]=cellSpeed(w,k%N,(k/N)|0);return w._sp=sp}
const speedAt=(w,sp,x,y,road)=>{const N=w.N;if(!(x>=0&&y>=0&&x<N&&y<N))return 0;const k=y*N+x,s=sp[k];return road&&road[k]&&s<ROAD_SPEED&&w.biome[k]!==BIOME.river?ROAD_SPEED:s};
// Both ends of a trip, snapped to ground an army can stand on; null when no route joins them. Roads only ever ADD walkable cells, so
// two cells joined without roads are joined with them: the cached labels answer nearly every question and the road labels are the rare fallback.
function ends(w,from,to,road,opts){
  from=nearestWalkable(w,from,road);to=opts&&opts.snapTo?nearestWalkable(w,to,road):(cellSpeed(w,to.x,to.y,road)>0?to:null);if(!from||!to)return null;
  const a=from.y*w.N+from.x,b=to.y*w.N+to.x;let lab=regions(w);
  if(lab[a]<0||lab[a]!==lab[b]){if(!road)return null;lab=regions(w,road);if(lab[a]!==lab[b])return null}
  return{from,to}}
// "Can an army get there at all?" Gives the same yes or no as findPath, without searching for the route.
function reachable(w,from,to,road,opts){return!!ends(w,from,to,road,opts)}

// Search scratch space, shared by every call and reused (a stamp marks which cells this search has touched), so a search allocates nothing per cell.
let SC=null,stamp=0;
function scratch(n){if(!SC||SC.n<n)SC={n,g:new Float64Array(n),prev:new Int32Array(n),seen:new Int32Array(n),done:new Int32Array(n)},stamp=0;
  if(++stamp>2147483000){SC.seen.fill(0);SC.done.fill(0);stamp=1}return SC}
// A* over the cells with a binary heap. The estimate is the 8-way (octile) distance at the best speed there is (1, or a road's 1.25), which never
// overestimates, so the route is the cheapest one. A player order must name a place that can be stood on; a chase (opts.snapTo) may aim at an army at the water's edge.
function search(w,from,to,road,opts){
  const e=ends(w,from,to,road,opts);if(!e)return null;
  const N=w.N,sp=speeds(w),biome=w.biome,RV=BIOME.river,start=e.from.y*N+e.from.x,tx=e.to.x,ty=e.to.y,goal=ty*N+tx,hs=1/(road?ROAD_SPEED:1),D=Math.SQRT2;
  const{g,prev,seen,done}=scratch(N*N),id=stamp,F=[],Q=[];                                          // F, Q: heap of estimated cost and cell
  const at=k=>{const s=sp[k];return road&&road[k]&&s<ROAD_SPEED&&biome[k]!==RV?ROAD_SPEED:s};
  const push=(f,k)=>{let i=F.length;F.push(f);Q.push(k);while(i>0){const p=(i-1)>>1;if(F[p]<=f)break;F[i]=F[p];Q[i]=Q[p];i=p}F[i]=f;Q[i]=k};
  const pop=()=>{const top=Q[0],f=F.pop(),k=Q.pop(),n=F.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&F[c+1]<F[c])c++;if(F[c]>=f)break;F[i]=F[c];Q[i]=Q[c];i=c}F[i]=f;Q[i]=k}return top};
  g[start]=0;prev[start]=-1;seen[start]=id;push(0,start);
  while(F.length){
    const k=pop();if(done[k]===id)continue;done[k]=id;if(k===goal)break;
    const x=k%N,y=(k/N)|0,gk=g[k],l=x>0?at(k-1):0,r=x<N-1?at(k+1):0,u=y>0?at(k-N):0,d=y<N-1?at(k+N):0;
    for(let i=0;i<8;i++){let nk,s,len=1;
      if(i<4){if(i===0){nk=k-1;s=l}else if(i===1){nk=k+1;s=r}else if(i===2){nk=k-N;s=u}else{nk=k+N;s=d}if(s<=0)continue}
      else{const h=i&1?r:l,v=i<6?u:d;if(h<=0||v<=0)continue;nk=k+(i&1?1:-1)+(i<6?-N:N);s=at(nk);if(s<=0)continue;len=D}   // no cutting corners
      if(done[nk]===id)continue;const c=gk+len/s;
      if(seen[nk]!==id||c<g[nk]){seen[nk]=id;g[nk]=c;prev[nk]=k;const ax=Math.abs(nk%N-tx),ay=Math.abs(((nk/N)|0)-ty);push(c+(ax>ay?ax+(D-1)*ay:ay+(D-1)*ax)*hs,nk)}}}
  if(done[goal]!==id)return null;
  const path=[];for(let k=goal;k>=0;k=prev[k])path.push({x:k%N,y:(k/N)|0});
  return{path:path.reverse(),cost:g[goal]};
}
function findPath(w,from,to,road,opts){const r=search(w,from,to,road,opts);return r?smooth(w,r.path,road):null}
const routeCost=(w,from,to,road,opts)=>{const r=search(w,from,to,road,opts);return r?r.cost:Infinity};   // cost of the cell route: seconds of walking at base speed 1
// Drop waypoints that a straight walk can already reach, so armies do not zig-zag along the grid. A shortcut is only taken when it is no slower than
// the cells it replaces (cutting a corner off a road could lose the road's speed and make the march longer).
function smooth(w,p,road){
  const out=[p[0]],sp=speeds(w),cum=[0];let i=0;
  for(let k=1;k<p.length;k++)cum.push(cum[k-1]+Math.hypot(p[k].x-p[k-1].x,p[k].y-p[k-1].y)*(.5/speedAt(w,sp,p[k-1].x,p[k-1].y,road)+.5/speedAt(w,sp,p[k].x,p[k].y,road)));
  while(i<p.length-1){let j=p.length-1;
    while(j>i+1&&!straight(w,p[i],p[j],road,sp,cum[j]-cum[i]))j--;
    out.push(p[j]);i=j}
  return out;
}
// Walks the exact cells the line crosses (a unit is in the cell nearest to it), so no corner of water or cliff can slip between samples.
function straight(w,a,b,road,sp,most){
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),sx=Math.sign(dx),sy=Math.sign(dy),tx=sx?1/Math.abs(dx):Infinity,ty=sy?1/Math.abs(dy):Infinity,need=speedAt(w,sp,a.x,a.y,road)*.8;
  let x=a.x,y=a.y,mx=tx/2,my=ty/2,at=0,t=0;
  for(;;){const v=speedAt(w,sp,x,y,road);if(v<=0||v<need)return false;const next=Math.min(mx,my,1);t+=(next-at)*len/v;if(t>most*1.001+.02)return false;at=next;if(at>=1-1e-12)return true;
    if(Math.abs(mx-my)<1e-9){if(speedAt(w,sp,x+sx,y,road)<=0||speedAt(w,sp,x,y+sy,road)<=0)return false;x+=sx;y+=sy;mx+=tx;my+=ty}   // exactly through a corner: both sides must be passable
    else if(mx<my){x+=sx;mx+=tx}else{y+=sy;my+=ty}}
}
// Travel time in cells-per-second at speed 1; also gives the speed breakdown shown to the player.
function travelTime(w,path,baseSpeed,road){
  let t=0;const parts={};
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],len=Math.hypot(b.x-a.x,b.y-a.y),st=Math.ceil(len*4);
    for(let s=0;s<st;s++){const f=(s+.5)/st,x=Math.round(a.x+(b.x-a.x)*f),y=Math.round(a.y+(b.y-a.y)*f),sp=cellSpeed(w,x,y,road)||.01;
      const dt=len/st/(baseSpeed*sp);t+=dt;const nm=NAMES[w.biome[y*w.N+x]];parts[nm]=(parts[nm]||0)+dt}}
  return {seconds:t,byTerrain:parts};
}
// Free movement along a path: position after the army has travelled for dt seconds.
function advance(w,path,progress,dt,baseSpeed,road){
  let i=progress.seg,f=progress.f;
  // walk in small slices so the speed under the army is read as it moves, like travelTime does
  while(dt>1e-9&&i<path.length-1){
    const a=path[i],b=path[i+1],len=Math.hypot(b.x-a.x,b.y-a.y)||1e-9;
    const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f,sp=cellSpeed(w,Math.round(x),Math.round(y),road)||.01;
    const slice=Math.min(dt,.05),step=baseSpeed*sp*slice/len;
    if(f+step>=1){dt-=(1-f)*len/(baseSpeed*sp);i++;f=0}else{f+=step;dt-=slice}}
  const done=i>=path.length-1,a=path[Math.min(i,path.length-1)],b=path[Math.min(i+1,path.length-1)];
  return {seg:i,f,done,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
}

const Terrain={BIOME,NAMES,SPEED,generate,cellSpeed,regions,connect,reachable,findPath,routeCost,nearestWalkable,travelTime,advance,rng};
if(typeof module!=='undefined'&&module.exports)module.exports=Terrain;else root.Terrain=Terrain;
})(typeof globalThis!=='undefined'?globalThis:this);
