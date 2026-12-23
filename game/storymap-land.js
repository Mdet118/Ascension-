// The land of the storybook map, worked out in a worker. Heights, cliffs and shores come from world3d-land.js; this file paints the ground,
// marks roads and shade, and plants every land with its own fantasy: toadstools, violet groves, ice, embers, glowing marsh. Looks only.
'use strict';
importScripts('world3d-land.js'+self.location.search);
(function(root){
const L=root.World3DLand,{noise,hash,PX}=L,FL=[1,1,1,1,0,0,0,0,1,1,0,1,1,0,1,0,1,1,1,0,1,0,0,0];
const COL={ocean:[52,140,160],coast:[240,217,156],plains:[164,194,72],forest:[112,164,60],desert:[240,204,120],snow:[232,240,250],hills:[150,178,84],mountain:[142,156,104],swamp:[82,136,104],badlands:[192,106,72],tundra:[176,200,206]},GROVE=[134,122,160];
const grove=(x,y)=>noise(x*.055+11,y*.055+4)*.75+noise(x*.19,y*.19+2)*.25;
let aux=null;
function picture(D,wet){const N=D.N,NM=D.names,Z=N*PX,o=new Uint8Array(Z*Z*4);aux=new Uint8Array(Z*Z*2);
  for(let j=0;j<Z;j++)for(let i=0;i<Z;i++){const u=(i+.5)/PX,v=(j+.5)/PX,wx=u+(noise(u*.55,v*.55)-.5)*2.6+(noise(u*1.9,v*1.9)-.5)*.9,wy=v+(noise(u*.55+50,v*.55)-.5)*2.6+(noise(u*1.9+30,v*1.9)-.5)*.9,a=Math.max(0,Math.min(N-1,wx|0)),b=Math.max(0,Math.min(N-1,wy|0));let k=NM[D.biome[b*N+a]];if(k==='river'||k==='ocean')k='plains';const w=wet(u,v);if(w>.24&&k!=='snow'&&k!=='tundra')k='coast';
    const C=COL[k]||COL.plains,g=.88+noise(u*1.7,v*1.7)*.15+noise(u*.23,v*.23)*.12,q=(j*Z+i)*4;let r=C[0],e=C[1],f=C[2];
    if(k==='plains'||k==='hills'){const d=noise(u*.075+20,v*.075)-.42;r+=d*70;e+=d*24;const p=noise(u*.31+7,v*.31);{const m=Math.max(0,Math.min(1,(p-.60)*4));r+=24*m;e-=2*m;f-=6*m}}else if(k==='forest'){const m=Math.max(0,Math.min(1,(grove(u,v)-.56)*9));r+=(GROVE[0]-r)*m*.8;e+=(GROVE[1]-e)*m*.8;f+=(GROVE[2]-f)*m*.8}
    o[q]=Math.min(255,r*g);o[q+1]=Math.min(255,e*g);o[q+2]=Math.min(255,f*g);o[q+3]=Math.max(0,Math.min(255,(.5-w)*620+128))}
  // rivers: dig the water in; roads: a soft ridge the graphics chip turns into a clean path or two pencil lines
  const walk=(L0,r,fn)=>{for(const l of L0)for(let k=0;k<l.length;k++){const p=l[k],q=l[k+1]||p,n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])*PX/1.5));for(let s=0;s<n;s++){const cx=(p[0]+(q[0]-p[0])*s/n)*PX,cy=(p[1]+(q[1]-p[1])*s/n)*PX,R=r*PX;for(let j=Math.max(0,Math.floor(cy-R));j<=Math.min(Z-1,cy+R);j++)for(let i=Math.max(0,Math.floor(cx-R));i<=Math.min(Z-1,cx+R);i++){const d=Math.hypot(i+.5-cx,j+.5-cy)/R;if(d<1)fn(j*Z+i,d)}}}};
  walk(D.rivers,.95,(e,d)=>{const m=(1-d)*.6;o[e*4]+=(236-o[e*4])*m*.5;o[e*4+1]+=(214-o[e*4+1])*m*.5;o[e*4+2]+=(150-o[e*4+2])*m*.5});walk(D.rivers,.9,(e,d)=>{const v=Math.max(0,Math.min(255,(d-.52)*700+128));if(v<o[e*4+3])o[e*4+3]=v});
  walk(D.trails,1.1,(e,d)=>{const v=255*(1-d);if(v>aux[e*2]&&o[e*4+3]>120)aux[e*2]=v});return o}
