(()=>{
'use strict';
const $=id=>document.getElementById(id),T=THREE,cv=$('world');
const host=window.frameElement?.encounter?window.frameElement:null;
const campaign=host?.encounter;
const Vets=Siege.Vets,Skills=Siege.Skills,Land=Siege.Land,Hero=Siege.Hero;
let aiming=null,cine=null,eye=null;
if(host)window.addEventListener('error',()=>host.failed(),{once:true});
let renderer;
try{renderer=new T.WebGLRenderer({canvas:cv,antialias:true,stencil:true,powerPreference:'high-performance'});}
catch{host?.failed();document.body.textContent='This siege requires WebGL. Try opening the link in Safari or Chrome with graphics acceleration enabled.';return;}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.3,410),pi=Math.PI;
const sky=0xf1e3bd;
scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.0036);
const hemi=new T.HemisphereLight(0xfff7df,0x9da4bb,1.65);scene.add(hemi);
const sun=new T.DirectionalLight(0xffe0aa,2.2);sun.position.set(-72,110,63);scene.add(sun);
let seed=616;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const K=window.Look,shapeOf=a=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.computeVertexNormals();return g;};
const box=new T.BoxGeometry(),roofG=shapeOf(K.shapes.roof()),hatG=shapeOf(K.shapes.cone()).translate(0,-.5,0),cone=new T.ConeGeometry(.5,1,7),round=new T.CylinderGeometry(.5,.5,1,12);
const d=new T.Object3D(),paint=new T.Color(),oak=0x573623,gold=0xf1b952;
// the same materials each empire uses in its 3D town (LOOK in town3d.js): stone, plaster, roofs, tower tops
const LOOK={vellmark:{stone:0x878b92,plaster:[0x8f6d48,0x7d5f40],roof:[0x5a4632,0x4a3a2c],spire:[0x2c2622,0x3b332c,0x4a4038]},highcairn:{stone:0x949da8,plaster:[0xb7b2a8,0xa29d94],roof:[0x5f6f80,0x4d5c6c],spire:[0x2b3947,0x394a5b,0x475a6c]},thornwood:{stone:0x838871,plaster:[0xa98f62,0x927a52],roof:[0x4f6a3a,0x5d6f38],spire:[0x25402a,0x335239,0x416348]},emberfell:{stone:0x675e5c,plaster:[0x9a6a52,0x835844],roof:[0x5a2a22,0x46251f],spire:[0x2a1d1c,0x3a2624,0x4b302c]},kharaz:{stone:0xcfb684,plaster:[0xe8d3a2,0xd6bd88],roof:[0xc98a4a,0xb87a3e],spire:[0x256260,0x327672,0x3f8a86]},fenmoor:{stone:0x7f8373,plaster:[0x9c9474,0x878063],roof:[0x5f5a42,0x6c6748],spire:[0x2d3a33,0x3c4b42,0x4c5c51]},saltreach:{stone:0xb9b9b1,plaster:[0xe6e4da,0xd2d1c6],roof:[0x3f6f96,0x2f5878],spire:[0x1f435e,0x2b5674,0x386a8a]}};
const look0=Object.assign({stone:0xe2d6b2,plaster:[0xf2dcaa,0xe2c48c],roof:[0xf0561c,0xf6bb36],spire:[0x3878f0,0x3878f0,0x3878f0]},LOOK[campaign?.empire]),stone=look0.stone;
renderer.debug.checkShaderErrors=false;   // asking makes the phone wait for every shader
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-110,right:110,top:116,bottom:-116,near:1,far:245});
sun.shadow.normalBias=.085;sun.shadow.bias=-.0003;
const moon={value:0};   // 1 at night: ground and walls turn to moonlight, so fire is the brightest thing there is
const painted=(m,kind)=>{m.onBeforeCompile=s=>{if(K.tex.grass)K.brush(s,kind,.19);s.uniforms.moon=moon;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float moon;').replace('#include <dithering_fragment>','{float ml=dot(gl_FragColor.rgb,vec3(.3,.59,.11));gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(gl_FragColor.rgb,vec3(ml),.5)*vec3(.62,.76,1.22),moon);}\n#include <dithering_fragment>');};m.customProgramCacheKey=()=>kind+!!K.tex.grass;return m;};
const solid=painted(new T.MeshLambertMaterial({flatShading:true,side:T.DoubleSide}),'town'),lit=new T.MeshBasicMaterial();
function batch(geo,n,mat=solid){
 const m=new T.InstancedMesh(geo,mat,n);m.castShadow=m.receiveShadow=mat===solid;m.frustumCulled=false;m.count=0;scene.add(m);return m;
}
const blocks=batch(box,15500),towers=batch(round,450),spires=batch(hatG,1800),roofs=batch(roofG,900),lights=batch(box,1600,lit);
const shadows=batch(new T.CircleGeometry(.5,10),1300,new T.MeshBasicMaterial({transparent:true,opacity:.29,depthWrite:false,color:0x151827}));
// ---- towers, houses and keeps are the very ones of the map (look/kit.json and look/props.json), measured in eighths of a map cell. Until they are there, and where they cannot come, plain shapes stand in
const KIT={corner:120,gate:70,house0:150,house1:150,house2:150,house3:150,house4:150,castle:3,fort:3},kit={},kitFog={c:{value:new T.Color()},d:{value:0}};
const both=(a,b)=>{const g=new T.BufferGeometry(),p=[a,b].map(q=>q.index?q.toNonIndexed():q);for(const k of ['position','normal'])g.setAttribute(k,new T.BufferAttribute(Float32Array.from([...p[0].attributes[k].array,...p[1].attributes[k].array]),3));return g;};
{const tow=(r,h,R,H)=>both(new T.CylinderGeometry(r,r,h,9).translate(0,h/2,0),hatG.clone().scale(R*2,H,R*2).translate(0,h+H/2,0)),home=both(new T.BoxGeometry(6.6,6,9).translate(0,3,0),roofG.clone().scale(9,6,11).translate(0,6,0));
 for(const k in KIT)kit[k]=batch(k==='corner'?tow(4.4,10,5.9,12):k==='gate'?tow(3.4,10,4.1,9):k==='castle'||k==='fort'?tow(14,18,17,24):home,KIT[k]);}
let kitNear=null;
function kitSwap(d){if(!K.data.kit)return;const lv=kitNear==null?(d<30)+(d<50):kitNear===2?(d<34)+(d<56):kitNear===1?(d<28)+(d<56):(d<28)+(d<48);if(lv===kitNear)return;kitNear=lv;for(const k in KIT){const o=kit[k],n=lv>(k[0]==='h'?1:0)?'':'_lo';o.geometry=o.userData[n]||(o.userData[n]=(()=>{const own=K.shape(K.data.kit[k]?'kit':'props',k+n,256),g=new T.BufferGeometry();for(const a in own)if(a==='index')g.setIndex(own[a]);else g.setAttribute(a,own[a]);return g;})());}}
let turn=0,drawnSide=0;
const facing=(j=0)=>(defending?pi:0)+j+drawnSide*pi/2-turn;   // buildings look at you, wherever the attack comes from
const raw3=(m,c)=>{paint.setHex(c,T.LinearSRGBColorSpace);if(look0.roof[0]!==0xf0561c){const l=paint.r*.3+paint.g*.59+paint.b*.11;for(const k of 'rgb')paint[k]=Math.max(0,l+(paint[k]-l)*1.35)*1.4;}m.setColorAt(m.count-1,paint);};
const model=(k,x,z,w,h,l,c,a=0,y=0)=>{put(kit[k],x,y,z,w,h,l,0xffffff,0,a);raw3(kit[k],c);};
function put(m,x,y,z,w,h,l,c,rx=0,ry=0,rz=0){
 if(turn){
  const c=Math.cos(turn),sn=Math.sin(turn);
  [x,z]=[c*x+sn*(z+74),c*(z+74)-sn*x-74];ry+=turn;
 }
 d.position.set(x,y,z);d.rotation.set(rx,ry,rz,'YXZ');d.scale.set(w,h,l);d.updateMatrix();
 m.setMatrixAt(m.count,d.matrix);m.setColorAt(m.count++,paint.set(c));
}
const cube=(...a)=>put(blocks,...a);
const shade=(x,z,w,h)=>put(shadows,x,.035,z,w,h,1,0xffffff,-pi/2);
const leaves=batch(new T.IcosahedronGeometry(.5,1),900);
const map=document.createElement('canvas');map.width=map.height=1024;
const ctx=map.getContext('2d');ctx.fillStyle='#899055';ctx.fillRect(0,0,1024,1024);
for(let i=0;i<85000;i++){
 ctx.fillStyle=rand()<.52?'#dfb45b20':'#26291525';const r=rand()**5*16+1;
 ctx.fillRect(rand()*1024,rand()*1024,r,r*.62);
}
const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(13,13);
const ground=new T.Mesh(new T.PlaneGeometry(1100,1100),painted(new T.MeshLambertMaterial({map:tex}),'land'));
ground.receiveShadow=true;ground.rotation.x=-pi/2;scene.add(ground);
// Terrain and the approach road stay in camera space when the fortress rotates.
const farTrees=[];const terrain=batch(box,1600),trees=batch(cone,1300);
const treeShade=batch(shadows.geometry,360,shadows.material);
const mounds=batch(new T.SphereGeometry(.5,11,5,0,pi*2,0,pi/2),120);mounds.castShadow=false;
for(let i=0;i<116;i++){
 const a=rand()*pi*2,r=222+rand()*75,w=58+rand()*62;
 put(mounds,r*Math.cos(a),-2,r*Math.sin(a)-74,w,26+rand()*46,w*.9,[0x7fae4c,0x93bd55,0x6f9f58,0x86a96b][Math.floor(rand()*4)]);
}
for(let i=0;i<360;i++){
 const x=rand()*260-130,z=rand()*258-158,h=1.8+rand()*5;
 if(Math.abs(x)<83&&z>-157&&z<110)continue;
 farTrees.push([x,z,h]);put(treeShade,x+1,.035,z,4,2.8,1,0xffffff,-pi/2);put(terrain,x,h*.26,z,.45,h*.49,.45,oak);
 for(let j=0;j<3;j++)put(trees,x,h*(.41+j*.2),z,h*(.67-j*.09),h*.65,h*(.67-j*.09),[0x374831,0x465834,0x526637][j]);
}
// The approach: one soft road with worn edges, painted once
const dirtRoad=(()=>{const c=document.createElement('canvas');c.width=128;c.height=1024;const g=c.getContext('2d');let q=5;const n=()=>((q=Math.imul(q,1664525)+1013904223>>>0)/4294967296),edge=(y,s)=>5*Math.sin(y*.013+s*2)+3*Math.sin(y*.041+s*5);
 const band=(w,col)=>{g.fillStyle=col;g.beginPath();for(let y=-20;y<=1044;y+=8)g.lineTo(64-w+edge(y,1),y);for(let y=1044;y>=-20;y-=8)g.lineTo(64+w+edge(y,2),y);g.fill();};
 for(let k=0;k<9;k++)band(54-k*1.3,'#bd935f40');for(let k=0;k<7;k++)band(44-k*1.2,'#d8ae7655');for(let k=0;k<14;k++)band(36-k*2.2,'#e8c48e16');   // soft edges in thin layers: Safari knows no blur here
 for(let i=0;i<420;i++){const y=n()*1024,x=64+(n()-.5)*78;g.fillStyle=n()<.5?'#b88e5a66':'#f0cf9a55';g.beginPath();g.ellipse(x,y,1+n()*3,.6+n()*1.6,n()*3,0,7);g.fill();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const m=new T.Mesh(new T.PlaneGeometry(13,186),painted(new T.MeshLambertMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),'tree'));m.rotation.x=-pi/2;m.position.set(0,.03,11);m.receiveShadow=true;scene.add(m);return m;})();
put(terrain,0,0,-7,85,.04,4,0xd3aa73);
put(terrain,0,0,-47,47,.042,5,0xd3aa73);
const trim=new T.Color(stone).multiplyScalar(.80).getHex(),foot=new T.Color(stone).multiplyScalar(.55).getHex(),rib=new T.Color(stone).multiplyScalar(.93).getHex();
function wall(x,z,len,side=false){
 cube(x,.4,z,side?3.3:len,.8,side?len:3.3,foot);
 cube(x,2.5,z,side?2.5:len,5,side?len:2.5,stone);
 cube(x,4.7,z,side?2.8:len,.33,side?len:2.8,trim);
 for(let i=0;i<len;i+=2){
  const a=i-len/2+.5;
  cube(x+(side?1:a),5.43,z+(side?a:.96),side?.8:1.25,1.15,side?1.25:.8,stone);
 }
 for(let i=0;i<len-1;i+=4){
  const a=i-len/2+1;
  cube(x+(side?0:a),2,z+(side?a:0),side?3.2:.7,4.2,side?.7:3.2,rib);
 }
}
let rural=false,defending=false;
const beacons=[];   // where fires burn at night: the tops of towers
function tower(x,z,h,w,kind='corner'){
 const c=Math.cos(turn),n=Math.sin(turn),fz=z+w*.62;beacons.push([c*x+n*(fz+74),h*.6,c*(fz+74)-n*x-74]);
 shade(x+1,z,w*1.7,w*1.4);
 const s=w/(kind==='gate'?6.5:8.6),color=kind==='gate'?look0.roof[0]:look0.spire[beacons.length%3];
 model(kind,x,z,s,Math.min(s*1.7,Math.max(s*.95,h/11)),s,color,facing((rand()-.5)*.7));
}
// the round top of a gateway, set between its two posts
const archG=(()=>{const q=new T.Shape();q.moveTo(-4.75,0);q.lineTo(-4.75,3);q.lineTo(4.75,3);q.lineTo(4.75,0);q.lineTo(4.3,0);for(let i=0;i<=12;i++)q.lineTo(Math.cos(i/12*pi)*4.3,Math.sin(i/12*pi)*2.3);return new T.ExtrudeGeometry(q,{depth:1,bevelEnabled:false}).translate(0,0,-.5);})(),arches=batch(archG,60);
const arch=(x,z,l=4.2,a=0)=>{if(!rural)put(arches,x,2.25,z,1,1,l,trim,0,a);};
// Independent curtain walls, broad gatehouses and a taller inner citadel.
function ring(w,z,back,inner){
 const h=inner?15:10;
 for(const a of [-1,1]){
  wall(a*12.25,z,15.5);wall(a*53,z,42);

  if(inner){
   cube(a*(w+4.5)/2,4,z,w-4.5,8,2.5,stone);

   for(let i=5;i<w;i+=2)cube(a*i,8.45,z+1,1,.9,.7,stone);
  }
  if(a===1)tower(a*w,z,h+2,7);
  tower(a*7.35,z,h+2,6.6,'gate');
  if(!inner)tower(a*59,z,h+1,6);
  if(!inner){
   tower(a*41,z,h,6);
  }
  for(let k=12;k<w-2;k+=8){
   if(k!==28)cube(a*k,inner?5:3.1,z+1.38,1.5,inner?5:3,.14,0x921b1c);
   if(k!==28)put(lights,a*k,inner?5.5:3.5,z+1.47,.77,.77,.1,gold,0,0,.785);
  }
 }

 cube(0,(h+4.5)/2,z,10,h-4.5,4,stone);arch(0,z);
 cube(0,h-.4,z,11,.52,4.8,trim);
 for(let x=-4;x<=4;x+=2){
  cube(x,h+.44,z+1.9,1,.92,.72,stone);
  put(lights,x,h-2,z+2.06,.45,1.2,.1,gold);
  cube(x,4.44,z+1.2,.21,1.1,.21,0x302822);
 }
 cube(0,6.25,z+2.1,2,2,.24,0x922029,0,0,.785);
 put(lights,0,6.25,z+2.25,1,1,.1,gold,0,0,.785);
}

const homes=[];   // every house: where it stands and which pieces it is made of, so that it can burn down
function house(x,z,w,h,l){
 const b=kit['house'+Math.floor(rand()*4.99)],q=rand(),s=w*.158;shade(x+.9,z,w*1.68,l*1.42);
 put(b,x,0,z,s,s*(w>8?.9:Math.min(1.4,Math.max(.9,Math.sqrt(h/3.6)))),Math.max(s*.86,l*.118),0xffffff,0,facing((rand()-.5)*.24));raw3(b,q<.5?look0.roof[0]:q<.76?look0.roof[1]:look0.spire[0]);
 const c=Math.cos(turn),n=Math.sin(turn);homes.push({x:turn?c*x+n*(z+74):x,z:turn?c*(z+74)-n*x-74:z,w,h,l,b,i:b.count-1});
}
// Build the appropriate curtain afresh on a change of settlement.
function stoneWard(fort){
for(let side=0;side<4;side++){
 turn=side*pi/2;
 ring(74,0,-148,false);
 for(const a of [-1,1]){
  if(fort){
   for(const d of [28,50]){
    const x=a*d;
    cube(x,2,-18,13,4,7,oak);
    for(const sign of [-1,1])cube(x,5,-18+sign*2,14,.6,5,0x594338,sign*.52);
    for(let j=-2;j<=2;j++)cube(x+j*2,2,-14.4,.8,1.5,.2,0x201e1c);
   }
  }else for(let i=0;i<7;i++)for(let j=0;j<3;j++){
   if(i===6&&j>0)continue;
   house(a*(20+i*6.6),-13-j*6.9,4.5+rand(),2.8+rand()*3.4+side*.45,4.9+rand());
  }

 for(let j=0;j<4;j++){
  const x=a*16,z=-12-j*5;
  cube(x,2.8,z,.14,5.6,.14,oak);cube(x+a*.9,4.65,z,1.8,1.9,.12,0xb12b21);
  put(lights,x+a*.9,4.65,z+.08,.88,.88,.08,gold,0,0,.785);
 }
}
}
turn=0;
}
// ---- walls the player drew (fort.js front): every piece of his line stands where he put it. live: the pieces the fight can change are drawn in scenery()
function logs(x,z,len,h=4.9){for(let i=0;i<len;i+=.92){const a=i-len/2+.46,k=h+rand()*.52;cube(x+a,k/2,z,.89,k,1.2,rand()<.52?0x805233:0x67422b);put(spires,x+a,k+.42,z,1.1,1,1.25,0xad8251);}cube(x,4.8,z-.8,len,.4,2.8,0x715033);for(const y of [1,3.6])cube(x,y,z+.73,len,.33,.26,0x4a301d);}
const stretch0=(x,z,len)=>{if(len>.6)(rural?logs:wall)(x,z,len);};
function span(x0,x1,z){stretch0((x0+x1)/2,z,x1-x0);}
function woodTower(x,z,h){for(const i of [-2,2])for(const k of [-2,2])cube(x+i,h/2,z+k,.65,h,.65,oak);cube(x,h-.3,z,6,.6,6,0xa06c40);for(const k of [-2.8,2.8]){cube(x,h+.7,z+k,6,1.3,.35,oak);cube(x+k,h+.7,z,.35,1.3,6,oak);}put(spires,x,h+4.2,z,7,3.4,7,0x8a7a4a);for(const i of [-2,2])for(const k of [-2,2])cube(x+i,h+1.6,z+k,.3,3,.3,oak);}
function curtain(f,line,z,limit,live){
 const {sc}=line,cells=line.cells;
 for(const c of cells){
  const a=Math.max(-limit,c.x-sc/2),b=Math.min(limit,c.x+sc/2);if(b<=a)continue;
  const middle=Math.abs(c.x)<1;
  if(!c.type){for(let i=0;i<9;i++)cube(a+rand()*(b-a),.25+rand()*.3,z+rand()*5-2.5,.7+rand(),.6,.7+rand(),rural?0x6b4a2c:stone,0,rand()*3);continue;}
  if(live&&line===f&&!middle&&f.lanes.some(l=>Math.abs(l.x-c.x)<.5))continue;                 // a stretch they may break or climb
  if(middle||c.type==='Gate'){
   span(a,Math.max(a,c.x-4.5),z);span(Math.min(b,c.x+4.5),b,z);
   if(c.type==='Gate'){
    const h=z?9:8;
    for(const s of [-1,1])if(rural)cube(c.x+s*4.6,3.6,z,1.1,7.2,1.7,oak);else{tower(c.x+s*6.4,z,h+1.5,5,'gate');}
    cube(c.x,rural?5.6:6.2,z,9.4,rural?.8:2.6,rural?1.7:3.4,rural?oak:stone);
    if(!rural){for(let i=-4;i<=4;i+=2)cube(c.x+i,8,z+1.3,1,.9,.7,stone);cube(c.x,6.2,z+1.8,1.8,1.8,.24,0x922029,0,0,.785);arch(c.x,z,3.5);}
    if(!live||!middle)cube(c.x,2.26,z,9,4.55,1,oak);
   }else if(!live)span(c.x-4.5,c.x+4.5,z);
  }else span(a,b,z);
  if(c.type==='Watchtower'&&Math.abs(c.x)<=limit+1){if(rural)woodTower(c.x,z,7.5+.4*(c.level-1));else tower(c.x,z,11.4+.6*Math.min(1,c.level-1),6.4);}
 }
 // an off-centre gate moves the line sideways: plain wall fills the rest up to the corner
 if(line.plain)return;
 if(cells.length&&cells[0].type&&cells[0].x-sc/2>-limit)span(-limit,cells[0].x-sc/2,z);
 const e=cells[cells.length-1];if(e&&e.type&&e.x+sc/2<limit)span(e.x+sc/2,limit,z);
}
// ---- how the streets of a planned town lie behind its wall (City.PLANS, yard): x from 19 outwards, z from the wall inwards. The middle stays open for the assault
function tree(x,z,h){shade(x+1,z,h*.7,h*.5);cube(x,h*.2,z,.5,h*.4,.5,oak);for(const[a,b,c,r,k]of[[0,.62,0,.66,0],[-.2,.52,.1,.44,1],[.2,.56,.12,.46,2],[.02,.84,.06,.44,3]])put(leaves,x+a*h,h*b,z+c*h,h*r,h*r*.86,h*r,[0x4f9a2c,0x5fae34,0x6fbd3c,0x84cc48][k],0,a*9);}
function field(x,z,w,l){const c=rand()<.5?0xd3ad49:0x7f9c3f;cube(x,.1,z,w+1,.2,l+1,0x8a6a42);for(let i=0;i<w;i+=1.3)cube(x-w/2+i+.4,.45,z,.7,.7,l,c);}
function stand(x,z){const c=[0xb6281b,0x2f6fa8,0xd9a52a,0x4c8a3c][Math.floor(rand()*4)];shade(x+.5,z,5,4);for(const i of [-1.7,1.7])for(const k of [-1.2,1.2])cube(x+i,1.4,z+k,.22,2.8,.22,oak);for(let j=-2;j<=2;j++)cube(x+j*.86,2.95,z,.86,.24,3.4,j%2?0xf6ead0:c);cube(x,.8,z,3.2,.9,1.5,0x9a6a3a);for(let j=-1;j<=1;j++)cube(x+j,1.4,z,.6,.4,.8,[0xd96b2a,0x8fae3a,0xc93a3a][j+1]);}
function canvasTent(x,z){shade(x+.6,z,6,5);put(spires,x,2,z,5.4,4,5.4,rand()<.5?0xe9dcc0:0xb5563a);cube(x,1,z+2.2,.9,1.9,.3,0x3a2a1c);cube(x,4.6,z,.12,1.4,.12,oak);cube(x+.5,5,z,.9,.5,.08,0xb6281b);}
function yard(kind,tight,fits=()=>true){const only=f=>(x,z,...o)=>{if(fits(x,z))f(x,z,...o);},tree1=only(tree),field1=only(field),stall=only(stand),tent=only(canvasTent);
 const deep=tight?1:3,H=(x,z,k=1)=>fits(x,z)&&house(x,z,(4.4+rand())*k,2.8+rand()*2.6,(4.8+rand())*k),wob=n=>(rand()-.5)*n;
 for(const a of [-1,1]){
  if(kind==='rows')for(let i=0;i<6;i++)for(let j=0;j<Math.min(3,deep+1);j++){if(rand()<.12){tree1(a*(21+i*6.8),-13-j*7,5+rand()*2);continue;}H(a*(21+i*6.8),-13-j*7);}
  else if(kind==='crescent')for(let i=0;i<6;i++)for(let j=0;j<Math.min(3,deep);j++){const x=22+i*7+j*2,z=-10-j*7.4-i*i*.34;if(z>-36)H(a*x,z);}
  else if(kind==='lane'){for(let j=0;j<(tight?2:4);j++)for(const x of [20.5,29])H(a*(x+wob(.6)),-10-j*6.6);for(let i=0;i<3;i++)rural?field1(a*(40+i*9),-15-wob(6),6,9):tree1(a*(38+i*8+wob(3)),-12-rand()*14,5+rand()*4);}
  else if(kind==='clusters')for(const[x,z]of tight?[[26,-15],[48,-15]]:[[25,-14],[43,-22],[58,-12]]){const n=3+Math.floor(rand()*2);for(let i=0;i<n;i++){const t=i/n*pi*2+rand()*.5;H(a*(x+Math.cos(t)*5.4),z+Math.sin(t)*5);}if(rand()<.6)tree1(a*x,z,4.5);else if(fits(a*x,z)){put(towers,a*x,.7,z,2.6,1.4,2.6,stone);put(towers,a*x,1.42,z,2,.1,2,0x538496);}}
  else if(kind==='market'){for(let i=0;i<5;i++)for(let j=0;j<2;j++)stall(a*(20+i*5.4),-10-j*5.6);for(let i=0;i<6;i++)H(a*(21+i*7),-24+wob(1),1.12);}
  else if(kind==='camp'){for(let i=0;i<5;i++)for(let j=0;j<Math.min(2,deep);j++)tent(a*(21+i*7.4),-11-j*7.4);for(let i=0;i<3;i++){if(!fits(a*(24+i*13),-25))continue;cube(a*(24+i*13),.7,-25,4.6,1.4,1.6,oak);for(let j=-2;j<=2;j++)cube(a*(24+i*13)+j*.8,2.2,-25,.14,3.4,.14,0x6b6b6b);}}
  else if(kind==='fields'){for(let i=0;i<4;i++)rand()<.62?field1(a*(24+i*11),-13+wob(4),7,9):H(a*(24+i*11),-13+wob(4));for(let i=0;i<3;i++)rand()<.5?tree1(a*(28+i*12),-26+wob(4),6+rand()*3):H(a*(28+i*12),-27+wob(3));}
 }
}
// a stretch of wall between any two points
function seg(x0,z0,x1,z1){const L=Math.hypot(x1-x0,z1-z0);if(L<.8)return;const a=Math.atan2(z0-z1,x1-x0),ux=(x1-x0)/L,uz=(z1-z0)/L,X=(x0+x1)/2,Z=(z0+z1)/2;
 if(rural){for(let i=.46;i<L;i+=.92){const h=4.9+rand()*.52,x=x0+ux*i,z=z0+uz*i;cube(x,h/2,z,.89,h,1.2,rand()<.52?0x805233:0x67422b,0,a);put(spires,x,h+.42,z,1.1,1,1.25,0xad8251);}for(const y of [1,3.6])cube(X,y,Z,L,.33,1.5,0x4a301d,0,a);return;}
 cube(X,2.5,Z,L+.6,5,2.5,stone,0,a);cube(X,4.7,Z,L+.6,.33,2.8,trim,0,a);
 for(let i=.6;i<L;i+=2)for(const s of [-1,1])cube(x0+ux*i-uz*s*.96,5.43,z0+uz*i+ux*s*.96,1.08,.9,.58,stone,0,a);
 for(let i=1;i<L-1;i+=4)cube(x0+ux*i,2,z0+uz*i,.7,4.2,3.2,rib,0,a);}
function gateOn(x,z,a){const c=Math.cos(a),n=-Math.sin(a),at=(l,y,w,h,d,col,o=0)=>cube(x+c*l-n*o,y,z+n*l+c*o,w,h,d,col,0,a);
 if(rural){for(const s of [-1,1])at(s*4.6,3.6,1.1,7.2,1.7,oak);at(0,5.6,9.4,.8,1.7,oak);at(0,2.26,8,4.4,.8,0x6b4a2c);return;}
 arch(x,z,3.5,a);for(const s of [-1,1])tower(x+c*s*6.4,z+n*s*6.4,10,5,'gate');
 at(0,6.2,9.4,2.6,3.4,stone);for(let i=-4;i<=4;i+=2)at(i,8,1,.9,.7,stone,1.3);at(0,2.26,9,4.55,1,oak);}
const shaped=()=>{const c=sources[+$('source').value]?.city;return !!c&&c.fronted&&c.plan&&!c.own;};
// the third wall: a small square of high wall close around the keep, its gate towards you
function lastRing(){const h=7;for(const[x,z,w,l]of[[-9.7,-58,9.6,2.6],[9.7,-58,9.6,2.6],[0,-90,29,2.6],[-14.5,-74,2.6,32],[14.5,-74,2.6,32]]){cube(x,h/2,z,w,h,l,stone);cube(x,h-.3,z,w+.3,.4,l+.4,trim);const long=w>l,n=Math.floor((long?w:l)/2);for(let i=0;i<n;i++)for(const s of [-1,1])cube(x+(long?i*2-n+1:s*1.1),h+.4,z+(long?s*1.1:i*2-n+1),long?1.08:.5,.9,long?.5:1.08,stone);}
 for(const x of [-14.5,14.5])for(const z of [-58,-90])tower(x,z,12.8,5.4);
 cube(0,7.2,-58,10,2.2,3.2,stone);for(let i=-4;i<=4;i+=2)cube(i,8.7,-56.8,1,.9,.6,stone);cube(0,7.2,-56.3,1.9,1.9,.2,0x922029,0,0,.785);}
// water before the wall, a hand's breadth above the grass, with a bridge at every gate. In dry lands it is a ditch
const waters=()=>campaign?.city?.dry?[0x6f5a3c,0x7d7446]:['desert','badlands'].includes(campaign?.biome)?[0x8a6a42,0x6f5434]:[0x3f8fae,0x7d8a4a];
function bridge(x,z,r){const c=Math.sin(r),n=Math.cos(r);for(let i=0;i<12;i++)cube(x+c*(2.2+i),.3,z+n*(2.2+i),9.6,.3,.92,i%2?0x9a6a3a:0x84552d,0,r);for(const s of [-1,1])cube(x+c*8+n*s*4.9,1,z+n*8-c*s*4.9,.3,1.2,11.6,oak,0,r);}
function moat(S){const[wet,bank]=waters();
 const strip=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0);if(L<.5)return;const a=Math.atan2(z0-z1,x1-x0);let nx=-(z1-z0)/L,nz=(x1-x0)/L;const X=(x0+x1)/2,Z=(z0+z1)/2;if(X*nx+(Z+74)*nz<0){nx=-nx;nz=-nz;}cube(X+nx*8,.03,Z+nz*8,L,.1,11.4,bank,0,a);cube(X+nx*8,.07,Z+nz*8,L,.12,8.4,wet,0,a);for(const[x,z]of[[x0,z0],[x1,z1]]){put(towers,x+nx*8,.03,z+nz*8,11.4,.1,11.4,bank);put(towers,x+nx*8,.07,z+nz*8,8.4,.12,8.4,wet);}};
 const T=S.tiles.filter(t=>t.flat!==2&&Math.max(Math.abs(t.k),Math.abs(t.d))>2.6);for(const t of T)for(const n of t.to)if(n.i>t.i&&T.includes(n))strip(t.x,t.z,n.x,n.z);
 for(const t of T)if(t.type==='Gate'){const r=t.flat?0:Math.abs(t.x)>Math.abs(t.z+74)?pi/2*Math.sign(t.x):t.z>-74?0:pi;bridge(t.x,t.z,r);}
}
// a planned town: the attacked line as the rules know it, the rest of the wall where the plan has it, and streets inside it
function planWard(city,active){
 const f=Fort.front(city,active),S=Fort.shape(city,active,f),skip=new Set(S.tiles.map(t=>t.i));f.used.forEach(i=>skip.add(i));
 turn=active*pi/2;const near=(l,m)=>({sc:l.sc,cells:l.cells.filter(c=>Math.abs(c.x)<=m)});
 if(city.moat&&!f.open)moat(S);if(city.third)lastRing();
 if(S.tiles.some(t=>t.flat===1))curtain(f,Object.assign(near(f,S.flat),{plain:true}),0,74,true);if(f.second)curtain(f,Object.assign(near(f.second,48),{plain:true}),-36,74,true);
 for(const t of S.tiles){
  for(const n of t.to){if(n.i<t.i||t.flat&&n.flat===t.flat)continue;const L=Math.hypot(n.x-t.x,n.z-t.z),cut=q=>q.type==='Gate'&&!q.flat?4.6/L:0,a=cut(t),b=1-cut(n);seg(t.x+(n.x-t.x)*a,t.z+(n.z-t.z)*a,t.x+(n.x-t.x)*b,t.z+(n.z-t.z)*b);}
  if(t.flat)continue;
  if(t.type==='Watchtower'){if(rural)woodTower(t.x,t.z,7.5);else tower(t.x,t.z,11.4+rand()*1.2,6.4);}
  else if(t.type==='Gate'){const[p,q]=t.to.length>1?t.to:[{x:t.x-1,z:t.z},{x:t.x+1,z:t.z}];gateOn(t.x,t.z,Math.atan2(p.z-q.z,q.x-p.x));}
  else if(t.type==='Platform'&&!rural){cube(t.x,3.6,t.z,8,7.2,8,stone);cube(t.x,7.3,t.z,8.8,.5,8.8,trim);}
 }
 const spots=Settlement.layout(city,active).map(b=>[b.x,b.z]),ringed=(x,z)=>city.third&&Math.abs(x)<22&&Math.abs(z+74)<22,taken=(x,z,m)=>spots.some(p=>Math.hypot(p[0]-x,p[1]-z)<m);
 for(let side=0;side<4;side++){turn=side*pi/2;const r=(side-active)*pi/2,c=Math.cos(r),n=Math.sin(r);yard(city.yard,!!f.second,(x,z)=>{const X=c*x+n*(z+74),Z=c*(z+74)-n*x-74;if(!S.inside(X,Z)||taken(X,Z,5.6)||ringed(X,Z))return false;spots.push([X,Z]);return true;});}
 // more houses where there is still room, so that a town is full whatever its shape
 const full={rows:.95,crescent:.95,lane:.85,clusters:.8,market:.9,camp:.3,fields:.22}[city.yard]||.7;turn=active*pi/2;
 for(let z=-9;z>-142;z-=8.4)for(let x=-66;x<=66;x+=8.2){const X=x+rand()*2-1,Z=z+rand()*2-1;if(Math.abs(X)<17&&Z>-52||Math.hypot(X,Z+74)<23||ringed(X,Z)||rand()>full||taken(X,Z,8)||!S.inside(X,Z))continue;spots.push([X,Z]);rand()<.86?house(X,Z,4.5+rand(),2.8+rand()*2.6,4.8+rand()):tree(X,Z,5+rand()*3);}
 turn=0;return skip;
}
// five keeps
function keepOf(n,x,z){
 if(rural){house(x,z,12,6,10);if(n%2){woodTower(x+9,z+1,9);}if(n>2)house(x-10,z+1,6,4,7);return;}
 const f=n===1||n===3,s=f?.82:.6,c=look0.spire[0];shade(x+2,z,30,24);model(f?'fort':'castle',x,z+(f?-1:2),s,n===2||n===5?s*1.18:s,s,c,facing());beacons.push([x-6,7,z+11],[x+6,7,z+11]);
}
function ownWard(city,active){
 const skip=new Set();
 for(let side=0;side<4;side++){
  const f=Fort.front(city,side);f.used.forEach(i=>skip.add(i));turn=side*pi/2;
  curtain(f,f,0,74,side===active);
  if(f.second)curtain(f,f.second,-36,38,side===active);
  // life in the yard between the wall and the town
  for(const a of [-1,1])for(let i=0;i<4;i++)house(a*(23+i*12.5+rand()*3),-13-rand()*(f.second?7:12),4.4+rand(),2.8+rand()*1.6,4.9+rand());
 }
 if(city.third){turn=active*pi/2;lastRing();}
 if(city.moat&&!Fort.front(city,active).open)for(let side=0;side<4;side++){turn=side*pi/2;const[wet,bank]=waters();put(blocks,0,.03,8,166,.1,11.4,bank);put(blocks,0,.07,8,164,.12,8.4,wet);for(const x of [-82,82]){put(towers,x,.03,8,11.4,.1,11.4,bank);put(towers,x,.07,8,8.4,.12,8.4,wet);}if(Fort.front(city,side).gate!==false&&!Fort.front(city,side).solid)bridge(0,0,0);}
 turn=0;return skip;
}
function timberWard(){
 for(let side=0;side<4;side++){
  turn=side*pi/2;
  for(const sign of [-1,1]){
   for(let x=4.5;x<74;x+=.92){
    if(x>=20&&x<32)continue;
    const h=4.9+rand()*.52;
    cube(sign*x,h/2,0,.89,h,1.2,rand()<.52?0x805233:0x67422b);
    put(spires,sign*x,h+.42,0,1.1,1,1.25,0xad8251);
   }
   for(const [x,len] of [[12,16],[53,42]]){
    cube(sign*x,4.8,-.8,len,.4,2.8,0x715033);
    for(const y of [1,3.6])cube(sign*x,y,.73,len,.33,.26,0x4a301d);
   }
   for(const k of [-2,2])cube(sign*41+k,3.5,-1,.65,7,.65,oak);
   cube(sign*41,6.7,0,6,.6,5.6,0xa06c40);
   cube(sign*41,7.6,2.5,6,1.3,.4,oak);
   cube(sign*3.95,3,0,1,6,1.5,oak);
   for(const [x,z] of [[24,-13],[42,-26],[55,-44]]){
    house(sign*(x+rand()*4),z-rand()*4,5,3,6);
   }
   for(const [x,z] of [[30,19],[51,13],[59,-22]]){
    cube(x*sign,.045,z,14,.08,16,0x845a2f);
    for(let i=-6;i<=6;i++)cube(x*sign+i,.32,z,.65,.54,15,rand()<.5?0xe6b653:0xb58a3e);
    for(const a of [-1,1])cube(x*sign,.75,z+a*8,14,.26,.22,oak);
   }
  }
  cube(0,5.1,0,9.3,.74,1.65,oak);
 }
 turn=0;
}
// Preserve the campaign core inside the test's fortified outer ward.
let raw=null;
try{raw=localStorage.getItem('ascension-redesign-save');}catch{}
const sources=Settlement.sources(raw);
if(campaign?.city)sources.unshift({label:'Saved · '+campaign.id,city:campaign.city});
const worldMap=Terrain.generate(7,192),examples=Encounter.samples(worldMap);
for(const biome of ['forest','desert','plains','snow','hills','swamp','badlands','coast','mountain','tundra','river']){
 if(examples[biome])sources.push({label:'Field · '+biome[0].toUpperCase()+biome.slice(1),location:examples[biome]});
}
const params0=new URLSearchParams(location.search);
for(const id in City.PLANS||{})sources.push({label:'Plan · '+City.PLANS[id].name,city:Object.assign(City.plan(City.PLANS[id].wood?'village':'town',7,0,{plan:id,seat:params0.has('seat')}),{fronted:true})});
for(const kind of ['village','town','hub','city','fort'])sources.push({label:kind==='fort'?'Fort · military garrison':'Siege · '+kind,city:City.create(kind,7)});
const params=new URLSearchParams(location.search);
let openTile=null;
sources.forEach((entry,i)=>$('source').add(new Option(entry.label,String(i))));
if(!campaign&&params.get("site")==="fort")$("source").value=String(sources.length-1);
const worldParts=[blocks,towers,lights,spires,shadows,roofs,arches,leaves,...Object.values(kit)],counts=worldParts.map(m=>m.count);
const templateSeed=seed;
function drawCity(side){
 if(openTile)return;drawnSide=side;
 {const c=sources[+$('source').value].city;seed=c.plan?templateSeed^Math.imul(c.seed||1,2654435):templateSeed;}
 worldParts.forEach((m,i)=>m.count=counts[i]);beacons.length=0;homes.length=0;
 rural=sources[+$('source').value].city.kind==='village'||!!sources[+$('source').value].city.wood;
 const drawn=sources[+$('source').value].city.fronted?(c=>c.plan&&!c.own)(sources[+$('source').value].city)?planWard(sources[+$('source').value].city,side):ownWard(sources[+$('source').value].city,side):null;
 if(drawn);else if(rural)timberWard();else stoneWard(sources[+$('source').value].city.kind==='fort');
 for(const b of Settlement.layout(sources[+$('source').value].city,0)){
  let {x,z}=b;
  if(b.t==='platform')continue;   // drawn with its weapon in showBattery
  if(drawn&&(b.wall||b.t==='gate'||b.ti!=null&&drawn.has(b.ti)))continue;
  if(rural&&(b.wall||b.t==='gate'||b.t==='tower'))continue;
  if(sources[+$('source').value].city.third&&b.t!=='keep'&&Math.abs(b.x)<21&&Math.abs(b.z+74)<21)continue;
  if(b.t==='keep'){keepOf(sources[+$('source').value].city.keep||0,x,z);continue;}
  const angle=side*pi/2;
  const localX=x*Math.cos(angle)-(z+74)*Math.sin(angle);
  const localZ=x*Math.sin(angle)+(z+74)*Math.cos(angle)-74;
  if(b.wall){
   const length=Math.max(b.width,b.depth);
   if(Math.abs(localZ+36)<1&&Math.abs(localX)<1&&length>10){
    const l=(length-9)/2;
    for(const sign of [-1,1])wall(x+(b.width>b.depth?sign*(4.5+l/2):0),z+(b.width>b.depth?0:sign*(4.5+l/2)),l,b.depth>b.width);
   }else wall(x,z,length,b.depth>b.width);
  }else if(b.t==='gate'){
   const lateral=Math.abs(x)>30;
   cube(x,5.6,z,lateral?3:10,1.8,lateral?10:3,stone);
   if(Math.abs(localZ+36)>1||Math.abs(localX)>1)cube(x,2.3,z,lateral?1:9,4.6,lateral?9:1,oak);
  }else if(b.t==='tower')tower(x,z,11,6.5);
  else{
   // Keep the assault lane open when a campaign lot overlaps it.
   if(localZ>=-65&&Math.abs(localX)<17){
    const offset=(localX<0?-1:1)*(18+Math.abs(localX)*.75)-localX;
    x+=offset*Math.cos(angle);z-=offset*Math.sin(angle);
   }
   if(b.t==='well'){put(towers,x,.9,z,4,1.8,4,stone);put(towers,x,1.82,z,3,.2,3,0x538496);}
   else if(b.t==='garden'||b.t==='farm'){
    for(let j=-3;j<=3;j++)cube(x+j,.32,z,.81,.64,7,b.t==='garden'?0x618537:0xd3ad49);
   }else if(b.t==='site')cube(x,.35,z,6,.7,6,oak);
   else{
    const h=(b.t==='barracks'?5:3)+Math.min(3,b.lvl||1);
    house(x,z,b.t==='house'?4.7:6,h,6);
    if(b.t==='barracks')cube(x,h-1,z+3.1,2,2,.24,0x9b2424);
    if(b.t==='warehouse')for(let i=0;i<3;i++)cube(x-2+i*1.7,.7,z+3.6,1.5,1.4,1.5,oak);
   }
  }
 }
 for(const m of worldParts){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
}
drawCity(0);
const fortress=new T.Group();
fortress.position.z=-74;scene.add(fortress);
for(const mesh of worldParts){
 mesh.position.z=74;fortress.add(mesh);
 if(mesh.count>mesh.instanceMatrix.count)throw Error('Fortress instance budget exceeded');
}
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
const portal=batch(box,340),stairs=batch(box,100),effects=batch(cone,150,lit),smoke=batch(new T.CircleGeometry(.5,18),150,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;varying vec3 c;void main(){v=position.xy*2.;c=instanceColor;vec4 e=viewMatrix*modelMatrix*vec4(instanceMatrix[3].xyz,1.);e.xy+=position.xy*1.35*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*e;}',fragmentShader:'varying vec2 v;varying vec3 c;void main(){float a=1.-dot(v,v);gl_FragColor=vec4(c*1.6+.05,.42*smoothstep(0.,1.,a));}'}));
// one stretch of the attacked wall that can still change
function piece(x,len){
 if(rural){for(let j=-len/2+.5;j<len/2;j++)put(portal,x+j,2.5,0,.98,5,1.2,j%2>0?0x84532f:0x69442b);for(const y of [1,3.6])put(portal,x,y,.73,len,.33,.26,oak);put(portal,x,4.8,-.8,len,.4,2.8,oak);return;}
 put(portal,x,2.5,0,len,5,2.5,stone);for(let j=-len/2+1;j<len/2;j+=2)put(portal,x+j,5.43,.96,1,.9,.58,stone);put(portal,x,4.7,0,len,.33,2.8,trim);
}
function frontPieces(s){
 for(const l of s.front.lanes){
  if(l.hole)continue;const w=s.walls.find(w=>w.x===l.x),c=s.front.cells.find(c=>Math.abs(c.x-l.x)<.5);if(!c)continue;
  if(w&&!w.hp){for(let j=-5;j<=5;j++)put(portal,l.x+j*l.width/12,.18,j%2,.96,.46,1.7,rural?oak:stone,0,j,.15);for(const a of [-1,1])put(portal,l.x+a*(l.width/2-1),2.5,0,2,5,2.5,rural?oak:stone);}
  else piece(l.x,l.width);
 }
}
// ---- what a siege does to a town: splinters and stones fly, a wall comes down with a crash, houses catch fire and fall in
const rubble=batch(box,260),bits=[];
let ruinOf=null,wallHp=[],gateHp=[],nextFire=0,burned=0;
function shatter(x,y,z,n,color,wide,power){if(lite)n=Math.ceil(n/2);for(let i=0;i<n&&bits.length<250;i++){const a=i*2.399,r=((i*37)%17)/17;bits.push({x:x+(r-.5)*wide,y:y*(.35+.65*((i*13)%7)/7),z:z+((i*7)%5-2)*.3,vx:Math.cos(a)*power*(.3+r),vz:Math.abs(Math.sin(a))*power*(i%3?.9:-.7),vy:2.5+power*.5*((i*5)%9)/9,s:.35+.6*((i*11)%6)/6,born:elapsed,spin:a,color:i%4?color:0x4d3a2a,span:7+i%5});}}
function ignite(h){if(h.lit!=null)return;h.lit=elapsed;burned++;const p=new T.Vector3(h.x,h.h,h.z+74).applyMatrix4(fortress.matrixWorld);h.at=[p.x,p.y,p.z];}
function fallIn(h){h.down=true;const m=new T.Matrix4(),b=h.b;b.getMatrixAt(h.i,m);for(const j of [1,5,9])m.elements[j]*=.42;b.setMatrixAt(h.i,m);b.setColorAt(h.i,paint.setRGB(-1,0,0));b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true;renderer.shadowMap.needsUpdate=true;puff(h.at[0],h.at[2],10,h.w*.5,2.4,0x4a4038);noise('thud',.5);}
function wreck(s){
 if(ruinOf!==s.walls){ruinOf=s.walls;wallHp=s.walls.map(w=>w.hp);gateHp=s.gates.slice();bits.length=0;burned=0;nextFire=0;fortress.updateMatrixWorld();}
 s.walls.forEach((w,i)=>{if(w.hp<wallHp[i]){if(!w.hp){shatter(w.x,5,1,46,rural?oak:stone,11,6);puff(w.x,1,26,6,5,0xb8a88c);moment(w.x,1,true);noise('crash',1);tell(red(0)?'A stretch of your wall comes down!':'Their wall comes down!');}else{shatter(w.x,4.4,1.4,9,rural?oak:stone,9,3.4);noise('thud',.7);}}wallHp[i]=w.hp;});
 s.gates.forEach((g,k)=>{const max=(s.gateMax&&s.gateMax[k])||100,was=gateHp[k],z=Siege.gates[k];if(g<was&&(k!==1||s.inner==='gate')){for(const p of [.75,.5,.25])if(was/max>p&&g/max<=p&&g>0){shatter(0,3.6,z+.6,12,0x7d4826,7,3.6);noise('thud',.9);}if(!g){shatter(0,4.4,z,38,0x7d4826,8,7);puff(0,z,20,3.6,5,dustColor());moment(0,z,true);noise('crash',1);}}gateHp[k]=g;});
 const near=homes.filter(h=>h.lit==null),spread=()=>{let b=null,d=1e9;for(const h of near){const p=new T.Vector3(h.x,0,h.z+74).applyMatrix4(fortress.matrixWorld);if(p.z>4||Math.abs(p.x)>50)continue;const e=Math.hypot(p.x-(burned%2?15:-15),p.z+12);if(e<d){d=e;b=h;}}if(b)ignite(b);};
 for(const v of s.impacts)if(v.rock&&!v.seen){v.seen=true;for(const h of near){const p=new T.Vector3(h.x,0,h.z+74).applyMatrix4(fortress.matrixWorld);if(Math.hypot(p.x-v.x,p.z-v.z)<7){ignite(h);break;}}}
 if(running&&!s.gates[0]&&!s.front?.open&&s.time>nextFire&&burned<(lite?5:11)){nextFire=s.time+6;spread();}
 for(const h of homes){if(h.lit==null)continue;const a=elapsed-h.lit,[x,y,z]=h.at,big=Math.min(1,a/4)*(a>16?Math.max(0,1-(a-16)/22):1);if(a>16&&!h.down)fallIn(h);if(big<=.02)continue;const top=h.down?y*.4:y;
  for(let i=0;i<(lite?3:6);i++){const w=1+Math.sin(elapsed*9+i*2+x)*.25,q=i*2.1;if(flames.count<440)put(flames,x+Math.cos(q)*h.w*.5,top+1.7*w*big,z+Math.sin(q)*h.l*.46,2.5*big,(4.4+i%3*1.3)*w*big,2.5*big,i%3?0xff7a1c:0xffc04a);}
  if(dark()){shine(x,top+1.6,z,11*big,0xb04c10);shine(x,.12,z+2,17*big,0x40180a,true);}
  if(running&&Math.floor(elapsed*2.2+x)!==Math.floor((elapsed-.034)*2.2+x))puff(x,z,1,2.6,1.1,0x35302c);}
 for(let i=bits.length-1;i>=0;i--){const b=bits[i],a=elapsed-b.born;if(a>b.span||a<0){bits.splice(i,1);continue;}const land=(b.vy+Math.sqrt(b.vy*b.vy+2*11*b.y))/11,k=Math.min(a,land),y=Math.max(.15,b.y+b.vy*k-5.5*k*k),f=a>b.span-1?b.span-a:1;put(rubble,b.x+b.vx*k,y*f,b.z+b.vz*k,b.s,b.s*.6*f+.01,b.s*.8,b.color,b.spin+k*4,b.spin,0);}
}
function scenery(s,t){
 if(openTile)return;if(!planning)wreck(s);
 if(s.front)frontPieces(s);
 else for(let i=planning?0:1;i<(shaped()?planning?1:0:4);i++){
  turn=i*pi/2;
  for(const z of [0])put(portal,0,2.26,z,9,4.55,1,oak);
 }
 if(!s.front)for(let i=0;i<(shaped()?planning?1:0:4);i++){
  turn=i*pi/2;
  for(const x of [-26,26]){
   if(!planning&&!i&&s.walls?.find(w=>w.x===x&&!w.hp)){
    for(let j=-5;j<=5;j++)put(portal,x+j,.18,j%2,.96,.46,1.7,stone,0,j,.15);
   }else{
    if(rural){
     for(let j=-5.5;j<6;j++)put(portal,x+j,2.5,0,.98,5,1.2,j%2>0?0x84532f:0x69442b);
     for(const y of [1,3.6])put(portal,x,y,.73,12,.33,.26,oak);
     put(portal,x,4.8,-.8,12,.4,2.8,oak);continue;
    }
    put(portal,x,2.5,0,12,5,2.5,stone);
    const hp=!i&&!planning?(s.walls?.find(w=>w.x===x)?.hp??100)/100:1;for(let j=-5;j<=5;j+=2)if((j*3+18)%7/7<=hp)put(portal,x+j,5.43,.96,1,.9,.58,stone);
    if(hp<1)for(let j=0;j<(1-hp)*9;j++)put(portal,x+((j*37)%11-5),1.2+(j*23)%7*.5,1.27,.9+j%3*.5,.14,.05,0x3a332d,0,0,(j%5-2)*.5);
    put(portal,x,2.48,-3.5,3,.44,8.65,0x867568,-.62);
   }
  }
 }
 turn=0;
 if(planning)return;
 Siege.gates.forEach((z,k)=>{
  if(k>=s.gates.length||k===1&&s.inner==="open")return;
  if(!k&&s.front){if(s.front.open)return;if(s.front.solid&&s.gates[0]){piece(0,9);return;}}
  if(k===1&&s.inner!=="gate"&&s.gates[k]){put(portal,0,2.5,z,9,5,2,stone);return;}
  if(s.gates[k]){
   const left=s.gates[k]/((s.gateMax&&s.gateMax[k])||100);   // a battered gate loses planks and hangs askew
   for(let i=rural?-3:-4;i<=(rural?3:4);i++){if((i*7+20)%9/9>.35+left*.9)continue;const hurt=1-left,low=(i*5+20)%7/7*hurt;put(portal,i+Math.sin(i*4)*hurt*.12,2.26*(1-low*.5),z+.2+Math.sin(i*3)*hurt*.3,.97,4.55*(1-low*.5),.91,i%2?0x683817:0x7d4826,0,0,Math.sin(i*2.3)*hurt*.09);}
   for(const y of [.62,2,3.9])put(portal,0,y,z+.71,rural?7:9,.28,.18,0x343136);
  }else for(let i=-4;i<=4;i++)put(portal,i,.1,z+i%3,.87,.24,2.5,oak,0,i*.35);
 });
 for(let side of [-1,1]){
  const lx=s.lanes?s.lanes[side<0?0:1]:26*side;if(s.walls?.some(w=>w.x===lx&&!w.hp))continue;
  const start=s.ladders[side+1];if(!start)continue;
  const a=Math.min(1,(s.time-start)/1.25),tilt=.92*a;
  for(let k=-1;k<=1;k++){
   const x=lx+k*2.6;
   for(const u of [-.68,.68])put(stairs,x+u,3.2*Math.sin(tilt),4-3.2*Math.cos(tilt),.16,.16,6.4,oak,tilt);
   for(let j=1;j<12;j++)put(stairs,x,j*.53*Math.sin(tilt),4-j*.53*Math.cos(tilt),1.45,.12,.14,0xd39a54);
  }
 }
 for(let q=0;q<6;q++){
  const group=s.units.filter(u=>u.hp>0&&u.squad===q);
  if(!group.length)continue;
  const u=group[Math.floor(group.length/2)];
  const bx=u.x,by=u.y,bz=u.z;
  put(men,bx,by+1.88,bz,.071,4,.071,oak);
  put(men,bx+.79,by+3.35,bz,1.61,.95,.095,red(0)?0xa5271b:0x1347b2,0,.08*Math.sin(t*3));
  put(men,bx+.77,by+3.35,bz+.055,.48,.48,.15,chosen(q)?gold:0xdce6ee,0,0,.785);
 }
 for(let j=0;j<8;j++){
  if(rural&&j!==6)continue;
  if(j>=6&&s.gates[j-6])continue;
  const x=[-20,26,-39,39,21,-21,4,-4][j],z=[-13,-27,-47,-13,-52,-59,1,-35][j],h=j>=6?.1:6;

  for(let k=0;k<12;k++){
   const v=(t*.21+k/12)%1;
   put(smoke,x+v*4+Math.sin(k*97),h+v*14,z,1+v*5,2+v*4,2+v*4,0x403e3b);
   put(effects,x+Math.cos(k*3.9),h+.44,z+Math.sin(k*3.9),1.15,3.4+2*Math.sin(t*7+k*5),1.3,k%2?0xfe6415:0xffba34);
  }
 }
}
const men=batch(box,15000),helms=batch(round,1500),spots=batch(new T.CircleGeometry(.5,8),800,new T.MeshBasicMaterial({color:0x19150d,opacity:.43,transparent:true,depthWrite:false}));
const glints=batch(box,1500,lit),focus=batch(new T.RingGeometry(.49,.57,16),250,lit);
const troops=[men,helms,spots,glints,focus,portal,stairs,effects,smoke];
for(const mesh of troops)mesh.castShadow=false;
const machinery=batch(box,620),rocks=batch(new T.IcosahedronGeometry(.5,1),140);
troops.push(machinery,rocks);machinery.castShadow=false;   // the great shadow picture is made once: machines roll, so theirs is laid under them
function showBattery(s){
 if(planning)return;
 for(const e of s.engines){
  if(e.removed)continue;
  const {x,z,angle:a}=e,lift=e.mobile?H(x,z):0,y=(!e.team||e.mobile?1.66:e.y)+lift,c=Math.cos(a),sn=Math.sin(a);
  const beam=(i,j,k,w,h,l,col,r=0,b=0)=>put(machinery,x+i*c+k*sn,y+j,z-i*sn+k*c,w,h,l,col,r,a+b);
  const team=red(e.team)?0xb52b20:0x2961dd;
  if(e.team&&!e.mobile&&!s.field){
   put(helms,x,(y-2)/2,z,6,y-2,6,stone);put(helms,x,.4,z,6.8,.8,6.8,foot);
   for(const h of [y-4.4,y-2.2])put(helms,x,h,z,6.8,.5,6.8,trim);
   put(helms,x,y-1.8,z,7.9,.5,7.9,0x8a5a34);
   put(machinery,x,y-4,z+2.8,2,4,.25,team);
   for(let i=0;i<10;i++)put(machinery,x+Math.sin(i*pi/5)*3.5,y-1.05,z+Math.cos(i*pi/5)*3.5,1.15,1.2,.7,stone,0,i*pi/5);
  }
  if(s.mode!=='both'&&s.mode!==e.type)continue;
  if(!e.hp){
   beam(0,-1,0,4,.7,3,0x271c14);
   for(let j=0;j<4;j++)put(effects,x+Math.sin(j*3),y,z+Math.cos(j*3),1.4,3+Math.sin(s.time*6+j),1.4,0xff8125);
   continue;
  }
  if(!e.team||e.mobile)put(spots,x+.8,lift+.05,z-.55,5.4,4.6,1,0xffffff,-pi/2);
  const recoil=Math.max(0,1-(e.period-e.cool)*2.8);
  beam(0,-.86,0,3.5,.66,4.4,oak);
  for(const i of [-1,1]){
   beam(i*1.36,-.32,0,.36,2,.52,0x955b2b);
   beam(i*1.45,-.44,-.95,.34,.35,2.8,oak,-.78);
   if(!e.team||e.mobile)for(const k of [-1.35,1.35])beam(i*1.85,-1,k,.44,1.3,1.3,0x36241d,e.turn||0);
  }
  if(e.type==='bolt'){
   beam(0,.65,-recoil,1,.68,5,0x9f633a,-.14);
   for(const sign of [-1,1]){
    beam(sign*1.65,.9,.55,3.68,.46,.48,oak,0,sign*.42);
    beam(sign*1.65,.86,-.72,3.75,.1,.11,gold,0,-sign*.43);
   }
   beam(0,1.1,1,.17,.17,4.6,0xc8cacf,-.16);
  }else{
   const r=.38+1.47*recoil;
   beam(0,.36+Math.sin(r),-Math.cos(r),.48,.48,5.7,0xb77334,r);
   beam(0,.36+3.3*Math.sin(r),-3.3*Math.cos(r),1.7,.64,1.7,oak,r);
   if(!recoil)put(rocks,x-3.3*sn*Math.cos(r),y+1+3.3*Math.sin(r),z-3.3*c*Math.cos(r),1.4,1.4,1.4,0x4b4840);
  }
  beam(0,-.83,-2.24,3,.6,.16,team);
  if(e.team&&!e.mobile)put(glints,x,y+4,z,5*e.hp/100,.24,.24,0xff7854);
  if(e.mobile){                                        // three men serve it: they push while it rolls and load while it stands
   const crew=Math.ceil(e.hp/34);
   for(let i=0;i<crew;i++){const back=e.rolling?-2.9:[-2.7,-.6,-1.6][i],side=e.rolling?(i-1)*1.3:[1.1,2.7,-2.7][i],bob=e.rolling?Math.abs(Math.sin((e.turn||0)*2.4+i))*.14:recoil>0?0:Math.abs(Math.sin(s.time*3+i*2))*.1;
    const px=x+side*c+back*sn,pz=z-side*sn+back*c,g=H(px,pz)+bob;put(machinery,px,g+1.05,pz,.8,1.15,.55,team,e.rolling?.35:0,a);put(machinery,px,g+.28,pz,.62,.6,.46,0x4a3626,0,a);put(machinery,px+sn*.42,g+1.3,pz+c*.42,1.05,.24,.6,0xe0b088,0,a);put(rocks,px,g+1.95,pz,.8,.8,.8,0xe0b088);put(rocks,px,g+2.14,pz,.88,.6,.88,0xaab0b8);}
   if(chosen(20+e.id))put(focus,x,lift+.09,z,7.4,7.4,1,0xffdf73,-pi/2);
  }
 }
 for(const v of s.shells){
  const f=v.life/v.total,dx=v.tx-v.x,dz=v.tz-v.z,stone=v.type==='stone';
  const lift=stone?75:8;
  for(let j=0;j<6;j++){
   const t=Math.max(0,f-j*.018),x=v.x+dx*t,z=v.z+dz*t,y=v.y+(v.ty-v.y)*t+lift*t*(1-t);
   if(j===0&&stone)put(rocks,x,y,z,1.85,1.85,1.85,0x453228);
   else{
    const r=stone?1.2-j*.15:.5-j*.054;
    put(glints,x,y,z,r,r,stone?r:j===0?3.5:1.6,j===0?0xffffff:red(v.team)?0xff7629:0x79eaff,Math.atan2(lift*(2*t-1)+v.y-v.ty,Math.hypot(dx,dz)),Math.atan2(dx,dz));
   }
  }
 }
 for(const v of s.impacts){
  const size=(.57-v.t)*(v.rock?16:6);
  for(let i=0;i<7;i++)put(glints,v.x+Math.sin(i*5)*size*.6,v.y+size*.23,v.z+Math.cos(i*5)*size*.6,.32,size*.7,.32,0xffbd52,0,i,.62);
 }
}
// Every empire dresses and arms its men in its own way, after the fighting styles in the lore. The colour of the coat always says whose side a man is on.
// hat: helm | horns | hood | great | turban | reed | morion | rag. shield: kite | round | none | tower | small | square. arms: spear | axe | sword | hammer | curved
// far: the two or three blocks that tell them apart from high up. broad: how wide the body is. cape: what hangs on the back
const DRESS={
 aldmere:{hat:'helm',metal:0xc3cbd3,shield:'kite',arms:'spear',sleeve:0x9aa4b2,cape:null,broad:1,horse:0x7a4a2a,cloth:0xe8e2d0},
 vellmark:{hat:'horns',metal:0x7d8288,shield:'round',face:0x8a5a30,arms:'axe',sleeve:0x5a4632,cape:0x6b5338,fur:0x8d7a62,broad:1.12,horse:0x3f2f24,cloth:0x4a3b2c},
 highcairn:{hat:'hood',metal:0x6f8296,shield:'small',face:0x8f9aa6,arms:'spear',sleeve:0x7f8b98,cape:0x5a6c80,broad:.95,horse:0x8c8478,cloth:0x66788c},
 thornwood:{hat:'hood',metal:0x3f6a3a,shield:'none',arms:'sword',sleeve:0x4d5a34,cape:0x355a34,broad:.9,horse:0x5a4026,cloth:0x3d5a2e},
 emberfell:{hat:'great',metal:0x33333a,shield:'tower',face:0x3d3d44,arms:'hammer',sleeve:0x2f2f36,cape:null,broad:1.2,horse:0x241f1e,cloth:0xd8641e},
 kharaz:{hat:'turban',metal:0xf0e4c4,shield:'round',face:0xd0a040,arms:'curved',sleeve:0xe6d3a4,cape:null,robe:0xe6d3a4,broad:.95,horse:0xd8c49a,cloth:0x2f8f86},
 fenmoor:{hat:'reed',metal:0xb8a25c,shield:'none',arms:'spear',sleeve:0x6f7444,cape:0x59603c,broad:.92,horse:0x6a5a3c,cloth:0x7b8048},
 saltreach:{hat:'morion',metal:0xd6d2c0,shield:'square',face:0x2f6f96,arms:'curved',sleeve:0xf0ece0,cape:null,broad:1,horse:0x9a6a3a,cloth:0x2f6f96},
 bandit:{hat:'rag',metal:0x6a4a34,shield:'none',arms:'axe',sleeve:0x6b5038,cape:null,broad:1,horse:0x5a4030,cloth:0x4f4034}},PLAIN_DRESS={hat:'helm',metal:0xa3afbb,shield:'square',arms:'sword',sleeve:0x596374,cape:null,broad:1,horse:0x66371f,cloth:0x3b2519};
const dressOf=team=>DRESS[(campaign?.looks||[])[team]]||PLAIN_DRESS;
// heads and shields as seen from high up: one or two blocks each
function farDress(u,k,x,y,z,a,c,sn,color){
 const at=(i,j,w,h,l,col,r=0,b=0)=>put(men,x+i*c+j[1]*sn,y+j[0],z-i*sn+j[1]*c,w,h,l,col,r,a+b);
 if(k.hat==='reed')at(0,[1.72,0],1.15,.16,1.15,k.metal);
 else if(k.hat==='turban')at(0,[1.7,0],.72,.4,.72,k.metal);
 else if(k.hat==='horns'){at(0,[1.62,0],.52,.4,.52,k.metal);at(0,[1.9,0],1.05,.14,.14,0xe8dfc8);}
 else if(k.hat==='great')at(0,[1.62,0],.6,.62,.6,k.metal);
 else if(k.hat==='morion'){at(0,[1.62,0],.52,.36,.52,k.metal);at(0,[1.74,0],.32,.14,1,k.metal);}
 else if(k.hat==='hood')at(0,[1.6,-.05],.6,.56,.6,k.metal);
 else{at(0,[1.6,0],.52,.4,.52,k.metal);if(k.hat==='helm')at(0,[1.9,-.05],.12,.26,.5,color);}
 if(k.cape)at(0,[.95,-.38],.72,1.1,.16,k.cape);
 if(!u.bow&&k.shield!=='none'){const t=k.shield==='tower',q=k.shield==='kite';at(-.4,[t?.85:1,.42],t?.72:.66,t?1.3:q?1:.66,.14,k.face||color);}
}
function hat(k,x,y,z,a,body,color){
 const cap=(j,w,h,l,col)=>put(helms,x,y+j,z,w,h,l,col,0,a);
 if(k.hat==='reed'){cap(1.6,1.02,.07,1.02,k.metal);cap(1.7,.52,.16,.52,0xa08c4a);}
 else if(k.hat==='turban'){cap(1.6,.6,.24,.6,k.metal);cap(1.75,.4,.16,.4,k.metal);body(0,1.68,.27,.1,.14,.06,k.cloth);}
 else if(k.hat==='horns'){cap(1.6,.52,.28,.52,k.metal);for(const v of [-1,1]){body(v*.34,1.68,0,.2,.1,.1,0xe8dfc8);body(v*.43,1.83,0,.08,.26,.08,0xe8dfc8);}body(0,1.26,.2,.3,.24,.1,0x9a6a3a);}
 else if(k.hat==='great'){body(0,1.47,0,.48,.52,.48,k.metal);body(0,1.5,.245,.34,.06,.02,k.cloth);}
 else if(k.hat==='morion'){cap(1.6,.5,.26,.5,k.metal);body(0,1.55,0,.4,.05,.86,k.metal);body(0,1.78,0,.05,.18,.46,k.metal);}
 else if(k.hat==='hood'){body(0,1.46,-.05,.47,.5,.42,k.metal);body(0,1.74,-.1,.28,.14,.28,k.metal);}
 else if(k.hat==='rag'){body(0,1.58,0,.42,.13,.42,k.metal);}
 else{cap(1.59,.51,.27,.51,k.metal);body(0,1.75,0,.1,.2,.46,color);}
}
function shield(k,x,y,z,a,c,sn,body,color){
 if(k.shield==='none')return;
 if(k.shield==='round'||k.shield==='small'){const r=k.shield==='round'?.78:.52,i=-.3,j=.38;put(helms,x+i*c+j*sn,y+1.02,z-i*sn+j*c,r,.09,r,k.face,pi/2,a);put(helms,x+i*c+(j+.06)*sn,y+1.02,z-i*sn+(j+.06)*c,r*.34,.08,r*.34,color,pi/2,a);}
 else if(k.shield==='kite'){body(-.29,1.12,.36,.58,.56,.1,color);body(-.29,.72,.36,.36,.34,.1,color);body(-.29,1.04,.42,.09,.74,.03,k.cloth);body(-.29,1.16,.42,.42,.09,.03,k.cloth);}
 else if(k.shield==='tower'){body(-.3,.84,.38,.68,1.26,.13,k.face);body(-.3,.9,.45,.34,.34,.03,color);}
 else{body(-.29,1,.36,.54,.6,.11,k.face||color);body(-.29,1,.43,.54,.1,.03,gold);}
}
function arms(w,body,hit){
 const y=1.34-hit*.24,z=.39+hit*.37,r=.38+hit*1.43;
 if(w==='spear'){body(.48,1.3-hit*.2,.3+hit*.6,.065,2.3,.065,0x7a5433,.22+hit*1.25);body(.48,1.3-hit*.2+1.16*Math.cos(.22+hit*1.25),.3+hit*.6+1.16*Math.sin(.22+hit*1.25),.11,.32,.05,0xd6dde2,.22+hit*1.25);}
 else if(w==='axe'){body(.48,y,z,.07,1.2,.07,0x6a4526,r);body(.48,y+.5*Math.cos(r),z+.5*Math.sin(r)+.12,.06,.34,.36,0xbfc7c9,r);}
 else if(w==='hammer'){body(.5,y,z,.08,1.25,.08,0x4a3626,r);body(.5,y+.58*Math.cos(r),z+.58*Math.sin(r),.26,.24,.46,0x55555e,r);}
 else if(w==='curved'){body(.48,y-.1,z,.07,.7,.1,0xd8dfe4,r);body(.48,y+.42*Math.cos(r+.35),z+.42*Math.sin(r+.35)+.04,.06,.46,.12,0xd8dfe4,r+.5);}
 else body(.48,y,z,.077,1.24,.087,0xc3d3da,r);
}
// models: the crowned lands wear kettle hats, the wild ones horns
// blue is always you, red is always the other side, whoever attacks
const red=team=>+(Number(team||0)!==Number(!!defending));
const HORNS={vellmark:1,emberfell:1,bandit:1},SIDE=[[38,98,196],[196,52,38]],LAIN=[[70,98,150],[150,74,62]];
const modelOf=(u,type)=>(type===2?'knight':u.bow?'archer':'guard')+(HORNS[(campaign?.looks||[])[u.team]]||!campaign&&u.team?'_red':'_blue');
function soldiers(s){
 if(crowd){const film=!!cine?.phase;crowd.plain=lite||film;const C=camera.position,lod=u=>{const e=lite?999:Math.hypot(C.x-u.x,C.y-u.y,C.z-u.z);return e>62?'_far':e>28?'':'_hi';},big=film?1.12:T.MathUtils.clamp(dist/50,1,2);crowd.size.value=.74*big;
  for(const u of s.units){if(u.gone)continue;   // he left the field
   const a=u.angle,x=u.x,z=u.z,type=Siege.kind(u.squad),pose=Skills?.on(s,u.squad),flew=u.thrown?s.time-u.thrown.at:9,arc=flew<.55?Math.sin(flew/.55*pi)*u.thrown.power*.95:0,y=u.y+(u.stage==='wall'?.08:0)+arc,id=modelOf(u,type)+(film?Math.hypot(x-cine.x,z-cine.z)<12?'_hi':'_far':lod(u));
   if(u.hp<=0){if(s.time-u.fell<40)crowd.add(id,x,y,z,a+u.id%7*.2,u.id,2,0,LAIN[red(u.team)]);continue;}
   if(film&&(Math.hypot(x-cine.x,z-cine.z)<8||Math.hypot(x-camera.position.x,z-camera.position.z)<6))continue;
   if(u.stun>s.time&&type!==2){crowd.add(id,x,y,z,a,u.id,2,0,SIDE[red(u.team)]);continue;}
   crowd.add(id,x,y,z,a,u.id*1.7,u.moving?1:0,u.swing>0||pose==='swing'?1:0,SIDE[red(u.team)],(type===2?.85:.5)*big);
   const c=Math.cos(a),sn=Math.sin(a),k=dressOf(u.team);
   if(pose==='brace'||pose==='charge')put(men,x+.42*c+1.1*sn,y+1.15*big,z-.42*sn+1.1*c,.1,2.7*big,.1,0xc99a5a,1.42,a);
   if(pose==='wall')put(men,x+.62*big*sn,y+.95*big,z+.62*big*c,.95*big,1.2*big,.15,red(u.team)?0xc43426:0x2662c4,-.12,a);
   if(chosen(u.squad))put(focus,x,y+.065,z,1.25*big,1.25*big,1,0xffdf73,-pi/2);
  }
 }else for(const u of s.units){if(u.gone)continue;
  const a=u.angle,c=Math.cos(a),sn=Math.sin(a),x=u.x,z=u.z;
  const color=red(u.team)?0xc72d20:0x135dc9,k=dressOf(u.team),flew=u.thrown?s.time-u.thrown.at:9,arc=flew<.55?Math.sin(flew/.55*pi)*u.thrown.power*.95:0;
  let y=u.y+(u.stage==='wall'?.08:0)+arc;
  if(u.hp<=0){
   if(s.time-u.fell<70)put(men,x,y+.11,z,.59,.26,1.42,arc?color:red(u.team)?0x8c3227:0x2c4f8a,arc?flew*7:0,a);
   continue;
  }
  if(cine?.phase&&(Math.hypot(x-cine.x,z-cine.z)<6.5||Math.hypot(x-camera.position.x,z-camera.position.z)<4.5))continue;      // nobody stands between you and the duel
  const type=Siege.kind(u.squad),pose=Skills?.on(s,u.squad);
  if(u.stun>s.time&&type!==2){put(men,x,y+.34,z,.62,.42,1.36,color,.18,a);put(men,x-sn*.8,y+.36,z-c*.8,.4,.36,.36,0xb27a51,0,a);continue;}      // knocked down, he gets up again
  if(type===2){
   const limb=Math.sin(u.walk)*.44;
   put(men,x,y+.93,z,.76,.78,1.72,k.horse,0,a);
   put(men,x+sn*.85,y+1.48,z+c*.85,.52,1,.66,k.horse,.31,a);
   put(men,x+sn*1.15,y+1.78,z+c*1.15,.46,.46,.95,0x55321f,0,a);
   for(const i of [-1,1])for(const j of [-1,1])
    put(men,x+i*.26*c+j*.61*sn,y+.4,z-i*.26*sn+j*.61*c,.19,.87,.2,0x382317,i*j*limb,a);
   put(men,x,y+1.21,z,.97,.35,1.1,k.cloth,0,a);if(k.hat==='helm')put(men,x,y+.86,z,.9,.62,1.3,color,0,a);y+=.78;
  }
  if(type===1&&k.arms!=='axe')put(men,x+.48*c+.56*sn,y+1.8,z-.48*sn+.56*c,.6,.52,.19,0xbfc7c9,.36,a);
  if(pose==='wall'&&!u.moving)y-=.1;
  if(cine?.phase?Math.hypot(x-cine.x,z-cine.z)>12||lite:dist>closeAt){
   put(men,x,y+.84,z,.74*k.broad,1.36,.55,color,0,a);if(k.robe)put(men,x,y+.36,z,.78,.62,.6,k.robe,0,a);
   farDress(u,k,x,y,z,a,c,sn,color);
   if(pose==='brace'||pose==='charge')put(men,x+.42*c+1.1*sn,y+1.15,z-.42*sn+1.1*c,.1,2.7,.1,0xf0e6c8,1.42,a);
   else put(men,x+.42*c,y+1.34,z-.42*sn,.085*(pose==='swing'?2:1),1.68,.085*(pose==='swing'?3:1),u.bow?oak:0xe3d7b9,.32+u.swing*(pose==='swing'?4:2),a+(pose==='swing'?Math.sin(s.time*9+u.id)*.9:0));
   if(pose==='wall')put(men,x+.55*sn,y+.98,z+.55*c,.98,1.25,.15,k.face||color,-.12,a);
   if(chosen(u.squad))put(focus,x,y+.065,z,1.18,1.18,1,0xffdf73,-pi/2);
   continue;
  }
  const climb=u.stage==='climb',step=u.moving?Math.sin(u.walk)*.37:0;
  const hit=Math.sin(Math.max(0,u.swing)*7);
  const body=(i,j,k,w,h,l,col,r=0)=>put(men,x+i*c+k*sn,y+j,z-i*sn+k*c,w,h,l,col,r,a);
  put(spots,x,y+.045,z,1.34,.93,1,0xffffff,-pi/2);
  if(chosen(u.squad))put(focus,x,y+.06,z,1,1,1,0xffdf73,-pi/2);
  for(const v of [-1,1]){
   body(v*.145,.36+(climb?.35:0),v*step*.38,.235,.7,.25,0x322824,v*step);
   body(v*.34*k.broad,climb?1.42+v*step:1.06,v*.05,.19,.51,.3,k.sleeve,climb?.3:-.3);
  }
  body(0,.91,0,.62*k.broad,.72,.45,color);
  body(0,.78,0,.64*k.broad,.095,.47,k.cloth);
  if(k.robe)body(0,.42,0,.66,.62,.5,k.robe);
  if(k.cape){body(0,.92,-.29,.62*k.broad,1.06,.09,k.cape,.1);if(k.fur)body(0,1.24,-.05,.86,.24,.58,k.fur);}
  if(k.hat==='great')body(0,1.2,0,.86,.17,.5,k.metal);
  body(0,1.38,0,.375,.37,.36,0xb27a51);
  hat(k,x,y,z,a,body,color);
  if(!climb){
   if(!u.bow){
    if(pose==='wall'){body(0,1.02,.52,.98,1.3,.12,k.face||color,-.1);body(0,1.04,.6,.4,.4,.05,k.face?color:gold,-.1);}else shield(k,x,y,z,a,c,sn,body,color);
    if(pose==='brace'||pose==='charge'){const down=pose==='brace'?1.36:1.5;body(.42,1.12,1.15,.07,2.7,.07,0x7a5433,down);body(.42,1.12+1.4*Math.cos(down),1.15+1.4*Math.sin(down),.13,.4,.06,0xe4ebf0,down);}
    else arms(type===1?'axe':type===2&&k.arms!=='curved'?'spear':k.arms,body,pose==='swing'?Math.sin(s.time*10+u.id*.7):hit);
   }else{
    body(-.4,1.17,.44,.075,1.33,.08,oak,.12);
    body(.22,1.1,-.32,.23,1,.21,0x56351a,-.33);
   }
  }
 }
 show(s);
 const night=dark();if(!cine?.phase)for(const v of s.arrows){
  const a=v.life/v.total,b=v.b,dx=b.x-v.x,dz=b.z-v.z;
  // Three tapered segments trace the projectile arc at tactical zoom.
  const scale=T.MathUtils.clamp(dist/80,.7,2.6),enemy=!!red(v.team);
  const lift=Math.min(38,Math.hypot(dx,dz)*1.28);
  if(night){const X=v.x,Y=v.y,Z=v.z;fireArrow(t=>[X+t*dx,Y+(b.y+1-Y)*t+lift*t*(1-t),Z+t*dz],a,!enemy,Math.min(1.7,.75*scale),lite?1:scale>1.6?2:4);if(a>.9&&!landed.has(v)){landed.add(v);burn(b.x+Math.sin(v.x*9)*.8,H(b.x,b.z)+(b.high?b.y:0),b.z+Math.cos(v.z*9)*.8,!enemy);}}
  for(let k=0;k<3;k++){
   const t=Math.max(0,a-k*.043),width=(.22-k*.047)*scale;
   const y=v.y+(b.y+1-v.y)*t+lift*t*(1-t);
   const color=night?(k?0x2a1a10:0xffe2a0):k===0?0xfff3c5:enemy?(k===1?0xff9a4d:0xd64b24):(k===1?0xa4edff:0x499fe2);
   if(night&&!k)continue;put(glints,v.x+t*dx,y,v.z+t*dz,width,width,1.55*scale,color,
    Math.atan2(lift*(2*t-1)+v.y-b.y-1,Math.hypot(dx,dz)),Math.atan2(dx,dz));
  }
 }
 for(const v of s.flashes)for(let j=0;j<3;j++)
  put(glints,v.x+Math.cos(j*2)*v.t*3,v.y+(.14-v.t)*3,v.z+Math.sin(j)*v.t*3,.08,.38,.08,0xffcf51,0,0,j);
}
// ---- what makes a fight worth looking at: dust, men in the air, arrows that darken the sky, standards, and the enemy's plans drawn on the ground
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let lite=(()=>{try{return localStorage.getItem('ascension-effects')==='light'||!!(window.Ease&&Ease.light);}catch{return false;}})(),closeAt=lite?0:83;
const puffs=batch(new T.CircleGeometry(.5,9),320,new T.MeshBasicMaterial({transparent:true,opacity:.5,depthWrite:false})),veil=batch(new T.CircleGeometry(1,28),12,new T.MeshBasicMaterial({transparent:true,opacity:.24,depthWrite:false}));
const flames=batch(new T.ConeGeometry(.5,1,5),460,lit);flames.castShadow=flames.receiveShadow=false;troops.push(flames,rubble);
// light in the dark: soft round glows that add up. Burning arrows, embers and the fires on towers use them (only at night)
const glowMap=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.22,'rgba(255,255,255,.62)');g.addColorStop(.55,'rgba(255,255,255,.17)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
const glow=batch(new T.PlaneGeometry(1,1),900,new T.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}));glow.castShadow=glow.receiveShadow=false;troops.push(glow);
const dark=()=>state.sky==='night'&&!planning,burns=[],landed=new WeakSet();
function shine(x,y,z,size,color,flat){if(glow.count<900)put(glow,x,y,z,size,size,1,color,flat?-pi/2:eye?eye.p:-pitch,flat?0:eye?eye.y:yaw);}
// one burning arrow: a white-hot head, a flame round it and embers that fall behind. at(t) gives its place in the sky
function fireArrow(at,a,own,size,embers){const [x,y,z]=at(a),f=1+Math.sin(elapsed*31+x*3)*.18;shine(x,y,z,4.2*size*f,own?0xd06a0e:0xc8300a);shine(x,y,z,1.5*size,own?0xffdf96:0xffc09a);if(!lite)shine(x,H(x,z)+.1,z,6*size,own?0x2c1405:0x2a0a03,true);
 for(let k=1;k<=embers;k++){const t=a-k*.03;if(t<=0)break;const p=at(t);shine(p[0]+Math.sin(k*5+x)*.12*k,p[1]-.07*k*k,p[2],(2.7-k*.36)*size,own?[0xb85a0c,0x8a3a08,0x5a2206,0x301203][k-1]:[0xa82a08,0x7c1a06,0x4e0e03,0x2a0701][k-1]);}}
