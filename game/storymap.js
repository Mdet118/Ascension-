// The world map as a living storybook. Land nobody has walked is a pencil drawing; it fills with colour the first time you see it.
// Same world, same camera numbers and same taps as before: game.js keeps cam {s,x,y}, this file turns it into a 3D view.
// One map cell is one unit; x runs east, z runs south, y is up. Names, counts and routes are drawn on top by game.js.
(function(root){
'use strict';
const TILT=.66,FOV=40,TAN=Math.tan(FOV*Math.PI/360);let T=null,K=null,state='none',D=null,scene,cam,uni,land=null,FH=null,FN=3,N=0;const chunks=[],woods=[],obj={};let lamps,posts=[],props,crowd,crit,clouds,flags,selR,smoke,last={},view={x:0,z:0,d:24,p:1,h:0};
const GL=()=>root.GL3;
function start(d,cb){if(state!=='none')return;state='loading';D=d;N=d.N;const fail=e=>{console.warn('no 3D map here',e&&(e.message||e));state='no';if(cb)cb(false)};
  GL().load(ok=>{if(!ok)return fail('three.js missing');T=root.THREE;K=root.Look;try{GL().open()}catch(e){return fail(e)}
    let wk;try{wk=new Worker('storymap-land.js'+(root.__rel||''))}catch(e){return fail(e)}let pics=false,ground=false;const go=()=>{if(pics&&ground)assemble(()=>{state='ready';if(cb)cb(true)},fail)};
    wk.onerror=e=>{wk.terminate();fail(e)};wk.onmessage=e=>{wk.terminate();land=e.data;ground=true;go()};K.load(ok2=>{if(!ok2){wk.terminate();return fail('pictures missing')}pics=true;go()});
    wk.postMessage({N,H:d.H,biome:d.biome,names:d.names,rivers:d.rivers,trails:d.trails,places:d.places,volcano:d.volcano})})}
// the pieces go into the scene a few milliseconds at a time, so the game never stops
function assemble(done,fail){const jobs=[setup];land.chunks.forEach(c=>jobs.push(()=>addChunk(c)));land.trees.forEach(t=>jobs.push(()=>addWood(t)));jobs.push(models,()=>{land=null});
  (function go(){try{const t=performance.now();while(jobs.length&&performance.now()-t<8)jobs.shift()()}catch(e){return fail(e)}if(jobs.length)setTimeout(go,0);else done()})()}
let mLand;
const LAND_V='attribute vec3 rk;varying vec2 wp;varying vec3 vk,wn;varying float wy,dz;void main(){wp=position.xz;wy=position.y;vk=rk;wn=normal;vec4 e=viewMatrix*vec4(position,1.);dz=-e.z;gl_Position=projectionMatrix*e;}';
const LAND_F=`uniform sampler2D gr,aux,ownT;uniform vec3 volc;uniform vec2 haze;varying vec2 wp;varying vec3 vk,wn;varying float wy,dz;
float ns(vec2 p){return texture2D(hatch,p).b;}
void main(){vec2 uv=wp/N;vec3 w=wash(wp);vec4 g0=texture2D(gr,uv);vec2 a0=texture2D(aux,uv).rg;vec3 n=normalize(wn),c=g0.rgb;float m=vk.x,rocky=smoothstep(.35,1.1,m);
 if(rocky>.0){vec3 fn=normalize(cross(dFdx(vec3(wp.x,wy,wp.y)),dFdy(vec3(wp.x,wy,wp.y))));if(fn.y<0.)fn=-fn;n=normalize(mix(n,fn,.24*rocky));}
 float sun=max(0.,dot(n,normalize(vec3(-.62,.66,.42)))),wet=1.-smoothstep(.46,.54,g0.a+(ns(wp*.23)-.5)*.10),nr=1.-smoothstep(26.,110.,dz),big=ns(wp*.023),mid=ns(wp*.11),green=smoothstep(0.,.10,c.g-max(c.r*.9,c.b));
 if(w.x>0.){   // land that has its colours
 float blades=texture2D(blade,vec2(wp.x,wp.y)*.335).r-.5;c*=1.+blades*mix(.16,.62,green)*mix(.18,1.,nr);c=mix(c,c*vec3(1.10,1.07,.84),green*smoothstep(.42,.75,mid)*.40);c=mix(c,c*vec3(.86,.97,.90),green*smoothstep(.52,.32,big)*.6);
 // paths
 float path=smoothstep(.70,.75,a0.r+(mid-.5)*.10+(ns(wp*.41)-.5)*.06)*(1.-wet);c=mix(c,vec3(.90,.72,.47)*(.84+.32*ns(wp*.27))*(1.+blades*.10),path);c*=1.-.22*(smoothstep(.62,.70,a0.r)-smoothstep(.70,.78,a0.r))*(1.-wet);
 // cliffs and peaks, painted in broad strokes
 if(rocky>0.){float kind=vk.z,cu=vk.y,sl=length(n.xz)/max(.05,n.y),y=wy+wp.x*.1+wp.y*.06+big*1.6,band=smoothstep(.35,.65,ns(vec2(y*.13,.3)))*.6+smoothstep(.35,.65,ns(vec2(y*.37,.7)))*.4;
  vec3 r=mix(vec3(.50,.45,.50),vec3(.70,.63,.58),band);if(kind>.5)r=mix(vec3(.52,.55,.70),vec3(.74,.78,.90),band);if(kind>1.5)r=mix(vec3(.62,.27,.18),vec3(.90,.52,.27),band);if(kind>2.5)r=mix(vec3(.17,.13,.17),vec3(.33,.25,.27),band);r*=.84+.42*texture2D(blade,vec2((wp.x+wp.y)*.22,wy*.30)).r-clamp(cu*.09,-.26,.26);
  float soil=clamp((1.05-sl)*1.5,0.,1.)*clamp(1.3-m/4.6+(big-.5)*1.6,0.,1.)*step(kind,2.5);r=mix(r,c*.96,soil);float line=kind>.5?2.4:7.2,sn=(kind>1.5?0.:1.)*smoothstep(0.,.6,m-line+(big-.5)*4.+clamp(cu*.35,-1.2,1.4))*smoothstep(1.8,1.1,sl);r=mix(r,vec3(.95,.97,1.),sn);c=mix(c,r,rocky);}
 float lum=clamp(sun*1.24,0.,1.)*(1.-a0.g*.92*(1.-wet));float pale=smoothstep(.72,.92,min(c.r,c.b));vec3 sh=mix(mix(vec3(.52,.60,.66),vec3(.62,.70,.92),pale),mix(vec3(1.10,1.03,.88),vec3(1.,1.01,1.05),pale),smoothstep(.12,.86,lum));c*=sh;
 // the seasons
 float cold=seas.y*smoothstep(.68,.40,uv.y+(big-.5)*.3);c=mix(c,c*vec3(1.42,.98,.62),seas.x*.6*green*(1.-rocky));c=mix(c,vec3(.90,.94,1.)*(.55+.5*lum),cold*(1.-wet)*smoothstep(.5,.85,n.y+(mid-.5)*.5)*.9);
 // water: broad painted ripples and a light rim along the shore
 if(wet>0.){float q=ns(wp*.055+vec2(tm*.004,tm*.003))*ns(wp*.071-vec2(tm*.004,0.)),d=smoothstep(.0,.42,g0.a);vec3 b=mix(vec3(.15,.63,.71),vec3(.36,.83,.82),d);b+=smoothstep(.34,.46,q)*.20*nr;{float ed=g0.a+(ns(wp*.23)-.5)*.10,lap=.035*sin(tm*.9+mid*9.);b=mix(b,vec3(.55,.90,.88),smoothstep(.10,.44,ed)*.55);b=mix(b,vec3(.95,1.,.97),smoothstep(.385,.43,ed+lap)*.85);b=mix(b,vec3(.95,1.,.97),smoothstep(.02,.0,abs(ed+lap-.29))*.35*nr);b+=vec3(.9,1.,.95)*smoothstep(.36,.44,ns(wp*vec2(.16,.42)+vec2(tm*.012,0.))*ns(wp.yx*vec2(.291,.107)+vec2(0.,tm*.009)))*smoothstep(.42,.62,ns(wp*.037+.4))*.15*nr;}c=mix(c,mix(b,vec3(.75,.87,.94),cold*.7),wet);}
 // whose land it is: a painted line where it ends
 if(dz>16.){vec2 ow=wp+(vec2(ns(wp*.0045),ns(wp*.0045+.4))-.5)*2.2,op=ow*2.-.5,of=fract(op),ob=(floor(op)+.5)/(N*2.),o1=vec2(.5/N,0.);vec4 A=texture2D(ownT,ob),B=texture2D(ownT,ob+o1),C=texture2D(ownT,ob+o1.yx),D=texture2D(ownT,ob+o1.xx);vec4 ww=vec4((1.-of.x)*(1.-of.y),of.x*(1.-of.y),(1.-of.x)*of.y,of.x*of.y);
  #define OWN(q) step(.495,q.a)
  #define DEEP(q) (q.a>.495?(q.a-.502)/.498:q.a/.4706)
  #define SHARE(X,Q) (distance(X.rgb,Q.rgb)+abs(OWN(X)-OWN(Q))<.02?DEEP(Q):1.-DEEP(Q))
  float sA=ww.x*SHARE(A,A)+ww.y*SHARE(A,B)+ww.z*SHARE(A,C)+ww.w*SHARE(A,D),sB=ww.x*SHARE(B,A)+ww.y*SHARE(B,B)+ww.z*SHARE(B,C)+ww.w*SHARE(B,D),sC=ww.x*SHARE(C,A)+ww.y*SHARE(C,B)+ww.z*SHARE(C,C)+ww.w*SHARE(C,D),sD=ww.x*SHARE(D,A)+ww.y*SHARE(D,B)+ww.z*SHARE(D,C)+ww.w*SHARE(D,D);
  vec4 o0=A;float os=sA;if(sB>os){o0=B;os=sB;}if(sC>os){o0=C;os=sC;}if(sD>os){o0=D;os=sD;}vec2 gr2=vec2(dFdx(os),-dFdy(os));os=clamp(.5+(os-.5)*3.2,.5,1.);float wd=clamp(dz*.012,.30,.62),on=OWN(o0)*(1.-wet)*smoothstep(16.,34.,dz),line=(1.-smoothstep(.5+wd*.8,.5+wd,os))*on,edge=(1.-smoothstep(.5+wd*.22,.5+wd*.34,os))*on;
  // a stitched seam in the colour of whoever owns the land, with a pale thread: it must not look like water
  {float an=floor(atan(gr2.y,gr2.x)/.7854+.5)*.7854+1.5708,st=smoothstep(.27,.22,abs(fract(dot(ow,vec2(cos(an),sin(an)))*.62)-.5));c=mix(c,o0.rgb*1.02+.05,line*.26*smoothstep(1.,.55,os));c=mix(c,mix(vec3(1.,.95,.80),o0.rgb*.55,.12),edge*st*.92);}c=mix(c,o0.rgb*1.1+.05,on*.12*smoothstep(40.,130.,dz));}
 c*=1.-.17*smoothstep(.50,.62,ns(wp*.0062+vec2(tm*.00042,-tm*.00016)));
 c=lit(c);if(vk.z>2.5){float vq=distance(wp,volc.xy)/volc.z,cr=smoothstep(.17,.08,vq),st=smoothstep(.55,.64,ns(vec2(atan(wp.y-volc.y,wp.x-volc.x)*.32,vq*.2)))*smoothstep(.8,.2,vq);c=mix(c,vec3(1.,.50,.12)*(.9+.25*sin(tm*1.4+big*20.)),max(cr,st*.85));}
 }
 // the drawing underneath, where it still shows
 float pen=1.,px1=max(fwidth(g0.a)*1.2,.02),pr=max(fwidth(a0.r)*1.1,.012);if(w.x<1.){vec4 h=texture2D(hatch,wp*.24);float dark=max(a0.g*.75,rocky*smoothstep(.75,.25,sun)),rag=(mid-.5)*.06;pen=1.-max(h.r*smoothstep(.12,.5,dark)*.44,h.g*smoothstep(.55,.95,dark)*.44);
 pen*=1.-.70*(1.-smoothstep(px1*.6,px1*1.5,abs(g0.a-.48+rag)));pen*=1.-.56*(1.-smoothstep(pr*.5,pr*1.3,abs(a0.r-.72+rag)))*(1.-wet);pen*=1.-.30*wet*smoothstep(.80,.96,sin(wp.y*5.2+mid*5.))*step(.42,big);
 if(rocky>0.){float el=fract(wy*.55+big*.4);pen*=1.-.30*rocky*smoothstep(.10,.0,abs(el-.5))*step(.3,1.-n.y);pen*=1.-.34*rocky*smoothstep(.05,.22,1.-n.y)*h.r;}
 pen*=1.-.20*step(.86,texture2D(blade,wp*.17).r)*(1.-wet)*nr;}
 c=join(paper()*pen,c,w);float far=smoothstep(haze.x,haze.y,dz);c=mix(c,mix(vec3(.96,.88,.70),vec3(.30,.36,.56),night)*mix(vec3(1.),day,.6),far*.85*w.x);c=mix(c,paper(),far*(1.-w.x));gl_FragColor=vec4(c,1.);}`;
function setup(){scene=new T.Scene();scene.background=new T.Color(.965,.95,.905);cam=new T.PerspectiveCamera(FOV,1,1,1500);
  const tex=(a,W,f,s)=>{const t=new T.DataTexture(a,W,W,f);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=s||1;t.unpackAlignment=1;t.needsUpdate=true;return t};
  const mist=new T.DataTexture(new Uint8Array(N*N),N,N,T.RedFormat);mist.minFilter=mist.magFilter=T.LinearFilter;mist.unpackAlignment=1;mist.needsUpdate=true;const own=new T.DataTexture(new Uint8Array(N*N*16),N*2,N*2,T.RGBAFormat);own.magFilter=own.minFilter=T.LinearFilter;own.needsUpdate=true;
  uni=K.uniforms();uni.mist.value=mist;uni.N.value=N;mLand=K.mat(LAND_V,LAND_F,{gr:{value:tex(land.pic,N*land.PX,T.RGBAFormat,4)},aux:{value:tex(land.aux,N*land.PX,T.RGFormat,2)},ownT:{value:own},haze:{value:new T.Vector2(60,400)},volc:{value:new T.Vector3(D.volcano?D.volcano.x:-99,D.volcano?D.volcano.y:-99,D.volcano?D.volcano.r:1)}});uni.own=own;uni.haze=mLand.uniforms.haze}
const IX={};function indexOf(n){if(IX[n])return IX[n];const M=n+1,o=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*M+i,b=a+1,c=a+M,d=c+1;o.push(a,c,b,b,c,d)}
  [i=>i,i=>n*M+i,i=>i*M,i=>i*M+n].forEach((f,k)=>{const s=M*M+k*M;for(let i=0;i<n;i++)o.push(f(i),f(i+1),s+i,s+i,f(i+1),s+i+1,f(i),s+i,f(i+1),s+i,s+i+1,f(i+1))});return IX[n]=new T.BufferAttribute(new Uint16Array(o),1)}
function addChunk(c){const L=c.levels.map(l=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(l.P,3));g.setAttribute('normal',new T.BufferAttribute(l.Q,4,true));g.setAttribute('rk',new T.BufferAttribute(l.A,3));g.setIndex(indexOf(l.n));g.boundingSphere=new T.Sphere(new T.Vector3(c.mid[0],(c.hi+c.lo)/2,c.mid[1]),Math.hypot(24,24,(c.hi-c.lo)/2+2));const m=new T.Mesh(g,mLand);m.matrixAutoUpdate=false;m.visible=false;scene.add(m);return{m,at:l.at}});chunks.push({mid:c.mid,L})}
let box=null;const inView=(x,y,z,r)=>{obj.s.center.set(x,y,z);obj.s.radius=r;return box.intersectsSphere(obj.s)};
const trunks=new Map(),woodAt=(x,y)=>{for(let j=(y|0)-1;j<=(y|0)+1;j++)for(let i=(x|0)-1;i<=(x|0)+1;i++)for(const q of trunks.get(j*N+i)||[])if(Math.hypot(q[0]-x,q[1]-y)<1.25)return true;return false};
function addWood(t){for(let i=0;i<t.tall;i++){const x=t.A[i*5],y=t.A[i*5+2],k=(y|0)*N+(x|0);trunks.has(k)?trunks.get(k).push([x,y]):trunks.set(k,[[x,y]])}const m=K.flora(t.A,t.n);m.visible=false;m.matrixAutoUpdate=false;scene.add(m);woods.push({mid:t.mid,h:t.h,m,tall:t.tall,n:t.n})}
function models(){FH=land.FH;K.setGround(FH,N*FN+1);props=new K.Props(scene,260,true);crowd=new K.Crowd(scene,900);crit=new K.Critters(scene,220);clouds=new K.Clouds(scene,16);flags=new K.Flags(scene,120);lamps=new K.Lamps(scene,170);roadside();obj.d=new T.Object3D();obj.v=new T.Vector3();obj.s=new T.Sphere();obj.m=new T.Matrix4();box=new T.Frustum();
  selR=new T.Mesh(new T.RingGeometry(1.4,1.62,48).rotateX(-Math.PI/2),K.mat('varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}','varying vec2 v;void main(){float a=atan(v.y,v.x);gl_FragColor=vec4(1.,.84,.38,.55+.45*step(.35,fract(a*2.5465+tm*.35)));}',{},{transparent:true,depthWrite:false,depthTest:false}));selR.renderOrder=5;selR.visible=false;scene.add(selR);
  smoke=new T.InstancedMesh(new T.IcosahedronGeometry(.5,1),new T.MeshBasicMaterial({color:0x8a7c82,transparent:true,opacity:.42,depthWrite:false,toneMapped:false}),14);smoke.frustumCulled=false;smoke.count=0;scene.add(smoke);for(const k of['castle','fort','town','village0','village1','camp'])props.of(k)}
