// The painted 2.5D ground, in tiles (map expansion step 2). The whole world used to be painted as one picture at start-up; that cost grows with the
// area (13 s and about 200 MB of buffers on the 192 map in the test browser, four times that at 384). Now the ground is cut into tiles of 32 x 32
// cells. Only tiles on or beside the screen are painted, a few milliseconds per frame, nearest to the middle first, and at most POOL of them are kept.
// Everything a pixel shows depends only on its position in the world and on neighbours within MARG pixels, so tiles meet without seams:
//   1 geometry  (warped position, height, water, canyon and volcano shape) for the tile plus a margin
//   2 colour    (biomes, grass grain, rock, canyon bands, lava, water)
//   3 ink       (rivers, creeks, ponds, trails, ice, bridges, foam) drawn as shapes on a layer and blurred once per pass
//   4 project   (tilt, lift by height, snow, territory wash, cliff faces) into a picture that is transparent above the land
// Tiles are drawn north to south, so a tile's hills cover the tile behind them exactly as in one big painting.
// Until a tile is ready a soft low-detail picture of the world shows in its place, and heights come from a per-cell grid.
(function(root){
'use strict';
const RES=8,TILT=.66,HGT=6.5,HMAX=HGT*1.25,TS=32,TP=TS*RES,APR=4,MARG=APR+16,W=TP+2*MARG,OW=TP+2*APR,HEAD=14,OFF=HEAD*RES,OH=Math.ceil(TP*TILT)+OFF+8,HR=4,HT=TS*HR+1;
// HEAD: room above a tile's flat place for its highest peaks (cells; the top of the range is about 1.9 high, 12.4 cells of lift)
const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>13))*1274126177|0;return((h^(h>>16))&1023)/1023};
// smooth value noise (no hard blocks): used to warp biome edges and add soft ground texture
const vnoise=(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
  return(hash(x0,y0)*(1-sx)+hash(x0+1,y0)*sx)*(1-sy)+(hash(x0,y0+1)*(1-sx)+hash(x0+1,y0+1)*sx)*sy};
const clamp01=v=>v<0?0:v>1?1:v;

// opts: T terrain, w world, COL biome colours, keep() places+sites+nodes to keep clear of the volcano and canyons, places() for trails and ice, POOL tiles kept
function create(o){
const T=o.T,w=o.w,N=w.N,COL=o.COL,GW=N*RES,NT=Math.ceil(N/TS),POOL=o.pool||96,NM=T.NAMES,BI=T.BIOME;
const inBox=(b,x0,y0,x1,y1)=>b[0]<=x1&&b[2]>=x0&&b[1]<=y1&&b[3]>=y0;
const boxOf=(P,pad)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of P){if(p[0]<a)a=p[0];if(p[0]>c)c=p[0];if(p[1]<b)b=p[1];if(p[1]>d)d=p[1]}return[a-pad,b-pad,c+pad,d+pad]};
const elevAt=(x,y)=>{let x0=Math.floor(x),y0=Math.floor(y);const fx=x-x0,fy=y-y0,x1=x0+1<0?0:x0+1>N-1?N-1:x0+1,y1=y0+1<0?0:y0+1>N-1?N-1:y0+1;x0=x0<0?0:x0>N-1?N-1:x0;y0=y0<0?0:y0>N-1?N-1:y0;const E=w.elev;
  return E[y0*N+x0]*(1-fx)*(1-fy)+E[y0*N+x1]*fx*(1-fy)+E[y1*N+x0]*(1-fx)*fy+E[y1*N+x1]*fx*fy};
const gridAt=(G,x,y)=>{let x0=Math.floor(x),y0=Math.floor(y);const fx=x-x0,fy=y-y0,x1=x0+1<0?0:x0+1>N-1?N-1:x0+1,y1=y0+1<0?0:y0+1>N-1?N-1:y0+1;x0=x0<0?0:x0>N-1?N-1:x0;y0=y0<0?0:y0>N-1?N-1:y0;
  return G[y0*N+x0]*(1-fx)*(1-fy)+G[y0*N+x1]*fx*(1-fy)+G[y1*N+x0]*(1-fx)*fy+G[y1*N+x1]*fx*fy};

// ---- world-wide shapes, worked out once (cheap: they are lists, not pictures)
// volcano (7z-5, scenery): of the candidates from terrain.js, the one that can be biggest while its foot keeps 3 cells clear of every
// place, site and ruin and its blend zone stays off rivers (radius 4.5 at least). Its cone is added to the drawn height only, so movement and the world stay exactly as they were.
const VOLC=(()=>{const all=o.keep();let best=null;
  for(const v of(w.volcanoes||[])){const cl=Math.min(...all.map(p=>Math.hypot(p.x+.5-v.x,p.y+.5-v.y)));let rd=1e9;for(const ch of w.riverChains||[])for(const k of ch){const d=Math.hypot(k%N+.5-v.x,(k/N|0)+.5-v.y);if(d<rd)rd=d}
    const r=Math.min(v.r,cl-3,rd/1.3-.5);if(r>=4.5&&(!best||r>best.r))best={x:v.x,y:v.y,r}}
  return best})();
const volcAt=(x,y)=>VOLC?Math.hypot(x-VOLC.x,(y-VOLC.y)*1.08)/VOLC.r:9;   // 0 at the crater, 1 at the foot
// canyons (7z-6, scenery): the terrain.js gorges minus any stretch within 4 cells of a place, site or ruin (or on the volcano), rounded by corner cutting.
const CANY=(()=>{const all=o.keep(),out=[];
  for(const c of(w.canyons||[])){let run=[];const flush=()=>{if(run.length>=10)out.push({pts:run,w:c.w});run=[]};
    for(const p of c.pts){if(all.some(q=>Math.hypot(q.x+.5-p[0],q.y+.5-p[1])<4+c.w)||volcAt(p[0],p[1])<1.4)flush();else run.push(p)}flush()}
  for(const c of out){let P=c.pts;for(let r=0;r<2;r++){const Q=[P[0]];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];Q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}Q.push(P[P.length-1]);P=Q}c.pts=P;c.box=boxOf(P,c.w*1.6+1)}
  return out})();
// distance to the nearest canyon centre line divided by the canyon's half-width (0 on the floor line, 1 at the rim), for every ground pixel of a window
// at (ox,oy), W2 pixels wide. CS marks the near (south) side, which is stretched into a long slope you can see down; the far side stays a cliff.
function canyonRaster(CD,CS,ox,oy,W2,H2){let any=false;
  for(const c of CANY){if(!inBox(c.box,ox/RES,oy/RES,(ox+W2)/RES,(oy+H2)/RES))continue;const P=c.pts,ext=Math.ceil(c.w*1.6*RES);
    for(let i=0;i<P.length-1;i++){const[ax,ay]=P[i],[bx,by]=P[i+1],x0=Math.max(0,ox,Math.floor(Math.min(ax,bx)*RES)-ext),x1=Math.min(GW-1,ox+W2-1,Math.ceil(Math.max(ax,bx)*RES)+ext),y0=Math.max(0,oy,Math.floor(Math.min(ay,by)*RES)-ext),y1=Math.min(GW-1,oy+H2-1,Math.ceil(Math.max(ay,by)*RES)+ext);
      if(x0>x1||y0>y1)continue;any=true;const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1;
      for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){const x=(px+.5)/RES,y=(py+.5)/RES,t=clamp01(((x-ax)*dx+(y-ay)*dy)/L2),k=i+t,taper=Math.min(1,.35+Math.min(k,P.length-1-k)/10),   // narrow at both ends so it opens out of the ground
        wob=1+(vnoise(x*.9+77,y*.9)-.5)*.5,ex=x-ax-dx*t,ey=y-ay-dy*t,hy=Math.hypot(ex,ey)||1e-6,so=Math.max(0,ey/hy),d=hy/(c.w*wob*taper)*(1-.7*so),j=(py-oy)*W2+px-ox;
        if(d<CD[j]){CD[j]=d;CS[j]=so>.3?1:0}}}}
  return any}
