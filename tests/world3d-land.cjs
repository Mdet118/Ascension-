// The 3D land: finite heights, level ground under places, water where the sea is, the whole world covered, and mountains where the rules have them.
const a=require('node:assert/strict'),T=require('../slice/terrain'),L=require('../game/world3d-land'),w=T.generate(7,192),N=192,H=new Float32Array(193*193);
for(let y=0;y<=N;y++)for(let x=0;x<=N;x++)H[y*193+x]=w.biome[Math.min(191,y)*N+Math.min(191,x)]===T.BIOME.ocean?0:w.elev[Math.min(191,y)*N+Math.min(191,x)];
const dry=[];for(let i=40*N+40;i<N*N&&dry.length<6;i+=1777)if(T.NAMES[w.biome[i]]==='plains')dry.push({x:i%N,y:i/N|0,kind:'castle'});
const t0=Date.now(),r=L.build({N,H,biome:w.biome,names:T.NAMES,rivers:[[[20,20],[22,24],[24,30]]],trails:[[[60,60],[70,64]]],places:dry,volcano:null}),ms=Date.now()-t0;
a.ok(r.FH.every(Number.isFinite));const W=N*3+1,h=(x,y)=>r.FH[Math.round(y*3)*W+Math.round(x*3)];for(const p of dry){let hi=-9,lo=9;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const v=h(p.x+.5+x,p.y+.5+y);hi=Math.max(hi,v);lo=Math.min(lo,v)}a.ok(hi-lo<.6,'level ground '+(hi-lo))}
const Z=N*5,al=(x,y)=>r.pic[(Math.floor(y*5)*Z+Math.floor(x*5))*4+3];let sea=0,ok=0,land=0,lok=0;for(let y=3;y<N-3;y+=2)for(let x=3;x<N-3;x+=2){const all=n=>[-2,0,2].every(q=>[-2,0,2].every(e=>(w.biome[(y+q)*N+x+e]===T.BIOME.ocean)===n));if(all(true)){sea++;if(al(x+.5,y+.5)<60)ok++}else if(all(false)&&Math.hypot(x-22,y-25)>9){land++;if(al(x+.5,y+.5)>200)lok++}}a.ok(ok/sea>.99,'sea is water');a.ok(lok/land>.99,'land is dry');a.ok(al(22,24)<60,'the river is water');
a.equal(r.chunks.length,16);for(const c of r.chunks)for(const l of c.levels){a.equal(l.P.length/3,(l.n+1)*(l.n+1)+4*(l.n+1));a.ok(l.P.every(Number.isFinite))}
let m=0,mo=0,pl=0,po=0;for(let i=0;i<N*N;i++){const v=r.FM[(i/N|0)*3*W+(i%N)*3];if(T.NAMES[w.biome[i]]==='mountain'){m++;mo+=v}else if(T.NAMES[w.biome[i]]==='plains'){pl++;po+=v}}a.ok(!m||mo/m>1);a.ok(po/pl<.4);
a.ok(r.trees.reduce((n,q)=>n+q.n,0)>1000);console.log('3D land OK ('+ms+' ms for a 192 world)');