// ---- heights and the camera
const hAt=(x,y)=>{if(!FH)return 0;const W=N*FN+1,a=Math.max(0,Math.min(W-1.001,x*FN)),b=Math.max(0,Math.min(W-1.001,y*FN)),i=a|0,j=b|0,f=a-i,g=b-j,o=j*W+i;return(FH[o]*(1-f)+FH[o+1]*f)*(1-g)+(FH[o+W]*(1-f)+FH[o+W+1]*f)*g};
const pitchOf=d=>.80+.23*Math.max(0,Math.min(1,Math.log(d/13)/Math.log(15)));
function aim(c,W,H){if(last.s===c.s&&last.x===c.x&&last.y===c.y&&last.W===W&&last.H===H)return false;last={s:c.s,x:c.x,y:c.y,W,H};const x=c.x+W/c.s/2,z=Math.max(0,Math.min(N,(c.y+H/c.s/2)/TILT)),d=H/(2*TAN*c.s),p=pitchOf(d);
  // the look-at height follows the land loosely, so panning over a ridge does not jolt the picture
  let h=0;const r=Math.max(2,d*.12);for(const[a,b]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]])h+=hAt(x+a*r,z+b*r)/5;view={x,z,d,p,h};cam.position.set(x,h+Math.sin(p)*d,z+Math.cos(p)*d);cam.position.y=Math.max(cam.position.y,hAt(cam.position.x,cam.position.z)+1.5+d*.04);cam.lookAt(x,h,z);cam.aspect=W/H;cam.near=Math.max(.5,d*.08);cam.far=d*5+260;cam.updateProjectionMatrix();cam.updateMatrixWorld();uni.haze.value.set(d*1.7+20,d*4+150);return true}