const c1=new Float32Array(1),s1=new Uint8Array(1);
const canyonPx=(px,py)=>{c1[0]=9;s1[0]=0;if(CANY.length)canyonRaster(c1,s1,px,py,1,1);return c1[0]};
const canyonAt=(x,y)=>canyonPx(Math.max(0,Math.min(GW-1,Math.floor(x*RES))),Math.max(0,Math.min(GW-1,Math.floor(y*RES))));
// steps from land out to sea, for deeper water farther out
const seaD=new Float32Array(N*N).fill(99);{const q=[];for(let i=0;i<N*N;i++)if(w.biome[i]!==BI.ocean){seaD[i]=0;q.push(i)}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%N,y=(i/N)|0,d=seaD[i]+1;if(x<N-1&&seaD[i+1]>d){seaD[i+1]=d;q.push(i+1)}if(x>0&&seaD[i-1]>d){seaD[i-1]=d;q.push(i-1)}if(y<N-1&&seaD[i+N]>d){seaD[i+N]=d;q.push(i+N)}if(y>0&&seaD[i-N]>d){seaD[i-N]=d;q.push(i-N)}}}
// the hollow/crest term needs the mean height 1.6 cells away on four sides; sampled once per grid point and interpolated
const AOG=new Float32Array((N+1)*(N+1));for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)AOG[j*(N+1)+i]=(elevAt(i-1.6,j)+elevAt(i+1.6,j)+elevAt(i,j-1.6)+elevAt(i,j+1.6))/4;
const aoAt=(x,y)=>{const fx=Math.max(0,Math.min(N-1e-6,x)),fy=Math.max(0,Math.min(N-1e-6,y)),x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,i=y0*(N+1)+x0;return(AOG[i]*(1-tx)+AOG[i+1]*tx)*(1-ty)+(AOG[i+N+1]*(1-tx)+AOG[i+N+2]*tx)*ty};
const ROCKB=NM.map(n=>n==='mountain'?1:n==='hills'?.18:0),GRASSB=NM.map(n=>({plains:1,forest:.8,hills:.7,swamp:.45,tundra:.3}[n]||0));   // how rocky / grassy each biome is
const CR=new Float64Array(NM.length),CG=new Float64Array(NM.length),CB=new Float64Array(NM.length);NM.forEach((n,i)=>{[CR[i],CG[i],CB[i]]=COL[n]});
const LAKES=w.lakes.map(L=>({x:L.x,y:L.y,R:L.r*2.8}));
const lakesIn=(ox,oy,s)=>LAKES.filter(L=>L.x+L.R>ox/RES-1&&L.x-L.R<(ox+s)/RES+1&&L.y+L.R>oy/RES-1&&L.y-L.R<(oy+s)/RES+1);

// how far each cell is from a river (0 on it, up to 4): plateaus sink smoothly toward a river, so it runs in a valley instead of cutting blocky steps through the rock
const RIVD=new Float32Array(N*N).fill(4);{const q=[];for(let i=0;i<N*N;i++)if(w.river[i]){RIVD[i]=0;q.push(i)}for(let h=0;h<q.length;h++){const i=q[h],x=i%N,y=i/N|0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const X=x+a,Y=y+b;if(!a&&!b||X<0||Y<0||X>=N||Y>=N)continue;const d=RIVD[i]+(a&&b?1.414:1),j=Y*N+X;if(d<RIVD[j]-1e-4){RIVD[j]=d;if(d<3)q.push(j)}}}}
// ---- height of one ground pixel. Results land in these variables (returning an object per pixel would be slow).
let gU=0,gV=0,gE=0,gSea=false,gH=0,gP=0;
function geo(px,py,lakes){const u0=(px+.5)/RES-.5,v0=(py+.5)/RES-.5,u=gU=u0+(vnoise(u0*1.7+11,v0*1.7)-.5)*.9,v=gV=v0+(vnoise(u0*1.7,v0*1.7+37)-.5)*.9,ec=gE=elevAt(u,v);
  gSea=ec<w.sea-.004;gH=0;gP=0;if(gSea)return;   // water is decided from the smooth height, not from whole cells, so shores curve
  let hh=Math.max(0,ec-w.sea),pl=0;
  {const t=clamp01((ec-.62)/.4),m=t*t*(3-2*t);if(m>0){const r1=1-Math.abs(2*vnoise(u0*.9+5,v0*.9+9)-1),r2=1-Math.abs(2*vnoise(u0*2.3+17,v0*2.3+3)-1);hh+=m*(Math.pow(r1,1.5)*.6+Math.pow(r2,1.7)*.22)}}
  const kc=Math.min(N-1,Math.max(0,Math.round(v0)))*N+Math.min(N-1,Math.max(0,Math.round(u0))),bn=w.biome[kc];
  if(bn===BI.desert){const d1=vnoise(u0*.7+40,v0*2.6),d2=vnoise(u0*1.5+8,v0*5.5+3);hh+=(Math.sin((d1*5+d2*2)*3.14)*.5+.5)*.14}                    // rolling dunes
  else if((bn===BI.plains||bn===BI.forest||bn===BI.hills||bn===BI.tundra)&&!w.river[kc]){const pp=vnoise(u0*.2+60,v0*.2+30)-(N>256?Math.max(-.06,Math.min(.24,(vnoise(u0*.041+7,v0*.041+3)-.42)*.9)):0),m=clamp01((pp-.64)/.025);pl=m*m*(3-2*m)*.24;if(pl>0){const rv=clamp01((gridAt(RIVD,u0,v0)-1.1)/1.7);pl*=rv*rv*(3-2*rv)}}   // grassy plateaus with rock walls
  else if(bn===BI.badlands){const t=vnoise(u0*.32+2,v0*.32+9),m=clamp01((t-.56)/.03),t2=vnoise(u0*.9+5,v0*.9+1),m2=clamp01((t2-.6)/.03);
    hh+=m*m*(3-2*m)*.17+m2*m2*(3-2*m2)*m*.1+(vnoise(u0*3,v0*3)-.5)*.015}                                                                 // flat-topped mesas with sheer sides
  if(hh>0)for(const L of lakes){const ax=u0+.5-L.x,ay=v0+.5-L.y;if(Math.abs(ax)>L.R||Math.abs(ay)>L.R)continue;const d=Math.hypot(ax,ay)/L.R;if(d<1){const t=d*d*(3-2*d);hh*=t;pl*=t}} // land around a lake lies flat, so the lake is not a pit
  gH=hh;gP=pl}
