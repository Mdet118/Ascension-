// The land of the 3D world map, worked out away from the screen (in a worker) so the game never stops for it. Input: the coarse heights, biomes, rivers,
// trails and places of the real world. Output: fine heights, one ground picture, ready mesh chunks and trees. Looks only: movement rules never read it.
(function(root){
'use strict';
const FN=3,PX=5,UP=7.5,S=48,B=24;
const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>13))*1274126177|0;return((h^(h>>16))&1023)/1023};
const noise=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b,s=f*f*(3-2*f),t=g*g*(3-2*g);return(hash(a,b)*(1-s)+hash(a+1,b)*s)*(1-t)+(hash(a,b+1)*(1-s)+hash(a+1,b+1)*s)*t};
const COL={ocean:[40,92,126],coast:[204,190,138],plains:[122,160,84],forest:[82,122,66],desert:[218,184,112],snow:[236,240,244],hills:[136,146,88],mountain:[112,132,84],swamp:[84,106,72],badlands:[180,106,72],tundra:[150,160,132]};
const grid=(G,W,x,y)=>{const a=Math.max(0,Math.min(W-1.001,x)),b=Math.max(0,Math.min(W-1.001,y)),i=a|0,j=b|0,f=a-i,g=b-j,o=j*W+i;return(G[o]*(1-f)+G[o+1]*f)*(1-g)+(G[o+W]*(1-f)+G[o+W+1]*f)*g};
function build(D,own){own=own||{};const N=D.N,NM=D.names,W=N*FN+1,H=Float32Array.from(D.H),id=n=>NM.indexOf(n),base=(x,y)=>grid(H,N+1,x,y)*UP;
  // level ground under every place, eased into the land around it
  for(const p of D.places){const R=p.big?3.4:p.kind==='castle'||p.kind==='town'||p.kind==='fort'?2.6:1.8,cx=p.x+.5,cy=p.y+.5;let sum=0,n=0;for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){sum+=base(cx+x,cy+y);n++}const h=sum/n/UP;
    for(let y=Math.max(0,Math.floor(cy-R-5));y<=Math.min(N,cy+R+5);y++)for(let x=Math.max(0,Math.floor(cx-R-5));x<=Math.min(N,cx+R+5);x++){const t=Math.min(1,Math.max(0,Math.hypot(x-cx,y-cy)-R)/4),k=t*t*(3-2*t);H[y*(N+1)+x]=h*(1-k)+H[y*(N+1)+x]*k}}
  // how deep inside its own kind of land each cell lies
  const dist=is=>{const d=new Float32Array(N*N);for(let i=0;i<N*N;i++)d[i]=is(i)?99:0;const pass=(a,b,s)=>{for(let y=a;y!==b;y+=s)for(let x=a;x!==b;x+=s){const i=y*N+x;if(!d[i])continue;let m=d[i];if(x-s>=0&&x-s<N)m=Math.min(m,d[i-s]+1);if(y-s>=0&&y-s<N){m=Math.min(m,d[i-s*N]+1);if(x-s>=0&&x-s<N)m=Math.min(m,d[i-s*N-s]+1.41);if(x+s>=0&&x+s<N)m=Math.min(m,d[i-s*N+s]+1.41)}d[i]=m}};pass(0,N,1);pass(N-1,-1,-1);return d};
  const mt=id('mountain'),hl=id('hills'),bl=id('badlands'),oc=id('ocean'),bio=D.biome,dm=dist(i=>bio[i]===mt),db=dist(i=>bio[i]===bl),dh=dist(i=>bio[i]===hl||bio[i]===mt);
  // roads, rivers and places keep the mountains off
  const keep=new Float32Array(N*N).fill(99),spare=(x,y,r)=>{for(let j=Math.floor(y-r-5);j<=y+r+5;j++)for(let i=Math.floor(x-r-5);i<=x+r+5;i++)if(i>=0&&j>=0&&i<N&&j<N){const q=Math.max(0,Math.hypot(i-x,j-y)-r);if(q<keep[j*N+i])keep[j*N+i]=q}};
  for(const p of D.places)spare(p.x+.5,p.y+.5,p.big?4:2.4);for(const L of[D.trails,D.rivers])for(const l of L)for(let k=0;k<l.length;k+=4)spare(l[k][0],l[k][1],.7);
  // soft water: 0 dry, 1 deep, so shores are curves and not steps
  let wa=new Float32Array(N*N);for(let i=0;i<N*N;i++)wa[i]=bio[i]===oc?1:0;{const t=new Float32Array(N*N);for(let k=0;k<2;k++){for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0,c=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(x+a>=0&&y+b>=0&&x+a<N&&y+b<N){const q=a&&b?.5:a||b?.8:1.4;s+=wa[(y+b)*N+x+a]*q;c+=q}t[y*N+x]=s/c}wa.set(t)}}
  const wet=(x,y)=>grid(wa,N,x-.5,y-.5)+(noise(x*1.3+5,y*1.3)-.5)*.22+(noise(x*3.7,y*3.7+8)-.5)*.1;
  const ridge=(x,y)=>{let a=1,s=0,w=1,f=1;for(let k=0;k<4;k++){let n=1-Math.abs(noise(x*f+k*17.3,y*f+k*9.1)*2-1);n*=n*w;w=Math.min(1,n*1.7);s+=n*a;a*=.4;f*=2.1}return s/1.35};
  const FH=new Float32Array(W*W),FM=new Float32Array(W*W);
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const x=i/FN,y=j/FN,o=j*W+i;let h=base(x,y),m=0;const cx=Math.min(N-1,x|0),cy=Math.min(N-1,y|0),near=dh[cy*N+cx]>0||db[cy*N+cx]>0||dh[Math.min(N-1,cy+3)*N+Math.min(N-1,cx+3)]>0||dh[Math.max(0,cy-3)*N+Math.max(0,cx-3)]>0||dh[Math.max(0,cy-3)*N+Math.min(N-1,cx+3)]>0||dh[Math.min(N-1,cy+3)*N+Math.max(0,cx-3)]>0;
    if(near){const wx=x+(noise(x*.21,y*.21)-.5)*5,wy=y+(noise(x*.21+40,y*.21)-.5)*5,k0=Math.min(1,grid(keep,N,x,y)/4.5),k=k0*k0*(3-2*k0),d=grid(dm,N,wx,wy);
      if(d>.05){const t=Math.min(1,d/7.5),up=t*t*(3-2*t)*.55+t*.45,r=ridge(wx*.062,wy*.062);m=up*(1.6+r*10.5)*(.55+noise(x*.05+7,y*.05)*.95)}
      const e=grid(dh,N,x,y);if(e>.05&&d<3)m+=Math.min(1,e/4)*ridge(x*.12+30,y*.12)*1.3*(1-Math.min(1,d/3));
      const b=grid(db,N,wx,wy);if(b>.05){const v=noise(x*.13+3,y*.13+8)*.7+noise(x*.31,y*.31)*.3,q=Math.max(0,v-.42)*8.5,f=q-Math.floor(q),st=Math.floor(q)+Math.min(1,Math.max(0,f-.72)/.2);m+=Math.min(1,b/3)*st*1.05}
      m*=k}
    const wv=grid(wa,N,x-.5,y-.5);if(wv>.02){const q=Math.max(0,Math.min(1,(wv-.3)/.4));h-=q*q*(3-2*q)*.42;m*=1-Math.min(1,wv*2)}
    if(D.volcano){const q=Math.hypot(x-D.volcano.x,y-D.volcano.y)/D.volcano.r;if(q<1.25){const c=q<.16?.86-(.16-q)*2.2:Math.pow(Math.max(0,1-q/1.25),1.35)*1.06;h=Math.max(h,h*.4+c*9+ridge(x*.3,y*.3)*.7*Math.min(1,q*3)*(1.25-q))}}
    FM[o]=m;FH[o]=h+m}
  settle(FH,FM,W,14,.5);rain(FH,FM,W);settle(FH,FM,W,3,.62);
  for(const l of D.rivers)for(let k=0;k<l.length;k+=2){const[x,y]=l[k];for(let j=Math.max(0,Math.ceil((y-1.1)*FN));j<=Math.min(W-1,(y+1.1)*FN);j++)for(let i=Math.max(0,Math.ceil((x-1.1)*FN));i<=Math.min(W-1,(x+1.1)*FN);i++){const q=Math.hypot(i/FN-x,j/FN-y);if(q<1.1){const o=j*W+i,t=base(i/FN,j/FN)-.28*(1-q/1.1);if(FH[o]>t)FH[o]=t}}}
  // the storybook's hills roll softly: rock is only rounded a little
  {const t=new Float32Array(W);for(let k=0;k<7;k++){for(let j=1;j<W-1;j++){const o=j*W;for(let i=1;i<W-1;i++)t[i]=FH[o+i]<.22||FM[o+i]>.5&&k>3?FH[o+i]:FH[o+i]*.34+(FH[o+i-1]+FH[o+i+1]+FH[o+i-W]+FH[o+i+W])*.165;for(let i=1;i<W-1;i++)FH[o+i]=t[i]}}}
  const hAt=(x,y)=>grid(FH,W,x*FN,y*FN),mAt=(x,y)=>grid(FM,W,x*FN,y*FN);
  return{N,FN,FH,FM,PX,pic:(own.picture||picture)(D,wet),chunks:chunks(D,hAt,mAt),trees:(own.trees||trees)(D,hAt,mAt,wet)}}