function toScreen(x,y,W,H,up){const v=obj.v.set(x,hAt(x,y)+(up||0),y).project(cam);return v.z<1?[(v.x+1)/2*W,(1-v.y)/2*H]:[-1e5,-1e5]}
function toWorld(px,py,W,H){const v=obj.v.set(px/W*2-1,1-py/H*2,.5).unproject(cam).sub(cam.position).normalize(),o=cam.position;let t=0,pt=0;for(let i=0;i<400;i++){const y=o.y+v.y*t,g=hAt(o.x+v.x*t,o.z+v.z*t);if(y<=g){let a=pt,b=t;for(let k=0;k<10;k++){const m=(a+b)/2;if(o.y+v.y*m<=hAt(o.x+v.x*m,o.z+v.z*m))b=m;else a=m}t=b;break}pt=t;t+=Math.max(.12,(y-g)*.35);if(t>view.d*7+400)break}return{x:Math.max(0,Math.min(N,o.x+v.x*t)),y:Math.max(0,Math.min(N,o.z+v.z*t))}}
const size=()=>1+Math.max(0,Math.min(1.3,(view.d-45)/85));
// how well a spot is known: 0 a drawing, 1 in full colour
const seen=(x,y)=>{if(!uni.mistOn.value)return 1;const d=uni.mist.value.image.data,i=Math.max(0,Math.min(N-1,y|0))*N+Math.max(0,Math.min(N-1,x|0));return Math.max(0,Math.min(1,(240-d[i])/120))};
// ---- places. One that has just come into colour rises from the page
const SET={castle:1,fort:1,town:1,village:1,hub:1},NAME={hub:'market'},was=new Map();let sprung=0;
const nameOf=p=>p.kind==='village'?'village'+((p.x*7+p.y*3|0)&1):NAME[p.kind]||p.kind;
const spring=u=>u<1.4?1-Math.exp(-5*u)*Math.cos(9*u):1;
function placeAll(list,now){props.clear();flags.clear();const k0=size(),lo=view.d>58,have=new Set();sprung=0;
  const put=(p,c,known)=>{const s=k0*(p.big?1.22:1)*(p.kind==='castle'?.98:p.kind==='den'||p.kind==='ruin'?.92:1.06)/1,y=Math.min(hAt(p.x,p.y),hAt(p.x-1,p.y+1)+.2,hAt(p.x+1,p.y+1)+.2);if(!inView(p.x,y+1.5,p.y,4.5*s))return;const f=seen(p.x,p.y),id=p.x+','+p.y;let e=1;
    if(known){const w=was.get(id);if(f>.75){if(w===0)was.set(id,now);else if(w===undefined)was.set(id,1);const t=was.get(id);if(t>1){const u=(now-t)/900;if(u<1.6){e=.5+.5*spring(u);sprung=1}else was.set(id,1)}}else if(w===undefined)was.set(id,0)}
    props.add(nameOf(p),lo&&(p.kind!=='castle'||view.d>100)||f<.02&&view.d>30,p.x,y,p.y,s,c,e,0,f<.97&&view.d<90)};
  for(const p of list){have.add(p.x+','+p.y);put(p,p.col,true)}
  // towns and castles not found yet stand on the page as drawings, without a name
  if(uni.mistOn.value)for(const q of D.places){if(!SET[q.kind])continue;const p={x:q.x+.5,y:q.y+.5,kind:q.kind,big:q.big};if(have.has(p.x+','+p.y))continue;was.set(p.x+','+p.y,0);put(p,[120,120,130],false)}
  props.done()}
