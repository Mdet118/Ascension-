// Route-finding for bigger maps (map expansion step 1): the heap search must find routes exactly as cheap as a plain reference search, answer
// "can I get there" the same way findPath does, never cross water, and touch few enough cells to stay quick at 384 and 512 cells a side.
const assert=require('node:assert/strict'),T=require('../slice/terrain');
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++};
const near=(a,b)=>Math.abs(a-b)<=1e-6*Math.max(1,a,b);
// reference: Dijkstra written straight from the movement rules (8 ways, no cutting corners, cost = length / speed of the cell entered), no estimate, no shared code
function refCosts(w,from,road){const N=w.N,g=new Float64Array(N*N).fill(Infinity),B=[];const put=(c,k)=>{const b=Math.floor(c*4);(B[b]=B[b]||[]).push([c,k])};
  g[from.y*N+from.x]=0;put(0,from.y*N+from.x);
  for(let b=0;b<B.length;b++)for(let i=0;B[b]&&i<B[b].length;i++){const[c,k]=B[b][i];if(c>g[k])continue;const x=k%N,y=(k/N)|0;
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;const s=T.cellSpeed(w,x+dx,y+dy,road);if(s<=0)continue;
      if(dx&&dy&&(T.cellSpeed(w,x+dx,y,road)<=0||T.cellSpeed(w,x,y+dy,road)<=0))continue;
      const nc=c+Math.hypot(dx,dy)/s,nk=(y+dy)*N+x+dx;if(nc<g[nk]-1e-12){g[nk]=nc;put(nc,nk)}}}
  return g}
const cells=(w,R,c)=>{const out=[];while(out.length<c){const x=Math.floor(R()*w.N),y=Math.floor(R()*w.N);if(T.cellSpeed(w,x,y)>0)out.push({x,y})}return out};
for(const seed of[7,11,23]){const w=T.generate(seed,128),N=w.N,R=T.rng(seed*31),road=new Uint8Array(N*N);
  for(let i=0;i<N*N;i++)if(!w.river[i]&&T.cellSpeed(w,i%N,(i/N)|0)>0&&R()<.08)road[i]=1;
  for(const from of cells(w,R,4))for(const rd of[undefined,road]){const g=refCosts(w,from,rd);
    for(const to of cells(w,R,25)){const cost=T.routeCost(w,from,to,rd),want=g[to.y*N+to.x],p=T.findPath(w,from,to,rd);
      ok(want===Infinity?cost===Infinity:near(cost,want),'cheapest route '+seed+': '+cost+' vs '+want);
      ok(!!p===(want<Infinity),'a route exactly when one exists');ok(T.reachable(w,from,to,rd)===!!p,'reachable() agrees with findPath');
      if(p){ok(p[0].x===from.x&&p[0].y===from.y&&p[p.length-1].x===to.x&&p[p.length-1].y===to.y,'starts and ends where asked');
        let dry=true;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],m=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*8);for(let s=0;s<=m;s++)if(T.cellSpeed(w,Math.round(a.x+(b.x-a.x)*s/m),Math.round(a.y+(b.y-a.y)*s/m),rd)<=0)dry=false}
        ok(dry,'the walked line never enters water')}}}
  // odd ends: water is refused, a chase snaps to the shore, off the map is refused
  const sea=[...w.biome].findIndex((b,i)=>T.NAMES[b]==='ocean'&&T.nearestWalkable(w,{x:i%N,y:(i/N)|0})),s={x:sea%N,y:(sea/N)|0},c=cells(w,R,1)[0];
  ok(T.findPath(w,c,s)===null&&!T.reachable(w,c,s),'water is refused');ok(!!T.findPath(w,c,s,undefined,{snapTo:true})===T.reachable(w,c,s,undefined,{snapTo:true}),'snapTo agrees');
  ok(T.findPath(w,c,{x:-3,y:5})===null&&!T.reachable(w,c,{x:N+4,y:5}),'off the map is refused');ok(T.findPath(w,c,c).length===1,'already there')}
// carving a pass after searches have run must be seen by the next search (cached speeds and labels are dropped)
{let w,a=null,b=null;for(let seed=1;seed<60&&!b;seed++){w=T.generate(seed,96);const lab=T.regions(w);a=null;for(let i=0;i<lab.length&&!b;i++)if(lab[i]>=0){if(!a)a={i,x:i%96,y:(i/96)|0};else if(lab[i]!==lab[a.i])b={x:i%96,y:(i/96)|0}}}
  ok(a&&b,'two lands apart');ok(!T.findPath(w,a,b),'no way across yet');T.connect(w,a,b);ok(!!T.findPath(w,a,b)&&T.reachable(w,a,b),'the carved pass is used at once')}
// worlds of different sizes share the scratch space without mixing
{const A=T.generate(7,96),B=T.generate(7,192),R=T.rng(5),pa=cells(A,R,2),pb=cells(B,R,2),x=JSON.stringify([T.findPath(A,pa[0],pa[1]),T.findPath(B,pb[0],pb[1])]);
  for(let i=0;i<3;i++)ok(JSON.stringify([T.findPath(A,pa[0],pa[1]),T.findPath(B,pb[0],pb[1])])===x,'same answer every time')}
// speed. Generous limits so a busy machine does not fail it; the old search averaged 217 ms (384) and 825 ms (512) here.
for(const[N,limit]of[[192,20],[384,60],[512,110]]){const w=T.generate(7,N),R=T.rng(9),c=cells(w,R,80);T.findPath(w,c[0],c[1]);const t=process.hrtime.bigint();
  for(let i=0;i<80;i+=2)T.findPath(w,c[i],c[i+1]);const ms=Number(process.hrtime.bigint()-t)/40e6;console.log(N+' cells: '+ms.toFixed(2)+' ms a route');ok(ms<limit,N+' routes are quick: '+ms)}
console.log('fast-paths: '+n+' checks passed');