// slopes that are too steep slide until they rest, as loose rock does
function settle(FH,FM,W,times,max){for(let t=0;t<times;t++)for(let j=1;j<W-1;j++)for(let i=1;i<W-1;i++){const o=j*W+i;if(FM[o]<.3)continue;const h=FH[o];let lo=o,d=max,e;if((e=h-FH[o-1])>d){d=e;lo=o-1}if((e=h-FH[o+1])>d){d=e;lo=o+1}if((e=h-FH[o-W])>d){d=e;lo=o-W}if((e=h-FH[o+W])>d){d=e;lo=o+W}if(lo!==o){const v=(d-max)*.42;FH[o]-=v;FH[lo]+=v;FM[o]=Math.max(.3,FM[o]-v);if(FM[lo]>.1)FM[lo]+=v}}}
// thousands of drops run downhill, cut gullies and leave their load at the foot
function rain(FH,FM,W){const at=[];for(let j=2;j<W-2;j+=2)for(let i=2;i<W-2;i+=2)if(FM[j*W+i]>1.2)at.push(j*W+i);const n=Math.min(170000,at.length*3|0);for(let q=0;q<n;q++){const o0=at[(Math.imul(q+7,2654435761)>>>0)%at.length];let x=o0%W+hash(q,3),y=(o0/W|0)+hash(q,9),vx=0,vy=0,sp=1,wa=1,se=0;
    for(let s=0;s<34;s++){const i=x|0,j=y|0;if(i<1||j<1||i>W-3||j>W-3)break;const f=x-i,g=y-j,o=j*W+i,a=FH[o],b=FH[o+1],c=FH[o+W],e=FH[o+W+1],gx=(b-a)*(1-g)+(e-c)*g,gy=(c-a)*(1-f)+(e-b)*f,h=(a*(1-f)+b*f)*(1-g)+(c*(1-f)+e*f)*g;vx=vx*.12-gx*.88;vy=vy*.12-gy*.88;const l=Math.hypot(vx,vy);if(l<1e-5)break;vx/=l;vy/=l;x+=vx;y+=vy;
      const u=x|0,v=y|0;if(u<1||v<1||u>W-3||v>W-3)break;const F=x-u,G=y-v,O=v*W+u,h2=(FH[O]*(1-F)+FH[O+1]*F)*(1-G)+(FH[O+W]*(1-F)+FH[O+W+1]*F)*G,dh=h2-h,cap=Math.max(-dh,.012)*sp*wa*3.2;let ch;if(se>cap||dh>0){ch=dh>0?Math.min(dh,se):(se-cap)*.28;se-=ch}else{ch=-Math.min((cap-se)*.24,-dh*.75);if(FM[o]<.4)ch=0;se-=ch}
      FH[o]+=ch*(1-f)*(1-g);FH[o+1]+=ch*f*(1-g);FH[o+W]+=ch*(1-f)*g;FH[o+W+1]+=ch*f*g;sp=Math.sqrt(Math.max(.05,sp*sp-dh*3));wa*=.972}}}