// ---- armies. Every man keeps his own place in the line and walks to it himself, so a column bends and closes up like real people
const men=new Map();let lastT=0;const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function troops(list,now){const dt=Math.min(.05,Math.max(0,(now-lastT)/1000));lastT=now;crowd.clear();const s=size(),near=view.d<34,far=view.d>62,alive=new Set();crowd.size.value=.30*s;let shown=0;for(const a of list)shown+=inView(a.x,hAt(a.x,a.y),a.y,4*s)?1:0;const lod=near&&shown<4?'_hi':far||shown>9?'_far':'';
  list.forEach((a,ai)=>{const id=a.id||a.kind+ai;alive.add(id);const n=a.kind==='scout'?2:a.kind==='caravan'?6:Math.max(6,Math.min(38,Math.round(Math.sqrt(a.n)*1.9))),yaw=Math.atan2(a.hx,a.hy);let g=men.get(id);
    if(!g||g.n!==n||Math.hypot(g.x-a.x,g.y-a.y)>6){const cols=a.kind==='scout'?2:a.kind==='caravan'?2:Math.max(3,Math.round(Math.sqrt(n*1.6))),kn=a.kind==='scout'?2:a.kind==='caravan'?0:Math.round(n*Math.min(.6,a.cav||0)),ar=a.kind==='army'?Math.round(n*.26):0,L=[];
      for(let i=0;i<n;i++){const r=i/cols|0,inRow=Math.min(cols,n-r*cols),u=(i%cols-(inRow-1)/2)*.70+((i*7)%5-2)*.014,v=.62-r*.78+((i*3)%4-1.5)*.02;L.push({k:i<kn?'knight':i>=n-ar?'archer':'guard',u,v:i<kn?v+.18:v,x:a.x+(u*Math.cos(yaw)+v*Math.sin(yaw))*s,y:a.y+(v*Math.cos(yaw)-u*Math.sin(yaw))*s,yaw,ph:(i*2.399+ai)%6.28,w:0})}g={n,L,yaw,wide:cols*.35};men.set(id,g)}
    const step=Math.hypot(a.x-g.x||0,a.y-g.y||0);g.x=a.x;g.y=a.y;g.v=dt>0?(g.v||0)*.8+Math.min(12,step/dt)*.2:g.v||0;g.yaw+=wrap(yaw-g.yaw)*Math.min(1,dt*5);const co=Math.cos(g.yaw),si=Math.sin(g.yaw),on=inView(a.x,hAt(a.x,a.y),a.y,4*s),team=a.wild?'_red':'_blue';
    for(const m of g.L){const gx=a.x+(m.u*co+m.v*si)*s,gy=a.y+(m.v*co-m.u*si)*s,ex=gx-m.x,ey=gy-m.y,l=Math.hypot(ex,ey);if(l>7||dt===0){m.x=gx;m.y=gy}else if(l>.01){const v=Math.min(l*4+g.v*.9,Math.max(2.4,g.v*1.6)+l*2);const q=Math.min(l,v*dt);m.x+=ex/l*q;m.y+=ey/l*q}
      const go=a.moving||l>.12;m.w+=((go?Math.min(1,.55+l*2):0)-m.w)*Math.min(1,dt*8);m.yaw+=wrap(g.yaw-m.yaw)*Math.min(1,dt*7);if(on)crowd.add(m.k+team+lod,m.x,hAt(m.x,m.y),m.y,m.yaw,m.ph,m.w,a.fight?1:0,a.col,(m.k==='knight'?.62:.36)*s*.5)}
    if(on&&a.kind!=='scout')flags.add(a.x+(-(g.wide+.25)*co+.35*si)*s,hAt(a.x,a.y),a.y+(.35*co+(g.wide+.25)*si)*s,.62*s,a.col);if(on&&a.kind==='caravan')cart(a,g,s)});
  for(const id of men.keys())if(!alive.has(id))men.delete(id);crowd.done();flags.done()}