// where it lands it burns on for a moment
function burn(x,y,z,own,span=2.4){if(burns.length>=(lite?16:70))burns.shift();burns.push({x,y,z,own,born:elapsed,span});}
function fires(s){for(let i=burns.length-1;i>=0;i--){const b=burns[i],a=(elapsed-b.born)/b.span;if(a>=1||a<0||!dark()){burns.splice(i,1);continue;}const k=Math.min(1,(1-a)*2),w=1+Math.sin(elapsed*13+b.x*7)*.22;put(flames,b.x,b.y+.45*k*w,b.z,.34,.95*k*w,.34,0xffb13d);shine(b.x,b.y+.5,b.z,2.1*k*w,0xff7a1c);shine(b.x,b.y+.08,b.z,4.6*k,0x7a2f08,true);}
 if(!dark()||s.field)return;const step=lite?16:7;for(let i=0,k=0;i<s.units.length;i++){const u=s.units[i];if(!u.high||k++%step)continue;const w=1+Math.sin(elapsed*10+i)*.2;put(men,u.x,u.y+1.3,u.z-.5,.09,2.6,.09,0x4d3520);put(flames,u.x,u.y+2.9,u.z-.5,.42,.95*w,.42,0xffb13d);shine(u.x,u.y+2.9,u.z-.5,5*w,0xb85210);shine(u.x,u.y+.1,u.z,7,0x4a1d06,true);}const n=lite?10:28,near=beacons.length>n?[...beacons].sort((a,b)=>Math.hypot(a[0]-tx,a[2]-tz)-Math.hypot(b[0]-tx,b[2]-tz)).slice(0,n):beacons;
 for(const [x,h,z] of near){const w=1+Math.sin(elapsed*8+x+z)*.14;put(flames,x,h+1.5*w,z,1.15,2.3*w,1.15,0xffa52e);put(flames,x,h+1.2,z,.6,1.5*w,.6,0xffe9a0);shine(x,h+1.6,z,9*w,0xc85a14);shine(x,h+.7,z,15,0x4a1d06,true);}}