const canyonCut=(cd,cs)=>{const p=cd<.45?1:cd<1?1-(cd-.45)/.55:0;if(cd<.45)return 1;if(cs)return p*p*(3-2*p);const q=p*2.999,f=Math.floor(q);return Math.min(1,f/2*.5+Math.pow(q-f,4)*.5)};   // flat floor, two terraced wall steps
const pxOf=v=>Math.max(0,Math.min(GW-1,Math.floor(v*RES)));
// the cone stands on the mean height of its own foot, so it towers over high mountains too
let FOOT=0;if(VOLC){for(let a=0;a<24;a++){const x=Math.max(0,Math.min(GW-1,Math.round((VOLC.x+Math.cos(a*.2618)*VOLC.r*1.2)*RES))),y=Math.max(0,Math.min(GW-1,Math.round((VOLC.y+Math.sin(a*.2618)*VOLC.r*1.2/1.08)*RES)));geo(x,y,LAKES);let h=gH;const cd=canyonPx(x,y);if(cd<1.1&&!gSea)h=Math.max(.01,h-.34*canyonCut(cd,s1[0]));FOOT+=h}FOOT/=24}
let vW=0;function cone(px,py,h){vW=0;const vt=volcAt((px+.5)/RES,(py+.5)/RES);if(vt>=1.3)return h;const wg=vt<.9?1:(1.3-vt)/.4,sm=wg*wg*(3-2*wg);let c=FOOT+.85*Math.pow(Math.max(0,1-vt),1.2)+.04;if(vt<.17)c-=(.17-vt)/.17*.2;vW=sm;return h*(1-sm)+c*sm}
function rawHeight(px,py,lakes){geo(px,py,lakes);let h=gH;if(!gSea){if(CANY.length){const cd=canyonPx(px,py);if(cd<1.1)h=Math.max(.01,h-.34*canyonCut(cd,s1[0]))}if(VOLC)h=cone(px,py,h)}return h+gP}
const waterAt=(x,y)=>{geo(pxOf(x),pxOf(y),LAKES);return gSea},plateauAt=(x,y)=>{geo(pxOf(x),pxOf(y),LAKES);return gP};
// coarse heights, one per cell corner: used wherever the fine tile is not painted yet
const HC=new Float32Array((N+1)*(N+1));for(let ty=0;ty<NT;ty++)for(let tx=0;tx<NT;tx++){const lk=lakesIn(tx*TP,ty*TP,TP+RES);for(let y=ty*TS;y<Math.min(N+1,(ty+1)*TS+(ty===NT-1?1:0));y++)for(let x=tx*TS;x<Math.min(N+1,(tx+1)*TS+(tx===NT-1?1:0));x++)HC[y*(N+1)+x]=rawHeight(Math.min(GW-1,x*RES),Math.min(GW-1,y*RES),lk)}
const coarseH=(x,y)=>{const fx=x<0?0:x>N-1e-3?N-1e-3:x,fy=y<0?0:y>N-1e-3?N-1e-3:y,x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,i=y0*(N+1)+x0;return(HC[i]*(1-tx)+HC[i+1]*tx)*(1-ty)+(HC[i+N+1]*(1-tx)+HC[i+N+2]*tx)*ty};

// ---- lines and shapes drawn on the ground, in world pixels, with boxes so a tile only draws what crosses it
const rj=i=>[(i%N+.5+(hash(i%N,(i/N|0))-.5)*.5)*RES,((i/N|0)+.5+(hash((i/N|0)+91,i%N)-.5)*.5)*RES];
const cut2=P=>{const Q=[P[0]];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];Q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}Q.push(P[P.length-1]);return Q};
const chainPts=(cells,wob)=>{let P=cells.map(i=>[(i%N+.5)*RES,((i/N|0)+.5)*RES]);
  for(let r=0;r<4;r++){const Q=P.map(q=>q.slice());for(let i=1;i<P.length-1;i++){const m=Math.min(3,i,P.length-1-i);let x=0,y=0;for(let j=-m;j<=m;j++){x+=P[i+j][0];y+=P[i+j][1]}Q[i]=[x/(2*m+1),y/(2*m+1)]}P=Q} // moving average first: long, even bends instead of grid zig-zags
  for(let r=0;r<3;r++)P=cut2(P); // corner cutting rounds off the zig-zags
  return P.map(q=>[q[0]+(vnoise(q[0]/RES*.7,q[1]/RES*.7)-.5)*RES*wob,q[1]+(vnoise(q[0]/RES*.7+50,q[1]/RES*.7)-.5)*RES*wob])};
const line=P=>({P,box:boxOf(P,RES*3)});
const RIVERS=w.riverChains.map(ch=>line(chainPts(ch,.35)));
// a river starts as a trickle: its first stretch is drawn as short pieces of growing width instead of beginning at full width with a blunt end
const HEADS=[],BODIES=[];for(const{P}of RIVERS){const n=Math.min(P.length>>2,72),k=6;for(let i=0;i<k;i++){const a=Math.floor(n*i/k),b=Math.floor(n*(i+1)/k);if(b>a)HEADS.push(Object.assign(line(P.slice(a,b+1)),{f:.16+.84*(i+.5)/k}))}BODIES.push(line(P.slice(n)))}
// creeks never run over the volcano's cone: each chain is cut where it enters the cone and resumes below it
const STREAMS=[];for(const ch of w.streamChains){let run=[];const flush=()=>{if(run.length>1)STREAMS.push(line(chainPts(run,.6)));run=[]};for(const k of ch){if(volcAt(k%N+.5,(k/N|0)+.5)<1.15)flush();else run.push(k)}flush()}
const FALLDOTS=[];for(let i=0;i<N*N;i++)if(w.fall[i]&&volcAt(i%N+.5,(i/N|0)+.5)>=1.15)FALLDOTS.push(rj(i));
const ROAD=new Uint8Array(N*N);   // cells a trail runs over: armies walk them at road speed (SPEED 1.25, the design doc's modest road bonus)
const TRAILS=[];{// dirt trails: every peaceful place links to its two nearest peaceful neighbours (within 42 cells) along the walkable route, curved with
 // corner cutting so they wind like cart tracks instead of running in straight segments. Camps and dens get none (nobody travels there).
 const smoothTrail=pth=>{if(!pth||pth.length<2)return null;
   if(N<=256){let P=pth.map((q,i)=>[(q.x+.5)*RES+Math.sin(i*1.7)*RES*.12,(q.y+.5)*RES+Math.cos(i*1.3)*RES*.12]);for(let r=0;r<3;r++)P=cut2(P);return P}
   // on the big world: a point every 3 cells, pushed sideways by slow noise (less near the ends and never onto water), then rounded, so roads wander like cart tracks
   const Q=[];for(let i=0;i<pth.length-1;i++){const a=pth[i],b=pth[i+1],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.y-a.y)/3));for(let k=0;k<n;k++)Q.push([a.x+(b.x-a.x)*k/n+.5,a.y+(b.y-a.y)*k/n+.5])}const e=pth[pth.length-1];Q.push([e.x+.5,e.y+.5]);
   let P=Q.map((q,i)=>{const f=Math.min(1,i/2,(Q.length-1-i)/2),x=q[0]+(vnoise(q[0]*.17+5,q[1]*.17)-.5)*4.4*f,y=q[1]+(vnoise(q[0]*.17+40,q[1]*.17+9)-.5)*4.4*f;const ok=(X,Y)=>T.cellSpeed(w,Math.floor(X),Math.floor(Y))>0&&!w.river[Math.floor(Y)*N+Math.floor(X)];return(ok(x,y)?[x,y]:q).map(v=>v*RES)});
   for(let r=0;r<3;r++)P=cut2(P);return P};
 const peace=o.places().filter(p=>p.kind!=='camp'&&p.kind!=='den'&&p.owner!=='bandit'),seen=new Set();
 for(const a of peace){const near=peace.filter(b=>b!==a).map(b=>({b,d:Math.hypot(a.x-b.x,a.y-b.y)})).filter(q=>q.d<=42).sort((u,v)=>u.d-v.d).slice(0,2);
   for(const{b}of near){const key=[a.id,b.id].sort().join('|');if(seen.has(key))continue;seen.add(key);const P=smoothTrail(T.findPath(w,{x:a.x,y:a.y},{x:b.x,y:b.y},false,{snapTo:true}));if(P)TRAILS.push(line(P))}}
 for(const{P}of TRAILS)for(const q of P){const cx=Math.round(q[0]/RES-.5),cy=Math.round(q[1]/RES-.5);if(cx>=0&&cy>=0&&cx<N&&cy<N&&!w.river[cy*N+cx]&&T.cellSpeed(w,cx,cy)>0)ROAD[cy*N+cx]=1}
 w.trailCount=TRAILS.length}
const ICE=(w.icePonds||[]).filter(pd=>!o.places().some(q=>Math.hypot(q.x+.5-pd.x,q.y+.5-pd.y)<pd.r+2));
// plank bridges where a river can be crossed (the ford cells), laid across the river's smoothed course; fords within 4 cells of one already bridged are skipped
const BRIDGES=[];{const placed=[];for(let k=0;k<N*N;k++){if(!w.ford[k]||!w.river[k]||placed.some(q=>Math.hypot(q[0]-k%N,q[1]-(k/N|0))<4))continue;placed.push([k%N,k/N|0]);
  const cx0=(k%N+.5)*RES,cy0=((k/N|0)+.5)*RES;let best=null,bd=1e9;
  for(const c of RIVERS)if(inBox(c.box,cx0-RES*2,cy0-RES*2,cx0+RES*2,cy0+RES*2))for(let i=1;i<c.P.length-1;i++){const d=Math.hypot(c.P[i][0]-cx0,c.P[i][1]-cy0);if(d<bd){bd=d;best={P:c.P,i}}}
  if(!best||bd>RES*1.6)continue;const P=best.P,a=P[Math.max(0,best.i-4)],b=P[Math.min(P.length-1,best.i+4)];BRIDGES.push({x:P[best.i][0],y:P[best.i][1],ang:Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2})}}