const carts=[];function cart(a,g,s){carts.push([a.x-Math.sin(g.yaw)*.9*s,a.y-Math.cos(g.yaw)*.9*s,g.yaw,s,a.col])}
// ---- little creatures: a few near you in every land you know. They nibble and hop, and run when soldiers (or your finger) come close
const WILD={plains:[0,10,1],forest:[1,3,9],hills:[2,0,9],mountain:[9,2,2],swamp:[4,4,10],snow:[5,5,9],tundra:[5,2,5],badlands:[6,11,6],desert:[7,7,6],coast:[8,8,10]},pets=new Map(),BL=4;const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>13))*1274126177|0;return((h^(h>>16))&1023)/1023};let scare=null;
// ---- your own Lord (or Ulric, for who has not made one yet) waits near your home castle and strolls about. His model comes once the map stands; without it nothing is missing
let lord=null,asked=0,U=null,men0=[];
const freeAt=(x,y,h)=>x>2&&y>2&&x<N-3&&y<N-3&&hAt(x,y)>.02&&Math.abs(hAt(x+.6,y)-hAt(x-.6,y))+Math.abs(hAt(x,y+.6)-hAt(x,y-.6))<.7&&seen(x,y)>.9&&!woodAt(x,y)&&Math.hypot(x-h.x-.5,y-h.y-.5)>4.4&&!D.places.some(p=>Math.hypot(p.x+.5-x,p.y+.5-y)<3)&&!men0.some(a=>Math.hypot(a.x-x,a.y-y)<4.4);
const spot=h=>{for(let i=0;i<24;i++){const a=.25+Math.random()*2.6,r=5.4+Math.random()*3.4,x=h.x+.5+Math.cos(a)*r,y=h.y+.5+Math.sin(a)*r;if(freeAt(x,y,h))return{x,y}}return null};
// who leads an army walks at its head: you yourself, or a champion. At most three of them are built; the rest of the time they cost nothing
const heads={};function leaders(o,now,dt){const on=new Set();if(view.d<58&&lord&&!plainFx)for(const a of o.armies||[]){if(!a.hero||on.size>2||on.has(a.hero)||!inView(a.x,hAt(a.x,a.y),a.y,5))continue;if(a.hero==='me'&&o.home&&Math.hypot(a.x-o.home.x-.5,a.y-o.home.y-.5)<9)continue;let h=heads[a.hero];
    if(!h){if(Object.keys(heads).length>2)continue;h=heads[a.hero]={};const c=a.hero==='me'?null:(root.Champions||[]).find(c=>c.id===a.hero);if(!c&&a.hero!=='me')continue;root.LordMaker.make(scene,{world:true,look:c?c.look:root.MyLord.load()||root.MyLord.ULRIC,shade:K.shadeMat(root.LordMaker.SHADE.replace('FLAT;',K.FLAT))}).then(l=>{l.hide();l.ground=(x,z)=>hAt(x,z);h.man=l},e=>console.warn(e))}
    if(!h.man)continue;on.add(a.hero);const g=men.get(a.id),s=size(),yaw=g?g.yaw:Math.atan2(a.hx,a.hy),f=2.5*s,tx=a.x+Math.sin(yaw)*f,ty=a.y+Math.cos(yaw)*f,d=h.x===undefined?99:Math.hypot(tx-h.x,ty-h.y);if(d>5){h.x=tx;h.y=ty;h.yaw=yaw}else if(d>.01){const q=Math.min(d,dt*Math.max(d*4,(g&&g.v||0)*1.1));h.x+=(tx-h.x)/d*q;h.y+=(ty-h.y)/d*q}
    h.yaw+=wrap(yaw-h.yaw)*Math.min(1,dt*6);h.man.place(h.x,hAt(h.x,h.y),h.y,1.7*s,h.yaw,now/1000,dt,a.moving||d>.12)}
  for(const k in heads)if(!on.has(k)&&heads[k].man)heads[k].man.hide();return on}
function champion(o,now,dt){const led=leaders(o,now,dt);if(led.has('me')){if(lord)lord.hide();return}men0=o.armies||[];const h=o.home,plain=(()=>{try{return localStorage.getItem('ascension-effects')==='light'}catch(e){return false}})();if(!h||plain||view.d>75){if(lord)lord.hide();return}
  if(!asked){asked=now;return}if(asked>0&&now-asked>1500){asked=-1;const get=n=>new Promise((ok,no)=>{const s=document.createElement('script');s.src='look/'+n+'.js'+(root.__rel||'');s.onload=ok;s.onerror=no;document.head.append(s)});get('lord-looks').then(()=>get('lord')).then(()=>root.LordMaker.make(scene,{world:true,look:root.MyLord.load()||root.MyLord.ULRIC,shade:K.shadeMat(root.LordMaker.SHADE.replace('FLAT;',K.FLAT))})).then(l=>{l.hide();l.ground=(x,z)=>hAt(x,z);lord=l},e=>console.warn('the Lord stays away',e&&e.message))}
  if(!lord)return;const id=h.x+','+h.y;if(!U||U.id!==id){const p=spot(h);if(!p){lord.hide();return}U={id,x:p.x,y:p.y,yaw:-.1,go:null,t:now+9000}}
  if(!U.go&&(now>U.t||now>U.t-7000&&!freeAt(U.x,U.y,h))){U.go=spot(h);U.t=now+9000}let to=-.1;
  if(U.go){const dx=U.go.x-U.x,dy=U.go.y-U.y,d=Math.hypot(dx,dy),fw=Math.max(0,Math.cos(Math.atan2(dx,dy)-U.yaw))**3,nx=U.x+dx/(d||1)*dt*.95*fw*size(),ny=U.y+dy/(d||1)*dt*.95*fw*size();if(d<.1||!freeAt(nx,ny,h)){U.go=null;U.t=now+9000+Math.random()*14000}else{U.x=nx;U.y=ny;to=Math.atan2(dx,dy)}}
  const w=to-U.yaw;U.yaw+=Math.atan2(Math.sin(w),Math.cos(w))*Math.min(1,dt*(U.go?7:2.5));if(!inView(U.x,hAt(U.x,U.y),U.y,2.5)){lord.hide();return}lord.place(U.x,hAt(U.x,U.y),U.y,1.9*size(),U.yaw,now/1000,dt,!!U.go)}