puffs.castShadow=puffs.receiveShadow=veil.castShadow=veil.receiveShadow=false;troops.push(puffs,veil);
const DUST={desert:0xe0c48a,snow:0xf2f6fa,tundra:0xd9dde0,swamp:0x7c7458,forest:0x9a8a62,volcanic:0x6a5a52},parts=[],stuck=[];
// a word on the field, where it happens
let popped=0;function pop(t,x,z,cls){const now=performance.now();if(now-popped<1500||cine)return;popped=now;const [a,b]=toScreen(x,z);if(a<-20||b<60||a>innerWidth+20||b>innerHeight)return;const d=document.createElement('div');d.className='fieldpop '+(cls||'');d.textContent=t;d.style.left=Math.max(90,Math.min(innerWidth-90,a))+'px';d.style.top=Math.max(130,b-46)+'px';document.body.append(d);setTimeout(()=>d.remove(),1500);}
// the move that decides most battles is shown until you have done it once: where the back of a squad is, in gold
const backDone=()=>{try{localStorage.setItem('ascension-behind','1');}catch{}},backKnown=()=>{try{return !!localStorage.getItem('ascension-behind');}catch{return true;}};
let coachAt=0;
function backs(s,t){if(!s.field||s.winner||cine)return;const side=Number(defending),now=performance.now(),q=path?path.q:null,k=q!=null&&q!=='lord'&&q<20?Siege.kind(q):null,show=path?k!=null&&k!==3:now<thinking&&!rider&&selected<20&&category(selected)!==3||now<coachAt;if(!show)return;
 for(const id in s.lines||{}){const l=s.lines[id];if(l.team===side||s.rout[id]||now<coachAt&&!path&&now>=thinking&&Siege.kind(+id)!==3)continue;const f=Siege.faces(s,+id);if(!f)continue;const dx=-Math.sin(f.angle),dz=-Math.cos(f.angle),a=Math.atan2(-dx,-dz);
  const w=T.MathUtils.clamp(dist/62,.8,1.7);for(let i=0;i<2;i++){const p=5+4.6*w*(((1-i+2-(t*1.5)%2)%2)+.4),x=f.x+dx*p,z=f.z+dz*p;for(const[y,k,c]of[[.13,1.75,0x4a2a0c],[.2,1,0xffc83a]])for(const v of [-1,1])put(glints,x+Math.cos(a)*v*1.9*w,H(x,z)+y,z-Math.sin(a)*v*1.9*w,.95*w*k,.05,4.6*w+(k>1?.8*w:0),c,0,a-v*.82);}}}