// ---- territory: a soft colour wash from each owned place's pull (the rule of Places.influence), one sample per cell. Each place only adds to cells it can
// noticeably reach, so the cost follows the number of places and not places x cells.
const TR=new Float32Array(N*N),TGc=new Float32Array(N*N),TB=new Float32Array(N*N),TAl=new Float32Array(N*N),tot=new Float32Array(N*N);
function territory(colours,kinds){const pr=TR.slice(),pg=TGc.slice(),pb=TB.slice(),pa=TAl.slice();TR.fill(0);TGc.fill(0);TB.fill(0);tot.fill(0);
  for(const p of o.places()){const k=kinds[p.kind];if(!k||!k.radius||p.owner==='neutral')continue;const c=colours[p.owner]||[160,160,160],r2=k.radius*k.radius,ext=Math.ceil(k.radius*5);   // beyond 5 radii the pull is under .03
    for(let y=Math.max(0,p.y-ext|0);y<=Math.min(N-1,p.y+ext|0);y++)for(let x=Math.max(0,p.x-ext|0);x<=Math.min(N-1,p.x+ext|0);x++){const d2=(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y);if(d2>r2*25)continue;
      const v=Math.pow(r2/Math.max(.25,d2),1.1),i=y*N+x;TR[i]+=c[0]*v;TGc[i]+=c[1]*v;TB[i]+=c[2]*v;tot[i]+=v}}
  const changed=new Set();
  for(let i=0;i<N*N;i++){const t=tot[i]||1;TR[i]/=t;TGc[i]/=t;TB[i]/=t;const m=clamp01((tot[i]-.35)/1.4);TAl[i]=.3*m*m*(3-2*m);
    if(Math.abs(TAl[i]-pa[i])>.004||TAl[i]>.004&&Math.abs(TR[i]-pr[i])+Math.abs(TGc[i]-pg[i])+Math.abs(TB[i]-pb[i])>4){const x=i%N,y=i/N|0;for(const a of[x-1,x+1])for(const b of[y-1,y+1])changed.add(Math.max(0,Math.min(NT-1,Math.floor(b/TS)))*NT+Math.max(0,Math.min(NT-1,Math.floor(a/TS))))}}
  return changed}

// ---- painting one tile. A generator: it hands control back every few rows so a frame never waits for a whole tile.
const mk=(a,b)=>{const c=document.createElement('canvas');c.width=a;c.height=b;return c};
const inkC=mk(W,W),gc=inkC.getContext('2d',{willReadFrequently:true}),layer=mk(W,W),lc=layer.getContext('2d');for(const c of[gc,lc]){c.lineCap='round';c.lineJoin='round'}
const im=gc.createImageData(W,W),IMD=im.data,WW=W*W,U=new Float32Array(WW),V=new Float32Array(WW),E=new Float32Array(WW),SEA=new Uint8Array(WW),HF=new Float32Array(WW),PH=new Float32Array(WW),VW=new Float32Array(WW),CD=new Float32Array(WW),CS=new Uint8Array(WW),CW=new Uint8Array(WW),B1=new Float32Array(WW);
const outI=new ImageData(OW,OH),OD=outI.data,ROWS=10;
function blurBox(A,R){const n=2*R+1;   // box blur of the window, rows then columns
  for(let y=0;y<W;y++){const row=y*W;let acc=0;for(let x=-R;x<=R;x++)acc+=A[row+(x<0?0:x)];for(let x=0;x<W;x++){B1[row+x]=acc/n;acc+=A[row+Math.min(W-1,x+R+1)]-A[row+Math.max(0,x-R)]}}
  for(let x=0;x<W;x++){let acc=0;for(let y=-R;y<=R;y++)acc+=B1[(y<0?0:y)*W+x];for(let y=0;y<W;y++){A[y*W+x]=acc/n;acc+=B1[Math.min(W-1,y+R+1)*W+x]-B1[Math.max(0,y-R)*W+x]}}}
function*paint(tx,ty,tile){const ox=tx*TP-MARG,oy=ty*TP-MARG,lakes=lakesIn(ox,oy,W);
  // 1 geometry
  CD.fill(9);CS.fill(0);const cany=canyonRaster(CD,CS,ox,oy,W,W),volc=VOLC&&Math.hypot(Math.max(ox/RES-VOLC.x,VOLC.x-(ox+W)/RES,0),Math.max(oy/RES-VOLC.y,VOLC.y-(oy+W)/RES,0))<VOLC.r*1.8;yield;
  for(let j=0;j<W;j++){const py=Math.max(0,Math.min(GW-1,oy+j));for(let i=0;i<W;i++){const px=Math.max(0,Math.min(GW-1,ox+i)),q=j*W+i;geo(px,py,lakes);U[q]=gU;V[q]=gV;E[q]=gE;SEA[q]=gSea?1:0;let h=gH;PH[q]=gP;CW[q]=0;VW[q]=0;
      if(cany&&!gSea&&CD[q]<1.1){h=Math.max(.01,h-.34*canyonCut(CD[q],CS[q]));if(CD[q]<1.05&&!CS[q])CW[q]=1}
      if(volc&&!gSea){h=cone(px,py,h);VW[q]=vW}HF[q]=h}
    if(j%ROWS===9)yield}
  blurBox(HF,5);blurBox(PH,1);for(let i=0;i<WW;i++)HF[i]+=PH[i];                // plateau tops get only a light blur, then ride on the smoothed land: sheer walls instead of soft slopes
  const hts=new Float32Array(HT*HT);for(let j=0;j<HT;j++)for(let i=0;i<HT;i++)hts[j*HT+i]=HF[(MARG+j*RES/HR)*W+MARG+i*RES/HR];yield;
  // 2 colour
  const c0=MARG-APR-1,c1=MARG+TP+APR+1;for(let j=c0;j<c1;j++){colourRow(j,ox,oy,c0,c1,cany,volc,lakes);if((j-c0)%6===5)yield}
  gc.putImageData(im,0,0);yield;
  // 3 ink
  yield*ink(ox,oy);
  const FLAT=gc.getImageData(0,0,W,W).data;yield;
  // 4 project: columns, back to front
  OD.fill(0);const top=Math.floor(ty*TP*TILT);for(let i=0;i<OW;i++){const px=tx*TP-APR+i;if(px>=0&&px<GW)projectColumn(i,px,tx,ty,top,FLAT);if(i%ROWS===9)yield}
  const c=tile.c||mk(OW,OH);c.getContext('2d').putImageData(outI,0,0);tile.c=c;tile.h=hts;tile.top=top}