function creatures(list,now,dt){crit.clear();if(view.d>42){if(view.d<110)sky(now,dt);crit.done();return}const R=Math.min(26,view.d*.95),x0=Math.floor((view.x-R)/BL),x1=Math.floor((view.x+R)/BL),y0=Math.floor((view.z-R*1.25)/BL),y1=Math.floor((view.z+R*.8)/BL),keep=new Set();
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const h=hash(i*13+5,j*7+3);if(h>.30||i<0||j<0||i*BL>=N-BL||j*BL>=N-BL)continue;const id=i+j*1000;keep.add(id);if(pets.has(id))continue;const n=1+(hash(i,j+99)*2.99|0),cx=(i+.2+hash(i,j)*.6)*BL,cy=(j+.2+hash(j,i)*.6)*BL,b=D.names[D.biome[(cy|0)*N+(cx|0)]],W=WILD[b],G=[];if(W){let k=W[hash(i+3,j+8)*2.99|0];if(b==='forest'&&hash(i+9,j)<.34)k=3;const kids=hash(i+21,j+5)<.45?2+(hash(j,i+31)*2.99|0):0;if(kids){G.push({k,x:cx,y:cy,hx:cx,hy:cy,dir:1,t:hash(1,i+j)*3,hop:0,run:0,vx:0,vy:0,s:.29});for(let q=0;q<kids;q++)G.push({k,baby:G[G.length-1],x:cx-.35*(q+1),y:cy+.12*(q%2),dir:1,t:0,hop:q*1.3,run:0,s:.145+hash(q,i)*.02})}else for(let q=0;q<n;q++)G.push({k,x:cx+q*.55-.3,y:cy+(q%2)*.5,hx:cx+q*.55,hy:cy+(q%2)*.5,dir:q%2?1:-1,t:hash(q,i+j)*4,hop:0,run:0,vx:0,vy:0,s:.24+hash(q+i,j)*.04})}pets.set(id,G)}
  for(const[id,G]of pets){if(!keep.has(id)){pets.delete(id);continue}for(const p of G){if(seen(p.x,p.y)<.5||hAt(p.x,p.y)<-.25&&p.k!==4&&p.k!==10)continue;
      // a baby keeps a step behind the one in front of it; the first follows its mother
      if(p.baby){const m=p.baby,mom=G[0],gap=m.baby?.18:.28,dx=m.x-p.x,dy=m.y-p.y,d=Math.hypot(dx,dy),far=d-gap;if(far>.03){const v=Math.min(far,dt*(mom.run>0?4.4:Math.min(2.2,.7+far*2.4)));p.x+=dx/d*v;p.y+=dy/d*v;if(Math.abs(dx)>.04)p.dir=dx>=0?1:-1;p.hop+=dt*(mom.run>0?19:13)}else if(p.hop%Math.PI>.3)p.hop+=dt*12;const u=Math.abs(Math.sin(p.hop));if(inView(p.x,hAt(p.x,p.y),p.y,.5))crit.add(p.x,hAt(p.x,p.y)+u*(mom.run>0?.13:.07),p.y,p.s*2.5,p.k,p.dir,.92+u*.16);continue}
      let fx=0,fy=0;
      for(const a of list){const dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy);if(d<3.1){fx+=dx/(d+.01);fy+=dy/(d+.01)}}if(scare&&now-scare.t<500){const dx=p.x-scare.x,dy=p.y-scare.y,d=Math.hypot(dx,dy);if(d<2.2){fx+=dx/(d+.01);fy+=dy/(d+.01)}}
      if(fx||fy){const l=Math.hypot(fx,fy)||1,a=(hash(p.k+1,p.s*1e4|0)-.5)*1.1,c=Math.cos(a),s=Math.sin(a);p.vx=(fx*c-fy*s)/l*3.6;p.vy=(fx*s+fy*c)/l*3.6;p.run=1.1+hash(p.s*1e4|0,3)*.7;p.back=now+9000}
      p.t-=dt;if(p.run>0){p.run-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.dir=p.vx>=0?1:-1;p.hop+=dt*13}
      else if(p.back&&now>p.back||p.t<0&&Math.hypot(p.x-p.hx,p.y-p.hy)>.1){const dx=p.hx-p.x,dy=p.hy-p.y,d=Math.hypot(dx,dy);if(d<.15){p.back=0;p.t=1.5+Math.random()*4;p.hx+=(Math.random()-.5)*.9;p.hy+=(Math.random()-.5)*.9}else{p.x+=dx/d*dt*.8;p.y+=dy/d*dt*.8;p.dir=dx>=0?1:-1;p.hop+=dt*8}}
      else if(p.t<0){p.t=1.5+Math.random()*4;p.hx=p.x+(Math.random()-.5)*1.4;p.hy=p.y+(Math.random()-.5)*1.4}
      else{const q=p.hop%Math.PI;if(q>.3)p.hop+=dt*8;}
      const u=Math.abs(Math.sin(p.hop)),up=p.run>0?.20:.11;if(inView(p.x,hAt(p.x,p.y),p.y,.6))crit.add(p.x,hAt(p.x,p.y)+u*up,p.y,p.s*2.5,p.k,p.dir,.94+u*.12+Math.sin(now/420+p.s*90)*.015)}}
  water(now,dt,R);treants(list,now,dt,R);sky(now,dt);crit.done()}
// ---- fish: now and then one leaps out of the water you are looking at
const fish=[];let nextFish=0;const wetAt=(x,y)=>{if(x<1||y<1||x>=N-1||y>=N-1)return false;const n=D.names[D.biome[(y|0)*N+(x|0)]];return(n==='ocean'||n==='river')&&hAt(x,y)<.4};
function water(now,dt,R){if(now>nextFish){nextFish=now+500+Math.random()*1500;for(let i=0;i<14;i++){const x=view.x+(Math.random()-.5)*R*1.5,y=view.z+(Math.random()-.6)*R*1.7;if(wetAt(x,y)&&wetAt(x+1,y)&&wetAt(x-1,y)&&seen(x,y)>.7){const pair=Math.random()<.35;fish.push({x,y,dir:Math.random()<.5?1:-1,t:0,s:.30+Math.random()*.12});if(pair)fish.push({x:x+.5,y:y+.3,dir:fish[fish.length-1].dir,t:-.18,s:.26});break}}}
  for(let i=fish.length-1;i>=0;i--){const f=fish[i];f.t+=dt/.95;if(f.t>1.45){fish.splice(i,1);continue}if(f.t<0)continue;const h=hAt(f.x,f.y);if(f.t<1){const u=f.t*2-1;crit.add(f.x+f.dir*u*.55,h+(1-u*u)*.85,f.y,f.s*2.6,12,f.dir,1,-f.dir*u*1.05)}for(const[t0,o]of[[0,-1],[.95,1]]){const q=(f.t-t0)/.45;if(q>0&&q<1)crit.add(f.x+f.dir*o*.55,h+.02,f.y,f.s*(1.2+q*1.6),22,1,1-q*.45)}}}
// ---- trees that are alive. They sleep among the others; an army wakes them, and now and then one stretches its legs
const ents=new Map(),EB=11;
function treants(list,now,dt,R){const x0=Math.floor((view.x-R-3)/EB),x1=Math.floor((view.x+R+3)/EB),y0=Math.floor((view.z-R*1.3)/EB),y1=Math.floor((view.z+R)/EB),keep=new Set();
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){if(i<0||j<0||hash(i*7+61,j*11+17)>.55)continue;const id=i+j*1000;keep.add(id);if(ents.has(id))continue;const x=(i+.15+hash(i,j+5)*.7)*EB,y=(j+.15+hash(j,i+5)*.7)*EB;if(x>=N-2||y>=N-2)continue;const b=D.names[D.biome[(y|0)*N+(x|0)]];if(!{forest:1,plains:1,hills:1,swamp:1,mountain:1}[b]||D.places.some(p=>Math.hypot(p.x-x,p.y-y)<4)||woodAt(x,y)){ents.set(id,null);continue}ents.set(id,{x,y,hx:x,hy:y,k:b==='mountain'||hash(i,j)<.4?1:0,s:.78+hash(i,j+9)*.24,dir:1,awake:0,nap:now+6000+Math.random()*30000,ph:0})}
  for(const[id,e]of ents){if(!keep.has(id)){ents.delete(id);continue}if(!e||seen(e.x,e.y)<.5)continue;let fx=0,fy=0;for(const a of list){const dx=e.x-a.x,dy=e.y-a.y,d=Math.hypot(dx,dy);if(d<3.6){fx+=dx/(d+.01);fy+=dy/(d+.01)}}
    if((fx||fy)&&e.awake<=0){const l=Math.hypot(fx,fy)||1;e.tx=e.x+fx/l*3.2;e.ty=e.y+fy/l*3.2;e.awake=6;e.ph=0}else if(scare&&now-scare.t<300&&Math.hypot(e.x-scare.x,e.y-scare.y)<1.4&&e.awake<=0){e.tx=e.x+(Math.random()-.5)*3;e.ty=e.y+(Math.random()-.5)*3;e.awake=5;e.ph=0}
    else if(now>e.nap){e.nap=now+20000+Math.random()*40000;const a=Math.random()*6.28;e.tx=e.hx+Math.cos(a)*2;e.ty=e.hy+Math.sin(a)*2;e.awake=5;e.ph=0}
    let cell=e.k?18:15,tilt=0,sq=1+Math.sin(now/900+e.s*30)*.008;if(e.awake>0){e.awake-=dt;e.ph+=dt;const go=e.ph>.8,dx=e.tx-e.x,dy=e.ty-e.y,d=Math.hypot(dx,dy);if(go&&d>.08){const v=Math.min(d,dt*1.15);const nx=e.x+dx/d*v,ny=e.y+dy/d*v;if(!wetAt(nx,ny)&&Math.abs(hAt(nx,ny)-hAt(e.x,e.y))<.4){e.x=nx;e.y=ny}else e.awake=Math.min(e.awake,.4);e.dir=dx>=0?1:-1}const st=Math.floor(e.ph*4.2)%2;cell=e.k?(go&&st?23:19):(go&&st?17:16);tilt=go?Math.sin(e.ph*13)*.06:Math.sin(e.ph*38)*.05;sq=1+Math.abs(Math.sin(e.ph*13))*.05}
    const h=hAt(e.x,e.y);if(inView(e.x,h+1,e.y,1.8))crit.add(e.x,h,e.y,2.35*e.s,cell,e.dir,sq,tilt)}}