function coach(s){const n=lesson();if(!campaign||!s.field||!started||s.winner||cine||coachAt||n<2||n>8||s.time<11||s.time>40||backKnown())return;const side=Number(defending),L=Object.keys(s.lines||{}).map(Number),horse=L.find(q=>s.lines[q].team===side&&Siege.kind(q)===2&&!s.rout[q]),bows=L.some(q=>s.lines[q].team!==side&&Siege.kind(q)===3&&!s.rout[q]);if(horse==null||!bows)return;coachAt=performance.now()+9000;notice='Draw a line from your horses, round behind their archers';until=coachAt;}
const rings=[];let seenFx=-1,shake=0,punch=null,frozen=0,lastPunch=-9e9,puffAt=0;
const dustColor=()=>DUST[state.field?.biome]||0xc2ab7a;
function puff(x,z,n,size,speed,color){if(dark())color=new T.Color(color).multiply(new T.Color(.26,.3,.46)).getHex();if(lite)n=Math.ceil(n/3);for(let i=0;i<n&&parts.length<(lite?90:300);i++){const a=i*2.399+x,v=speed*(.45+.55*((i*37)%10)/10);parts.push({x:x+Math.cos(a)*size*.4,y:.5+H(x,z),z:z+Math.sin(a)*size*.4,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:1.1+(i%3)*.7,born:elapsed,span:.8+(i%5)*.22,size:size*(.6+(i%4)*.2),color});}}
// a moment to feel: the picture holds its breath, then the camera leans in
function moment(x,z,big){
 if(calm)return;shake=Math.max(shake,big?1:.45);const now=performance.now();if(!big||now-lastPunch<6500||!running)return;
 lastPunch=now;frozen=now+90;slow=Math.max(slow,now+620);if(auto)punch={x,z,until:now+1300};
}
function events(s){
 for(const f of s.fx||[]){
  if(f.n<=seenFx)continue;seenFx=f.n;const mine=f.team===Number(defending);
  if(f.kind==='behind'){const who=name(Siege.kind(f.on),1-f.team).toLowerCase();pop(mine?'From behind!':'Behind you!',f.x,f.z,mine?'':'bad');puff(f.x,f.z,14,2.4,5,dustColor());moment(f.x,f.z,false);noise(mine?'flank':'crash',mine?1:.7);if(mine){backDone();tell('Your '+name(Siege.kind(f.q),f.team).toLowerCase()+' hit the '+who+' from behind!');}else tell('They hit your '+who+' from behind!');}
  else if(f.kind==='crash'){puff(f.x,f.z,f.big?20:7,f.big?3.4:2,f.big?7:3.5,dustColor());moment(f.x,f.z,f.big);noise(f.big?'crash':'thud',f.big?1:.45);}
  else if(f.kind==='spikes'){puff(f.x,f.z,9,1.9,4,dustColor());moment(f.x,f.z,true);noise('crash',.8);if(mine)tell('Their horses run onto your spears!');}
  else if(f.kind==='shatter'){puff(f.x,f.z,6,1.2,5,0xd9b98a);noise('thud',.8);tell(mine?'Axes break your shield wall!':'You broke their shield wall!');}
  else if(f.kind==='rain'){shake=Math.max(shake,.35);puff(f.x,f.z,10,1.5,3,dustColor());noise('patter',.9);for(let i=0;i<(lite?8:22);i++){const a=i*2.4,r=Math.sqrt((i+.5)/22)*Skills.RAIN_R;stuck.push({x:f.x+Math.cos(a)*r,z:f.z+Math.sin(a)*r,r:i*.4,until:s.time+9});if(dark()&&i%2===0)burn(f.x+Math.cos(a)*r,H(f.x+Math.cos(a)*r,f.z+Math.sin(a)*r),f.z+Math.sin(a)*r,mine,3+i%5*.5);}}
  else if(f.kind==='volley'||f.kind==='pierce')noise('loose',1);
  else if(f.kind==='charge')noise('charge',1);
  else if(f.kind==='wall'||f.kind==='brace')noise('shields',.8);
  else if(f.kind==='swing')noise('shout',.8);
  else if(f.kind==='push'||f.kind==='thrust'){puff(f.x,f.z,14,3,6,dustColor());moment(f.x,f.z,true);noise('shields',1);noise('crash',.8);}
  else if(f.kind==='roar'){shake=Math.max(shake,.8);rings.push({x:f.x,z:f.z,t:s.time,own:mine});noise('shout',1);noise('horn',.6);}
  else if(f.kind==='fire'){noise('loose',1);noise('charge',.5);moment(f.x,f.z,true);puff(f.x,f.z,12,2.4,3,0x4a3a30);}
  else if(f.kind==='pin'){noise('loose',1);puff(f.x,f.z,6,1.5,3,dustColor());}
  else if(f.kind==='hunt'){noise('hooves',1);noise('shout',.8);}
  else if(f.kind==='sally'){horn();moment(0,4,true);noise('hooves',1);tell(red(1)?'The gate opens! They ride out at you':'Your gate opens and your men ride out');}
  else if(f.kind==='back'){horn();tell('They give up the first wall and fall back behind the second');}
  else if(f.kind==='trap'){noise('shout',1);moment(0,-12,true);tell('The yard was a trap! They fall on you from both sides');}
  else if(f.kind==='gun'){moment(f.x,f.z,mine);noise('crash',1);puff(f.x,f.z,9,2.6,2.6,0x5a4a3a);shatter(f.x,3,f.z,16,0x7d4826,3,4);tell((mine?'Your ':'Their ')+(f.type==='bolt'?'ballista':'catapult')+' is broken');}
  else if(f.kind==='lord'&&!cine){moment(f.x,f.z,true);noise('crash',1);horn();const h=s.heroes[f.team];tell((mine?'Your lord ':'')+h.name+' is '+f.how+(mine?'! Your men waver':'! Their army shakes'));}
 }
}
function show(s){
 backs(s,elapsed);const t=s.time,side=Number(defending),g=s.land,night=dark();fires(s);
 if(g?.river)for(let i=0;i<16;i++){const x=((i*17+elapsed*4.5)%132)-66,z=Land.bed(g,x)+Math.sin(i*2.3)*2.6;put(glints,x,.09,z,1.7,.02,.09,g.sky==='night'?0x5d86b5:0xbfe3f0);}
 if(cine?.phase)chiefOff();for(const h of s.heroes||[])if(h&&!(cine&&cine.phase))lordOnField(h,t);
 for(let i=parts.length-1;i>=0;i--){const p=parts[i],a=(elapsed-p.born)/p.span;if(a>=1||a<0){parts.splice(i,1);continue;}const e=1-(1-a)*(1-a),w=p.size*(.55+e*1.5)*(a>.6?(1-a)/.4:1);put(puffs,p.x+p.vx*e*.5,p.y+p.vy*e,p.z+p.vz*e*.5,w*(eye?.55:1),w*(eye?.55:1),1,p.color,eye?eye.p:-pitch,eye?eye.y:yaw);}
 for(let i=stuck.length-1;i>=0;i--){const v=stuck[i];if(t>v.until){stuck.splice(i,1);continue;}const vy=H(v.x,v.z);put(men,v.x,vy+.5,v.z,.07,1.2,.07,0xe8dcc0,.35,v.r);put(men,v.x,vy+1.05,v.z,.2,.26,.05,v.r%1>.5?0xd9d2c4:0xb9b2a4,.35,v.r);}
 // arrows of a volley, all the way through the sky
 for(const r of s.rain||[]){const a=Math.min(1,(t-r.born)/(r.at-r.born)),n=lite?14:42,own=r.team===side;
  for(let i=0;i<n;i++){const g=i*2.4,q=Math.sqrt((i+.5)/n)*Skills.RAIN_R*.95,b=Math.max(0,Math.min(1,a*1.12-(i%6)*.02)),x0=r.from.x+Math.cos(g)*4,z0=r.from.z+Math.sin(g)*3,x1=r.x+Math.cos(g)*q,z1=r.z+Math.sin(g)*q,L=Math.hypot(x1-x0,z1-z0),up=11+L*.28;if(night&&b>0&&b<1)fireArrow(e=>[x0+(x1-x0)*e,1.4+(r.y||0)*(1-e)+up*4*e*(1-e),z0+(z1-z0)*e],b,own,T.MathUtils.clamp(dist/80,.8,1.5),lite?1:3);put(glints,x0+(x1-x0)*b,1.4+(r.y||0)*(1-b)+up*4*b*(1-b),z0+(z1-z0)*b,.13,.13,1.9,night?0x3a2212:own?0xd8f1ff:0xffc08a,Math.atan2(up*4*(2*b-1),L),Math.atan2(x1-x0,z1-z0));}
  danger(r.x,r.z,Skills.RAIN_R,own,t,(r.at-t)/(r.at-r.born));}
 for(let i=rings.length-1;i>=0;i--){const r=rings[i],a=(t-r.t)/1.1;if(a>=1||a<0){rings.splice(i,1);continue;}const q=2+a*13;for(const n of [0,.22])put(marker,r.x,H(r.x,r.z)+.14,r.z,q*(1-n),q*(1-n),1,r.own?0xffe07a:0xff5a3c,-pi/2);}
 for(const f of s.fires||[]){const n=lite?8:22,age=t-f.born,end=Math.min(1,(f.until-t)/1.5);put(veil,f.x,H(f.x,f.z)+.1,f.z,f.r,f.r,1,0xff6a1f,-pi/2);for(let i=0;i<n;i++){const a=i*2.4,r=Math.sqrt((i+.5)/n)*f.r,x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r,h=(1.5+Math.sin(elapsed*9+i*3)*.7)*end*Math.min(1,age*3);put(flames,x,H(x,z)+h*.5,z,.75,h*1.6,.75,i%3?0xff7a1c:0xffc04a);}if(running&&!lite&&Math.floor(t*4)!==Math.floor((t-.03)*4))puff(f.x,f.z,1,2.2,1,0x3c322c);}
 for(const q in s.pinned||{})if(s.pinned[q]>t&&s.lines?.[q]){const l=s.lines[q];put(marker,l.x,H(l.x,l.z)+.12,l.z,4,4,1,0x9fb4c8,-pi/2);}
 // what the enemy is about to do
 for(const q in s.elite||{}){const k=s.elite[q],c=k.cast,l=s.lines?.[q];if(!c||!l||k.team===side)continue;if(k.kind==='fire')danger(c.x,c.z,Vets.FIRE_R,false,t,1);else put(marker,l.x,H(l.x,l.z)+.13,l.z,k.kind==='roar'?15:6.5,k.kind==='roar'?15:6.5,1,0xff5a3c,-pi/2);}
 for(const q in s.skill||{}){const k=s.skill[q],c=k.cast;if(!c||k.team===side)continue;const l=s.lines?.[q];if(!l)continue;
  if(k.kind==='volley')danger(c.x,c.z,Skills.RAIN_R,false,t,1);
  else if(k.kind==='charge'){const f=s.lines?.[s.focus[q]];if(f)lane(l.x,l.z,f.x,f.z,t);}
  else put(marker,l.x,H(l.x,l.z)+.13,l.z,5+Math.sin(t*9)*.5,5+Math.sin(t*9)*.5,1,0xff5a3c,-pi/2);}
 // a standard over every squad
 for(const [q,l] of Object.entries(s.lines||{})){if(s.rout?.[q]||l.y>3)continue;const k=dressOf(l.team),col=red(l.team)?0xc72d20:0x135dc9,u=s.units.find(u=>u.squad===+q&&u.hp>0);if(!u||u.high)continue;const w=Math.sin(t*3.4+l.x)*.22,Y=H(l.x,l.z);if(poles3){poles3.add(l.x,Y,l.z,3.1*T.MathUtils.clamp(dist/70,1,1.5),SIDE[red(l.team)]);continue;}put(men,l.x,Y+2.6,l.z,.12,5.2,.12,0x4d3520);put(men,l.x+.95,Y+4.45,l.z,1.8,1.25,.09,col,0,w);put(men,l.x+.95,Y+4.45,l.z,1.82,.3,.12,k.cloth,0,w);put(men,l.x,Y+5.3,l.z,.26,.3,.26,gold);if(s.land?.sky==='night'){put(flames,l.x-.5,Y+3.4+Math.sin(t*9+l.x)*.12,l.z,.55,1,.55,0xffb13d);put(veil,l.x,Y+.09,l.z,5.5,5.5,1,0xff9a3c,-pi/2);}}
 // hooves throw up dust
 if(running&&t>puffAt){puffAt=t+(lite?.4:.16);for(const [q,l] of Object.entries(s.lines||{}))if(Siege.kind(+q)===2){const m=s.units.filter(u=>u.squad===+q&&u.hp>0&&u.moving);if(m.length){const fast=Skills?.on(s,+q)==='charge';for(let i=0;i<(fast?4:2);i++){const u=m[(i*7+Math.floor(t*6))%m.length];puff(u.x-Math.sin(u.angle),u.z-Math.cos(u.angle),fast?3:1,fast?2.7:1.7,1.2,dustColor());}}}}
}
function danger(x,z,r,own,t,left){const y=Math.max(H(x,z),H(x+r*.7,z),H(x-r*.7,z),H(x,z+r*.7),H(x,z-r*.7));put(veil,x,y+.1,z,r,r,1,own?0x59b7ff:0xff4b2e,-pi/2);put(marker,x,y+.12,z,r,r,1,own?0x9fdcff:0xff5a3c,-pi/2);const q=r*Math.max(.1,left);put(marker,x,y+.13,z,q,q,1,own?0xffffff:0xffd0b0,-pi/2);}
function lane(x,z,X,Z,t){const L=Math.hypot(X-x,Z-z),a=Math.atan2(X-x,Z-z),n=Math.floor(L/3.2);for(let i=0;i<n;i++){const p=((i+t*2.4%1)/n)*L,cx=x+Math.sin(a)*p,cz=z+Math.cos(a)*p;for(const v of [-1,1])put(glints,cx+Math.cos(a)*v*.95,H(cx,cz)+.14,cz-Math.sin(a)*v*.95,.5,.05,2.6,0xff4b2e,0,a-v*.75);}}
// sounds come from the game's own sound desk, so mute and volume are the same everywhere
const desk=()=>{try{return window.parent.SFX||null;}catch{return null;}};
const heard={};
function noise(name,gain){const now=performance.now();if(now-(heard[name]||0)<(name==='clash'?90:name==='hooves'?170:260))return;heard[name]=now;try{desk()?.play(name,Math.floor(now)%9973,gain);}catch{}}
let clashes=0;
function hum(s){
 if(!pace||!started)return;
 if(s.flashes.length&&(++clashes%3===0))noise('clash',Math.min(1,.35+s.flashes.length*.05));
 let ride=0;for(const u of s.units)if(u.hp>0&&u.moving&&Siege.kind(u.squad)===2&&!(u.id%4))ride++;
 if(ride)noise('hooves',Math.min(.8,.2+ride*.06));
}
// ---- a lord on horseback, close enough to know him. p: lean, arm (how high the blade), guard (shield up), rear (horse on its hind legs), side, fall
function lordRider(h,x,y,z,a,p={}){
 const k=dressOf(h.team),col=red(h.team)?0xb3261b:0x114fb4,c=Math.cos(a),sn=Math.sin(a),pitchUp=-(p.rear||0),S=p.size||1.18;
 const at=(i,j,q,w,hh,l,color,r=0,b=0)=>{let J=j-.8,Q=q+.7;const cr=Math.cos(pitchUp),sr=Math.sin(pitchUp),jj=J*cr-Q*sr+.8,qq=J*sr+Q*cr-.7;put(men,x+(i*c+qq*sn)*S,y+jj*S,z+(-i*sn+qq*c)*S,w*S,hh*S,l*S,color,r+pitchUp,a+b);};
 const step=Math.sin(h.walk||0)*(h.moving||p.run?.7:.05),st2=Math.cos(h.walk||0)*(h.moving||p.run?.7:.05),coat=k.horse;
 if(!p.noHorse){at(0,1.02,0,.72,.78,1.75,coat);at(0,1.12,0,.92,.66,1.5,col);at(0,.86,0,.95,.14,1.52,k.cloth);at(0,1.1,.78,.8,.7,.1,gold);
  at(0,1.62,.98,.4,.98,.5,coat,.5);at(0,2.05,1.36,.34,.4,.78,coat,.35);at(0,1.75,.82,.12,.8,.3,0x20140d,.5);at(0,2.1,1.36,.38,.14,.5,gold,.35);for(const v of[-1,1])at(v*.12,2.36,1.12,.09,.2,.08,coat);at(0,1.05,-1.02,.18,.8,.16,0x20140d,-.35);
  for(const [i,q,s]of[[-.24,.6,step],[.24,.6,-step],[-.24,-.62,-st2],[.24,-.62,st2]]){at(i,.42,q+s*.32,.2,.86,.22,coat,s);at(i,.06,q+s*.6,.23,.14,.27,0x17100b,s);}}
 if(p.empty)return;
 const L=p.lean||0,B=p.side||0,up=1.42;                                                    // the man
 const man=(i,j,q,w,hh,l,color,r=0,b=0)=>at(i+B*(j*.35),up+j,q+L*j*.5,w,hh,l,color,r+L*.4,b);
 for(const v of[-1,1])man(v*.42,-.12,.12,.24,.72,.3,0x4a3a2c,-.25);
 man(0,.42,0,.66,.86,.46,col);man(0,.5,.02,.68,.3,.48,k.metal);man(0,.08,0,.7,.13,.5,gold);for(const v of[-1,1])man(v*.42,.72,0,.3,.26,.42,k.metal);
 man(0,1.06,0,.34,.36,.34,0xb98259);man(0,1.24,-.01,.44,.26,.44,k.metal);man(0,1.36,0,.5,.1,.5,gold);for(const v of[-1,0,1])man(v*.18,1.47,.18-Math.abs(v)*.1,.09,.17,.08,gold);
 const fly=Math.sin((elapsed||0)*5+h.team)*.12;man(0,.42,-.34,.74,1.05,.08,k.cape||col,.35+fly+(p.run?.7:0));man(0,-.12,-.62-(p.run?.35:0),.82,.8,.07,k.cape||col,.6+fly+(p.run?.7:0));
 const G=p.guard||0;man(-.5+G*.28,.35+G*.32,.3+G*.32,.7,.92,.12,k.face||col,-.08);man(-.5+G*.28,.35+G*.32,.38+G*.32,.3,.3,.05,gold);
 const A=p.arm==null?.6:p.arm,ry=Math.cos(A),rq=Math.sin(A);man(.5,.62+ry*.22,rq*.22,.19,.52,.2,k.sleeve,A);man(.52,.62+ry*.62,rq*.62,.34,.09,.12,gold,A);man(.52,.62+ry*1.3,rq*1.3,.1,1.35,.17,0xe9f1f5,A);
}
function lordOnField(h,t){
 const own=h.team===Number(defending),y=H(h.x,h.z);
 if(h.hp<=0){chiefs[h.team]?.man?.hide();if(t-h.fell<80){const a=Math.min(1,(t-h.fell)/.7);put(men,h.x,y+.2,h.z,.7,.34,1.6,red(h.team)?0x8c2318:0x1c4384,0,h.angle);put(men,h.x+.9,y+.15,h.z,.12,.1,2.6,0x4d3520,0,.6);put(men,h.x+1.2,y+.14,h.z+.9,1.7,.06,1.1,red(h.team)?0xb3261b:0x114fb4,0,.6);}return;}
 put(marker,h.x,y+.1,h.z,2.2,2.2,1,own?0xffe07a:0xff7a55,-pi/2);
 if(riders){const q=T.MathUtils.clamp(dist/58,1,1.6);riders.size.value=1.02*q;if(!chiefOn(h,y,q,own))riders.add('knight_blue_hi',h.x,y,h.z,h.angle,0,h.moving?1:0,h.swing>0?1:0,red(h.team)?[214,58,40]:[44,112,220],.95*q);poles3.add(h.x-.8,y,h.z-.4,4.2*q,SIDE[red(h.team)]);if(own&&!lite){const f=t%2.4;put(focus,h.x,y+.08,h.z,8+f*7,8+f*7,1,0xffe07a,-pi/2);}return;}
 lordRider(h,h.x,y,h.z,h.angle,{arm:h.swing?.2+Math.sin(h.swing*7)*1.6:.5,run:h.moving,size:1.3});
 const w=Math.sin(t*3+h.team)*.2,col=red(h.team)?0xb3261b:0x114fb4;put(men,h.x-.8,y+4.1,h.z-.4,.13,7,.13,0x3b2715);put(men,h.x+.6,y+6.4,h.z-.4,2.7,1.9,.1,col,0,w);put(men,h.x+.6,y+6.4,h.z-.4,2.72,.22,.13,gold,0,w);put(men,h.x+.6,y+6.4,h.z-.4,.5,1.92,.13,gold,0,w);put(men,h.x-.8,y+7.7,h.z-.4,.35,.4,.35,gold);
 const f=t%2.4;if(own&&!lite)put(focus,h.x,y+.08,h.z,8+f*7,8+f*7,1,0xffe07a,-pi/2);
}
// ---- the duel, filmed: they ride up, get down and fight on foot. The battle nearly stands still; the picture runs on its own clock. Rules: fight and swipe in hero.js
const face=(h,size)=>{try{const P=window.parent.Portraits;return P?P.portraitSVG(P.known(h.id)?h.id:P.guest(h.id||h.name,h.name),size):'';}catch{return'';}};
const box2=$('duel'),part=n=>box2.querySelector('[data-p="'+n+'"]');
const WORD={left:'left',right:'right',high:'up',low:'down'},ARROW={left:'\u2190',right:'\u2192',high:'\u2191',low:'\u2193'};
let asking=false;
const taught=()=>{try{return localStorage.getItem('ascension-duel');}catch{return'1';}},learned=()=>{try{localStorage.setItem('ascension-duel','1');}catch{}};
const buzz=n=>{try{if(!calm)navigator.vibrate?.(n);}catch{}};
function stage(now,dt){
 const s=state;if(!s.heroes)return;
 if(s.dare&&!asking&&!cine){asking=true;const e=s.heroes[s.foe];cine={rate:.06};box2.className='ask';box2.hidden=false;part('hearts').innerHTML='';part('title').innerHTML='<span class="pic">'+face(e,92)+'</span><b>'+e.name+'</b><small>'+(state.field?'rides out and calls your name before both armies':defending?'rides to your gate and calls your name':'opens the gate a crack and calls your name')+'</small>';noise('horn',1);}
 if(s.duel&&!cine?.phase){strike();opening(now);}
 if(!cine?.phase)return;
 const c=cine;if(now<(c.stop||0))return;if(now>(c.slowTill||0))c.speed=c.phase==='end'&&c.t<1.1&&!calm?.42:1;
 c.t+=dt*c.speed;
 if(c.phase==='intro'&&c.t>4.4)enGarde(now);
 else if(c.phase==='fight'){
  if(now>(c.beat||0)){c.beat=now+(s.duel&&s.duel.state==='wind'?520:950);noise('thud',.35);}
  let k=dt*c.speed;const d=s.duel;
  // the first time he waits with his blade drawn back until you have found the move
  if(c.lesson&&d){if(c.lesson===1&&d.state==='wind'&&d.until-d.t<.3){k=0;teach('He strikes from the '+(d.dir==='high'?'top':d.dir==='low'?'bottom':d.dir)+'. Swipe '+WORD[d.dir]+' '+ARROW[d.dir]+' to turn his blade');}
   else if(c.lesson===2&&d.state==='open'){if(d.until-d.t<1.2)k=0;teach('He is open! Swipe three different ways');}else if(c.lesson===3&&d.state==='guard'){if(d.until-d.t<.6)k=0;teach('His shield is '+(d.dir==='high'?'up':d.dir==='low'?'down':'on the '+d.dir)+'. Swipe any other way to strike');}}
  if(!k&&d)d.me.busy=Math.min(d.me.busy,d.t);                                      // while the lesson waits your hand is free
  if(k)for(const e of Hero.fight(s,k))seen(e,now);if(!s.duel)ending(now);else gauge();
 }else if(c.phase==='end'&&c.t>4.4)endFilm();
}
function opening(now){const d=state.duel,me=state.heroes[1-state.foe],e=state.heroes[state.foe];cine={phase:'intro',t:0,speed:1,rate:.3,x:d.x,z:d.z,a:state.field?Math.atan2(e.x-me.x,e.z-me.z)||0:me.team?0:pi,side:1,me,e,full:d.full,lesson:taught()?0:1,pose:{me:rest(-1),e:rest(1)}};asking=false;aiming=null;path=null;document.body.classList.add('duel');box2.hidden=false;box2.className='film';part('hearts').innerHTML='';part('title').innerHTML='';noise('horn',1);noise('shout',1);camera.fov=camera.aspect<1?50:34;camera.updateProjectionMatrix();}
function enGarde(now){const c=cine;c.phase='fight';c.t=0;c.speed=1;c.rate=.03;box2.className='film turn';part('title').innerHTML='';part('hearts').innerHTML=['me','e'].map(k=>'<div class="'+(k==='e'?'foe':'')+'"><span>'+c[k].name+'</span><u><i></i></u></div>').join('');bars();noise('clash',1);noise('shout',.7);}
function bars(){const v=state.duel?state.duel.hp:state.duelEnd?.hp||[0,0],l=part('hearts').querySelectorAll('i');if(l.length<2)return;[cine.me,cine.e].forEach((h,i)=>{l[i].style.width=Math.max(0,v[h.team]/cine.full[h.team]*100)+'%';});}
function teach(t){if(cine.said===t)return;cine.said=t;part('title').innerHTML='<q>'+t+'</q>';}
function shout2(t,kind){const c=cine;if(c.lesson)return;part('title').innerHTML='<q class="'+(kind||'')+'">'+t+'</q>';clearTimeout(shout2.t);shout2.t=setTimeout(()=>{if(cine===c&&c.phase==='fight'&&!c.lesson)part('title').innerHTML='';},900);}
// what the rules say has happened, for eyes, ears and hands
function seen(e,now){const c=cine,k=e.kind;if(!c||!e)return;const hold=(ms,slowMs)=>{if(calm)return;c.stop=now+ms;if(slowMs){c.speed=.25;c.slowTill=now+ms+slowMs;}};
 if(k==='draw'||k==='feint'){c.e.anim=null;if(k==='feint'){noise('loose',.5);if(!c.lesson)shout2('He changes side!','lost');}else noise('charge',.18);}
 else if(k==='parry'){c.me.anim={kind:'turn',dir:e.dir,t:c.t};noise('clash',1);noise('shields',1);sparks('won',e.dir);flash('#fff3cf');shake=calm?0:1.3;hold(70,420);buzz(35);shout2('Perfect parry!','won');if(c.lesson===1)c.lesson=2;}
 else if(k==='guard'){c.me.anim={kind:'turn',dir:e.dir,t:c.t};noise('shields',.4);if(c.lesson===1&&state.duel){state.duel.me.guard=null;state.duel.me.busy=0;Object.assign(state.duel,{state:'open',since:state.duel.t,until:state.duel.t+1.9,combo:[]});seen({kind:'parry',dir:e.dir},now);}}
 else if(k==='wrong'){c.me.anim={kind:'turn',dir:e.dir,t:c.t};if(!c.lesson)shout2('Wrong side','lost');else state.duel.me.busy=0;}
 else if(k==='held'){c.e.anim={kind:'cut',dir:e.dir,t:c.t};noise('clash',1);sparks('even',e.dir);shake=calm?0:.8;buzz(20);shout2('Blocked','');}
 else if(k==='hurt'){c.e.anim={kind:'cut',dir:e.dir,t:c.t};c.me.hit=c.t;noise('crash',.9);noise('thud',1);sparks('lost',e.dir);flash('#8a0f08');shake=calm?0:2.2;hold(80,180);buzz(80);shout2('You are hit!','lost');}
 else if(k==='blocked'){c.me.anim={kind:'cut',dir:e.dir,t:c.t};noise('clash',1);sparks('even',e.dir);shake=calm?0:.6;shout2('He was guarding that side','lost');}
 else if(k==='hit'||k==='finisher'){c.me.anim={kind:'cut',dir:e.dir,t:c.t};c.e.hit=c.t;c.e.from=e.dir;noise(k==='hit'?'thud':'crash',1);noise('clash',.7);sparks('lost',e.dir);shake=calm?0:k==='hit'?1:2.4;hold(k==='hit'?45:110,k==='hit'?0:600);buzz(k==='hit'?15:60);if(k==='finisher'){flash('#fff3cf');shout2('Three in a row!','won');}else shout2('Hit!','won');
  if(c.lesson===2&&state.duel&&state.duel.state!=='open')c.lesson=3;else if(c.lesson===3){c.lesson=0;learned();part('title').innerHTML='<q class="won">Now it is a real fight</q>';shout2.t=setTimeout(()=>{if(cine===c)part('title').innerHTML='';},1500);}}
 if(c.lesson===2&&state.duel&&state.duel.state==='guard')c.lesson=3;bars();}