function colourRow(j,ox,oy,i0,i1,cany,volc,lakes){const py=oy+j;if(py<0||py>=GW)return;const bio=w.biome,OCR=COL.ocean[0],OCG=COL.ocean[1],OCB=COL.ocean[2];
  for(let i=i0;i<i1;i++){const px=ox+i;if(px<0||px>=GW)continue;const q=j*W+i,u0=(px+.5)/RES-.5,v0=(py+.5)/RES-.5,u=U[q],v=V[q],ec=E[q],isSea=SEA[q]===1,k=q*4;
    const e1=elevAt(u-.5,v-.5),e2=elevAt(u+.5,v+.5),sh=Math.max(-.55,Math.min(.55,(e1-e2)*6)),ao=aoAt(u,v)-ec; // light from the north-west; ao darkens hollows and brightens crests
    const n=(vnoise(u0*6,v0*6)-.5)*.07+(vnoise(u0*2.2,v0*2.2)-.5)*.1+(vnoise(u0*18,v0*18)-.5)*.03;let r,g,b,f;
    if(isSea){ // long soft wave streaks and a little depth variation instead of flat colour; shallow, clear water along the shore
      const wave=(hash(px*7+3,py*13+5)>.988?.15:0)+(hash(px,py)-.5)*.05+Math.abs(vnoise(u0*4+3,v0*9)-.5)*.34+Math.abs(vnoise(u0*9,v0*3+8)-.5)*.22-.09+(vnoise(u0*.9,v0*.9)-.5)*.16,dp=Math.max(0,w.sea-ec),t=Math.pow(1-Math.min(1,dp/.09),1.3)*.85;
      r=OCR+(112-OCR)*t;g=OCG+(190-OCG)*t;b=OCB+(196-OCB)*t;f=1-Math.min(.34,gridAt(seaD,u0,v0)*.045)+Math.max(0,ec-.55)*.25+n+wave}
    else{const x0=Math.floor(u),y0=Math.floor(v),fx=u-x0,fy=v-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),xa=x0<0?0:x0>N-1?N-1:x0,ya=y0<0?0:y0>N-1?N-1:y0,xb=x0+1<0?0:x0+1>N-1?N-1:x0+1,yb=y0+1<0?0:y0+1>N-1?N-1:y0+1;
      const w00=(1-sx)*(1-sy),w10=sx*(1-sy),w01=(1-sx)*sy,w11=sx*sy,b00=bio[ya*N+xa],b10=bio[ya*N+xb],b01=bio[yb*N+xa],b11=bio[yb*N+xb];   // blend the four nearest cells so biome edges are soft, not blocky
      r=CR[b00]*w00+CR[b10]*w10+CR[b01]*w01+CR[b11]*w11;g=CG[b00]*w00+CG[b10]*w10+CG[b01]*w01+CG[b11]*w11;b=CB[b00]*w00+CB[b10]*w10+CB[b01]*w01+CB[b11]*w11;
      let lakeT=1;for(const L of lakes){const ax=u0+.5-L.x,ay=v0+.5-L.y;if(Math.abs(ax)>L.R||Math.abs(ay)>L.R)continue;const d=Math.hypot(ax,ay)/L.R;if(d<1)lakeT=Math.min(lakeT,d*d*(3-2*d))}
      let grn=0;const gw8=GRASSB[b00]*w00+GRASSB[b10]*w10+GRASSB[b01]*w01+GRASSB[b11]*w11;
      if(gw8>.02){ // painted grass: broad olive / golden / fresh-green patches, darker moist clumps, short upright blade strokes and bright flecks
        const pa=vnoise(u0*.55+31,v0*.55+7)-.5,pb=vnoise(u0*1.5+3,v0*1.5+19)-.5,cl=clamp01((vnoise(u0*6.5+9,v0*3.8+2)-.55)*5),bl=vnoise(u0*44+5,v0*8.5)-.5,fl=hash(px*3+1,py*5+2);
        r+=(pa*36+pb*12)*gw8;g+=(pa*14-pb*10)*gw8;b-=pa*20*gw8;grn=gw8*(bl*.26-cl*.07+(fl>.982?.13:0)+(fl<.018?-.09:0)+pb*.05)}
      const rw=ROCKB[b00]*w00+ROCKB[b10]*w10+ROCKB[b01]*w01+ROCKB[b11]*w11;
      if(rw>.02){ // mountain rock (7z-14): warm and cool brown-grey patches, contour strata, ridged cracks, dark crevice pockets and pale scree flecks
        const wc=vnoise(u0*.45+71,v0*.45+5),tone=vnoise(u0*1.6+13,v0*1.6+2)-.5,st=Math.sin((ec*26+vnoise(u0*2.4,v0*2.4)*1.6)*6.283)*.5+.5,rd=1-Math.abs(2*vnoise(u0*3.1+21,v0*3.1+33)-1),rd2=1-Math.abs(2*vnoise(u0*7.3+5,v0*7.3+9)-1),
          crack=rd>.935?-.2:rd2>.95?-.1:0,fl=hash(px*5+7,py*3+1),mix=clamp01((wc-.3)*2.2),lg=1+(st-.5)*.13+crack+(fl>.985?.18:fl<.012?-.16:0);   // cool grey-brown vs warm sandstone brown
        r+=((134+18*mix+tone*34)*lg-r)*rw;g+=((124+tone*30)*lg-g)*rw;b+=((116-20*mix+tone*24)*lg-b)*rw}
      if(cany){const cd=CD[q];if(cd<1.35){let cr,cg,cb;                                                               // canyon: sandy floor, dry bed, banded red walls, pale rim
        if(cd<.45){if(Math.abs(cd-.04*Math.sin(u0*1.7+v0))<.09){cr=150;cg=118;cb=88}else{const z=(vnoise(u0*7,v0*7)-.5)*24;cr=196+z;cg=160+z;cb=114+z}}
        else if(cd<1){const band=Math.floor((cd-.45)/.55*5+vnoise(u0*2,v0*2)*.8)%3;if(band===0){cr=176;cg=92;cb=62}else if(band===1){cr=198;cg=122;cb=80}else{cr=150;cg=74;cb=52}}
        else{cr=212;cg=156;cb=108}
        const m=cd<1?1:(1.35-cd)/.35;r+=(cr-r)*m;g+=(cg-g)*m;b+=(cb-b)*m}}
      if(volc&&volcAt(u0+.5,v0+.5)<1.6){const vt=volcAt(u0+.5+(vnoise(u0*1.3,v0*1.3)-.5)*.8,v0+.5+(vnoise(u0*1.3+9,v0*1.3)-.5)*.8);
        if(vt<1.25){const wg=vt<.85?1:Math.max(0,(1.25-vt)/.4),dx=u0+.5-VOLC.x,dy=v0+.5-VOLC.y,dd=Math.hypot(dx,dy)||1,lit=-(dx+dy)/(dd*1.414),ash=vt>.7?(vt-.7)/.55:0,an=Math.atan2(dy,dx),   // light from the north-west; radial gullies on the slopes
            gul=vt>.22&&vt<1?Math.pow(Math.abs(Math.sin(an*11+(vnoise(dd*1.4,an*3)-.5)*2.2)),.6)*Math.min(1,(vt-.22)*5)*Math.min(1,(1-vt)*4):0,sl=1+lit*.42*Math.min(1,vt*3)+(vnoise(u0*5,v0*5)-.5)*.18-gul*.22;
          let cr=(74+ash*40)*sl,cg=(64+ash*36)*sl,cb=(60+ash*24)*sl;
          const chan=Math.pow(Math.max(0,Math.cos(an*3+1.3+(vnoise(dd*.9,an*2)-.5)*1.6)),26)*Math.max(0,1-vt/.8),lava=Math.max(vt<.17?1:0,chan);   // three winding lava channels
          if(lava>0){cr+=(255-cr)*lava;cg+=(150+90*(1-vt)-cg)*lava;cb+=(60*(1-vt)-cb)*lava}
          if(vt>=.17&&vt<.24){cr*=.6;cg*=.6;cb*=.6}                                                                                    // the crater lip
          r+=(cr-r)*wg;g+=(cg-g)*wg;b+=(cb-b)*wg}}
      f=1+(sh+Math.max(-.12,Math.min(.14,ao*1.1)))*lakeT+Math.max(0,ec-.55)*.25+n+grn}
    IMD[k]=r*f;IMD[k+1]=g*f;IMD[k+2]=b*f;IMD[k+3]=255}}   // a clamped array: no Math.min needed