// ---- the night: a lantern every few steps along the roads, lit windows, torches with every army, and fireflies in the grass
function roadside(){const near=new Set(),key=(x,y)=>(x/1.7|0)+(y/1.7|0)*999;posts=[];let side=1;for(const L of D.trails){let run=1.4;for(let k=1;k<L.length;k++){const[x0,y0]=L[k-1],[x1,y1]=L[k],l=Math.hypot(x1-x0,y1-y0);if(!l)continue;run+=l;if(run<3.3)continue;run=0;side=-side;const nx=-(y1-y0)/l*side,ny=(x1-x0)/l*side,x=x1+nx*.62,y=y1+ny*.62;if(near.has(key(x,y))||wetAt(x,y)||D.places.some(p=>Math.hypot(p.x+.5-x,p.y+.5-y)<(p.big?3:2)))continue;near.add(key(x,y));posts.push([x,y,nx>0?Math.PI:0])}}}
const FLY={plains:'amber',forest:'lime',hills:'lime',swamp:'teal',coast:'amber',mountain:'ice',snow:'ice',tundra:'ice',badlands:'fire'};
function lights(o,h,now){const on=K.lampsOn(h),d=view.d,L=K.LAMP;lamps.clear();if(d>150)return lamps.done(on);const R=d*1.25+3,s=Math.max(.8,size()*.85);lamps.on.value=on;
  if(d<95)for(const p of posts){if(Math.abs(p[0]-view.x)>R||p[1]<view.z-R*1.5||p[1]>view.z+R||seen(p[0],p[1])<.6)continue;const y=hAt(p[0],p[1]);if(!inView(p[0],y+.6,p[1],1.2))continue;if(d<58)lamps.post(p[0],y-.02,p[1],s,p[2],L.amber);else if(on>.02)lamps.glow(p[0],y+.6,p[1],.8*s,L.amber,.7)}
  if(on>.02){for(const p of o.places){if(!SET[p.kind]||seen(p.x,p.y)<.7)continue;const y=hAt(p.x,p.y),q=size()*(p.big?1.5:1);if(!inView(p.x,y+1,p.y,4*q))continue;const f=.94+.06*Math.sin(now/310+p.x);lamps.put('pool',p.x,y+.12,p.y+.5,3.0*q,L.amber,.34*f);lamps.glow(p.x,y+.9*q,p.y+.6,2.1*q,L.amber,.20*f);
      if(d<48&&(p.kind==='castle'||p.kind==='town'))for(let i=0;i<7;i++){const u=(now/26000+i/7+p.x*.13)%1,a=i*2.4+p.y,x=p.x+Math.cos(a)*(1+u*1.6)+Math.sin(now/2600+i)*.2+u*1.4,z=p.y+Math.sin(a)*(1+u)-.3,Y=y+1+u*6.5,c=L[['amber','rose','amber','violet'][i%4]],e=Math.min(1,u*8,(1-u)*4);lamps.ball(x,Y,z,1.25*e,c);lamps.glow(x,Y,z,.55*e,c,.6*e)}}
    for(const a of o.armies){const y=hAt(a.x,a.y);if(!inView(a.x,y,a.y,3))continue;const q=size();for(let i=0;i<3;i++){const g=i*2.1+.6,f=.8+.2*Math.sin(now/90+i*3)*Math.sin(now/47+i);lamps.glow(a.x+Math.cos(g)*.75*q,y+.75*q,a.y+Math.sin(g)*.6*q,.62*q,L.fire,.62*f)}lamps.put('pool',a.x,y+.06,a.y,2.0*q,L.fire,.36)}
    if(d<44&&!(o.winter>.4))lamps.flies(view.x,view.z,Math.min(24,d*.95),now,(x,y)=>x>1&&y>1&&x<N-1&&y<N-1&&seen(x,y)>.6&&!wetAt(x,y)?L[FLY[D.names[D.biome[(y|0)*N+(x|0)]]]]:null,hAt,.15*Math.max(1,d/22),.42)}
  lamps.done(on)}
// ---- birds in loose arrows, and clouds high above. Both drift with the same wind
const flocks=[],puffsUp=[];let nextFlock=0;
function sky(now,dt){const d=view.d;if(now>nextFlock&&flocks.length<2){nextFlock=now+5000+Math.random()*9000;const dir=Math.random()<.5?1:-1,n=3+(Math.random()*5|0),w=d*.55;flocks.push({x:view.x-dir*(w+5),y:view.z+(Math.random()-.6)*d*.7,dir,n,v:2.6+Math.random(),dy:(Math.random()-.5)*.7,z:3.2+Math.random()*2,ph:Math.random()*9,s:.52+Math.random()*.14})}
  for(let i=flocks.length-1;i>=0;i--){const f=flocks[i];f.x+=f.dir*f.v*dt;f.y+=f.dy*dt;if(Math.abs(f.x-view.x)>d*1.1+14){flocks.splice(i,1);continue}for(let k=0;k<f.n;k++){const r=k+1>>1,side=k%2?1:-1,x=f.x-f.dir*r*.85+Math.sin(now/900+k)*.12,y=f.y+side*r*.55,flap=Math.sin(now/95+k*1.9+f.ph),glide=Math.sin(now/1700+k+f.ph)>.55;if(seen(x,y)>.05)crit.add(x,hAt(x,y)+f.z+flap*.06,y,f.s*2*Math.max(1,size()*.8),glide?13:flap>0?13:14,f.dir,1,Math.sin(now/700+k)*.06)}}}
function drift(now,dt){clouds.clear();const d=view.d;if(d<16){clouds.done();return}const want=d>120?0:Math.min(9,4+Math.round(d/16));while(puffsUp.length<want){const first=puffsUp.t==null;puffsUp.push({x:view.x+(Math.random()-.5)*d*1.9,y:view.z+(Math.random()-.62)*d*1.7,k:Math.random()<.5?20:21,s:3.6+Math.random()*3.4,v:.28+Math.random()*.25,z:5+Math.random()*2.5})}puffsUp.t=1;if(puffsUp.length>want)puffsUp.length=want;
  for(const c of puffsUp){c.x+=c.v*dt;const w=d*1.05+6;if(c.x>view.x+w)c.x-=2*w;if(c.x<view.x-w)c.x+=2*w;if(c.y>view.z+w)c.y-=2*w;if(c.y<view.z-w*1.1)c.y+=2.05*w;clouds.add(c.x,view.h+c.z,c.y,c.s*Math.max(1,d/34),c.k,1,1)}clouds.done()}