function stroke(dir){const c=cine;if(c?.phase!=='fight'||!state.duel)return;const e=Hero.swipe(state,dir);if(e)seen(e,performance.now());if(!state.duel)ending(performance.now());else gauge();}
// four marks round him: red is where the blow comes from, blue is his guard, gold is open. The closing ring is the moment to turn it
function gauge(){const d=state.duel,g=part('gauge'),c=cine;if(!d||!c.o){return;}const v=c.o.e;projected.set(v.x,H(v.x,v.z)+2.05,v.z).project(camera);const x=(projected.x+1)*innerWidth/2,y=(1-projected.y)*innerHeight/2;g.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
 const cls=d.state==='wind'?'wind':d.state==='guard'?'guard':'open';if(g.dataset.s!==cls+d.dir){g.dataset.s=cls+d.dir;g.className=cls;for(const m of g.querySelectorAll('[data-side]'))m.className=m.dataset.side===d.dir&&cls!=='open'?'on':'';}
 const left=Math.max(0,d.until-d.t),r=g.querySelector('u');if(d.state==='wind'){const q=1+left/Math.max(.4,d.span||1)*1.15;r.style.transform='scale('+q.toFixed(3)+')';r.style.opacity=1;r.classList.toggle('now',left<=Hero.PERFECT&&!d.feint);}else r.style.opacity=0;}
function ending(now){const c=cine,won=!!state.duelWon;bars();c.me.anim=c.e.anim=null;c.phase='end';c.t=0;c.speed=calm?1:.42;c.rate=.05;c.won=won;box2.className='film';clearTimeout(shout2.t);part('title').innerHTML='<b>'+(won?c.e.name:c.me.name)+' falls</b><small>'+(won?'Your men roar. Theirs look at the ground':'Your men have seen it. Hold them together!')+'</small>';noise('crash',1);flash(won?'#fff3cf':'#8a0f08');shake=calm?0:2;buzz(120);setTimeout(()=>{if(cine===c){noise('shout',1);noise('horn',.8);}},1500);}
function endFilm(){strike();aimY=state.field?0:1;cine=null;eye=null;box2.hidden=true;box2.className='';document.body.classList.remove('duel');resize();auto=true;dirty=true;refresh();}
function sparks(kind,dir){const c=cine,o=c.o;if(!o)return;const v=o.e,m=o.me,w=kind==='lost'&&c.me.hit===c.t?.25:.72,x=m.x+(v.x-m.x)*w,z=m.z+(v.z-m.z)*w,s=dir==='left'?-.55:dir==='right'?.55:0,h=dir==='high'?2.7:dir==='low'?1.2:2;c.burst=[];const n=lite?12:34;for(let i=0;i<n;i++){const a=i*2.399,q=2+(i*37%10)*.55;c.burst.push({a,v:q,u:1.5+(i*13%10)*.45,c:kind==='lost'?(i%3?0xc2281c:0xffd27a):i%3?0xffcf6a:0xffffff});}c.burstAt=c.t;c.burstOn=[x+o.R[0]*s,H(x,z)+h,z+o.R[1]*s];}
function flash(color){const f=part('flash');f.style.transition='none';f.style.background=color;f.style.opacity=calm?.12:.45;requestAnimationFrame(()=>{f.style.transition='opacity .4s';f.style.opacity=0;});}
// ---- a swordsman on foot. Points are [across (plus is his left), up, forward]
const sideOf=(who,dir)=>(dir==='left'?1:dir==='right'?-1:0)*(who==='me'?1:-1);
function rest(b){return{hand:[-.42,1.22,.5],tip:[-.3,2.25,.95],shield:[.46,1.2,.45],lean:.08,step:0,twist:0};}
function wish(who,h,t){const d=state.duel,p=rest();if(who==='me'){p.hand=[.1,1.12,.42];p.tip=[1.15,1.75,.35];p.shield=[.55,1.05,.3];}const an=h.anim,age=an?t-an.t:9;
 const cut=(dir,u)=>{const g=sideOf(who,dir);p.lean=.3;p.step=.45;if(dir==='high'){p.hand=[0,2.1-u*1.05,.1+u*.85];p.tip=[0,3.2-u*2.6,-.6+u*2.7];}else if(dir==='low'){p.hand=[-.1,.8+u*.5,.2+u*.8];p.tip=[-.15,.3+u*1.55,.6+u*1.5];}else{p.hand=[g*(.75-u*1.25),1.55-u*.3,.1+u*.8];p.tip=[g*(1.9-u*3.4),1.9-u*.8,.1+u*1.6];p.twist=-g*u*.4;}};
 if(an&&an.kind==='cut'&&age<.34){cut(an.dir,Math.min(1,age/.14));p.fast=true;return p;}
 if(an&&an.kind==='turn'&&age<.55||who==='me'&&d&&d.me.guard&&d.me.guardUntil>d.t&&d.state==='wind'){const dir=an&&age<.55?an.dir:d.me.guard,g=sideOf(who,dir);if(dir==='high'){p.hand=[-.55,2.05,.6];p.tip=[.85,2.2,.7];p.shield=[.4,1.7,.5];}else if(dir==='low'){p.hand=[-.45,1.05,.65];p.tip=[.7,.55,.95];p.shield=[.35,.75,.55];}else{p.hand=[g*.55,1.35,.75];p.tip=[g*.95,2.35,.9];p.twist=g*.25;}p.fast=true;return p;}
 if(who==='e'&&d){const g=sideOf('e',d.dir);
  if(d.state==='wind'){const u=Math.min(1,(d.t-d.since)/Math.max(.3,(d.span||1)*.55));p.lean=-.12-.1*u;if(d.dir==='high'){p.hand=[-.1,1.95+.2*u,.05];p.tip=[-.05,3.15,-.5-.4*u];}else if(d.dir==='low'){p.hand=[-.35,.95,.45];p.tip=[-.5,-.05+.1*u,1.05];p.lean=.2;}else{p.hand=[g*.8,1.55,.1];p.tip=[g*2.05,1.95+.15*u,-.1];p.twist=g*.45*u;}p.shield=[.5,1,.1];}
  else if(d.state==='guard'){p.shield=d.dir==='high'?[.05,2,.6]:d.dir==='low'?[.05,.66,.62]:[g*.6,1.35,.58];if(g<0)p.hand=[-.3,1.1,.35];}
  else if(d.state==='open'||d.state==='late'){p.hand=[-.95,1.05,-.05];p.tip=[-1.75,.55,-.5];p.shield=[.95,.95,-.05];p.lean=d.state==='open'?-.34:-.1;p.step=-.35;}}
 return p;}
const mixPose=(a,b,k)=>{const v=(p,q)=>p.map((n,i)=>n+(q[i]-n)*k);return{hand:v(a.hand,b.hand),tip:v(a.tip,b.tip),shield:v(a.shield,b.shield),lean:a.lean+(b.lean-a.lean)*k,step:a.step+(b.step-a.step)*k,twist:a.twist+(b.twist-a.twist)*k};};
// where the two stand at this moment of the film
function pose2(){
 const c=cine,ux=Math.sin(c.a),uz=Math.cos(c.a),px=uz,pz=-ux,t=c.t;let far=1.62,off=0;
 if(c.phase==='intro')far=(t>3?5.2-Math.min(1,(t-3)/1.2)*1.9:5.2)+Math.max(0,3-t),off=.95;
 const P={arm:.55,guard:0,lean:0},Q={arm:.55,guard:0,lean:0};if(c.phase==='intro'&&t>2.9){const r=Math.sin(Math.min(1,(t-2.9)/1.2)*pi)*.6;P.rear=Q.rear=r;P.arm=Q.arm=-.1;}
 return{ux,uz,px,pz,R:[-uz,ux],me:{x:c.x-ux*far+px*off,z:c.z-uz*far+pz*off,a:c.a,p:P},e:{x:c.x+ux*far-px*off,z:c.z+uz*far-pz*off,a:c.a+pi,p:Q}};
}
let lastDraw=0;
// how a lord looks, from his portrait: you as you made yourself, a champion as on his page
function lookOfLord(h,own){const P=window.parent.Portraits,id=P.known(h.id)?h.id:P.guest(h.id||h.name,h.name),head=LordHeads[P.pic(id)],look=own&&h.id===window.parent.slice?.K?.playerLordId&&MyLord.load()||Folk.look(P.pic(id),head,P.clan(id),h.name);return{id,head,look:{...look,face:look.face==='joyful'||look.face==='friendly'?'proud':look.face}};}
// the two lords stand on the field themselves, sword, bow or hammer in hand. A rider with a banner keeps their place until they are built, and on slow phones
const chiefs=[null,null],chiefOff=()=>{for(const c of chiefs)c?.man?.hide();};function chiefOn(h,y,q,own){let chief=chiefs[h.team];if(!chief){chief=chiefs[h.team]={};const M=window.LordMaker;if(M&&!lite)try{M.make(scene,{world:true,look:lookOfLord(h,own).look}).then(l=>{l.hide();l.ground=(x,z)=>H(x,z);chief.man=l;},e=>console.warn(e));}catch(e){console.warn(e);}}
 const m=chief.man;if(!m)return false;if(lite){m.hide();return false;}const dt=Math.min(.05,Math.max(0,elapsed-(chief.t||0)));chief.t=elapsed;m.place(h.x,y,h.z,3.9*q,h.angle,elapsed,dt,!!h.moving,h.swing>0?Math.min(1,Math.max(.01,1-h.swing/.45)):0);return true;}
// the two of them, built when the challenge is called (duelist.js): each with the face and the arms he has in the game
function cast(){const c=cine;if(!c||c.figs)return;c.figs={};for(const [k,h] of [['me',state.heroes[1-state.foe]],['e',state.heroes[state.foe]]]){let head=null,crest='',look=null;try{const P=window.parent.Portraits,w=lookOfLord(h,k==='me'),id=w.id;head=w.head;look=w.look;crest=window.parent.Banners?.bannerSVG(P.clan(id),200)||'';}catch{}
  c.figs[k]=new Duelists.Duelist(scene,{head,dress:dressOf(h.team),team:red(h.team),mount:true,crest});c.figs[k].face(look);c.figs[k].hide();c.figs[k].horse.visible=true;}}
function strike(){for(const k in cine?.figs||{})cine.figs[k].dispose();if(cine)cine.figs=null;}
function drawDuel(){
 const c=cine,o=pose2();c.o=o;cast();const now=performance.now(),dt=Math.min(.05,(now-lastDraw)/1000)*(now<(c.stop||0)?0:c.speed);lastDraw=now;c.live=(c.live||0)+dt;const S=1.3,U=K.uniforms?.();
 for(const [k,h] of [['me',c.me],['e',c.e]]){const v=o[k],y=H(v.x,v.z),f=c.figs[k];if(U?.day)f.light(U.day.value,U.night.value);
  if(c.phase==='intro'){const r=v.p.rear||0,w=rest();w.lean=.02;if(c.t>2.7){w.hand=[-.52,1.95,.18];w.tip=[-.42,3.1,.42];}c.pose[k]=mixPose(c.pose[k]||w,w,1-Math.exp(-dt*7));f.place(v.x,y,v.z,v.a,S,c.pose[k],{mount:true,rear:r,wind:.22+(c.t>2.9?.5:0),t:c.live,look:k==='me'?.12:-.12});continue;}
  if(k==='e'){const q=c.phase==='end'?-3.6:2.6,hx=v.x+o.ux*3.9+o.px*q,hz=v.z+o.uz*3.9+o.pz*q;f.stable(hx,H(hx,hz),hz,v.a+.7,S,c.live);}
  if(c.phase==='end'&&(c.won?k==='e':k==='me')){const F=Math.min(1,c.t/.95),e=F*F*(3-2*F),p=rest();p.hand=[-.95,1.55,.12];p.tip=[-1.6,2.3,.2];p.shield=[.95,1.42,.08];p.lean=-.12*(1-F);p.step=.3*F;c.pose[k]=mixPose(c.pose[k],p,1-Math.exp(-dt*9));
   f.place(v.x,y+.36*e+Math.sin(F*pi)*.30,v.z,v.a,S,c.pose[k],{fall:e,shut:true,t:c.live,wind:1-F});f.fling(c.t,H,k==='e'?1:-1);if(F>=1&&!c.landed){c.landed=true;puff(v.x-Math.sin(v.a)*1.6,v.z-Math.cos(v.a)*1.6,12,1.6,3,dustColor());shake=calm?0:1.2;noise('thud',1);}continue;}
  let w=wish(k,h,c.t);if(c.phase==='end'&&c.t>1){w=rest();w.hand=[-.34,2.02,.12];w.tip=[-.24,3.2,.10];w.shield=[.7,1.3,.1];w.lean=-.05;}
  c.pose[k]=mixPose(c.pose[k],w,1-Math.exp(-dt*(w.fast?34:11)));const an=h.anim,age=an&&an.kind==='cut'?c.t-an.t:9;
  f.place(v.x,y,v.z,v.a,S,c.pose[k],{t:c.live,hurt:h.hit!=null?Math.max(0,1-(c.t-h.hit)*2.6):0,sweep:age>=0&&age<.42?1-age/.42:0,wind:c.phase==='end'?.35:.06});}
 if(c.burst&&c.burstOn&&c.t>=c.burstAt){const q=c.t-c.burstAt;if(q<.8)for(const b of c.burst){const y=c.burstOn[1]+b.u*q*1.5-7*q*q;if(y>0)put(glints,c.burstOn[0]+Math.cos(b.a)*b.v*q,y,c.burstOn[2]+Math.sin(b.a)*b.v*q,.05,.05,.22*(1-q*.8),b.c,b.a,b.a*2);}}
}
// the cameraman
function film(now){
 const c=cine,o=pose2(),V=(p,u,s,h)=>[p.x+o.ux*u+o.px*s,H(p.x,p.z)+h,p.z+o.uz*u+o.pz*s],portrait=camera.aspect<1;let from,to,t=c.t;
 if(c.phase==='intro'){
  if(t<1.6){from=V(o.e,-4.7+t*.5,-4.6+t*.35,3+t*.12);to=V(o.e,.1,0,portrait?3.05:3.3);title2(c.e,'foe');}
  else if(t<3){from=V(o.me,4.7-(t-1.6)*.5,4.6-(t-1.6)*.35,3+(t-1.6)*.12);to=V(o.me,-.1,0,portrait?3.05:3.3);title2(c.me,'own');}
  else{const k=t-3;from=[c.x+o.px*(portrait?24:16)-o.ux*k*1.5,H(c.x,c.z)+2.4,c.z+o.pz*(portrait?24:16)-o.uz*k*1.5];to=[c.x,H(c.x,c.z)+2.6,c.z];title2(null,'both');}
 }else if(c.phase==='fight'){const w=calm?0:Math.sin(elapsed*.5)*.14,open=state.duel?.state==='open'?1:0;c.close=(c.close||0)+(open-(c.close||0))*.12;const k=c.close;from=V(o.me,(portrait?-4.9:-3.9)+k*.7,-3.05+w,4.25-k*.35);to=V(o.e,-.5,portrait?-.50:-.6,portrait?1.30:1.5);}
 else{const W=c.won?o.me:o.e,L=c.won?o.e:o.me;if(t<1.25){from=[L.x+o.px*7.5+o.ux*1.5,H(L.x,L.z)+1.3,L.z+o.pz*7.5+o.uz*1.5];const g=c.won?.9:-.9;from[0]+=o.ux*g;from[2]+=o.uz*g;to=[L.x+o.ux*g,H(L.x,L.z)+1.2,L.z+o.uz*g];}else{const k=Math.min(1,(t-1.25)/3),r=6.6-k*1.4,b=W.a+.75-k*.5;from=[W.x+Math.sin(b)*r,H(W.x,W.z)+.9+k*.7,W.z+Math.cos(b)*r];to=[W.x,H(W.x,W.z)+2.35,W.z];}}
 const j=shake>.02?shake*.07:0;from[1]=Math.max(from[1],H(from[0],from[2])+.6);eye={x:to[0],z:to[2],y:Math.atan2(from[0]-to[0],from[2]-to[2]),p:-Math.atan2(from[1]-to[1],Math.hypot(from[0]-to[0],from[2]-to[2]))};
 camera.position.set(from[0]+Math.sin(now*.07)*j,from[1]+Math.sin(now*.09)*j,from[2]);camera.lookAt(...to);
}
function title2(h,who){if(cine.card===who)return;cine.card=who;part('title').innerHTML=h?'<b>'+h.name+'</b><small>'+(who==='own'?'your commander':(campaign?.names||[])[h.team]&&campaign.names[h.team]!==h.name?campaign.names[h.team]:'leads the enemy')+'</small>':'<b class="vs">The armies hold their breath</b>';noise('thud',1);}
part('yes').onclick=()=>{strike();cine=null;Hero.reply(state,true);};part('no').onclick=()=>{Hero.reply(state,false);asking=false;endFilm();tell('You do not answer him. Your men lower their eyes');};
part('leave').onclick=()=>{if(cine?.phase==='fight'&&Hero.yieldIt(state)){endFilm();tell('You break off the duel. Your men lose heart, but you live');}};
// swipe anywhere, or tap beside him, or use the arrow keys
let stroke0=null;const dirOf=(x,y)=>Math.abs(x)>Math.abs(y)?x<0?'left':'right':y<0?'high':'low';
box2.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(cine?.phase==='intro'){if(cine.t>.5)cine.t=4.5;return;}stroke0={x:e.clientX,y:e.clientY,id:e.pointerId};});
box2.addEventListener('pointermove',e=>{if(!stroke0||e.pointerId!==stroke0.id)return;const x=e.clientX-stroke0.x,y=e.clientY-stroke0.y;if(Math.hypot(x,y)>26){stroke0=null;stroke(dirOf(x,y));}});
box2.addEventListener('pointerup',e=>{if(!stroke0||e.pointerId!==stroke0.id)return;stroke0=null;const r=part('gauge').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(Math.hypot(x,y)>24)stroke(dirOf(x,y));});
box2.addEventListener('pointercancel',()=>{stroke0=null;});
addEventListener('keydown',e=>{const d={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'high',ArrowDown:'low'}[e.key];if(d&&cine?.phase==='fight'&&!e.repeat){e.preventDefault();stroke(d);}});
let planning=true,dirty=true,rebuild=true;
let state=Siege.create(),selected=1,started=false,running=false,auto=true;
const overhead=new T.OrthographicCamera(-120,120,120,-120,1,400);
overhead.position.set(0,240,-74);overhead.up.set(0,0,-1);overhead.lookAt(0,0,-74);
const zone=new T.Mesh(new T.PlaneGeometry(104,42),new T.MeshBasicMaterial({color:0x479bff,transparent:true,opacity:.18,depthWrite:false}));
zone.rotation.x=-pi/2;zone.position.set(0,.08,71);scene.add(zone);
const border=new T.LineSegments(new T.EdgesGeometry(zone.geometry),new T.LineBasicMaterial({color:0x9ae5ff}));
border.position.copy(zone.position);border.rotation.copy(zone.rotation);scene.add(border);
const circles=[3,7,8,9].map(q=>{
 const r=q>=8?Siege.wallRange:Siege.range;
 const ring=new T.Mesh(new T.RingGeometry(r-.24,r+.24,128),
  new T.MeshBasicMaterial({color:q>=8?0xff7d65:0xffe78c,transparent:true,opacity:q>=8?.68:.95,depthTest:false,depthWrite:false}));
 ring.userData.range=r;ring.rotation.x=-pi/2;ring.renderOrder=4;scene.add(ring);return ring;
});
const rangeRing=new T.Mesh(new T.RingGeometry(.99,1,128),new T.MeshBasicMaterial({color:gold,depthTest:false,transparent:true,opacity:.85}));
rangeRing.rotation.x=-pi/2;rangeRing.renderOrder=5;scene.add(rangeRing);
function overlays(){
 zone.visible=border.visible=!planning&&!started;
 const outside=defending&&!state.field;
 zone.scale.y=outside?16/42:state.field?50/42:1;
 zone.position.z=outside?10:state.field?(defending?-57:57):71;
 zone.material.color.set(defending?0xff981c:0x479bff);
 zone.material.opacity=outside?.46:.18;
 border.material.color.set(outside?0xffdf80:0x9ae5ff);
 border.scale.copy(zone.scale);border.position.copy(zone.position);
 const engine=pickedEngine();
 const mark=state.focus?.[selected],gunMark=started&&Siege.gunOf(state,selected);
 if(gunMark)put(marker,gunMark.x,H(gunMark.x,gunMark.z)+.24,gunMark.z,8,8,1,0xff392e,-pi/2);
 if(engine?.way?.length)put(marker,engine.way.at(-1).x,H(engine.way.at(-1).x,engine.way.at(-1).z)+.2,engine.way.at(-1).z,3,3,1,gold,-pi/2);
 {const h=rider&&whereIs('lord');if(h&&h.hp>0&&!cine){put(marker,h.x,H(h.x,h.z)+.16,h.z,4.2,4.2,1,0x6affff,-pi/2);const g=h.way&&h.way.at(-1);if(g)put(marker,g.x,H(g.x,g.z)+.2,g.z,3,3,1,0x6affff,-pi/2);}}
 if(mark!=null){
  const g=Siege.formations(state)[mark];
  if(g?.alive)put(marker,g.x,g.y+.24,g.z,7,7,1,0xff392e,-pi/2);
 }
 if(started&&engine?.type==='stone'&&!engine.team){
  for(const [i,w] of state.walls.entries())if(w.hp)put(marker,w.x,6,0,4,4,1,engine.wall===i?0xff392e:gold,-pi/2);
 }
 rangeRing.visible=!!engine&&!planning;
 if(engine){rangeRing.position.set(engine.x,.18+(engine.mobile?H(engine.x,engine.z):0),engine.z);rangeRing.scale.setScalar(engine.range);}
 if(!state.field&&defending&&!planning&&!started&&state.modeDefense!=='Automatic'&&category(selected)===3){
  for(const p of state.posts){
   const occupant=state.units.find(a=>a.post===p.key);
   const size=p.y>5?3.1:2.7;
   put(marker,p.x,p.y+.85,p.z,size,size,1,occupant?occupant.squad===selected?0x6affff:0xb07165:0xffdf73,-pi/2);
  }
 }
 circles.forEach((ring,i)=>{
  const q=[3,7,8,9][i],archers=state.units.filter(a=>a.squad===q&&a.hp>0);
  ring.visible=!!(!planning&&!cine?.phase&&(chosen(q)||category(selected)===3&&archers[0]?.team!==Number(defending))&&archers.length);
  if(!ring.visible)return;
  let x=0,z=0;
  for(const a of archers){x+=a.x;z+=a.z;}
  ring.scale.setScalar(Siege.bowRange(archers[0])/ring.userData.range);
  ring.position.set(x/archers.length,.16,z/archers.length);
 });
}