// the ground seen from above. Alpha says how dry it is: the graphics chip draws moving water where it is 0.
function picture(D,wet){const N=D.N,NM=D.names,Z=N*PX,o=new Uint8Array(Z*Z*4);
  for(let j=0;j<Z;j++)for(let i=0;i<Z;i++){const u=(i+.5)/PX,v=(j+.5)/PX,wx=u+(noise(u*.55,v*.55)-.5)*2.6+(noise(u*1.9,v*1.9)-.5)*.9,wy=v+(noise(u*.55+50,v*.55)-.5)*2.6+(noise(u*1.9+30,v*1.9)-.5)*.9,a=Math.max(0,Math.min(N-1,wx|0)),b=Math.max(0,Math.min(N-1,wy|0));let k=NM[D.biome[b*N+a]];if(k==='river'||k==='ocean')k='plains';const w=wet(u,v);if(w>.24&&k!=='snow'&&k!=='tundra')k='coast';
    const C=COL[k]||COL.plains,g=.85+noise(u*1.7,v*1.7)*.2+noise(u*.23,v*.23)*.1+(hash(i,j)-.5)*.06,q=(j*Z+i)*4,dr=k==='plains'||k==='hills'?(noise(u*.075+20,v*.075)-.42)*78:0;o[q]=Math.max(0,Math.min(255,(C[0]+dr)*g));o[q+1]=Math.min(255,C[1]*g);o[q+2]=Math.min(255,C[2]*g);o[q+3]=Math.max(0,Math.min(255,(.5-w)*620+128))}
  const stamp=(L,r,c,al,wob)=>{for(const l of L)for(let k=0;k<l.length;k++){const p=l[k],q=l[k+1]||p,n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])*PX/2));for(let s=0;s<n;s++){const cx=(p[0]+(q[0]-p[0])*s/n)*PX,cy=(p[1]+(q[1]-p[1])*s/n)*PX,R=r*PX*(1+(wob?(noise(cx*.06,cy*.06)-.5)*.5:0));for(let j=Math.max(0,Math.floor(cy-R));j<=Math.min(Z-1,cy+R);j++)for(let i=Math.max(0,Math.floor(cx-R));i<=Math.min(Z-1,cx+R);i++){const d=Math.hypot(i+.5-cx,j+.5-cy)/R;if(d>1)continue;const t=Math.min(1,(1-d)*R*.9),e=(j*Z+i)*4;if(al)o[e+3]=Math.min(o[e+3],255*(1-t));else if(o[e+3]>120){const m=t*.8;o[e]+=(c[0]-o[e])*m;o[e+1]+=(c[1]-o[e+1])*m;o[e+2]+=(c[2]-o[e+2])*m}}}}};
  stamp(D.rivers,.72,[176,166,120]);stamp(D.trails,.34,[128,100,64]);stamp(D.trails,.21,[202,172,120]);
  const land=[];stamp(D.rivers,.46,null,true,true);stamp(D.trails,.2,[150,120,80]);return o}