// one frame. o: {cam, W, H, time, places, placeKey, armies, sel}
let pk='',opened=null,lastN=0,rainy=null,plainFx=false,plainAt=-1e9;function draw(o){if(state!=='ready')return false;let gl;try{gl=GL().open()}catch(e){state='no';return false}if(opened!==gl){opened=gl;pk='';last={}}
  const now=performance.now(),dt=Math.min(.05,(now-lastN)/1000);lastN=now;if(o.live)GL().pace(now);GL().show();GL().size();aim(o.cam,o.W,o.H);uni.tm.value=now/1000%3600;uni.px.value=gl.getPixelRatio();uni.seas.value.set(o.autumn||0,o.winter||0);const sky0=K.hour(o.time);
  box.setFromProjectionMatrix(obj.m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));placeAll(o.places,now);carts.length=0;troops(o.armies,now);creatures(o.armies,now,dt);drift(now,dt);lights(o,sky0,now);
  const C=cam.position;for(const c of chunks){const q=Math.max(0,Math.hypot(C.x-c.mid[0],C.y*.8,C.z-c.mid[1])-34);c.L.forEach((l,i)=>{l.m.visible=q>=l.at&&(i===c.L.length-1||q<c.L[i+1].at)})}
  for(const w of woods){const q=Math.hypot(view.x-w.mid[0],view.z-w.mid[1]),on=view.d<210&&q<Math.min(210,view.d*1.9+34)&&inView(w.mid[0],w.h+1,w.mid[1],26);w.m.visible=on;if(on)w.m.geometry.instanceCount=view.d<48?w.n:view.d<110?w.tall:Math.ceil(w.tall*.6)}
  if(o.sel){selR.visible=true;selR.position.set(o.sel.x,hAt(o.sel.x,o.sel.y)+.12,o.sel.y);selR.scale.setScalar(size()*(1+Math.sin(now/260)*.03))}else selR.visible=false;
  if(D.volcano&&Math.hypot(view.x-D.volcano.x,view.z-D.volcano.y)<view.d*2&&seen(D.volcano.x,D.volcano.y)>.5){const v=D.volcano,d=obj.d;for(let i=0;i<14;i++){const p=(now/14000+i/14)%1;d.position.set(v.x+p*4+Math.sin(now/1700+i*2.3)*.5*p,hAt(v.x,v.y)+p*9,v.y+Math.cos(i*3)*.4);d.rotation.set(i,i,0);d.scale.setScalar((.8+p*3.4)*(1-p*.35)*Math.min(1,p*8)*(p>.8?(1-p)*5:1)+.001);d.updateMatrix();smoke.setMatrixAt(i,d.matrix)}smoke.count=14;smoke.instanceMatrix.needsUpdate=true}else smoke.count=0;
  champion(o,now,dt);if(root.Weather){if(!rainy||rainy.of!==scene){rainy=root.Weather.layer(scene);rainy.of=scene}if(now-plainAt>3000){plainAt=now;try{plainFx=localStorage.getItem('ascension-effects')==='light'}catch(e){}}rainy.frame({time:o.time,part:o.part,night:uni.night?uni.night.value:0,plain:plainFx},now,dt,view,o.H/o.W)}gl.render(scene,cam);return true}
const mist=(A,on)=>{if(!uni)return;uni.mistOn.value=on?1:0;if(!on||!A)return;const t=uni.mist.value,d=t.image.data;for(let i=0;i<d.length;i++)d[i]=A[i]*255;t.needsUpdate=true};
// owners: an array of N*N owner ids (or null); colour: id -> [r,g,b]
const owners=(own,colour)=>{if(!uni)return;const t=uni.own,d=t.image.data,M=N*2,ids=[null],no={};let a=new Uint8Array(M*M),b=new Uint8Array(M*M);
  for(let y=0;y<M;y++)for(let x=0;x<M;x++){const o=own[(y>>1)*N+(x>>1)];if(!o||!colour(o))continue;a[y*M+x]=no[o]||(no[o]=ids.push(colour(o))-1)}
  // round the corners: each point takes the side most of its neighbours are on
  for(let k=0;k<4;k++){b.set(a);for(let y=2;y<M-2;y++)for(let x=2;x<M-2;x++){const i=y*M+x,v=a[i];if(a[i-1]===v&&a[i+1]===v&&a[i-M]===v&&a[i+M]===v)continue;let best=v,bn=0;for(const c of[v,a[i-1],a[i+1],a[i-M],a[i+M]]){let n=0;for(let q=-2;q<=2;q++)for(let p=-2;p<=2;p++)if(q*q+p*p<6&&a[i+q*M+p]===c)n++;if(n>bn){bn=n;best=c}}b[i]=best}[a,b]=[b,a]}
  // how deep inside its own land each point lies: half at the border, one well inside. The line follows this, so it bends softly
  const R=4,DISC=[];for(let q=-R;q<=R;q++)for(let p=-R;p<=R;p++)if(q*q+p*p<=R*R+1)DISC.push(q*M+p);let s=new Float32Array(M*M).fill(1);const near=[];
  for(let y=R;y<M-R;y++)for(let x=R;x<M-R;x++){const i=y*M+x,v=a[i];if(a[i-R]!==v||a[i+R]!==v||a[i-R*M]!==v||a[i+R*M]!==v||a[i-3*M-3]!==v||a[i-3*M+3]!==v||a[i+3*M-3]!==v||a[i+3*M+3]!==v||a[i-1]!==v||a[i+1]!==v||a[i-M]!==v||a[i+M]!==v)near.push(i)}
  for(const i of near){let n=0;for(const o of DISC)if(a[i+o]===a[i])n++;s[i]=n/DISC.length}
  for(let k=0;k<2;k++){const w=s.slice();for(const i of near){let n=0;for(const o of DISC)n+=a[i+o]===a[i]?s[i+o]:1-s[i+o];w[i]=n/DISC.length}s=w}
  for(let i=0;i<M*M;i++){const c=ids[a[i]];d[i*4]=c?c[0]:0;d[i*4+1]=c?c[1]:0;d[i*4+2]=c?c[2]:0;d[i*4+3]=c?128+127*s[i]:120*s[i]}t.needsUpdate=true};
if(root.GL3)GL3.onClose(lost=>{opened=null;if(lost&&GL3.losses>1){state='no'}});   // a phone that keeps losing the picture goes back to the painted map
root.World3D={start,draw,mist,owners,aim,toScreen,toWorld,hAt,size,seen,boo(x,y){scare={x,y,t:performance.now()}},get rain(){return rainy},get heads(){return heads},get champion(){return lord&&U?{x:U.x,y:U.y,tris:lord.tris,walks:!!U.go,shown:lord.lord.visible}:null},get pets(){return pets},get ents(){return ents},get fish(){return fish},get flocks(){return flocks},ready:()=>state==='ready',state:()=>state,get view(){return view},get chunks(){return chunks.length},off(){state='no'},pitch:()=>view.p,smin:H=>H/(2*TAN*230),smax:H=>H/(2*TAN*13),stats:()=>GL().gl&&({tris:GL().gl.info.render.triangles,calls:GL().gl.info.render.calls,geometries:GL().gl.info.memory.geometries})};
if(root.slice&&root.slice.map3Start&&!root.__noMap3)setTimeout(root.slice.map3Start,500);
})(window);