// ---- the ground of this battle (field.js): hills you can stand on, a river, woods, and the sky
const H=(x,z)=>state.land?Land.height(state.land,x,z):0;
const hills=new T.Mesh(new T.PlaneGeometry(134,196,67,98),painted(new T.MeshLambertMaterial({map:tex,vertexColors:true}),'land'));hills.receiveShadow=true;hills.visible=false;scene.add(hills);
const ribbon=(col,op)=>{const m=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,side:T.DoubleSide}));m.visible=false;m.frustumCulled=false;scene.add(m);return m;};
const water=ribbon(0x3d84a6,.93),shore=ribbon(0xb9a674,.75),shallows=ribbon(0xcdbb8a,.55),drops=batch(box,420,new T.MeshBasicMaterial({transparent:true,opacity:.5}));drops.castShadow=drops.receiveShadow=false;
function strip(mesh,g,wide,y,from,to,step=3){const p=[],ix=[];let n=0;for(let x=from;x<=to+.01;x+=step){const z=Land.bed(g,x);p.push(x,y,z-wide,x,y,z+wide);if(n)ix.push(2*n-2,2*n-1,2*n,2*n-1,2*n+1,2*n);n++;}mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));mesh.geometry.setIndex(ix);mesh.visible=true;}
const LIGHT={dusk:{bg:0xe8a678,sun:0xff9c52,s:2.3,h:.95,low:1},night:{bg:0x0d1426,sun:0x86a4f2,s:.5,h:.42},rain:{bg:0x8b9ba6,sun:0xd5dde6,s:.9,h:1.25},fog:{bg:0xc9d0d2,sun:0xf2ead8,s:.9,h:1.5},sand:{bg:0xd9b27a,sun:0xffd9a0,s:1.2,h:1.35},snow:{bg:0xdbe4ec,sun:0xf4f2ee,s:1.2,h:1.5}};
let landBuilt=null,skyBuilt='clear';
function buildLand(g,sky=g?.sky||'clear'){
 if(landBuilt===g&&skyBuilt===sky)return;landBuilt=g;if(floor){const F=floor.image.data;for(let j=0;j<200;j++)for(let i=0;i<200;i++){const x=i-100,z=j-100;F[j*200+i]=g&&Math.abs(x)<67&&Math.abs(z)<98?Land.height(g,x,z)+.03:0;}floor.needsUpdate=true;}skyBuilt=sky;for(const m of [hills,water,shore,shallows])m.visible=false;
 hemi.intensity=1.65;sun.intensity=2.2;sun.color.set(0xffe0aa);sun.position.set(-72,110,63);const L=LIGHT[sky];if(L){scene.background.set(L.bg);scene.fog.color.set(L.bg);sun.color.set(L.sun);sun.intensity=L.s;hemi.intensity=L.h;if(L.low)sun.position.set(-120,46,40);}if(!g)return;
 const pos=hills.geometry.attributes.position,uv=hills.geometry.attributes.uv,col=new Float32Array(pos.count*3);if(hills.rotation.x!==0||!hills.done){hills.done=true;}
 for(let i=0;i<=98;i++)for(let j=0;j<=67;j++){const k=i*68+j,x=j*2-67,z=i*2-98,h=Land.rise(g,x,z),w=Land.wooded(g,x,z),t=w?.74:1+h*.035;pos.setXYZ(k,x,h+.02,z);uv.setXY(k,(x+550)/1100,(550-z)/1100);col[k*3]=t;col[k*3+1]=t*(w?1.04:1);col[k*3+2]=t*(h>.2?.9:1);}
 hills.geometry.setAttribute('color',new T.BufferAttribute(col,3));pos.needsUpdate=uv.needsUpdate=true;hills.geometry.computeVertexNormals();hills.visible=true;
 if(g.river){strip(shore,g,Land.WIDE+1.1,.035,-300,300);strip(water,g,Land.WIDE,.05,-300,300);water.material.color.set(g.biome==='swamp'?0x55705c:g.sky==='night'?0x1d3a5c:0x3d84a6);
  const f=g.river.ford,a=[];for(const c of [-f,f])a.push(c);const p=[],ix=[];let n=0;for(const c of a){for(let s=0;s<6;s++){const x0=c-Land.FORD+s*2,x1=x0+2,z0=Land.bed(g,x0),z1=Land.bed(g,x1),W=Land.WIDE;p.push(x0,.065,z0-W,x0,.065,z0+W,x1,.065,z1-W,x1,.065,z1+W);ix.push(n,n+1,n+2,n+1,n+3,n+2);n+=4;}for(let s=0;s<14;s++){const x=c+Math.sin(s*2.7)*Land.FORD*.95,z=Land.bed(g,x)+Math.cos(s*4.1)*Land.WIDE*.9;put(crags,x,.05,z,.8+s%3*.35,.42,.9,0x9a9484,0,s);}}
  shallows.geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));shallows.geometry.setIndex(ix);shallows.visible=true;
  if(g.river.bridge){const W=Land.WIDE+1.4,B=Land.BRIDGE;for(let z=-W;z<=W;z+=.75)put(wood,0,.62,z,B*2,.2,.66,Math.round(z*4)%2?0x8a6238:0x7a5530);for(const v of [-1,1]){put(wood,v*B,1.45,0,.18,.18,W*2,0x5b3c20);for(let z=-W;z<=W;z+=W/2)put(wood,v*B,.9,z,.26,1.5,.26,0x4d3219);}}}
 for(const [i,w] of g.woods.entries())for(let k=0;k<11;k++){const a=k*2.4+i,r=Math.sqrt((k+.5)/11)*w.r*.95,x=w.x+Math.cos(a)*r,z=w.z+Math.sin(a)*r,h=5+k%4*1.1,y=Land.rise(g,x,z),cold=['snow','tundra'].includes(g.biome);if(grove){sow(g.biome,x,y,z,h*1.15,true);continue;}put(wood,x,y+h*.24,z,.5,h*.5,.5,oak);for(let j=0;j<3;j++)put(woods,x,y+h*(.5+j*.19),z,h*(.46-j*.08),h*.5,h*(.46-j*.08),cold&&j?0xe5eff4:[0x27493a,0x35583a,0x4a7444][j]);}
 if(grove){grove.done();canopy.instanceMatrix.needsUpdate=true;}for(const m of [wood,woods,crags]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}

 renderer.shadowMap.needsUpdate=true;
}
// rain, snow and sand fall round the place you look at
function weather(g,t){
 drops.count=0;const k=g&&g.sky;if(!['rain','snow','sand'].includes(k)||calm&&k!=='snow')return;const n=lite?110:k==='snow'?300:360,X=eye?eye.x:tx,Z=eye?eye.z:tz,W=eye?26:Math.max(34,dist*.7);
 for(let i=0;i<n;i++){const a=(i*.6180339)%1,b=(i*.7548776)%1,c=(i*.5698402)%1;
  if(k==='rain')put(drops,X+(a-.5)*2*W,26-((c+t*1.5)%1)*26,Z+(b-.5)*2*W,eye?.03:.09,eye?1.3:2.4,eye?.03:.09,0xdbe9f4,.14);
  else if(k==='snow')put(drops,X+(a-.5)*2*W+Math.sin(t+i)*1.4,24-((c+t*.13)%1)*24,Z+(b-.5)*2*W,.17,.17,.17,0xffffff,t+i);
  else put(drops,X+(((a+t*.62)%1)-.5)*2*W,.5+c*9,Z+(b-.5)*2*W,2.2,.07,.07,0xf1d6a2);}
}
const platformNames=['Outer left','Inner left','Outer right','Inner right'];
const woods=batch(cone,3200),wood=batch(box,1400),crags=batch(new T.IcosahedronGeometry(.5,0),1500);
const baseTexture=ctx.getImageData(0,0,1024,1024);
// ---- the storybook pictures: when they have arrived, men, trees and ground are drawn from them. Until then (or without them) the plain shapes stay
let floor=null,grove=null,crowd=null,riders=null,poles3=null;const canopy=batch(shadows.geometry,2400,new T.MeshBasicMaterial({transparent:true,opacity:.30,depthWrite:false,color:0x1c2438}));canopy.castShadow=canopy.receiveShadow=false;
const TINTS={plains:['#9dbf55','#aecb5c'],forest:['#7fb245','#9cc050'],hills:['#a2bc5a','#c0c868'],snow:['#dcebfb','#cfe2f6'],tundra:['#b8d2d6','#cfdfe0'],desert:['#efcb7a','#e4b863'],swamp:['#5c9674','#74a878'],badlands:['#c4704a','#d68a58'],mountain:['#9ca878','#b4b88a'],coast:['#e6d29a','#d8c486'],river:['#a2c254','#bccb68']};
const GROWS={plains:[[0,1,0,1,2],[6,7,4]],river:[[0,1,1,2],[22,7,6]],forest:[[0,1,3,9,8],[4,7,6]],hills:[[20,0,20,1],[7,6,5]],snow:[[12,12,12],[13,13,5]],tundra:[[12,12,3],[13,5,23]],desert:[[16,17,16],[5,23,5]],swamp:[[11,11,9],[10,22,10]],badlands:[[14,14],[15,15]],mountain:[[3,3,20],[5,23,5]],coast:[[18,18,18],[19,5,19]]};
function paintGround(b){const [c0,c1]=TINTS[b]||TINTS.plains;ctx.fillStyle=c0;ctx.fillRect(0,0,1024,1024);let q=77;const n=()=>((q=Math.imul(q,1664525)+1013904223>>>0)/4294967296);for(let i=0;i<150;i++){const x=n()*1024,y=n()*1024,R=30+n()*110;for(const [X,Y] of [[0,0],[1024,0],[-1024,0],[0,1024],[0,-1024]]){const g=ctx.createRadialGradient(x+X,y+Y,0,x+X,y+Y,R);g.addColorStop(0,c1+'66');g.addColorStop(1,c1+'00');ctx.fillStyle=g;ctx.fillRect(x+X-R,y+Y-R,2*R,2*R);}}tex.needsUpdate=true;}
let gn=0;function sow(b,x,y,z,h,tall){const G=GROWS[b]||GROWS.plains,L=G[tall?0:1],k=L[Math.floor(Math.abs(Math.sin(++gn*12.9898+x))*43758.5)%L.length],s=tall?h*.72:Math.min(4.5,h*1.15);grove.add(x,y,z,s,k);if(canopy.count<2400)put(canopy,x+s*(tall?.42:.2),y+.05,z-s*(tall?.2:.1),s*(tall?1.25:.8),s*(tall?.8:.5),1,0xffffff,-pi/2);}
K.load(ok=>{if(!ok)return;grove=new K.Garden(scene,2400);floor=K.setGround(new Float32Array(40000),200,1,100,100);crowd=new K.Crowd(scene,1200);crowd.plain=lite;riders=new K.Crowd(scene,8);poles3=new K.Flags(scene,40);for(const m of [solid,ground.material,hills.material])m.needsUpdate=true;trees.count=0;landscape(openTile);if(!openTile)grove.done(),canopy.instanceMatrix.needsUpdate=true;K.kit().then(()=>{for(const k in KIT)kit[k].material=K.kitMat(k,kitFog);kitSwap(dist);renderer.shadowMap.needsUpdate=true;dirty=rebuild=true;}).catch(e=>console.warn('battle buildings missing',e&&e.message));landBuilt=undefined;buildLand(state.land||null,state.sky);dirty=rebuild=true;});
function landscape(p){
 renderer.shadowMap.needsUpdate=true;
 fortress.visible=terrain.visible=dirtRoad.visible=treeShade.visible=trees.visible=!p;
 for(const m of [wood,woods,crags]){m.visible=!!p;m.count=0;}
 ctx.putImageData(baseTexture,0,0);tex.needsUpdate=true;if(grove){grove.clear();canopy.count=0;paintGround('plains');if(!p)for(const [x,z,h] of farTrees)sow('plains',x,0,z,h*1.5,true);}
 scene.background.set(sky);scene.fog.color.set(sky);
 if(!p)return;
 const r=Terrain.rng(p.seed),b=p.biome,dry=['badlands','desert'].includes(b),cold=['snow','tundra'].includes(b);
 const water=['river','coast','swamp'].includes(b);
 scene.background.set(dry?0xf8dca4:cold?0xdcebfb:0xf1e3bd);scene.fog.color.copy(scene.background);
 if(grove)paintGround(b);else{ctx.fillStyle=p.color;ctx.fillRect(0,0,1024,1024);}
 if(!grove)for(let i=0;i<26000;i++){
  ctx.fillStyle=r()<.5?'#fff4cb18':'#1f170c18';const n=r()**5*23+1;
  ctx.fillRect(r()*1024,r()*1024,n,n*.5);
 }
 for(let i=0;i<700;i++){
  const x=r()*250-125,z=r()*250-125;
  if(Math.abs(x)<(dry?63:56)&&Math.abs(z)<(dry?94:85)||water&&x< -56)continue;
  const h=4+r()*9;if(grove){sow(b,x,0,z,h,r()<(b==='desert'?.5:.8));continue;}
  if(dry||b==='mountain'||r()>(b==='forest'?1:b==='plains'?.1:.45)){
   const size=dry?4+r()*12:2+r()*9;
   put(crags,x,-.5,z,size,b==='mountain'?size*2:dry?size*.46:size*.55,size*1.3,dry?(b==='badlands'?0xac4f2e:0xd89549):cold?0xb1bec5:0x7d8071,0,r()*pi);
  }else{
   put(wood,x,h*.22,z,.55,h*.46,.55,oak);
   for(let j=0;j<3;j++)put(woods,x,h*(.42+j*.2),z,h*(.72-j*.11),h*.68,h*(.72-j*.11),cold&&j>0?0xe5eff4:[0x203f33,0x335738,0x4d7647][j]);
  }
 }
 if(water)put(wood,-117,.01,0,114,.05,300,b==='swamp'?0x486960:0x4c91aa);
 for(let i=0;i<620;i++){
  const x=r()*111-55,z=r()*160-80;if(grove){if(i%4===0)sow(b,x,0,z,1.6+r()*1.2,false);continue;}
  put(crags,x,0,z,.25+r()*.55,.14+r()*.43,.44,dry?0x9e6739:cold?0xd2d4cf:0x556939);
 }
 if(grove){grove.done();canopy.instanceMatrix.needsUpdate=true;}for(const m of [wood,woods,crags]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
}
function mapTile(p){
 openTile=p;landscape(p);
 $('source').value=String(sources.findIndex(item=>item.location?.biome===p.biome));dirty=rebuild=true;
 const c=$('atlas').getContext('2d');
 for(let k=0;k<worldMap.biome.length;k++){c.fillStyle=Encounter.colors[worldMap.biome[k]];c.fillRect(k%192,Math.floor(k/192),1,1);}
 c.strokeStyle='#291909';c.lineWidth=4;c.beginPath();c.arc(p.x,p.y,5,0,pi*2);c.stroke();c.lineWidth=2;c.strokeStyle='#ffe496';c.stroke();
 $('stock').textContent='Tap the map to choose ground';
 $('detail').textContent=p.biome.toUpperCase()+' · '+p.x+', '+p.y;
}
$('atlas').onclick=e=>{
 const r=e.target.getBoundingClientRect(),p=Encounter.location(worldMap,Math.floor(192*(e.clientX-r.left)/r.width),Math.floor(192*(e.clientY-r.top)/r.height));
 if(p)mapTile(p);else $('stock').textContent='Choose passable land or a ford';
};
function preview(){
 const sel=sources[+$('source').value];
 document.body.classList.toggle('openland',!!sel.location);
 if(sel.location){mapTile(sel.location);return;}
 openTile=null;landscape(null);
 $('detail').textContent=Siege.fronts[approach].detail;
 $('build').hidden=sel.city.kind==='village';
 $('stock').textContent=sel.city.tiles.filter(t=>t.building).length+' city tiles · Trial copy';
 drawCity(0);orient(0);
}
$('source').onchange=()=>{preview();role(defending);};
function role(d){
 defending=d;
 $('attack').setAttribute('aria-pressed',String(!d));$('defend').setAttribute('aria-pressed',String(d));
 if(openTile){
  $('siegeTitle').textContent='Open battlefield';
  $('planTitle').textContent='Choose your ground';
  $('deploy').textContent='Deploy · '+(d?'Ravenhost':'Merrow');return;
 }
 $('siegeTitle').textContent=sources[+$('source').value].label.startsWith('Saved')?sources[+$('source').value].label:sources[+$('source').value].city?.kind==='fort'?'Fort · military garrison':'Siege of Varnholt';
 if(rural)$('siegeTitle').textContent='Village · Timber palisade';
 $('planTitle').textContent=d?'Defend your city':'Choose your approach';
 $('deploy').textContent=(d?'Defend · ':'Deploy from ')+Siege.fronts[approach].name;
}
$('attack').onclick=()=>role(false);$('defend').onclick=()=>role(true);
function planKey(){
 return 'ascension-siege-trial-v1/'+sources[+$('source').value].label+'/'+state.side;
}
$('autoPosts').onclick=()=>{
 if(started||!defending)return;
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===state.modeDefense));
 $('pin').hidden=selected>=20||state.modeDefense!=='Hybrid';
 $('pin').textContent=(state.pins[selected]?'Unpin ':'Pin ')+Siege.names[category(selected)];
 $('defenseMenu').showModal();
};
$('closeModes').onclick=()=>$('defenseMenu').close();
$('pin').onclick=()=>{
 Siege.togglePin(state,selected);$('defenseMenu').close();
 tell(state.pins[selected]?'Position pinned':'Returned to automatic placement');
};
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
 if(started)return;
 Siege.switchDefense(state,b.dataset.mode);$('defenseMenu').close();
 deployment();auto=true;select(8);tell(state.modeDefense+' · Save plan to keep');
};
$('savePosts').onclick=()=>{
 try{
  localStorage.setItem(planKey(),JSON.stringify(Siege.saveDefense(state)));
  tell('Saved on this device · '+Siege.fronts[state.side].name);
 }catch{tell('Storage unavailable · This battle only');}
};
$('overview').onclick=()=>{
 if(category(selected)!==3)select(8);
 yaw=Math.PI;
 const height=innerHeight<520?170:230;
 const span=170/Math.max(.32,1-height/innerHeight);
 const r=Math.max(span,170/camera.aspect)/(2*Math.tan(camera.fov*pi/360));
 look(0,-74-(height-80)*r*Math.tan(camera.fov*pi/360)/innerHeight,r,1.54);
 tell('Gold posts · Pinch to zoom');
};
function prepare(){
 if(openTile){state=Siege.field(openTile);if(campaign){CampaignBattle.populate(state,campaign,Siege);buildLand(state.land);const say=Land.say(state.land);if(say.length){notice=say[0];until=performance.now()+9000;}}return;}
 state=Siege.trial(Siege.create(approach));Settlement.initialize(state,sources[+$('source').value].city);
 for(const input of $('sites').querySelectorAll('select'))Settlement.build(state,+input.dataset.id,input.value||null);
 let plan={};
 try{plan=JSON.parse(localStorage.getItem(planKey())||'{}');}catch{}
 if(campaign)CampaignBattle.populate(state,campaign,Siege);
 Siege.loadDefense(state,plan);
 drawCity(approach);orient(approach);buildLand(null,state.sky);
}
for(let i=0;i<4;i++){
 const label=document.createElement('label'),input=document.createElement('select');
 input.dataset.id=i+2;
 for(const [id,name] of [['','No platform'],['bolt','Ballista'],['stone','Catapult']])input.add(new Option(name,id));
 input.value=i%2?'stone':'bolt';
 label.append(platformNames[i],input);$('sites').append(label);
}
$('build').onclick=()=>$('construction').showModal();
$('finish').onclick=()=>$('construction').close();
function rosterIds(k){
 if(k>=4)return state.engines.filter(e=>!e.removed&&e.team===Number(defending)&&e.type===(k===4?'bolt':'stone')&&e.hp>0).map(e=>20+e.id);
 return Array.from(new Set(state.units.filter(u=>u.hp>0&&!u.ally&&u.team===Number(defending)&&Siege.kind(u.squad)===k).map(u=>u.squad)));
}
function category(q){return q<20?Siege.kind(q):state.engines[q-20].type==='bolt'?4:5;}
function pickedEngine(){return selected>=20?state.engines[selected-20]:null;}
let approach=0;
const directions=Array.from(document.querySelectorAll('#compass button'));
function choose(i){
 approach=i;
 directions.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
 if(!openTile)$('detail').textContent=Siege.fronts[i].detail;
 role(defending);
}
directions.forEach((b,k)=>b.onclick=()=>choose(k));
choose(0);
function orient(side){
 rebuild=true;
 fortress.rotation.y=-side*pi/2;
 renderer.shadowMap.needsUpdate=true;
 dirty=true;
}
$('deploy').onclick=()=>{
 planning=false;document.body.className='placing';
 prepare();selected=defending?8:1;
 if(campaign&&!state.units.some(u=>u.squad===selected))selected=state.units.find(u=>u.team===+defending)?.squad??selected;
 orient(approach);auto=true;deployment();until=0;beginCountdown();refresh();
};
$('change').onclick=()=>{clearInterval(timer);
 planning=true;document.body.className='planning';preview();choose(state.side);
};

let aimY=1;
let yaw=.14,pitch=.52,dist=112,tx=0,tz=4;
function deployment(){if(state.field){aimY=0;yaw=defending?pi:0;pitch=1;dist=camera.aspect<1?Math.max(92,72/camera.aspect):104;tx=0;tz=defending?-44:44;return;}aimY=1;yaw=defending?pi:0;pitch=defending?1.13:.77;dist=camera.aspect<1?Math.max(118,76/camera.aspect):128;tx=0;tz=defending?-23:camera.aspect<1?58:67;}
let softer=window.Ease?Ease.light?2:Ease.soft:0;const SOFT=[1,.8,.64];
function resize(){
 dirty=true;
 renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(1500000/(innerWidth*innerHeight)))*SOFT[softer]);   // a phone that cannot keep up first gets a slightly softer picture, and only then fewer effects
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;
 camera.fov=camera.aspect<1?64:47;camera.updateProjectionMatrix();if(!started&&auto)deployment();
}
resize();addEventListener('resize',resize);
function look(x,z,r,p=.59){aimY=1;dirty=true;tx=T.MathUtils.clamp(x,-91,91);tz=T.MathUtils.clamp(z,-155,104);dist=r;pitch=p;auto=false;}
$('follow').onclick=()=>{auto=true;aimY=1;dirty=true;yaw=.14;if(!started)deployment();};
$('fit').onclick=()=>{look(0,-25,Math.max(327,145/camera.aspect),1.4);yaw=0;};
$('gate').onclick=()=>{look(0,state.gates[0]?1:-35,47,.61);yaw=.24;};
$('keep').onclick=()=>{look(0,-57,73,.87);yaw=-.23;};
const fingers=new Map(),ray=new T.Raycaster(),groundPlane=new T.Plane(new T.Vector3(0,1,0),0);
const marker=batch(new T.RingGeometry(.78,1,32),160,lit);
troops.push(marker);
let seenBreaks=0,seenTraps=0;
let origin=null,lastSpan=0,lastAngle=0,notice='',until=0;
function project(e){
 ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);
 groundPlane.constant=0;let p=ray.ray.intersectPlane(groundPlane,new T.Vector3());
 if(p&&state.land)for(let i=0;i<4;i++){groundPlane.constant=-H(p.x,p.z);const q=ray.ray.intersectPlane(groundPlane,new T.Vector3());if(!q)break;p=q;}
 return p;
}
function tell(t){notice=t;until=performance.now()+2200;dirty=rebuild=true;refresh();}
let rider=false;   // your lord is chosen: the next tap sends him
function select(i){rider=false;dirty=true;selected=i;until=0;refresh();}
let group=null,drag=null,ordering=false;
// time runs slowly while you decide: a finger on a squad, a line being drawn, or a squad just chosen. The camera stays where it is
let thinking=0;const think=(ms=2600)=>{if(started&&running&&!state.winner)thinking=performance.now()+ms;},decide=now=>!!(started&&!cine&&(path||drag||aiming||now<thinking));
function slowly(now){const on=decide(now);if(document.body.classList.contains('think')!==on){document.body.classList.toggle('think',on);dirty=true;if(on)try{if(!localStorage.getItem('ascension-think')&&campaign){localStorage.setItem('ascension-think','1');tell('Time slows down while you decide');}}catch{}}return on;}
function marks(){buttons.forEach((b,i)=>b.classList.toggle('all',!!group&&category(group[0])===i));}
// one order for the whole group: the squads stand side by side at the spot, or all go for the same enemy
function orders(e){
 thinking=0;
 if(started&&!aiming){if(lordAt(e)){pickLord();return;}if(rider){if(menAt(e)==null&&gunAt(e)==null&&tagAt(e)==null){sendLord(e);return;}rider=false;}}
 if(aiming){const p=project(e);if(p){let n=0;for(const q of aiming)if(Skills.use(state,q,{x:p.x,z:p.z}))n++;aiming=null;tell(n?'Arrows away!':'They are not ready');}return;}
 if(!group||!started){command(e);return;}
 const ids=group.filter(q=>state.units.some(u=>u.squad===q&&u.hp>0));const was=selected;group=null;ordering=true;       // own squads in the way do not catch the tap
 for(const [i,q] of ids.entries()){
  selected=q;const before=state.focus?.[q];
  command({clientX:e.clientX,clientY:e.clientY});
  if(state.focus?.[q]==null||state.focus[q]===before)command({clientX:e.clientX+(i-(ids.length-1)/2)*52,clientY:e.clientY});
 }
 ordering=false;group=ids;select(ids.includes(was)?was:ids[0]);tell(ids.length+' squads have your order');marks();
}
function tagAt(e){
 for(const [q,tag] of tags.entries()){
  if(!tag||tag.hidden)continue;const r=tag.getBoundingClientRect();
  if(e.clientX>=r.left-4&&e.clientX<=r.right+4&&e.clientY>=r.top-4&&e.clientY<=r.bottom+4&&q<20&&state.units.some(u=>u.squad===q&&u.team===Number(defending)&&!u.ally&&u.hp>0))return q;
 }
 return null;
}
// drag from a squad and draw: it walks the line you drew, bend by bend, and goes for the enemy the line ends on
let path=null;
const trace=document.createElementNS('http://www.w3.org/2000/svg','svg');trace.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;display:none';trace.innerHTML='<path fill="none" stroke="#2b1b08" stroke-opacity=".55" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path fill="none" stroke="#ffe78c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 12"/><circle r="17" fill="none" stroke-width="4"/>';document.body.append(trace);
const toScreen=(x,z)=>{projected.set(x,H(x,z)+.2,z).project(camera);return[(projected.x+1)*innerWidth/2,(1-projected.y)*innerHeight/2];};
const gunAt=(e,foe)=>{let best=26,q=null;for(const g of state.engines){if(!g.mobile||g.removed||!g.hp||(g.team===Number(defending))===!!foe)continue;const [x,y]=toScreen(g.x,g.z),d=Math.hypot(x-e.clientX,y-12-e.clientY);if(d<best){best=d;q=g.id;}}return q;};
function lordAt(e){const h=state.heroes?.[Number(defending)];if(!h||h.hp<=0)return null;const [x,y]=toScreen(h.x,h.z);return Math.hypot(x-e.clientX,y-16-e.clientY)<30||lordTags[h.team]&&!lordTags[h.team].hidden&&(r=>e.clientX>r.left-6&&e.clientX<r.right+6&&e.clientY>r.top-6&&e.clientY<r.bottom+8)(lordTags[h.team].getBoundingClientRect())?'lord':null;}
const whereIs=q=>q==='lord'?state.heroes?.[Number(defending)]:q>=20&&q<100?state.engines[q-20]:state.lines?.[q];
function pickLord(){const h=whereIs('lord');if(!h||h.hp<=0)return;think();group=null;marks();select(selected);rider=true;tell(h.name.split(' ').slice(0,2).join(' ')+' is ready. Tap where he rides, or an enemy');noise('hooves',.5);}
function sendLord(e){const p=project(e);if(!p)return;const g=gunAt(e,true),at=g!=null?state.engines[g]:p,foe=g!=null?null:foeAt(p.x,p.z),ok=Hero.order(state,Number(defending),[{x:at.x,z:at.z}],foe);const w=whereIs('lord');if(ok&&foe!=null)w.way=null;tell(ok?foe!=null?'He rides at the enemy!':'He rides there':'He cannot do that now');if(ok)noise('hooves',.8);}
function menAt(e){let best=20,q=null;for(const u of state.units){if(u.hp<=0||u.gone||u.ally||u.team!==Number(defending))continue;const [x,y]=toScreen(u.x,u.z),d=Math.hypot(x-e.clientX,y-10-e.clientY);if(d<best){best=d;q=u.squad;}}return q;}
function foeAt(x,z){let b=null,best=6.5;for(const u of state.units){if(u.hp<=0||u.team===Number(defending)||state.rout?.[u.squad])continue;const d=Math.hypot(u.x-x,u.z-z);if(d<best){best=d;b=u.squad;}}return b;}
function grow(e){const p=project(e);if(!p)return;const l=path.pts[path.pts.length-1];path.at={x:p.x,z:p.z};if(!l||Math.hypot(p.x-l.x,p.z-l.z)>5)path.pts.push({x:p.x,z:p.z});dirty=true;}
function drawPath(){const l=whereIs(path.q);if(!l||!path.at){trace.style.display='none';return;}trace.style.display='block';const pts=[l,...path.pts,path.at].map(p=>toScreen(p.x,p.z).map(n=>n.toFixed(1)).join(' ')),d='M'+pts.join('L');trace.children[0].setAttribute('d',d);trace.children[1].setAttribute('d',d);const foe=foeAt(path.at.x,path.at.z),[x,y]=toScreen(path.at.x,path.at.z);trace.children[2].setAttribute('cx',x);trace.children[2].setAttribute('cy',y);const o=outcome(path.q,foe,path.pts),R=Siege.Rules,gold=o&&o.side===R.REAR;trace.children[2].setAttribute('stroke',gold?'#ffb000':foe!=null?'#ff5a3c':'#ffe78c');trace.children[2].setAttribute('r',gold?22:17);trace.children[1].setAttribute('stroke',gold?'#ffb000':'#ffe78c');trace.children[1].setAttribute('stroke-width',gold?9:6);sayOrder(o,x,y);}
// what the order will do, said beside the finger: from behind, from the side, and whom your men are good against
const orderSay=document.createElement('div');orderSay.id='ordersay';orderSay.hidden=true;document.body.append(orderSay);
const reach=p=>p.length?p[p.length-1]:null;
function outcome(q,foe,pts){if(foe==null||q==='lord'||q>=20)return null;const k=Siege.kind(q),R=Siege.Rules,f=Siege.faces(state,foe),l=whereIs(q);if(!f||!l)return null;const mine=R.TYPE[k],his=R.TYPE[Siege.kind(foe)],match=R.BEATS[mine]===his?1:R.BEATS[his]===mine?-1:0;
 let side=1;if(k!==3&&state.field){const from=pts.filter(p=>Math.hypot(p.x-f.x,p.z-f.z)>5);side=R.facing(reach(from)||l,f);}return{side,match};}