function chunks(D,hAt,mAt){const N=D.N,NM=D.names,out=[];for(let cy=0;cy<N;cy+=S)for(let cx=0;cx<N;cx+=S){let tall=0;for(let y=cy;y<=cy+S;y+=2)for(let x=cx;x<=cx+S;x+=2)tall=Math.max(tall,mAt(x,y));const vol=D.volcano&&D.volcano.x>cx-8&&D.volcano.x<cx+S+8&&D.volcano.y>cy-8&&D.volcano.y<cy+S+8;if(vol)tall=Math.max(tall,3);const levels=[];
    for(const[step,at]of tall>1.5?[[.5,0],[1,60],[2,150],[4,260]]:[[1,0],[2,95],[6,210]]){const n=S/step,M=n+1,V=M*M+4*M,P=new Float32Array(V*3),Q=new Int8Array(V*4),A=new Float32Array(V*3);let o=0;
      const vert=(x,z,sink)=>{const e=tall>1.5?.4:1,l=hAt(x-e,z),r=hAt(x+e,z),u=hAt(x,z-e),d=hAt(x,z+e),L=Math.hypot(l-r,2*e,u-d),h=hAt(x,z),c=Math.max(.5,step*.7),b=NM[D.biome[Math.min(N-1,z|0)*N+Math.min(N-1,x|0)]],vq=vol?Math.hypot(x-D.volcano.x,z-D.volcano.y)/D.volcano.r:9;
        P[o*3]=x;P[o*3+1]=h-sink;P[o*3+2]=z;Q[o*4]=(l-r)/L*127;Q[o*4+1]=2*e/L*127;Q[o*4+2]=(u-d)/L*127;A[o*3]=vq<1.25?Math.max(mAt(x,z),(1.25-vq)*5):mAt(x,z);A[o*3+1]=tall>1.5?(hAt(x-c,z)+hAt(x+c,z)+hAt(x,z-c)+hAt(x,z+c)-4*h)/(c*c):0;A[o*3+2]=vq<1.25?3:b==='badlands'?2:b==='snow'||b==='tundra'||z<N*.17?1:0;o++};
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)vert(cx+i*step,cy+j*step,0);const k=1.5+step*.02;for(let i=0;i<=n;i++)vert(cx+i*step,cy,k);for(let i=0;i<=n;i++)vert(cx+i*step,cy+S,k);for(let i=0;i<=n;i++)vert(cx,cy+i*step,k);for(let i=0;i<=n;i++)vert(cx+S,cy+i*step,k);
      levels.push({n,at,P,Q,A})}
    let hi=-9,lo=9;const p=levels[levels.length-1].P;for(let i=1;i<p.length;i+=3){hi=Math.max(hi,p[i]);lo=Math.min(lo,p[i])}out.push({mid:[cx+S/2,cy+S/2],hi:Math.max(hi,tall+4),lo,levels})}
  return out}