// rivers are bright turquoise ribbons with a darker bank and pale foam; streams thin creeks with waterfalls; then ponds, dirt trails, ice, bridges and the foam line of
// the sea. Each pass is ONE path on a layer, blurred once (blurring every stroke separately is far slower).
function*ink(ox,oy){const x0=ox,y0=oy,x1=ox+W,y1=oy+W,hit=L=>L.filter(l=>inBox(l.box,x0,y0,x1,y1)),near=(x,y,r)=>x+r>x0&&x-r<x1&&y+r>y0&&y-r<y1;
  const stamp=blur=>{lc.setTransform(1,0,0,1,0,0);gc.setTransform(1,0,0,1,0,0);gc.filter=blur?'blur('+blur+'px)':'none';gc.drawImage(layer,0,0);gc.filter='none';lc.clearRect(0,0,W,W);lc.setTransform(1,0,0,1,-ox,-oy);gc.setTransform(1,0,0,1,-ox,-oy)};
  lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,W,W);lc.setTransform(1,0,0,1,-ox,-oy);gc.setTransform(1,0,0,1,-ox,-oy);
  const lines=(L,passes)=>{for(const p of passes){lc.strokeStyle=p[1];const go=(S,wd)=>{lc.lineWidth=wd;lc.beginPath();for(const{P}of S){lc.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)lc.lineTo(P[i][0],P[i][1])}lc.stroke()};go(L.filter(l=>!l.f),p[0]);lc.lineCap='butt';for(const l of L)if(l.f)go([l],p[0]*l.f);lc.lineCap='round';stamp(p[2])}};
  let L=hit(BODIES).concat(hit(HEADS));if(L.length){lines(L,[[RES*2.1,'rgba(30,72,84,.42)',5],[RES*1.5,'rgba(64,160,182,.9)',3.5],[RES*.95,'rgba(110,194,210,.55)',3.5],[RES*.45,'rgba(205,238,244,.35)',3]]);yield}
  L=hit(STREAMS);if(L.length){lines(L,[[RES*.55,'rgba(34,84,96,.45)',1.2],[RES*.32,'rgb(112,204,222)',.8],[RES*.1,'rgba(240,252,255,.7)',.5]]);yield}
  const fd=FALLDOTS.filter(p=>near(p[0],p[1],RES*2));if(fd.length){lc.fillStyle='rgba(255,255,255,.9)';for(const[x,y]of fd){lc.beginPath();lc.ellipse(x,y,RES*.22,RES*.42,0,0,7);lc.fill()}stamp(1.2)}
  const pds=w.ponds.filter(p=>near(p.x*RES,p.y*RES,p.r*RES*2+20));
  if(pds.length)for(const[col,sc,dx,dy,blur]of[['rgba(30,70,80,.5)',1.22,0,0,4],['rgba(70,168,192,.95)',1,0,0,3.5],['rgba(190,238,245,.4)',.55,-.2,-.2,4]]){
    lc.fillStyle=col;lc.beginPath();for(const pd of pds){const x=(pd.x+dx*pd.r)*RES,y=(pd.y+dy*pd.r)*RES,r=pd.r*RES*sc;lc.moveTo(x+r,y);lc.ellipse(x,y,r,r*.8,0,0,7)}lc.fill();stamp(blur)}
  L=hit(TRAILS);if(L.length){lines(L,[[RES*.7,'rgba(116,86,52,.5)',2],[RES*.45,'rgba(176,142,92,.88)',1.5],[RES*.2,'rgba(214,186,134,.7)',1]]);
    lc.fillStyle='rgba(96,70,44,.55)';for(const{P}of L)for(let i=0;i<P.length;i+=2){const q=P[i];if(!near(q[0],q[1],RES))continue;lc.beginPath();lc.arc(q[0]+(hash(i,P.length)-.5)*RES*.5,q[1]+(hash(P.length,i)-.5)*RES*.5,.6+hash(i,7)*.5,0,7);lc.fill()}stamp(0);yield} // pebbles on the track
  // frozen ponds (cold north): a snow bank, pale blue ice with a glassy sheen, cracks and a few glints
  const IP=ICE.filter(p=>near(p.x*RES,p.y*RES,p.r*RES*1.3+12));if(IP.length){const oval=(col,sc,blur)=>{lc.fillStyle=col;lc.beginPath();for(const pd of IP){const cx=pd.x*RES,cy=pd.y*RES,rx=pd.r*RES*sc,ry=pd.r*RES*.8*sc;lc.moveTo(cx+rx,cy);lc.ellipse(cx,cy,rx,ry,0,0,7)}lc.fill();stamp(blur)};
    oval('rgba(246,250,252,.95)',1.22,3.5);oval('rgba(88,128,150,.85)',1.02,1.6);
    for(const pd of IP){const cx=pd.x*RES,cy=pd.y*RES,rx=pd.r*RES,ry=pd.r*RES*.8,hr=n=>hash(Math.floor(pd.x*7)+n*13,Math.floor(pd.y*5)+n*31);
      const gr=gc.createRadialGradient(cx-rx*.3,cy-ry*.3,1,cx,cy,rx);gr.addColorStop(0,'rgba(226,244,250,.98)');gr.addColorStop(.7,'rgba(178,214,230,.96)');gr.addColorStop(1,'rgba(140,186,208,.96)');
      gc.fillStyle=gr;gc.beginPath();gc.ellipse(cx,cy,rx*.9,ry*.9,0,0,7);gc.fill();gc.save();gc.beginPath();gc.ellipse(cx,cy,rx*.9,ry*.9,0,0,7);gc.clip();gc.lineCap='round';
      for(let k=0;k<7;k++){const a0=hr(k)*6.28,len=.5+hr(k+9)*.9;gc.strokeStyle=k%2?'rgba(255,255,255,.75)':'rgba(96,146,176,.55)';gc.lineWidth=k%2?.9:.7;gc.beginPath();
        let x=cx+Math.cos(a0)*rx*.1,y=cy+Math.sin(a0)*ry*.1;gc.moveTo(x,y);for(let j=0;j<4;j++){const a1=a0+(hr(k*5+j+20)-.5)*1.2;x+=Math.cos(a1)*rx*len*.3;y+=Math.sin(a1)*ry*len*.3;gc.lineTo(x,y)}gc.stroke()} // cracks
      gc.fillStyle='rgba(255,255,255,.8)';for(let k=0;k<6;k++){gc.beginPath();gc.arc(cx+(hr(k+40)-.5)*rx*1.3,cy+(hr(k+50)-.5)*ry*1.3,.9,0,7);gc.fill()}
      gc.restore()}yield}
  for(const br of BRIDGES){if(!near(br.x,br.y,RES*2))continue;const Lb=RES*1.55,Wd=RES*.62;gc.save();gc.translate(br.x,br.y);gc.rotate(br.ang);
    gc.filter='blur(2px)';gc.fillStyle='rgba(16,40,52,.55)';gc.fillRect(-Lb/2+1.2,-Wd/2+1.6,Lb,Wd);gc.filter='none';                  // shadow on the water
    gc.fillStyle='#8a6238';gc.fillRect(-Lb/2,-Wd/2,Lb,Wd);gc.fillStyle='#a77a46';gc.fillRect(-Lb/2,-Wd/2,Lb,Wd*.45);                       // deck, lit on its upper half
    gc.strokeStyle='rgba(60,36,18,.8)';gc.lineWidth=.55;gc.beginPath();for(let x=-Lb/2+1.3;x<Lb/2;x+=1.3){gc.moveTo(x,-Wd/2);gc.lineTo(x,Wd/2)}gc.stroke(); // planks
    gc.strokeStyle='#4a2e18';gc.lineWidth=.9;gc.beginPath();gc.moveTo(-Lb/2,-Wd/2);gc.lineTo(Lb/2,-Wd/2);gc.moveTo(-Lb/2,Wd/2);gc.lineTo(Lb/2,Wd/2);gc.stroke(); // rails
    gc.fillStyle='#3a2412';for(const sx of[-1,1])for(const sy of[-1,1]){gc.beginPath();gc.arc(sx*(Lb/2-.6),sy*Wd/2,.95,0,7);gc.fill()}                 // posts
    gc.fillStyle='rgba(176,138,84,.7)';for(const sx of[-1,1])gc.fillRect(sx>0?Lb/2:-Lb/2-1.6,-Wd*.45,1.6,Wd*.9);                         // trodden approach
    gc.restore()}
  // sea edge: a soft pale foam line
  let foam=false;lc.fillStyle='rgba(255,255,255,.34)';for(let y=Math.max(0,Math.floor(y0/RES)-1);y<=Math.min(N-1,Math.floor(y1/RES)+1);y++)for(let x=Math.max(0,Math.floor(x0/RES)-1);x<=Math.min(N-1,Math.floor(x1/RES)+1);x++){if(w.biome[y*N+x]!==BI.ocean)continue;
    for(let d=0;d<4;d++){const dx=d===0?1:d===1?-1:0,dy=d===2?1:d===3?-1:0,nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<N&&ny<N&&w.biome[ny*N+nx]===BI.coast){foam=true;lc.fillRect((x+(dx>0?1:0))*RES-(dx?2:0),(y+(dy>0?1:0))*RES-(dy?2:0),dx?4:RES,dy?4:RES)}}}
  if(foam)stamp(4.5);gc.setTransform(1,0,0,1,0,0);lc.setTransform(1,0,0,1,0,0)}