function sayOrder(o,x,y){if(!o){orderSay.hidden=true;return;}const R=Siege.Rules,cls=o.side===R.REAR?'back':o.side===R.FLANK?'side':o.match<0?'weak':o.match>0?'good':'';const t=(o.side===R.REAR?'<b>From behind!</b>':o.side===R.FLANK?'<b>From the side</b>':'')+(o.match>0?'<span>Strong against them</span>':o.match<0?'<span>Weak against them</span>':'');if(!t){orderSay.hidden=true;return;}orderSay.hidden=false;if(orderSay.dataset.t!==t){orderSay.dataset.t=t;orderSay.innerHTML=t;}orderSay.className=cls;const high=y-84>=150;orderSay.style.left=Math.max(100,Math.min(innerWidth-100,high?x:x+(x>innerWidth/2?-120:120)))+'px';orderSay.style.top=(high?y-84:y+150)+'px';}   // near the top edge it stands below, beside the hand
function send(w){thinking=0;orderSay.hidden=true;try{localStorage.setItem('ascension-drawn','1');}catch{}const at=w.at,foe=foeAt(at.x,at.z),pts=w.pts.filter((p,i)=>i||Math.hypot(p.x-at.x,p.z-at.z)>5);if(foe==null||!pts.length)pts.push(at);if(w.q>=20&&w.q<100){group=null;marks();select(w.q);tell(foe!=null&&Siege.attack(state,w.q,foe)?'They aim at the enemy':Siege.haul(state,w.q-20,pts)?'The crew rolls it there':'They cannot do that now');return;}
 if(w.q==='lord'){tell(Hero.order(state,Number(defending),pts,foe)?foe!=null?'Your lord rides at the enemy!':'Your lord rides there':'He cannot do that now');noise('hooves',.8);return;}group=null;marks();select(w.q);const out=outcome(w.q,foe,w.pts);tell(Siege.route(state,w.q,pts,foe)?foe!=null?name(Siege.kind(w.q),Number(defending))+(out&&out.side===Siege.Rules.REAR?' fall on the back of the ':' go round for the ')+name(Siege.kind(foe),1-Number(defending)).toLowerCase():'They follow your line':'They cannot do that now');noise('horn',.5);}
const name=(k,team)=>campaign&&Skills.titleFor(k,(campaign.looks||[])[team])||Siege.names[k];
const line=document.createElement('div');line.style.cssText='position:fixed;height:4px;border-radius:2px;background:linear-gradient(90deg,#ffe78c55,#ffe78c);transform-origin:0 50%;pointer-events:none;z-index:4;display:none';document.body.append(line);
function stretch(e){const dx=e.clientX-drag.x,dy=e.clientY-drag.y,l=Math.hypot(dx,dy);line.style.display=l>12?'block':'none';line.style.left=drag.x+'px';line.style.top=drag.y+'px';line.style.width=l+'px';line.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';}
function command(e){
 const p=project(e),v=new T.Vector3();
 if(!p)return;
 const engine=pickedEngine();
 if(started&&engine?.type==='stone'&&!engine.team){
  for(const [i,w] of state.walls.entries()){
   v.set(w.x,6,0).project(camera);
   if(w.hp&&Math.hypot((v.x+1)*innerWidth/2-e.clientX,(1-v.y)*innerHeight/2-e.clientY)<19){
    if(Siege.bombard(state,engine.id,i))tell('Wall targeted');return;
   }
  }
 }
 function pick(q){
  if(state.units.some(u=>u.squad===q&&u.team!==Number(defending)&&u.hp>0)){
   const out=outcome(selected,q,[]);if(Siege.attack(state,selected,q))tell(out&&out.side===Siege.Rules.REAR?'From behind! Go!':out&&out.match>0?'Go! You are strong against them':out&&out.match<0?'Careful: you are weak against them':'Enemy targeted');
  }else{select(q);think();}
 }
 // an enemy engine: foot and horse go and break it, your own engines shoot at it
 if(started){const g=gunAt(e,true);if(g!=null){const t=state.engines[g];if(engine?Siege.aim(state,engine.id,t.x,t.z):Siege.attack(state,selected,'e'+g))tell(engine?'Aiming at their engine':'Break that engine!');else tell(engine?'Out of reach. Roll it closer':'Only foot and horse can break it, in the open');return;}}
 for(const tag of tags){
  if(!tag||tag.hidden||!started||ordering&&state.units.some(u=>u.squad===tags.indexOf(tag)&&u.team===Number(defending)))continue;
  const r=tag.getBoundingClientRect();
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
   const q=tags.indexOf(tag);
   if(state.units.some(u=>u.squad===q&&u.team===Number(defending)&&u.ally)){tell('Allied reinforcements · AI controlled');return;}
   pick(q);return;
  }
 }
 let nearest=12,which=-1;
 function hit(x,y,z,q){
  v.set(x,y,z).project(camera);if(Math.abs(v.z)>1)return;
  const dist=Math.hypot((v.x+1)*innerWidth/2-e.clientX,(1-v.y)*innerHeight/2-e.clientY);
  if(dist<nearest){nearest=dist;which=q;}
 }
 if(defending&&!started&&state.modeDefense==='Automatic'){tell('Choose Hybrid or Custom to edit');return;}
 const wallPost=!state.field&&defending&&!started&&category(selected)===3;
 if(wallPost){
  let post=null,best=p.z>=2&&p.z<=18?11:22;
  for(const candidate of state.posts){
   v.set(candidate.x,candidate.y+.85,candidate.z).project(camera);
   if(Math.abs(v.z)>1)continue;
   const d=Math.hypot((v.x+1)*innerWidth/2-e.clientX,(1-v.y)*innerHeight/2-e.clientY);
   if(d<best){best=d;post=candidate;}
  }
  if(post){
   tell(Siege.placeGuard(state,selected,post.x,post.z)?'Archers posted · '+(post.y>5?'Tower':'Wall'):'Post occupied');return;
  }
 }
 for(const a of state.units)if((started&&a.team!==Number(defending)||!ordering&&!a.ally&&a.team===Number(defending))&&a.hp>0)hit(a.x,a.y+.9,a.z,a.squad);
 for(const a of state.engines)if(!ordering&&!a.removed&&a.team===Number(defending)&&a.hp>0)hit(a.x,a.y,a.z,a.id+20);
 if(which>=0){pick(which);return;}
 if(started){delete state.focus[selected];if(engine)delete engine.wall;}
 if(engine?.mobile){
  // the gate is a target; any other ground is where the crew takes it
  const k=state.field||engine.team?-1:state.gates.findIndex(h=>h>0);
  if(started&&k>=0&&Math.hypot(p.x,p.z-Siege.gates[k])<7){engine.way=null;tell(Siege.aim(state,engine.id,p.x,p.z)?'Aiming at the gate':'Out of reach. Roll it closer');return;}
  tell(Siege.haul(state,engine.id,[{x:p.x,z:p.z}])?started?'The crew rolls it there':'Engine placed':'They cannot go there');return;
 }
 if(state.field&&!started&&engine){
  if(Math.abs(p.x)<=52&&(engine.team?-p.z:p.z)>=32&&Math.abs(p.z)<=82){engine.x=p.x;engine.z=p.z;tell('Engine placed');}
  else tell('Choose your deployment zone');return;
 }
 if(state.field&&!engine){tell(Siege.direct(state,selected,p.x,p.z,!started)?started?'Rally point set':'Formation placed':'Choose open ground inside your zone');return;}
 if(engine){
  if(defending&&!started){tell('Fixed platform · Fires at battle start');return;}
  tell(Siege.aim(state,engine.id,p.x,p.z)?started?'Target marked':'Engine placed':started?'Outside firing range':'Choose the blue zone');return;
 }
 if(defending){
  if(!started){
   const ok=Siege.placeGuard(state,selected,p.x,p.z);
   tell(ok?p.z>1?'Outside guard posted':wallPost?'Archers posted':'Garrison placed':wallPost?'Choose a free wall section':'Choose a courtyard');
  }else if(category(selected)===3&&state.units.some(a=>a.squad===selected&&a.high))tell('Wall archers guard their post');
  else tell(Siege.guardOrder(state,selected,p.x,p.z)?'Rally point set':'Choose a reachable courtyard');
  return;
 }
 if(!started){tell(Siege.deploy(state,selected,p.x,p.z)?'Formation placed':'Choose clear blue ground');return;}
 if(category(selected)!==3&&Math.abs(p.z)<6&&Math.abs(p.x)<38){
  Siege.order(state,selected,p.x< -12?0:p.x>12?2:1);tell(Siege.routes[state.orders[selected]]);return;
 }
 tell(Siege.rally(state,selected,p.x,p.z)?'Rally point set':'Archers need an open gate');
}
cv.oncontextmenu=e=>e.preventDefault();
cv.onpointerdown=e=>{
 if(planning)return;
 cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);
 origin=fingers.size===1&&e.button===0?e:null;lastSpan=0;
 // press on one of your squads and pull: it marches to where you let go
 line.style.display='none';drag=null;path=null;trace.style.display='none';if(started&&origin&&!aiming){const g=gunAt(e),q=lordAt(e)??tagAt(e)??(g!=null?20+g:null)??menAt(e);if(q!=null){drag={q,x:e.clientX,y:e.clientY};if(state.field||q==='lord')path={q,pts:[]};}}
};
function zoom(f){dirty=true;dist=T.MathUtils.clamp(dist*f,15,Math.max(330,150/camera.aspect));}
cv.onpointermove=e=>{
 const old=fingers.get(e.pointerId);if(!old)return;
 if(drag&&fingers.size===1){if(path){fingers.set(e.pointerId,e);grow(e);}else stretch(e);return;}
 if(fingers.size>1&&path){path=drag=null;trace.style.display='none';}
 if(origin&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)<3)return;
 dirty=true;auto=false;origin=null;fingers.set(e.pointerId,e);
 if(fingers.size===1){
  const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY;
  if(e.buttons===2||e.shiftKey){
   yaw-=dx*.007;pitch=T.MathUtils.clamp(pitch+dy*.006,.26,1.45);
  }else{
   const from=project(old),to=project(e);
   if(from&&to&&from.distanceTo(to)<dist*.35){
    look(tx+from.x-to.x,tz+from.z-to.z,dist,pitch);return;
   }
   // Match ground motion to the pointer height, limiting acceleration near the horizon.
   const r=2*dist*Math.tan(camera.fov*pi/360)/innerHeight;
   const depth=T.MathUtils.clamp(1/(1+(e.clientY-innerHeight/2)*r/(dist*Math.tan(pitch))),.55,1.6);
   const f=dy*depth*depth/Math.sin(pitch);
   const lateral=dx*depth;
   look(tx-r*(lateral*Math.cos(yaw)+f*Math.sin(yaw)),tz-r*(f*Math.cos(yaw)-lateral*Math.sin(yaw)),dist,pitch);
  }
 }else{
  const [a,b]=fingers.values(),dx=a.clientX-b.clientX,dy=a.clientY-b.clientY;
  const span=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
  if(lastSpan&&span>0){zoom(lastSpan/span);fond=T.MathUtils.clamp(fond*lastSpan/span,.6,1.6);yaw+=angle-lastAngle;pitch=T.MathUtils.clamp(pitch+(e.clientY-old.clientY)*.002,.26,1.45);}
  lastSpan=span;lastAngle=angle;
 }
};
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{
 if(!fingers.delete(e.pointerId))return;
 const pull=drag,drawn=path;drag=path=null;line.style.display='none';trace.style.display='none';orderSay.hidden=true;
 if(drawn&&drawn.pts.length&&e.type==='pointerup'&&Math.hypot(e.clientX-pull.x,e.clientY-pull.y)>12||drawn&&drawn.pts.length>3&&e.type==='pointerup'){send(drawn,e);origin=null;lastSpan=0;return;}
 if(pull&&e.type==='pointerup'&&Math.hypot(e.clientX-pull.x,e.clientY-pull.y)>12){group=null;marks();select(pull.q);ordering=true;command(e);ordering=false;origin=null;lastSpan=0;return;}
 if(origin&&e.type==='pointerup'&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)<(pull?13:3))orders(e);
 origin=null;lastSpan=0;
};
cv.onwheel=e=>{if(planning)return;e.preventDefault();auto=false;zoom(Math.exp(e.deltaY*.001));};
const map2=$('mini'),m=map2.getContext('2d');
map2.onpointerdown=map2.onpointermove=e=>{
 if(!e.buttons&&e.type!=='pointerdown')return;
 if(e.type==='pointerdown')map2.setPointerCapture(e.pointerId);
 const r=map2.getBoundingClientRect();look((e.clientX-r.left)/r.width*180-90,(e.clientY-r.top)/r.height*265-155,Math.min(95,dist),pitch);
};
function mini(){
 m.fillStyle='#424b35';m.fillRect(0,0,240,220);m.save();m.scale(240/180,220/265);m.translate(90,155);
 for(const [x,z,w,h] of [[-74,-148,148,148],[-38,-112,76,76]]){
  m.fillStyle=w>90?'#806948':'#504039';m.fillRect(x,z,w,h);m.strokeStyle='#e2c998';m.strokeRect(x,z,w,h);
 }
 m.fillStyle='#ffce65';m.fillRect(-10,-80,20,12);
 Siege.gates.slice(0,state.gates.length).forEach((z,k)=>{m.fillStyle=state.gates[k]?'#ff9a50':'#334327';m.fillRect(-5,z-2,10,4);});
 for(const a of state.units)if(a.hp>0){m.fillStyle=red(a.team)?'#ff6958':chosen(a.squad)?'#fff499':'#61b7ff';m.fillRect(a.x-1,a.z-1,2,2);}
 for(const [id,p] of Object.entries(defending?state.guards:state.targets)){
  const q=Number(id);
  if(!p)continue;
  const a=state.units.find(a=>a.squad===q&&a.hp>0);if(!a)continue;
  m.beginPath();m.moveTo(a.x,a.z);m.lineTo(p.x,p.z);m.strokeStyle='#ffe179';m.lineWidth=1.2;m.stroke();
 }
 for(const ring of circles)if(ring.visible){
  m.strokeStyle=ring.userData.range>Siege.range?'#ff7d65':'#ffe78c';m.beginPath();m.arc(ring.position.x,ring.position.z,ring.userData.range,0,pi*2);m.stroke();
 }
 m.strokeStyle='#fff8cb';m.lineWidth=1;m.beginPath();m.arc(tx,tz,dist*.165,0,Math.PI*2);m.stroke();m.restore();
}
function chosen(q){return selected===q;}
// the row of skills under the squads: it fills while they fight, shines when it is ready
// your first battles come with fewer buttons: squads and one charge, then the skills, then your lord and the engines
const lesson=()=>campaign?.newcomer||9,NEW=[null,'Tap a squad, then tap where it should go. Or tap Charge!','New: skills under your squads. They fill while your men fight.','New: your lord, his order, and your siege engines.'];let shownNew=false;
function firstSteps(){const n=lesson();document.body.classList.toggle('newcomer',n<2);if(!started||shownNew)return;shownNew=true;if(n<2)$('allGo').textContent='\u2694 Charge!';if(NEW[n]){notice=NEW[n];until=performance.now()+9000}}
const skillBar=$('skills'),skillFor=k=>rosterIds(k).filter(q=>state.skill?.[q]&&!state.rout[q]);
const skillButtons=[0,1,2,3].map(k=>{const b=document.createElement('button');b.innerHTML='<i></i><b></b><small></small>';b.onclick=()=>{const ids=skillFor(k).filter(q=>Skills.ready(state,q));if(!ids.length){const id=skillFor(k)[0];if(id!=null)tell(Skills.LIST[state.skill[id].kind].name+': fills while they fight');return;}const L=Skills.LIST[state.skill[ids[0]].kind];if(state.skill[ids[0]].kind==='volley'){if(aiming){let n=0;for(const q of aiming)if(Skills.use(state,q))n++;aiming=null;tell(n?'Arrows away!':'No enemy in reach');}else{aiming=ids;select(ids[0]);notice=L.say+' \u00b7 tap again: the thickest crowd';until=performance.now()+9000;refresh();}return;}aiming=null;let n=0;for(const q of ids)if(Skills.use(state,q))n++;if(n)tell(L.say);};skillBar.append(b);return b;});
// the second skill of squads of rank III and higher (veterans.js)
const vetBar=$('elite'),vetFor=k=>rosterIds(k).filter(q=>state.elite?.[q]&&!state.rout[q]);
const vetButtons=[0,1,2,3].map(k=>{const b=document.createElement('button');b.innerHTML='<i></i><b></b>';b.onclick=()=>{const all=vetFor(k),ids=all.filter(q=>Vets.ready(state,q));if(!all.length)return;const L=Vets.LIST[state.elite[all[0]].kind];if(!ids.length){tell(L.name+': fills slowly, faster in a fight');return;}let n=0;for(const q of ids)if(Vets.use(state,q))n++;tell(n?L.say:L.name+': no enemy near enough');};vetBar.append(b);return b;});
function paintVets(){const s=state;vetBar.hidden=!started||!s.elite||!!s.winner||![0,1,2,3].some(k=>vetFor(k).length);if(vetBar.hidden)return;vetButtons.forEach((b,k)=>{const has=rosterIds(k).length>0,ids=vetFor(k);b.hidden=!has;b.style.visibility=ids.length?'':'hidden';if(!ids.length)return;const all=ids.map(q=>s.elite[q]),L=Vets.LIST[all[0].kind],full=ids.some(q=>Vets.ready(s,q)),live=all.find(x=>x.until>s.time),fill=live?(live.until-s.time)/L.span:Math.max(...all.map(x=>x.fill));b.classList.toggle('ready',full);b.classList.toggle('live',!!live);b.firstChild.style.width=Math.round(fill*100)+'%';const n='\u2605 '+L.name;if(b.children[1].textContent!==n)b.children[1].textContent=n;b.setAttribute('aria-label',L.name+', second skill, '+(full?'ready':Math.round(fill*100)+'%'));});}
function paintSkills(){
 paintVets();
 const s=state;skillBar.hidden=!started||!s.skill||!!s.winner||lesson()<2;if(skillBar.hidden)return;{const n=buttons.filter(b=>!b.hidden).length;if(n)skillBar.style.setProperty('--n',n)}
 skillButtons.forEach((b,k)=>{const ids=skillFor(k);b.hidden=!rosterIds(k).length;if(b.hidden)return;b.disabled=!ids.length;const all=ids.map(q=>s.skill[q]),L=Skills.LIST[(all[0]||{kind:Skills.kindFor(k,(campaign?.looks||[])[Number(defending)])}).kind],live=all.find(x=>x.until>s.time),full=ids.some(q=>Skills.ready(s,q)),fill=live?(live.until-s.time)/L.span:Math.max(0,...all.map(x=>x.fill));b.classList.toggle('ready',full);b.classList.toggle('live',!!live);b.classList.toggle('aim',!!aiming&&k===3);b.firstChild.style.width=Math.round(fill*100)+'%';const t=L.icon+' '+L.name;if(b.children[1].textContent!==t)b.children[1].textContent=t;const w=live?'Now!':full?'Ready':ids.length?Math.round(fill*100)+'%':'Running';if(b.children[2].textContent!==w)b.children[2].textContent=w;b.setAttribute('aria-label',L.name+', '+w);});
}
const icons=[
 'M3 2L20 19L18 21L2 4ZM22 2L6 21L4 19L19 2Z',
 'M4 3L6 2L21 20L19 22ZM6 7L15 1L22 10L12 14Z',
 'M3 21L7 13L13 8L10 7L5 11L2 9L7 4L6 1L11 3L15 2L20 9L22 21Z',
 'M3 2Q22 4 22 21Q19 9 3 2M4 20L17 5L20 4L19 8Z',
 'M10 5L12 1L14 5L13 18L11 18ZM1 5L12 10L23 5L23 8L12 13L1 8ZM5 22L11 14L13 14L19 22Z',
 'M2 15H22V18H2ZM5 14L12 5L19 14H16L12 9L8 14ZM4 3H11V6H4ZM4 19H9V23H4ZM15 19H20V23H15Z'
];
const buttons=Siege.names.map((n,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg><strong></strong><em>'+n+'</em><small></small><div class="track"><i></i></div>';
 b.onclick=()=>{
  const ids=rosterIds(i);
  if(!ids.length)return;
  // two quick taps on a card take every squad of that kind; the next order goes to all of them
  const twice=i<4&&performance.now()-(b.tapped||0)<350;b.tapped=performance.now();
  if(twice&&started&&ids.length>1){group=ids.slice();tell(ids.length+' squads of '+Siege.names[i].toLowerCase()+' · give one order');marks();return;}
  group=null;marks();think();
  select(ids[(ids.indexOf(selected)+1)%ids.length]);
  if(i>=4){
   const e=pickedEngine();if(started&&!defending&&!state.field&&!e.mobile)look(0,18,85,1.05);else look(e.x,e.z,defending?61:68,.86);aimY=e.y; yaw=defending?pi:0;
  }
 };
 $('cards').append(b);return b;
});
function all(hold){
 for(let i=0;i<6;i++)for(const q of rosterIds(i))Siege.stance(state,q,hold);
 until=0;refresh();
}
$('allHold').onclick=()=>all(true);
$('allGo').onclick=()=>all(false);
$('hold').onclick=()=>{
 Siege.stance(state,selected,!(pickedEngine()?.held??(defending?state.fixed[selected]:state.held[selected])));
 until=0;refresh();
};
$('sound').onclick=async()=>{
 const a=$('music');a.volume=.43;
 if(a.paused){try{await a.play();}catch{$('guide').textContent='Music unavailable';return;}}else a.pause();
 $('sound').setAttribute('aria-pressed',String(!a.paused));
};
let queueSide=0;
function drawQueue(){
 $('queueTitle').textContent='Reinforcements';
 $('queue').querySelector('small').textContent=campaign?campaign.names[queueSide]:queueSide?'Ravenhost':'Merrow';
 const actions=$('dispatch');
 const available=campaign?state.available.filter(r=>r.team===queueSide):[];
 if(actions.side!==queueSide||actions.state!==state||actions.childElementCount!==available.length){
  actions.side=queueSide;actions.state=state;actions.replaceChildren();
  for(const r of available){
   const btn=document.createElement('button');
   btn.textContent='Send '+r.name+' · '+r.count+' troops · '+r.eta+'s';
   btn.onclick=()=>{CampaignBattle.send(state,r);drawQueue();};
   actions.append(btn);
  }
 }
 const rows=$('rows');
 const key=JSON.stringify(state.pending?.filter(r=>r.team===queueSide).map(r=>[r.name,r.count,Math.ceil(r.at-state.time)]));
 if(rows.key===key)return;
 rows.key=key;rows.replaceChildren();
 for(const r of state.pending||[])if(r.team===queueSide){
  const p=document.createElement('p'),b=document.createElement('b');
  p.textContent=r.name;b.textContent=r.count+' troops · '+Math.ceil(r.at-state.time)+'s';
  p.append(b);rows.append(p);
 }
}
$('home').onclick=()=>{deployment();auto=true;dirty=true;$('queue').close();};
$('back').onclick=()=>{$('queue').close();reset();};
$('yield').onclick=()=>{
 if($('yield').textContent==='Surrender'){$('yield').textContent='Confirm surrender';return;}
 Siege.surrender(state,defending);$('queue').close();refresh();
};
function inspect(team){
 if(state.winner)return;
 queueSide=team;$('yield').textContent='Surrender';drawQueue();$('queue').showModal();
}
$('ourQueue').onclick=()=>inspect(0);
$('theirQueue').onclick=()=>inspect(1);
$('done').onclick=()=>$('queue').close();
const damage=[];
const flags=[],tags=[],projected=new T.Vector3();
const lordTags=[],gunTags=[];
// every engine that came with an army carries its own health bar
function gunBars(){for(const e of state.engines){let g=gunTags[e.id];const on=e.mobile&&!e.removed&&e.hp>0&&!planning&&!state.winner;if(!on){if(g)g.hidden=true;continue;}if(!g){g=gunTags[e.id]=document.createElement('div');g.innerHTML='<b></b><span><i></i></span>';$('tags').append(g);}
 g.className='lordtag gun'+(red(e.team)?' foe':'')+(chosen(20+e.id)?' active':'');projected.set(e.x,H(e.x,e.z)+7,e.z).project(camera);const x=(projected.x+1)*innerWidth/2,y=(1-projected.y)*innerHeight/2;g.hidden=Math.abs(projected.z)>1||x<24||x>innerWidth-24||y<62||y>innerHeight-150;if(g.hidden)continue;
 const n=e.type==='bolt'?'Ballista':'Catapult';if(g.firstChild.textContent!==n)g.firstChild.textContent=n;g.style.transform='translate(-50%,-100%) translate('+Math.round(x)+'px,'+Math.round(y)+'px)';const f=g.lastChild.firstChild;f.style.width=Math.round(e.hp)+'%';f.style.background=e.hp<35?'#d2622c':'';g.dataset.hp=Math.round(e.hp);}}