function shade(N,x,y,rx,ry,a){const Z=N*PX,cx=x*PX,cy=y*PX;rx*=PX;ry*=PX;for(let j=Math.max(0,Math.floor(cy-ry));j<=Math.min(Z-1,cy+ry);j++)for(let i=Math.max(0,Math.floor(cx-rx));i<=Math.min(Z-1,cx+rx);i++){const d=Math.hypot((i+.5-cx)/rx,(j+.5-cy)/ry);if(d>=1)continue;const e=(j*Z+i)*2+1,v=a*Math.min(1,(1-d)*2.2)*255;if(v>aux[e])aux[e]=v}}
const S=32;
// what grows where: [how many to a cell, [kind, share]...]. More of the small things than the tall, so armies stay easy to see
const LAND={plains:[.30,[7,.40],[6,.24],[4,.07],[0,.12],[1,.12],[2,.05]],forest:[2.0,[0,.36],[1,.30],[3,.16],[2,.06],[7,.08],[4,.04]],grove:[1.5,[9,.40],[8,.16],[4,.18],[3,.08],[6,.10],[23,.03],[0,.05]],hills:[.34,[20,.24],[7,.26],[6,.18],[5,.12],[21,.05],[1,.15]],mountain:[.55,[3,.42],[5,.26],[23,.24],[20,.08]],swamp:[.75,[10,.30],[22,.34],[11,.30],[9,.06]],snow:[.42,[12,.68],[13,.32]],tundra:[.30,[12,.40],[13,.26],[5,.24],[23,.10]],badlands:[.30,[14,.50],[15,.50]],desert:[.17,[16,.44],[17,.26],[5,.18],[23,.12]],coast:[.22,[18,.52],[19,.40],[5,.08]]};
function trees(D,hAt,mAt,wet){const N=D.N,NM=D.names,out=[],near=new Uint8Array(N*N);for(const p of D.places){const big=p.big?4:p.kind==='castle'||p.kind==='town'?3:2.3;for(let y=Math.floor(p.y-big);y<=p.y+big+1;y++)for(let x=Math.floor(p.x-big);x<=p.x+big;x++)if(x>=0&&y>=0&&x<N&&y<N)near[y*N+x]=1;const s=p.kind==='castle'?1.25:p.kind==='den'||p.kind==='ruin'||p.kind==='camp'?.6:.95;shade(N,p.x+.5+1.7*s,p.y+.5-.9*s,2.6*s,1.5*s,.62)}
  for(const l0 of[D.trails,D.rivers])for(const l of l0)for(const q of l){const x=q[0]|0,y=q[1]|0;if(x>=0&&y>=0&&x<N&&y<N&&!near[y*N+x])near[y*N+x]=2}
  for(let cy=0;cy<N;cy+=S)for(let cx=0;cx<N;cx+=S){const tall=[],low=[];for(let y=cy;y<Math.min(N,cy+S);y++)for(let x=cx;x<Math.min(N,cx+S);x++){const i=y*N+x;if(near[i]===1)continue;let b=NM[D.biome[i]];if(b==='ocean'||b==='river')continue;if(b==='forest'&&grove(x,y)>.6)b='grove';const W=LAND[b];if(!W)continue;const thick=b==='plains'||b==='hills'?noise(x*.17+3,y*.17)>.68?3.2:noise(x*.09,y*.09+6)>.6?1.5:.75:1,n=W[0]*thick*(near[i]===2?.35:1);
      for(let q=0,m=Math.floor(n+hash(x*3+1,y*7));q<m;q++){const X=x+hash(x*5+q,y),Y=y+hash(x,y*5+q),hi=mAt(X,Y);if(wet(X,Y)>.3||D.volcano&&Math.hypot(X-D.volcano.x,Y-D.volcano.y)<D.volcano.r*1.15)continue;const st=Math.abs(hAt(X+.5,Y)-hAt(X-.5,Y))+Math.abs(hAt(X,Y+.5)-hAt(X,Y-.5));if(hi>3.8||st>1.15)continue;
        let v=hash(x*7+q*3,y*3+q),k=W[1][0];for(let z=1;z<W.length;z++){k=W[z][0];if((v-=W[z][1])<0)break}
        const s=.82+hash(x+q,y+9)*.5;(FL[k]?tall:low).push(X,hAt(X,Y),Y,s,k);if(FL[k])shade(N,X+.42*s,Y-.22*s,.62*s,.40*s,.58)}}
    const n=(tall.length+low.length)/5;if(!n)continue;out.push({mid:[cx+S/2,cy+S/2],h:hAt(cx+S/2,cy+S/2),tall:tall.length/5,n,A:Float32Array.from(tall.concat(low))})}
  return out}
root.onmessage=e=>{const r=L.build(e.data,{picture,trees}),t=[r.FH.buffer,r.FM.buffer,r.pic.buffer,aux.buffer];r.aux=aux;for(const c of r.chunks)for(const l of c.levels)t.push(l.P.buffer,l.Q.buffer,l.A.buffer);for(const q of r.trees)t.push(q.A.buffer);root.postMessage(r,t)};
})(self);