// 2.5D: tilt the map and lift the land by its height (voxel-style projection). One column of the tile, north to south.
function projectColumn(oi,px,tx,ty,top,src){const ci=px-tx*TP+MARG,L=ci-2,Rr=ci+2,x0c=(px/RES+.5)-.5,gx=Math.max(0,Math.min(N-1.001,x0c)),tx0=gx|0,fx=gx-tx0;
  for(let j=MARG-APR;j<MARG+TP+APR;j++){const py=ty*TP-MARG+j;if(py<0||py>=GW)continue;const q=j*W+ci,hh=HF[q],y0=py*TILT-hh*HGT*RES+OFF-top,y1=py+1<GW?(py+1)*TILT-HF[q+W]*HGT*RES+OFF-top:y0+TILT;
    const k=q*4;let r=src[k],gg=src[k+1],b=src[k+2],hiG=0;   // hiG: 0 on low ground, 1 on high rock/snow: the territory wash fades there so caps stay white and rock stays brown
    if(hh>.02){const vw=VW[q],sl=(HF[q-2*W-2]-HF[q+2*W+2])*(hh>.85&&vw<.02?6:4.2),f=vw>=.02?Math.max(.5,Math.min(1.28,1+sl)):Math.max(.45,Math.min(1.34,1+sl));r*=f;gg*=f;b*=f;
      if(hh>1.02&&vw<.02){hiG=Math.min(1,(hh-1.02)/.35);
        // snow caps (7z-14): a noisy snow line near the top of the range, thinner on steep faces so rock shows through, bluish in the shade
        const u0=px/RES,v0=py/RES,nz=(vnoise(u0*1.3+3,v0*1.3+8)-.5)*.34+(vnoise(u0*5+1,v0*5+4)-.5)*.1,sn=clamp01((hh-1.24+nz)/.22)*(1-vw),st=Math.max(.3,Math.min(1,1.3-Math.abs(sl)*1.5)),sm=sn*sn*(3-2*sn)*st,lit=clamp01((sl+.25)/.5);
        r+=(204+lit*40-r)*sm;gg+=(216+lit*30-gg)*sm;b+=(234+lit*16-b)*sm}}
    if(!SEA[q]){const gy=Math.max(0,Math.min(N-1.001,py/RES)),ty0=gy|0,fy=gy-ty0,i0=ty0*N+tx0,w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy,ta=(TAl[i0]*w00+TAl[i0+1]*w10+TAl[i0+N]*w01+TAl[i0+N+1]*w11)*(1-.8*hiG); // soft territory colour
      if(ta>.004){r+=(TR[i0]*w00+TR[i0+1]*w10+TR[i0+N]*w01+TR[i0+N+1]*w11-r)*ta;gg+=(TGc[i0]*w00+TGc[i0+1]*w10+TGc[i0+N]*w01+TGc[i0+N+1]*w11-gg)*ta;b+=(TB[i0]*w00+TB[i0+1]*w10+TB[i0+N]*w01+TB[i0+N+1]*w11-b)*ta}}
    const a=Math.max(0,Math.floor(y0)),z=Math.min(OH-1,Math.ceil(Math.max(y0+TILT,y1))),gap=y1-y0,t=Math.max(clamp01((gap-TILT)/(RES*.9)),clamp01((gap-TILT-.9)/2.4));
    if(!(t>0)){for(let y=a;y<=z;y++){const d=(y*OW+oi)*4;OD[d]=r;OD[d+1]=gg;OD[d+2]=b;OD[d+3]=255}continue}
    const m=.88*t,dropTop=gap>TILT+1.1?Math.max(0,HF[q-9*W]-hh):0;   // the ground drops toward the viewer: a cliff face, grey-brown rock, darker toward its foot, fading in smoothly with steepness
    for(let y=a;y<=z;y++){const o4=(y*OW+oi)*4,d=clamp01((y-y0)/Math.max(1,gap)),Y=y+top;let rr,g3,bb;
      if(CW[q]){const B=Math.max(0,Math.floor((y-y0)/2.2))%4,sh=1-(.08+.26*d)*t;rr=B===0?170:B===1?196:B===2?142:184;g3=B===0?86:B===1?118:B===2?70:104;bb=B===0?58:B===1?78:B===2?50:70;   // canyon wall: banded red strata
        OD[o4]=(r*(1-m)+rr*m)*sh;OD[o4+1]=(gg*(1-m)+g3*m)*sh;OD[o4+2]=(b*(1-m)+bb*m)*sh;OD[o4+3]=255;continue}
      const yy=dropTop*HGT*RES*3,wv=Y+(vnoise(px*.12,7.3)-.5)*5+(vnoise(px*.03,3.1)-.5)*9,bi=Math.floor(wv/5.2),bf=wv/5.2-bi,bt=vnoise(px*.05+bi*13.7,bi*2.9+.5),warm=vnoise(px*.02+bi*5.1,bi+9.3)>.55?1:0,tn=bt-.5,  // layered rock: each course has its own tone, warm or cool, varying smoothly along the wall
        k2=(bf<.16?.82:bf>.88?1.08:1)*(hash(px>>1,bi+40)>.962?.78:hash((px+bi*5)>>1,bi+90)>.978?1.12:1)*(1+(hash(px,Y)-.5)*.1);  // shadowed under each ledge, lit on top, cracks and chips, grain
      rr=r*(1-m)+(146+tn*40+warm*12)*k2*m;g3=gg*(1-m)+(140+tn*36+warm*2)*k2*m;bb=b*(1-m)+(130+tn*30-warm*8)*k2*m;
      const mo=Math.max(0,1-yy/(RES*.9+hash(px>>1,5)*RES*1.1))*(hash(px>>2,21)>.3?1:.25)*(vnoise(px*.07,bi*.9+3)>.4?1:.3);   // moss hangs from the lip in patches (the plateau's grass colour)
      if(mo>0){const mm=Math.min(.85,mo)*m;rr=rr*(1-mm)+r*.78*mm;g3=g3*(1-mm)+(gg*.9+8)*mm;bb=bb*(1-mm)+b*.7*mm}
      if(yy<1.2){rr=rr*.55+r*.5;g3=g3*.55+gg*.5;bb=bb*.55+b*.5}                                                          // grass lip right at the edge
      const sh=1-(.1+.22*d)*t;OD[o4]=rr*sh;OD[o4+1]=g3*sh;OD[o4+2]=bb*sh;OD[o4+3]=255}}}

// ---- the tile pool and the painter's schedule
const tiles=new Map();let job=null,clock=0,painted=0,evicted=0;const stale=new Set();   // stale: painted, but a border moved since
const idOf=(tx,ty)=>ty*NT+tx,ready=t=>!!(t&&t.c&&t.h);
function hAt(x,y){const cx=x<0?0:x>N-1e-3?N-1e-3:x,cy=y<0?0:y>N-1e-3?N-1e-3:y,tx=(cx/TS)|0,ty=(cy/TS)|0,t=tiles.get(ty*NT+tx);if(!t||!t.h)return coarseH(cx,cy);
  const fx=(cx-tx*TS)*HR,fy=(cy-ty*TS)*HR,x0=Math.min(HT-2,fx|0),y0=Math.min(HT-2,fy|0),a=fx-x0,b=fy-y0,i=y0*HT+x0,H=t.h;return(H[i]*(1-a)+H[i+1]*a)*(1-b)+(H[i+HT]*(1-a)+H[i+HT+1]*a)*b}