const KIND=['pine','oak','rock','cactus','palm','snowpine'];
function trees(D,hAt,mAt,wet){const N=D.N,NM=D.names,out=[],near=new Uint8Array(N*N);for(const p of D.places){const r=p.big?4:3;for(let y=p.y-r|0;y<=p.y+r;y++)for(let x=p.x-r|0;x<=p.x+r;x++)if(x>=0&&y>=0&&x<N&&y<N)near[y*N+x]=1}for(const L of[D.trails,D.rivers])for(const l of L)for(const q of l){const x=q[0]|0,y=q[1]|0;if(x>=0&&y>=0&&x<N&&y<N)near[y*N+x]=2}
  const many={forest:2.1,snow:.3,tundra:.14,plains:.07,hills:.14,swamp:.32,mountain:.8,badlands:.08,desert:.06,coast:.05};
  for(let cy=0;cy<N;cy+=B)for(let cx=0;cx<N;cx+=B){const L=KIND.map(()=>[]);for(let y=cy;y<cy+B;y++)for(let x=cx;x<cx+B;x++){const i=y*N+x;if(near[i]===1)continue;const b=NM[D.biome[i]],n=(many[b]||0)*(near[i]===2?.4:1)+((b==='plains'||b==='hills')&&noise(x*.17+3,y*.17)>.7?.75:0);for(let q=0;q<Math.floor(n+hash(x*3+1,y*7));q++){const X=x+hash(x*5+q,y),Y=y+hash(x,y*5+q),m=mAt(X,Y),v=hash(x,y*3+q);
        if(wet(X,Y)>.3||D.volcano&&Math.hypot(X-D.volcano.x,Y-D.volcano.y)<D.volcano.r*1.2)continue;const st=Math.abs(hAt(X+.5,Y)-hAt(X-.5,Y))+Math.abs(hAt(X,Y+.5)-hAt(X,Y-.5));if(m>3.8||st>1.15)continue;
        let k=b==='forest'?v<.35?0:1:b==='mountain'||b==='hills'?v<.3?2:0:b==='badlands'?2:b==='desert'?v<.8?3:2:b==='coast'?4:b==='snow'||b==='tundra'?5:v<.4?0:1;L[k].push(X,hAt(X,Y)-.03,Y,(.6+hash(x+q,y+9)*.55)*(k===2?.8:1.05),hash(q+x,y))}}
    L.forEach((l,k)=>{const n=l.length/5;if(!n)return;const M=new Float32Array(n*16),C=new Float32Array(n*3);for(let i=0;i<n;i++){const[x,h,y,s,t]=l.slice(i*5,i*5+5),a=x*9,c=Math.cos(a)*s,e=Math.sin(a)*s;M.set([c,0,-e,0,0,s,0,0,e,0,c,0,x,h,y,1],i*16);const g=.8+t*.4;C[i*3]=g*(1+(hash(i,k)-.5)*.16);C[i*3+1]=g;C[i*3+2]=g}out.push({k,n,M,C,mid:[cx+B/2,cy+B/2]})})}
  return out}
const Land={build,KIND,UP,FN,S,PX,noise,hash,grid};root.World3DLand=Land;
if(typeof importScripts==='function')root.onmessage=e=>{const r=build(e.data),t=[r.FH.buffer,r.FM.buffer,r.pic.buffer];for(const c of r.chunks)for(const l of c.levels)t.push(l.P.buffer,l.Q.buffer,l.A.buffer);for(const q of r.trees)t.push(q.M.buffer,q.C.buffer);root.postMessage(r,t)};
else if(typeof module!=='undefined'&&module.exports)module.exports=Land;else root.World3DLand=Land;
})(typeof self!=='undefined'?self:globalThis);
