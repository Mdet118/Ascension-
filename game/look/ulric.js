// Lord Ulric Varn on the map: his light model (26,000 triangles, 0.6 MB with his pictures), lit by the same painted sun as the land.
(function(root){
'use strict';
const HERE=(document.currentScript&&document.currentScript.src||'').replace(/ulric\.js.*$/,'')||'look/';
const VERT=`#include <common>
#include <skinning_pars_vertex>
attribute vec3 color;attribute vec4 pw;attribute float shade;varying vec3 vC,vN,vE,vP;varying vec4 vW;varying float vS;varying vec2 wp;
void main(){vec3 transformed=position,objectNormal=normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);vP=position;vW=pw;vS=shade;vC=color;vN=mat3(modelMatrix)*objectNormal;vE=cameraPosition-w.xyz;wp=vec2(HOME);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG=`uniform sampler2D art,flag;uniform float metal,shine;uniform vec4 U;uniform vec2 U2;varying vec3 vC,vN,vE,vP;varying vec4 vW;varying float vS;varying vec2 wp;
vec3 room(vec3 d){vec3 g=vec3(.30,.37,.16),h=vec3(.93,.92,.84),s=vec3(.42,.60,.88);vec3 c=d.y<0.?mix(h*.62,g,smoothstep(0.,-.30,d.y)):mix(h,s,smoothstep(0.,.75,d.y));return c+vec3(1.,.93,.76)*smoothstep(.86,.97,dot(d,normalize(vec3(-.62,.66,.42))))*1.5;}
void main(){vec3 n=normalize(vN),e=normalize(vE),c=vC;if(!gl_FrontFacing)n=-n;
#ifdef DRAWN
 vec3 q=vec3(vP.x,607.5-vP.y,vP.z+20.)/U.x;float y=(q.y+283.)/724.;c=texture2D(art,vec2((U.y+q.x)/2172.,y)).rgb*vW.x+texture2D(art,vec2((U.z-q.z)/2172.,y)).rgb*vW.y+texture2D(art,vec2((U.w-q.x)/2172.,y)).rgb*vW.z+texture2D(art,vec2((U2.x-U.z+q.z)/2172.,y)).rgb*vW.w+c*max(0.,1.-dot(vW,vec4(1.)));c*=vS;
#endif
#ifdef FLAG
 float fy=383.+(341.-vP.y)/.496;if(fy>326.&&fy<438.)fy=326.;vec3 k=texture2D(flag,vec2((351.+vP.x/.496)/2172.,fy/724.)).rgb;float hi=max(k.r,max(k.g,k.b)),lo=min(k.r,min(k.g,k.b));k=mix(vec3(.90,.65,.16),k,smoothstep(.45,.62,(hi-lo)/max(hi,.01)));c=k*mix(1.,clamp(max(vC.r,vC.b)*1.7,.55,1.),.45);
#endif
 float sun=max(0.,dot(n,normalize(vec3(-.62,.66,.42)))),sky=.5+.5*n.y,rim=1.-max(0.,dot(n,e));
 vec3 b=c*(vec3(.46,.49,.60)*(.55+.6*sky)+vec3(1.02,.86,.62)*smoothstep(0.,.9,sun)*1.02);
 vec3 m=c*room(reflect(-e,n))*1.18+c*sun*.22;b=mix(b,m,metal*.72);b+=shine*pow(max(0.,dot(reflect(-e,n),normalize(vec3(-.62,.66,.42)))),18.)*vec3(1.,.94,.8);
 b*=1.-.34*smoothstep(.55,1.,rim);b+=vec3(.55,.68,.95)*.20*smoothstep(.55,.95,rim)*max(0.,n.y);
 vec3 w=wash(wp);b=mix(b*day,mix(b,vec3(dot(b,vec3(.33))),.35)*vec3(.5,.58,.9),night);gl_FragColor=vec4(join(paper()*(.5+.5*dot(b,vec3(.33))),b,w),1.);}`;
const POSE={
 strike:b=>{const s=Math.sin(b*3.1416),up=b<.35?b/.35:Math.max(0,1-(b-.35)/.4);return{armR:[-2.3*up-.7*s,0,.30],foreR:[-.55-.35*up,0,0],handR:[.2-.5*up,0,0],chest:[.16*s-.10*up,.55*up-.35*s,0],spine:[.08*s,.15*up,0]}},
 stand:t=>{const b=Math.sin(t*1.7),l=Math.sin(t*.43);return{chest:[-.012*b,.05*l,0],spine:[0,.03*l,0],head:[-.30+.02*b,.16*Math.sin(t*.37),.015*l],armL:[.06+.012*b,0,-.40],foreL:[-.34,0,.02],handL:[-.05,0,-.05],armR:[-.05+.012*b,0,.36],foreR:[-.62,-.30,-.06],handR:[-.12,-.42,.02],thighL:[-.03,0,.03],thighR:[.03,0,-.03],cape1:[.03+.012*b,0,0],cape2:[.03+.025*Math.sin(t*1.1),0,.012*l]}},
 walk:t=>{const f=t*5.2,s=Math.sin(f),c=Math.cos(f),leg=q=>{const a=Math.sin(f+q),k=Math.max(0,Math.cos(f+q));return[-a*.46-.04,.10+k*.78,-.06+a*.20-k*.25]},L=leg(0),R=leg(Math.PI);return{hips:[.03,.09*s,.035*c],spine:[.02,-.07*s,-.03*c],chest:[.03,-.11*s,-.015*c],head:[-.30,.10*s,0],thighL:[L[0],0,.02],shinL:[L[1],0,0],footL:[L[2],0,0],thighR:[R[0],0,-.02],shinR:[R[1],0,0],footR:[R[2],0,0],armL:[.42*s,0,-.38],foreL:[-.42+.18*s,0,0],armR:[-.30*s-.05,0,.36],foreR:[-.66-.10*s,-.25,0],handR:[-.12,-.38,0],cape1:[.12+.03*Math.cos(2*f),.02*s,.02*c],cape2:[.16+.08*Math.cos(2*f-1.1),0,.04*Math.sin(f-.8)],tab:[-.10-.12*Math.abs(s),0,0],tabb:[.10+.1*Math.abs(s),0,0]}}};
async function make(scene,shadowMat){const T=root.THREE,K=root.Look,pic=async n=>{const t=await new T.TextureLoader().loadAsync(HERE+n);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;return t},[r,art,flag]=await Promise.all([fetch(HERE+'ulric-light.bin').then(q=>q.arrayBuffer()),pic('ulric-head.jpg'),pic('ulric-tabard.jpg')]);
 let o=4;const len=new DataView(r).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(r,4,len)));o+=len;const take=(A,n)=>{const a=new A(r,o,n);o+=Math.ceil(a.byteLength/4)*4;return a},H=head.sheet;
 const bones=head.bones.map(()=>new T.Bone()),J={};head.bones.forEach(([n,p,q],i)=>{const a=p<0?[0,0,0]:head.bones[p][2];bones[i].position.set(q[0]-a[0],q[1]-a[1],q[2]-a[2]);if(p>=0)bones[p].add(bones[i]);J[n]=bones[i]});
 const lord=new T.Group();lord.add(bones[0]);scene.add(lord);lord.updateMatrixWorld(true);const sk=new T.Skeleton(bones),home={value:new T.Vector2()},V=VERT.replace('vec2(HOME)','HOME').replace('#include <common>','#include <common>\nuniform vec2 HOME;');
 const M=(metal,shine,def)=>K.mat(V,FRAG,{art:{value:art},flag:{value:flag},metal:{value:metal},shine:{value:shine},HOME:home,U:{value:new T.Vector4(H.U,H.CF,H.US,H.CB)},U2:{value:new T.Vector2(H.SUM,0)}},{side:T.DoubleSide,defines:def?{[def]:1}:{}}),mats={metal:M(1,.55),gold:M(.62,.6),cloth:M(0,.04),skin:M(0,.06),hskin:M(0,.05,'DRAWN'),heye:M(0,.4,'DRAWN'),tabard:M(0,.05,'FLAG')};
 const tris=[],all=[];for(const p of head.parts){const q=take(Uint16Array,p.n*3),n=take(Int8Array,p.n*3),c=take(Uint8Array,p.n*3),bi=take(Uint8Array,p.n*3),w=take(Uint8Array,p.n*3),pj=p.pj&&take(Uint8Array,p.n*4),sh=p.pj&&take(Uint8Array,p.n),ix=take(p.n>65535?Uint32Array:Uint16Array,p.f*3);if(['helmet','fistL'].includes(p.tag))continue;const g=new T.BufferGeometry(),P=new Float32Array(p.n*3),B=new Uint8Array(p.n*4),W=new Float32Array(p.n*4);
  for(let i=0;i<P.length;i++)P[i]=q[i]/60-400;for(let i=0;i<p.n;i++){const s=w[i*3]+w[i*3+1]+w[i*3+2];for(let k=0;k<3;k++){B[i*4+k]=bi[i*3+k];W[i*4+k]=w[i*3+k]/s}}
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(n,3,true));g.setAttribute('color',new T.BufferAttribute(c,3,true));g.setAttribute('skinIndex',new T.BufferAttribute(B,4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4));g.setAttribute('pw',new T.BufferAttribute(pj||new Uint8Array(p.n*4),4,true));g.setAttribute('shade',new T.BufferAttribute(sh||new Uint8Array(p.n).fill(255),1,true));g.setIndex(new T.BufferAttribute(ix,1));tris.push(p.f);
  const mt=p.m==='metal'&&p.g?mats.gold:p.pj?mats['h'+p.m]:mats[p.m];all.push([g,mt])}
 // everything of one stuff becomes one shape, and the shadow is a single one: about ten drawings in place of fifty
 const join=L=>{const o=new T.BufferGeometry(),n=L.reduce((a,g)=>a+g.attributes.position.count,0);for(const k in L[0].attributes){const a=L[0].attributes[k],A=new a.array.constructor(n*a.itemSize);let i=0;for(const g of L){A.set(g.attributes[k].array,i);i+=g.attributes[k].array.length}o.setAttribute(k,new T.BufferAttribute(A,a.itemSize,a.normalized))}const I=[];let b=0;for(const g of L){for(const q of g.index.array)I.push(q+b);b+=g.attributes.position.count}o.setIndex(I);return o};
 const put=(g,mt,r)=>{const m=new T.SkinnedMesh(g,mt);m.frustumCulled=false;m.renderOrder=r;lord.add(m);m.bind(sk,new T.Matrix4())};for(const mt of new Set(all.map(q=>q[1])))put(join(all.filter(q=>q[1]===mt).map(q=>q[0])),mt,0);put(join(all.map(q=>q[0])),shadowMat,1);
 const now={},v=new T.Vector3(),SOLE=[[0,-56,-44],[6,-56,98]];for(const n in J)now[n]=[0,0,0];
 return{tris:tris.reduce((a,b)=>a+b,0),lord,hide(){lord.visible=false},place(x,y,z,size,yaw,t,dt,go,blow){const s=size/680,p=blow>0?Object.assign((go?POSE.walk:POSE.stand)(t),POSE.strike(blow)):(go?POSE.walk:POSE.stand)(t),k=dt?1-Math.exp(-dt*(blow>0?34:9)):1;lord.visible=true;home.value.set(x,z);lord.position.set(x,y,z);lord.rotation.y=yaw;lord.scale.setScalar(s);for(const n in J){const q=p[n]||[0,0,0];for(let i=0;i<3;i++)now[n][i]+=(q[i]-now[n][i])*k;J[n].rotation.set(...now[n],'ZYX')}
   lord.updateMatrixWorld(true);let low=1e9;for(const f of['footL','footR'])for(const q of SOLE){v.set(...q).applyMatrix4(J[f].matrixWorld);low=Math.min(low,v.y)}lord.position.y=y+(y-low)+.02}}}
// his shadow: the same body pressed flat on the ground. FLAT; is filled in by the map (Look.FLAT)
const SHADE=`#include <common>
#include <skinning_pars_vertex>
varying vec2 vW;FLAT;void main(){vec3 transformed=position;
#include <skinbase_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vec3 p=flat3(w.xyz,(modelMatrix*vec4(0.,0.,0.,1.)).y);vW=p.xz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
root.Ulric={make,SHADE};
})(window);