// the tiles a view needs. A tile's picture reaches HEAD cells above its flat place, so one more row to the south can show.
function rangeOf(cam,cw,ch,pad){const x0=Math.floor(cam.x/TS)-pad,x1=Math.floor((cam.x+cw/cam.s)/TS)+pad,y0=Math.floor(cam.y/TILT/TS)-pad,y1=Math.floor((cam.y+ch/cam.s+HEAD)/TILT/TS)+pad;
  return{x0:Math.max(0,x0),x1:Math.min(NT-1,x1),y0:Math.max(0,y0),y1:Math.min(NT-1,y1)}}
function next(cam,cw,ch){const mx=(cam.x+cw/cam.s/2)/TS-.5,my=(cam.y+ch/cam.s/2+HMAX*.3)/TILT/TS-.5,pick=(pad,want)=>{const r=rangeOf(cam,cw,ch,pad);let b=null,bd=1e9;for(let y=r.y0;y<=r.y1;y++)for(let x=r.x0;x<=r.x1;x++){if(!want(idOf(x,y)))continue;const d=(x-mx)*(x-mx)+(y-my)*(y-my);if(d<bd){bd=d;b={x,y}}}return b};
  const miss=id=>!ready(tiles.get(id));let t=pick(0,miss);if(t)return{...t,urgent:true};t=pick(0,id=>stale.has(id));if(t)return{...t,urgent:false};t=pick(1,miss);return t?{...t,urgent:false}:null}   // on screen first, then changed borders, then one ring around the view
function begin(x,y,urgent){const id=idOf(x,y);let t=tiles.get(id);if(!t){t={x,y,c:null,h:null,used:clock};tiles.set(id,t)}stale.delete(id);job={id,urgent,it:paint(x,y,t)}}
function finish(){while(job)if(job.it.next().done){job=null;painted++}}
function evict(cam,cw,ch){if(tiles.size<=POOL)return;const r=rangeOf(cam,cw,ch,1),old=[...tiles.values()].filter(t=>!(job&&job.id===idOf(t.x,t.y))&&(t.x<r.x0||t.x>r.x1||t.y<r.y0||t.y>r.y1)).sort((a,b)=>a.used-b.used);
  while(tiles.size>POOL&&old.length){const t=old.shift();if(t.c){t.c.width=t.c.height=0}tiles.delete(idOf(t.x,t.y));stale.delete(idOf(t.x,t.y));evicted++}}   // width 0 hands the picture memory back at once (Safari keeps it otherwise)
// paint for at most `ms` milliseconds (more when something on screen is still missing). Returns true while there is work left on screen.
function step(cam,cw,ch,ms,urgentMs){const t0=performance.now();let lim=ms;
  for(;;){if(!job){const n=next(cam,cw,ch);if(!n)return false;begin(n.x,n.y,n.urgent)}if(job.urgent)lim=Math.max(ms,urgentMs||ms);
    if(job.it.next().done){job=null;painted++;evict(cam,cw,ch)}
    if(performance.now()-t0>=lim)return!!(job&&job.urgent)||!!(next(cam,cw,ch)||{}).urgent}}
// paint everything on screen now, or until `ms` have passed
function flush(cam,cw,ch,ms){const t0=performance.now();while(step(cam,cw,ch,20,20)&&performance.now()-t0<(ms||1e9));return missing(cam,cw,ch)===0}
function missing(cam,cw,ch){const r=rangeOf(cam,cw,ch,0);let n=0;for(let y=r.y0;y<=r.y1;y++)for(let x=r.x0;x<=r.x1;x++)if(!ready(tiles.get(idOf(x,y))))n++;return n}
function ensure(x,y){const tx=Math.max(0,Math.min(NT-1,Math.floor(x/TS))),ty=Math.max(0,Math.min(NT-1,Math.floor(y/TS)));if(!ready(tiles.get(idOf(tx,ty)))){finish();if(!ready(tiles.get(idOf(tx,ty)))){begin(tx,ty,true);finish()}}}   // tests and one-off questions that need the exact height
// the stand-in picture under tiles that are not painted yet: one pixel per cell, shaded by the slope, lifted like the land by drawing it in row strips
let base=null;function baseC(){if(base)return base;base=mk(N,N);const c=base.getContext('2d'),I=c.createImageData(N,N),D=I.data;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,b=w.biome[i],sh=1+Math.max(-.35,Math.min(.35,(HC[y*(N+1)+x]-HC[(y+1)*(N+1)+x+1])*1.6));D[i*4]=CR[b]*sh;D[i*4+1]=CG[b]*sh;D[i*4+2]=CB[b]*sh;D[i*4+3]=255}c.putImageData(I,0,0);return base}
function compose(ctx,cam,cw,ch){const s=cam.s,r=rangeOf(cam,cw,ch,0);
  if(missing(cam,cw,ch))ctx.drawImage(baseC(),-cam.x*s,-cam.y*s,N*s,N*TILT*s);
  for(let y=r.y0;y<=r.y1;y++)for(let x=r.x0;x<=r.x1;x++){const t=tiles.get(idOf(x,y));if(!ready(t))continue;t.used=clock;ctx.drawImage(t.c,((x*TP-APR)/RES-cam.x)*s,(t.top/RES-HEAD-cam.y)*s,OW/RES*s,OH/RES*s)}}
// The composed ground is kept with a border around the screen: standing still or panning a little only copies it across, which is much cheaper than scaling
// 20 to 40 tiles every frame. It is composed again when the zoom changes, the view leaves the border, or a tile was painted.
const VB=96;let view=null,vx=null;
function draw(ctx,cam,cw,ch){clock++;const s=cam.s,W2=cw+2*VB,H2=ch+2*VB;
  if(!view){view=mk(W2,H2);vx=view.getContext('2d');view.key=null}
  if(view.width!==W2||view.height!==H2){view.width=W2;view.height=H2;view.key=null}
  let dx=view.key?Math.round((view.cx-cam.x)*s):0,dy=view.key?Math.round((view.cy-cam.y)*s):0;const key=s+':'+painted+':'+evicted;
  if(view.key!==key||Math.abs(dx)>VB||Math.abs(dy)>VB){view.key=key;view.cx=cam.x;view.cy=cam.y;dx=dy=0;vx.fillStyle='#1b1a14';vx.fillRect(0,0,W2,H2);vx.imageSmoothingEnabled=true;vx.imageSmoothingQuality='high';
    compose(vx,{s,x:cam.x-VB/s,y:cam.y-VB/s},W2,H2)}
  ctx.drawImage(view,dx-VB,dy-VB)}
// borders moved: recompute the wash and repaint only the tiles whose colours changed (the old picture stays up until the new one is ready)
function retint(colours,kinds){const ch=territory(colours,kinds);for(const id of ch)if(ready(tiles.get(id)))stale.add(id);if(job&&ch.has(job.id))stale.add(job.id);return ch.size}
return{RES,TILT,HGT,HMAX,TS,N,NT,POOL,VOLC,CANY,volcAt,canyonAt,waterAt,plateauAt,rawAt:(x,y)=>rawHeight(pxOf(x),pxOf(y),LAKES),coarseH,hAt,elevAt,chainPts,RIVERS,TRAILS,BRIDGES,ROAD,TR,TGc,TB,TAl,step,flush,missing,ensure,draw,compose,retint,rangeOf,
  stats:()=>({tiles:[...tiles.values()].filter(ready).length,painted,evicted,stale:stale.size,bytes:[...tiles.values()].filter(t=>t.c).length*OW*OH*4})}}
const Ground={create,hash,vnoise,RES,TILT,HGT,HMAX,TS};
if(typeof module!=='undefined'&&module.exports)module.exports=Ground;else root.Ground=Ground;
})(typeof globalThis!=='undefined'?globalThis:this);