function drawBars(){
 if(cine?.phase){$('tags').hidden=true;return;}gunBars();
 for(const t of[0,1]){const h=state.heroes?.[t];let e=lordTags[t];if(!h){if(e)e.hidden=true;continue;}if(!e){e=lordTags[t]=document.createElement('div');e.className='lordtag'+(t===Number(defending)?'':' foe');e.innerHTML='<b></b><span><i></i></span>';$('tags').append(e);}projected.set(h.x,H(h.x,h.z)+(started?8.6:7),h.z).project(camera);const x=(projected.x+1)*innerWidth/2,y=(1-projected.y)*innerHeight/2;e.hidden=planning||h.hp<=0||Math.abs(projected.z)>1||x<20||x>innerWidth-20||y<62||y>innerHeight-190;if(e.hidden)continue;e.style.transform='translate(-50%,-100%) translate('+Math.round(x)+'px,'+Math.round(y)+'px)';const n='\u265B '+h.name;if(e.firstChild.textContent!==n)e.firstChild.textContent=n;e.lastChild.firstChild.style.width=Math.round(h.hp/h.max*100)+'%';}
 const layer=$('tags');layer.hidden=planning||!!state.winner||defending&&!started&&category(selected)===3;
 if(layer.hidden)return;
 [...Siege.gates.slice(0,state.gates.length).map((z,i)=>({x:0,z,hp:state.gates[i]*100/(state.gateMax?.[i]||100)})),...state.walls].forEach(({x,z,hp},i)=>{
  const el=damage[i]||(damage[i]=document.createElement('div'));
  if(!el.parentNode){el.className='damage';el.append(document.createElement('i'));layer.append(el);}
  projected.set(x,x?7:12,z).project(camera);
  el.hidden=hp<=0||hp>=100||Math.abs(projected.z)>1;
  el.style.transform='translate('+(Math.round((projected.x+1)*innerWidth/2)-25)+'px,'+Math.round((1-projected.y)*innerHeight/2)+'px)';
  el.firstChild.style.width=hp+'%';
 });
 for(const f of flags)if(f)f.hidden=true;
 for(const [id,p] of Object.entries(defending?state.guards:state.targets)){
  if(!p)continue;
  projected.set(p.x,H(p.x,p.z)+.2,p.z).project(camera);
  if(Math.abs(projected.z)>1)continue;
  const f=flags[id]||(flags[id]=document.createElement('span'));
  if(!f.parentNode){f.className='waypoint';layer.append(f);}
  f.hidden=false;
  f.style.transform='translate('+Math.round((projected.x+1)*innerWidth/2)+'px,'+Math.round((1-projected.y)*innerHeight/2-25)+'px)';
 }
 const placed=[],short=innerHeight<520,small=innerWidth<550;
 const groups=Siege.formations(state);
 for(const tag of tags)if(tag)tag.hidden=true;
 const alive=groups.filter(g=>g&&g.alive).sort((a,b)=>Number(chosen(b.q))-Number(chosen(a.q))||a.q-b.q);
 for(const g of alive){
  projected.set(g.x,g.y+3.8,g.z).project(camera);
  if(Math.abs(projected.z)>1)continue;
  const x=Math.round((projected.x+1)*innerWidth/2),base=Math.round((1-projected.y)*innerHeight/2)-18;
  if(x<10||x>innerWidth-10||base<0||base>innerHeight-60)continue;
  const left=Math.max(3,Math.min(innerWidth-55,x-26));
  let y=base;
  // Keep nearby ranks legible without piling every distant label over the gates.
  for(let j=0;j<4&&placed.some(p=>Math.abs(p.x-left)<55&&Math.abs(p.y-y)<19);j++)y-=19;
  if(y<(short?52:60)||y>innerHeight-(small?165:short?105:148)||placed.some(p=>Math.abs(p.x-left)<55&&Math.abs(p.y-y)<19))continue;
  placed.push({x:left,y});
  let tag=tags[g.q];
  if(!tag){
   tag=tags[g.q]=document.createElement('div');
   tag.innerHTML='<b></b><span><i></i></span>';layer.append(tag);
  }
  tag.hidden=false;tag.className='tag'+(red(g.team)?' foe':'')+(chosen(g.q)?' active':'');
  tag.style.transform='translate3d('+left+'px,'+y+'px,0)';
  if(tag.firstChild.textContent!==String(g.alive))tag.firstChild.textContent=g.alive;
  tag.lastChild.firstChild.style.width=g.percent+'%';
  tag.dataset.hp=g.percent;
  {const k=state.skill?.[g.q],w=k&&(k.cast&&g.team!==Number(defending)?'\u26A0 '+Skills.LIST[k.kind].name:k.until>state.time?Skills.LIST[k.kind].name:'')||(()=>{const e=state.elite?.[g.q];return e?.cast&&g.team!==Number(defending)?'\u26A0 '+Vets.LIST[e.kind].name:e&&e.until>state.time?Vets.LIST[e.kind].name:state.pinned?.[g.q]>state.time?'Pinned':'';})();if((tag.dataset.doing||'')!==w)tag.dataset.doing=w;tag.classList.toggle('omen',!!(k&&k.cast&&g.team!==Number(defending)));}
 }
}
function reset(){clearInterval(timer);lens=-1;planning=true;document.body.className='planning';preview();orient(0);choose(approach);until=0;acc=0;state=Siege.create(approach);started=running=false;auto=true;deployment();selected=defending?8:1;$('end').hidden=true;refresh();}
$('again').onclick=reset;
$('engine').onclick=()=>{
 state.mode=({both:'bolt',bolt:'stone',stone:'both'})[state.mode];refresh();
};
let lens=-1;
$('battery').onclick=()=>{
 const list=state.engines.filter(e=>state.mode==='both'||state.mode===e.type);
 const e=list[++lens%list.length];
 look(e.x,e.z,32,.70);aimY=e.y;yaw=e.team?.42:-.34;
 notice=(e.team?'Castle ':'Field ')+(e.type==='bolt'?'ballista':'catapult')+' · '+(e.hp?e.shots+' shots':'Destroyed');
 until=performance.now()+2200;refresh();
};
let timer,remaining=15;
function beginCountdown(){
 clearInterval(timer);
 const deadline=performance.now()+15000;
 remaining=15;
 timer=setInterval(()=>{
  if(planning||state.winner||started){clearInterval(timer);return;}
  remaining=Math.max(0,Math.ceil((deadline-performance.now())/1000));
  if(remaining){showTime();return;}
  clearInterval(timer);
  $('defenseMenu').close();$('queue').close();origin=null;until=0;
  document.body.className='';dirty=rebuild=true;started=running=true;{const d=window.Warbook&&campaign&&Warbook.DOCTRINE[(campaign.looks||[])[+!defending]];if(d){notice=d.name+'! '+d.plus;until=performance.now()+4200}}{let seen=true;try{seen=!!localStorage.getItem('ascension-drawn');}catch{}if(!seen&&state.field){notice='Drag from a squad to draw its march. Gold buttons are skills';until=performance.now()+8000;}}refresh();
 },100);
}
function showTime(){
 const left=started?Math.floor(state.time):remaining;
 $('clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 $('time').classList.toggle('urgent',!started&&left<=5);
 $('due').textContent=left+'s';
}
// the enemy shows what he is about to do; the hint line says what you can do about it
const warned={};
function warn(s){for(const q in s.elite||{}){const k=s.elite[q],c=k.cast;if(!c||k.team===Number(defending)||warned['e'+q]===c.at)continue;warned['e'+q]=c.at;notice='\u26A0 Enemy '+name(Siege.kind(+q),k.team).toLowerCase()+' '+Vets.LIST[k.kind].danger;until=performance.now()+3000;noise('shout',.7);}
 for(const q in s.skill||{}){const k=s.skill[q],c=k.cast;if(!c||k.team===Number(defending)||warned[q]===c.at)continue;warned[q]=c.at;if(performance.now()<until&&k.kind!=='charge'&&k.kind!=='volley')continue;notice='\u26A0 Enemy '+name(Siege.kind(+q),k.team).toLowerCase()+' '+Skills.LIST[k.kind].danger;until=performance.now()+3000;noise(k.kind==='charge'?'horn':'shout',.6);}}
function refresh(){
 if(!running)dirty=rebuild=true;
 const s=state;
 const formations=Siege.formations(s);
 for(const team of [0,1]){
  const n=(s.pending||[]).filter(r=>r.team===team).reduce((n,r)=>n+r.count,0);
  $(team?'theirRes':'ourRes').textContent=n?'+'+n+' incoming':'Reinforcements';
 }
 if($('queue').open)drawQueue();
 $('wave').textContent=started?state.sky==='night'?'Night siege':'Siege':'Starts in';
 $('change').hidden=s.round>1;
 $('engine').hidden=started;
 $('engine').textContent=({both:'Both engines',bolt:'Ballistas',stone:'Catapults'})[s.mode];
 $('blue').textContent=s.score[0];$('red').textContent=s.score[1];
 for(let i=0;i<2;i++)$('health'+i).style.width=s.score[i]/s.initial[i]*100+'%';
 showTime();
 $('autoPosts').textContent=state.modeDefense||'Hybrid';
 $('objective').textContent=(!started?Siege.fronts[s.side].name+' · Tap blue ground to deploy':s.phase+' · '+(s.control?'Keep '+Math.ceil(s.control)+'%':s.gates[0]?'Outer gate '+Math.ceil(s.gates[0])+'%':s.gates[1]?'Inner gate '+Math.ceil(s.gates[1])+'%':s.gates[2]?'Last gate '+Math.ceil(s.gates[2])+'%':'Capture the keep'));

 for(const id of ['overview','autoPosts','savePosts'])$(id).hidden=started||!defending||!!s.field;
 $('hold').hidden=!started&&defending;
 const k=category(selected),e=pickedEngine();
 firstSteps();const guns=lesson()>2&&!!(rosterIds(4).length||rosterIds(5).length);$('cards').classList.toggle('six',!!s.campaign&&guns);$('cards').classList.toggle('four',!!s.campaign&&!guns);paintSkills();warn(s);const side0=Number(defending);
 buttons.forEach((b,i)=>{
  const ids=rosterIds(i),active=k===i;
  const id=active&&ids.includes(selected)?selected:ids[0];
  const hp=id==null?0:i<4?formations[id].percent:s.engines[id-20].hp;
  const count=id==null?0:i<4?formations[id].alive:ids.length;
  const hot=s.hot?.[id]>s.time;
  const holding=i>=4?s.engines[id-20]?.held:defending?s.fixed[id]:s.held[id];
  b.classList.toggle('hot',hot);
  const nerve=i<4&&count?Siege.moraleState(s,id):'';b.dataset.nerve=nerve;
  b.querySelector('small').textContent=!count?'—':nerve?(nerve==='Routing'?'⚑ ':'▼ ')+nerve:hot?'⚔ Fights':holding?'◆ Holding':s.guards[id]||s.targets[id]?'↗ Moving':s.focus?.[id]!=null?'◎ Target':'◇ Ready';
  b.querySelector('strong').textContent=count;
  const foe=s.campaign&&i<4&&Siege.Rules.BEATS[Siege.Rules.TYPE[i]];if(foe&&!b.dataset.vs){b.dataset.vs=1;const v=document.createElement('i');v.className='vs';v.textContent='beats '+foe;b.querySelector('em').append(v);}
  b.querySelector('.track i').style.width=hp+'%';
  b.querySelector('.track i').classList.toggle('low',hp<=30);
  b.disabled=!ids.length;b.hidden=i>3&&!!s.campaign&&(!ids.length||lesson()<3);b.setAttribute('aria-pressed',String(active));
  if(i<4&&!b.dataset.named){b.dataset.named=1;b.querySelector('em').firstChild.nodeValue=name(i,side0);}
  b.setAttribute('aria-label',Siege.names[i]+', '+ids.length+' groups, '+hp+'% health');
 });
 const ids=rosterIds(k);
 const label=(k<4?name(k,Number(defending)):Siege.names[k])+(ids.length>1&&ids.includes(selected)?' '+(ids.indexOf(selected)+1)+'/'+ids.length:'');
 const hp=e?e.hp:(formations[selected]?.percent||0);
 const held=e?e.held:defending?s.fixed[selected]:s.held[selected];
 const assigned=defending?s.guards[selected]:s.targets[selected];
 const status=!hp?'Defeated':s.hot?.[selected]>s.time?'Engaging':held?'Holding':e?e.way?'Rolling':e.aim?'Target marked':'Range '+e.range:s.engaged[selected]?'Engaging':assigned?'Moving':k===3?defending?'Wall · 40':'Range 32':defending?'Guarding':Siege.routes[s.orders[selected]];
 const side=+defending,gift=s.campaign&&s.lords[side];$('ability').hidden=!gift||!started||lesson()<3;
 if(gift){const a=Siege.Rules.ABILITY[gift];$('ability').textContent=s.spent[side]?a.label+' used':'♛ '+a.label;$('ability').disabled=s.spent[side];const wait=!s.spent[side]&&Siege.rallyIdle(s,side);$('ability').classList.toggle('wait',wait);$('ability').classList.toggle('now',gift==='rally'&&!s.spent[side]&&!wait);if(gift==='rally'&&!s.spent[side]&&!wait)$('ability').textContent='\u265B Rally now!';}
 for(;(s.breaks?.length||0)>seenBreaks;seenBreaks++){const k=s.breaks[seenBreaks],own=k.team===side,at=s.lines?.[k.q];until=performance.now()+2600;slow=performance.now()+700;if(at)moment(at.x,at.z,true);horn();notice=((own?'Your ':'Enemy ')+name(Siege.kind(k.q),k.team).toLowerCase()+(own?' break and run!':' break and run!'));}
 for(;(s.traps?.length||0)>seenTraps;seenTraps++){const k=s.traps[seenTraps];if(seenTraps>5)continue;until=performance.now()+3200;notice=k.team===side?'Your '+name(Siege.kind(k.q),k.team).toLowerCase()+' are surrounded: they fight to the last man':'Surrounded, the enemy '+name(Siege.kind(k.q),k.team).toLowerCase()+' will not run. Leave them a way out';}
 {const h=whereIs('lord'),b=$('lord');b.hidden=!started||!h||h.hp<=0||!!s.winner||lesson()<3;if(!b.hidden){const n='\u265E '+h.name.replace(/^(Lord|Lady|Sir|King|Queen|Duke|Duchess) /,'').split(' ')[0];if(b.firstChild.textContent!==n)b.firstChild.textContent=n;b.lastChild.firstChild.style.width=Math.round(100*h.hp/h.max)+'%';b.setAttribute('aria-pressed',String(rider));}}
 $('challenge').hidden=!s.heroes||!Hero.mayCall(s);lordTag(s);
 $('hold').disabled=!hp;$('hold').textContent=held?'Engage':'Hold';
 $('hold').setAttribute('aria-pressed',String(!!held));
 $('unit').textContent=label;$('orders').textContent=status;
 $('guide').textContent=performance.now()<until?notice:label+' · '+status+' · '+hp+'% HP';
 if(!started&&defending&&category(selected)===3&&performance.now()>=until)$('guide').textContent=label+' · Tap a gold wall or tower';
 if(!s.field&&!planning&&!started&&defending&&performance.now()>=until&&selected<20){
  $('guide').textContent=label+' · '+(state.modeDefense==='Automatic'?'Auto · Tap Automatic to edit':state.pins[selected]?'Pinned':category(selected)===3?'Gold post or amber strip':'Courtyard or amber strip');
 }
 if(s.field){
  if(performance.now()>=until)$('guide').textContent=label+' · '+(!started?'Tap tinted ground':held?'Holding':s.hot[selected]>s.time?'Engaging':e?'Range '+e.range:k===3?'Range 32':assigned?'Moving':'Advance');
  if(started)$('wave').textContent=s.land?.sky&&Land.SKY[s.land.sky].name||s.field.biome;
 }
 $('score').classList.toggle('reverse',defending);
 if(s.winner){
  running=false;$('result').textContent=s.winner;
  $('queue').close();
  $('result').textContent=s.surrendered?s.winner:defending?(s.winner==='Keep captured'?'City lost':'City defended'):s.winner;
  $('summary').textContent=s.score[0]+' attackers left · '+s.score[1]+' defenders left';
  $('losses').textContent='Gate strength '+s.gates.map(Math.ceil).join('% / ')+'% · '+s.engines.filter(e=>e.team&&!e.removed&&e.hp>0).length+' of '+s.engines.filter(e=>e.team&&!e.removed).length+' platforms intact';
  $('again').textContent='New battle';$('end').querySelector('small').textContent=s.field?'Field trial':'Siege trial';
  if(s.field){$('result').textContent=s.surrendered?(defending?'Ravenhost surrendered':'Merrow surrendered'):s.winner;$('losses').textContent='Field battle · '+s.field.biome;}
  if(campaign){
   const outcome=CampaignBattle.result(s,campaign);
   $('result').textContent=outcome.won?'Victory':'Defeat';
   const d=CampaignBattle.deeds(s,campaign),many={infantry:'Infantry',archers:'Archers',cavalry:'Cavalry'};
   $('summary').textContent=Object.keys(d.kinds).map(k=>many[k]+' '+d.kinds[k].left+' of '+d.kinds[k].from).join(' · ');
   $('losses').textContent=[d.best?'Best squad: '+Siege.names[Siege.kind(d.best.squad)].toLowerCase()+', '+d.best.felled+' enemies down':'',d.broke?d.broke+(d.broke>1?' enemy squads broke':' enemy squad broke')+' and ran':'',d.ran?d.ran+' of yours ran':''].filter(Boolean).join(' · ');
   {let w=$('why');if(!w){w=document.createElement('p');w.id='why';$('summary').before(w);}w.textContent=CampaignBattle.why(s,campaign);}
   $('again').textContent='Return to campaign';
   $('again').onclick=()=>host.complete(outcome);
   $('end').querySelector('small').textContent={fort:'Castle',den:'Monster den',camp:'Bandit camp'}[campaign.kind]||(campaign.kind?campaign.kind[0].toUpperCase()+campaign.kind.slice(1):'Field battle');
  }
  $('end').hidden=false;
 }
 if($('tactical').offsetWidth)mini();
}
$('lord').onclick=()=>{if(rider){rider=false;Hero.home(state,Number(defending));tell('Your lord goes back to his men');refresh();return;}pickLord();const h=whereIs('lord');if(h&&!state.field)look(h.x,h.z,Math.min(dist,70),pitch);};
$('challenge').onclick=()=>{const e=state.heroes[state.foe],r=Hero.call(state,Number(defending));if(r==='refused'){noise('shout',1);tell(e.name+' will not come out! His men mutter and lose heart');}};
// a name that is too long for its banner is cut between words, never inside one
function shortName(n){if(n.length<=12)return n;const w=n.split(' ').filter((x,i,l)=>l.length<2||!/^(Lord|Lady|Sir|King|Queen|The)$/i.test(x));let o=w[0];for(const x of w.slice(1)){if((o+' '+x).length>12)break;o+=' '+x}return o.slice(0,12)}
function lordTag(s){if(s.heroes&&$('challenge').hidden===false){const e=s.heroes[s.foe];if($('challenge').dataset.n!==e.name){$('challenge').dataset.n=e.name;$('challenge').textContent='\u2694 Duel '+e.name.split(' ').slice(-2)[0].slice(0,10);}}}
$('ability').onclick=()=>{if(Siege.rallyIdle(state,+defending)&&!state.spent[+defending]){tell('Not yet. Rally your men when their line breaks');return;}if(Siege.power(state,+defending))tell(Siege.Rules.ABILITY[state.lords[+defending]].say);};
// pause, normal and double speed: orders can be given while the fight stands still
let pace=1,slow=0;
$('chase').onclick=()=>{auto=true;aimY=state.field?0:1;fond=1;dirty=true;};
const paintEffects=()=>{$('effects').textContent='Effects: '+(lite?'light':'full');};paintEffects();$('effects').onclick=()=>{lite=!lite;closeAt=lite?0:83;sluggish=-9999;try{localStorage.setItem('ascension-effects',lite?'light':'full');}catch{}paintEffects();};
function setPace(n){pace=n;for(const b of $('pace').querySelectorAll('[data-pace]'))b.setAttribute('aria-pressed',String(+b.dataset.pace===n));dirty=true;refresh();}
for(const b of $('pace').querySelectorAll('[data-pace]'))b.onclick=()=>setPace(+b.dataset.pace);
function horn(){try{const p=JSON.parse(localStorage.getItem('ascension-sound')||'{}');if(p.muted)return;const A=window.AudioContext||window.webkitAudioContext,c=horn.c||(horn.c=new A()),t=c.currentTime,g=c.createGain();g.connect(c.destination);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.12);g.gain.setValueAtTime(.16,t+.8);g.gain.linearRampToValueAtTime(0,t+1.3);for(const[f,k]of[[147,'sawtooth'],[220,'triangle']]){const o=c.createOscillator();o.type=k;o.frequency.setValueAtTime(f*.94,t);o.frequency.linearRampToValueAtTime(f,t+.15);o.connect(g);o.start(t);o.stop(t+1.35)}}catch{}}
let lastClose=false,last=0,acc=0,ui=0,elapsed=0;
const meter=params.has('perf')?document.createElement('output'):null;
let prevFrame=0;
const intervals=[];
if(meter){
 meter.style.cssText='position:fixed;top:22%;left:4px;background:#07121edb;color:white;padding:6px;pointer-events:none;z-index:100;font:12px monospace';
 document.body.append(meter);
}
// where to look: the fighting, your chosen squad, and if nobody fights yet the ground between the two armies
let fond=1,left=0,sluggish=0;
function frame(s){
 const own=[],foe=[];for(const [q,l] of Object.entries(s.lines||{}))if(!s.rout[q])(l.team===Number(defending)?own:foe).push({x:l.x,z:l.z,q:+q});
 if(!own.length||!foe.length)return{x:tx,z:tz,d:dist};
 const near=(a,L)=>L.reduce((b,o)=>{const d=Math.hypot(o.x-a.x,o.z-a.z);return d<b.d?{d,o}:b;},{d:1e9});
 let set=[];for(const a of own){const n=near(a,foe);if(n.d<17)set.push(a,n.o);}
 const fighting=set.length>0;if(!fighting){const best=own.map(a=>[near(a,foe),a]).sort((a,b)=>a[0].d-b[0].d)[0];set=[...own,best[0].o];}
 const pick=own.find(o=>o.q===selected);if(pick&&set.every(o=>Math.hypot(o.x-pick.x,o.z-pick.z)<44))set.push(pick);
 if(fighting){const a=set.find(o=>o.q===selected)||set[0];set=set.filter(o=>Math.hypot(o.x-a.x,o.z-a.z)<27);}               // two fights far apart: stay with the one you chose
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const o of set){x0=Math.min(x0,o.x);x1=Math.max(x1,o.x);z0=Math.min(z0,o.z);z1=Math.max(z1,o.z);}
 const wide=(x1-x0+15)/(1.2*camera.aspect),deep=(z1-z0+14)*(camera.aspect<1?1.25:1.35);
 return{x:(x0+x1)/2,z:(z0+z1)/2,d:T.MathUtils.clamp(Math.max(wide,deep)*fond,camera.aspect<1?40:38,camera.aspect<1?112:104)};
}
// after you moved the camera yourself it comes back when you leave it alone; a slow phone gets lighter effects by itself
function watch(now,dt){
 if(auto||fingers.size)left=now;else if(now-left>(state.field?9000:12000)){auto=true;aimY=state.field?0:1;}   // sieges too: tapping a card must not leave you looking at an empty field
 $('chase').hidden=auto;
 if(!lite||softer<2){sluggish+=dt>.055?1.6:dt>.037?1:-1.5;sluggish=Math.max(0,sluggish);if(sluggish>45&&softer<2){softer++;sluggish=0;if(window.Ease)Ease.setSoft(softer);resize();}else if(sluggish>110&&!lite){lite=true;closeAt=0;paintEffects();}}
}
function render(now){
 if(meter&&running){
  if(prevFrame)intervals.push(now-prevFrame);
  prevFrame=now;
  if(intervals.length>=20){
   const fps=20000/intervals.reduce((a,b)=>a+b,0);
   meter.textContent=fps.toFixed(1)+' FPS · p95 '+Math.round(intervals.sort((a,b)=>a-b)[18])+' ms';
   intervals.length=0;
  }
 }else prevFrame=0;
 const dt=Math.min(.12,(now-last)/1000);last=now;
 if(!dirty&&!running){
  if(until&&now>=until){until=0;refresh();}
  requestAnimationFrame(render);return;
 }
 dirty=false;
 if(running)elapsed+=dt*pace;
 if(planning){
  const span=$('compass').getBoundingClientRect().width;
  const scale=180/Math.max(1,span);
  overhead.left=-(overhead.right=innerWidth*scale/2);
  overhead.bottom=-(overhead.top=innerHeight*scale/2);
  overhead.updateProjectionMatrix();
 }
 if(running){
  const calmly=slowly(performance.now())?.18:1;stage(now,dt);
  if(now>=frozen)acc+=dt*(cine?(performance.now()<(cine.stop||0)?0:cine.rate):performance.now()<slow?Math.min(pace,.3):pace*calmly);
  while(acc>=1/30&&!state.winner){Siege.tick(state,1/30);acc-=1/30;}
  events(state);coach(state);hum(state);watch(now,dt);
  if(path||drag);   // the camera never moves while a finger gives an order
  else if(auto&&state.field){
   const g=frame(state),hit=punch&&now<punch.until?punch:null,f=1-Math.exp(-dt*(hit?6:1.7));if(!hit)punch=null;
   const D=hit?Math.max(40,g.d*.68):g.d,X=hit?g.x*.3+hit.x*.7:g.x,Z=(hit?g.z*.3+hit.z*.7:g.z)+(camera.aspect<1?D*.15:D*.05)*Math.cos(yaw);
   tx+=(X-tx)*f;tz+=(Z-tz)*f;dist+=(D-dist)*f;pitch+=((hit?.68:.86)-pitch)*f;
  }else if(auto&&defending){
   const z=state.units.some(u=>!u.team&&u.hp>0&&u.zone===2)?-48:state.units.some(u=>!u.team&&u.hp>0&&u.zone===1)?-18:4;const D=camera.aspect<1?88:80;tz+=(z-(camera.aspect<1?9:3)-tz)*dt;dist+=(D-dist)*dt;pitch+=(.93-pitch)*dt;
  }else if(auto){
   const t=state.time;
   const f=1-Math.exp(-dt*1.45);
   const inner=!state.gates[0]&&state.units.some(a=>!a.team&&a.hp>0&&a.zone>0);
   const final=state.units.some(u=>!u.team&&u.hp>0&&u.zone===2);
   tx+=(0-tx)*f;
   tz+=((final?-53:inner?Math.max(-33,-7-(t-33)*1.12):Math.max(4,64-t*3.35))-tz)*f;
   dist+=((t<18?(camera.aspect<1?Math.max(96,62/camera.aspect):96):inner?74:86)-dist)*f;
   pitch+=((t<16?.54:.97)-pitch)*f;
   yaw+=(t<18?-.012:.014)*dt;
  }
 }
 shake=calm?0:shake*Math.exp(-dt*6);const sx=shake>.02?Math.sin(now*.061)*shake*dist*.008:0,sy=shake>.02?Math.sin(now*.083+1)*shake*dist*.007:0;
 camera.position.set(tx+sx+dist*Math.sin(yaw)*Math.cos(pitch),aimY+sy+dist*Math.sin(pitch),tz+dist*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(tx+sx,aimY+sy,tz);if(cine?.phase)film(now);
 const close=(cine?.phase?0:dist)<=closeAt;
 if(running||rebuild||close!==lastClose){
 lastClose=close;rebuild=false;
 for(const mesh of troops)mesh.count=0;
 for(const [id,p] of Object.entries(defending?state.guards:state.targets)){
  const q=Number(id);
  if(p){
   const size=5+Math.sin(elapsed*4)*.42;
   const y=H(p.x,p.z);put(marker,p.x,y+.11,p.z,size,size,1,0xffda52,-pi/2);
   put(men,p.x,y+2,p.z,.11,4,.11,oak);put(men,p.x+1,y+3.6,p.z,2,1,.16,gold);
  }
 }

 overlays();scenery(state,elapsed);showBattery(state);if(crowd){crowd.clear();riders.clear();poles3.clear();}if(!planning)soldiers(state);if(cine?.phase)drawDuel();weather(planning?null:state.land,elapsed);if(crowd){crowd.done();riders.done();poles3.done();}
 for(const mesh of troops){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
 }
 if(!running&&!planning){if($('tactical').offsetWidth)mini();$('follow').setAttribute('aria-pressed',String(auto));}
 if(path)drawPath();
 if(running&&(now-ui>160||state.winner)){ui=now;refresh();}
 moon.value=!planning&&state.sky==='night'?1:0;
 scene.fog.density=planning||defending&&!started?.0008:state.field?(cine?.phase?.011:state.land?.sky==='fog'?.0085:state.land?.sky==='sand'?.006:.0017):cine?.phase?.009:.0022;
 kitFog.c.value.copy(scene.fog.color).convertLinearToSRGB();kitFog.d.value=scene.fog.density;if(kitNear!=null)kitSwap(planning?200:dist);
 if(crowd){const U=K.uniforms(),g=planning?'clear':state.sky;U.mistOn.value=0;U.tm.value=running?elapsed%3600:U.tm.value;U.px.value=renderer.getPixelRatio();U.night.value=g==='night'?.8:0;U.day.value.set(g==='dusk'?1.08:1,g==='dusk'?.9:1,g==='dusk'?.76:.98);}
 renderer.render(scene,planning?overhead:camera);drawBars();requestAnimationFrame(render);
}
if(campaign){
 $('back').hidden=true;$('change').disabled=true;
 for(const [i,id] of ['ourQueue','theirQueue'].entries())$(id).querySelector('small').textContent=shortName(campaign.names[i]);
 if(campaign.city){$('source').value='0';preview();}
 else{
  const {x,y,biome}=campaign;
  mapTile(Encounter.location(worldMap,x,y)||examples[biome]||examples.plains);
 }
 defending=campaign.defending;approach=campaign.side;
 $('deploy').click();host.ready();
}else{preview();refresh();}
requestAnimationFrame(render);
})();
