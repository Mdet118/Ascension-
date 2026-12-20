(()=>{
'use strict';
const $=id=>document.getElementById(id),T=THREE,cv=$('world');
let renderer;
try{renderer=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});}
catch{document.body.textContent='This siege requires WebGL. Try opening the link in Safari or Chrome with graphics acceleration enabled.';return;}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.3,410),pi=Math.PI;
const sky=0xd2dcd4;
scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.0036);
scene.add(new T.HemisphereLight(0xfff7df,0x9da4bb,1.65));
const sun=new T.DirectionalLight(0xffe0aa,2.2);sun.position.set(-72,110,63);scene.add(sun);
let seed=616;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const box=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,7),round=new T.CylinderGeometry(.5,.5,1,12);
const d=new T.Object3D(),paint=new T.Color(),stone=0x9d9280,slate=0x414655,oak=0x573623,gold=0xf1b952;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-110,right:110,top:116,bottom:-116,near:1,far:245});
sun.shadow.normalBias=.085;sun.shadow.bias=-.0003;
const solid=new T.MeshLambertMaterial({flatShading:true}),lit=new T.MeshBasicMaterial();
function batch(geo,n,mat=solid){
 const m=new T.InstancedMesh(geo,mat,n);m.castShadow=m.receiveShadow=mat===solid;m.frustumCulled=false;m.count=0;scene.add(m);return m;
}
const blocks=batch(box,12500),towers=batch(round,340),spires=batch(cone,1800),lights=batch(box,1200,lit);
const shadows=batch(new T.CircleGeometry(.5,10),1300,new T.MeshBasicMaterial({transparent:true,opacity:.29,depthWrite:false,color:0x151827}));
function put(m,x,y,z,w,h,l,c,rx=0,ry=0,rz=0){
 d.position.set(x,y,z);d.rotation.set(rx,ry,rz,'YXZ');d.scale.set(w,h,l);d.updateMatrix();
 m.setMatrixAt(m.count,d.matrix);m.setColorAt(m.count++,paint.set(c));
}
const cube=(...a)=>put(blocks,...a);
const shade=(x,z,w,h)=>put(shadows,x,.035,z,w,h,1,0xffffff,-pi/2);
const map=document.createElement('canvas');map.width=map.height=1024;
const ctx=map.getContext('2d');ctx.fillStyle='#899055';ctx.fillRect(0,0,1024,1024);
for(let i=0;i<85000;i++){
 ctx.fillStyle=rand()<.52?'#dfb45b20':'#26291525';const r=rand()**5*16+1;
 ctx.fillRect(rand()*1024,rand()*1024,r,r*.62);
}
const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(6,6);
const ground=new T.Mesh(new T.PlaneGeometry(500,500),new T.MeshLambertMaterial({map:tex}));
ground.receiveShadow=true;ground.rotation.x=-pi/2;scene.add(ground);
for(let i=0;i<116;i++){
 const a=rand()*pi*2,r=176+rand()*71;
 put(spires,r*Math.cos(a),-2,r*Math.sin(a),48+rand()*42,25+rand()*55,67,rand()<.5?0x636e69:0x5c6550);
}
for(let i=0;i<360;i++){
 const x=rand()*260-130,z=rand()*258-158,h=1.8+rand()*5;
 if(Math.abs(x)<67&&z>-108&&z<65)continue;
 shade(x+1,z,4,2.8);cube(x,h*.26,z,.45,h*.49,.45,oak);
 for(let j=0;j<3;j++)put(spires,x,h*(.41+j*.2),z,h*(.67-j*.09),h*.65,h*(.67-j*.09),[0x374831,0x465834,0x526637][j]);
}
for(let i=-82;i<76;i++){
 const width=i>0?8:10;
 cube(0,-.05,i,width+rand()*.9,.125,1.15,rand()<.5?0xae936b:0xb49a72);
 for(let j=0;j<5;j++)cube((rand()-.5)*(width+2),.022,i+rand(),.15+rand()*.62,.02,.15+rand()*.35,0x988260);
}
cube(0,0,-7,85,.04,4,0xaf946e);
cube(0,0,-47,47,.042,5,0xaf946e);
function wall(x,z,len,side=false){
 cube(x,2.5,z,side?2.5:len,5,side?len:2.5,stone);
 cube(x,4.7,z,side?2.8:len,.33,side?len:2.8,0x766c61);
 for(let i=0;i<len;i+=2){
  const a=i-len/2+.5;
  cube(x+(side?1:a),5.43,z+(side?a:.96),side?.58:1.08,.9,side?1.08:.58,stone);
 }
 for(let i=0;i<len-1;i+=4){
  const a=i-len/2+1;
  cube(x+(side?0:a),2,z+(side?a:0),side?3.2:.7,4.2,side?.7:3.2,0x827969);
 }
}
function tower(x,z,h,w){
 shade(x+1,z,w*1.7,w*1.4);
 put(towers,x,h/2,z,w,h,w,stone);
 for(const y of [.35,h-1,h])put(towers,x,y,z,w+.6,.47,w+.6,0x756b63);
 for(let i=0;i<12;i++){
  const a=i*pi/6,X=x+Math.sin(a)*w/2,Z=z+Math.cos(a)*w/2;
  cube(X,h+.57,Z,.69,.85,.66,stone,0,a);
  if(i%2===0)cube(X,h-2.5,Z,.22,1,.2,0x302925,0,a);
 }
 const roof=w*1.17;
 for(let j=0;j<3;j++)put(spires,x,h+roof*(.47+j*.12),z,w*(1.2-j*.26),roof*(1-j*.2),w*(1.2-j*.26),[0x273548,0x36475d,0x44566b][j]);
 put(towers,x,h+roof+.25,z,.56,.7,.56,gold);
 cube(x,h-3.4,z+w*.5,.98,3.68,.14,0xa52320);
 put(lights,x,h-3,z+w*.5+.1,.6,.6,.09,gold,0,0,.785);
 h+=roof-4.5;
 cube(x,h+5.18,z,.1,2,.1,oak);
 cube(x+.91,h+5.65,z,1.85,.94,.1,0xb6281b);
}
// Independent curtain walls, broad gatehouses and a taller inner citadel.
function ring(w,z,back,inner){
 const h=inner?15:10;
 for(const a of [-1,1]){
  wall(a*(w+4.5)/2,z,w-4.5);
  wall(a*w,(back+z)/2,z-back,true);
  if(inner){
   cube(a*(w+4.5)/2,4,z,w-4.5,8,2.5,stone);
   cube(a*w,4,(back+z)/2,2.5,8,z-back,stone);
   for(let i=5;i<w;i+=2)cube(a*i,8.45,z+1,1,.9,.7,stone);
  }
  tower(a*w,z,h+2,7);tower(a*w,back,h+3,7);
  tower(a*7.35,z,h+2,6.6);
  for(let k=z-22;k>back+5;k-=22)tower(a*w,k,h,6);
  if(!inner){
   tower(a*41,z,h,6);
   cube(26*a,2.48,-3.5,3,.44,8.65,0x867568,-.62);
  }
  for(let k=12;k<w-2;k+=8){
   cube(a*k,inner?5:3.1,z+1.38,1.5,inner?5:3,.14,0x921b1c);
   put(lights,a*k,inner?5.5:3.5,z+1.47,.77,.77,.1,gold,0,0,.785);
  }
 }
 wall(0,back,w*2);
 cube(0,(h+4.5)/2,z,10,h-4.5,4,stone);
 cube(0,h-.4,z,11,.52,4.8,0x73645b);
 for(let x=-4;x<=4;x+=2){
  cube(x,h+.44,z+1.9,1,.92,.72,stone);
  put(lights,x,h-2,z+2.06,.45,1.2,.1,gold);
  cube(x,4.44,z+1.2,.21,1.1,.21,0x302822);
 }
 cube(0,6.25,z+2.1,2,2,.24,0x922029,0,0,.785);
 put(lights,0,6.25,z+2.25,1,1,.1,gold,0,0,.785);
}
ring(54,0,-98,false);ring(29,-36,-86,true);
function house(x,z,w,h,l){
 shade(x+.9,z,w*1.68,l*1.42);
 cube(x,h*.5,z,w,h,l,rand()<.56?0xd8bd8c:0xb9a281);
 for(const a of [-1,1]){
  const color=rand()<.65?0x814332:0x594247;
  cube(x+a*w*.26,h+w*.165,z,w*.72,.26,l+.68,color,0,0,-a*.61);
  for(let v of [-1,1])cube(x+a*w*.38,h*.52,z+v*l*.37,.24,h,.23,oak);
  cube(x+a*w*.435,h/2,z,w*.075,h+.23,l+.16,oak);
  cube(x,h/2,z+a*l*.46,w+.16,h,.23,oak);
  for(let j=1;j<=2;j++)put(lights,x+a*(w*.5+.02),h*.59,z+(j-1.5)*l*.4,.1,.77,.56,rand()<.35?gold:0x33221a);
 }
 cube(x,h*.78,z,w+.1,.15,l+.13,oak);cube(x+w*.25,h+.78,z-l*.24,.56,2.52,.66,stone);
}
for(const a of [-1,1]){
 for(let i=0;i<5;i++)for(let j=0;j<12;j++){
  if(i<3&&j>=3)continue;
  house(a*(20+i*6.3),-13-j*6.9,4.5+rand(),3.1+rand()*3.4,4.9+rand());
 }
 for(let j=0;j<3;j++)house(a*21,-52-j*6.7,6,5,5.3);
 for(let j=0;j<4;j++){
  const x=a*16,z=-12-j*5;
  cube(x,2.8,z,.14,5.6,.14,oak);cube(x+a*.9,4.65,z,1.8,1.9,.12,0xb12b21);
  put(lights,x+a*.9,4.65,z+.08,.88,.88,.08,gold,0,0,.785);
 }
}
cube(0,9,-74,26,18,14,stone);cube(0,3,-66.9,5,6,.4,oak);
for(const a of [-1,1]){
 tower(a*12,-69,21,8);tower(a*9,-79,25,7);
 cube(a*5,12,-66.8,2.4,10,.3,0x99232a);
 for(let j=0;j<3;j++)put(lights,a*2,9+3*j,-66.9,.8,1.8,.26,gold);
 tower(a*18,-79,16,6);
}
tower(0,-75,31,11);
const portal=batch(box,60),stairs=batch(box,100),effects=batch(cone,150,lit),smoke=batch(new T.IcosahedronGeometry(.5),150,new T.MeshBasicMaterial({transparent:true,opacity:.35,depthWrite:false}));
function scenery(s,t){
 Siege.gates.forEach((z,k)=>{
  if(s.gates[k]){
   for(let i=-4;i<=4;i++)put(portal,i,2.26,z+.2,.97,4.55,.91,i%2?0x683817:0x7d4826);
   for(const y of [.62,2,3.9])put(portal,0,y,z+.71,9,.28,.18,0x343136);
  }else for(let i=-4;i<=4;i++)put(portal,i,.1,z+i%3,.87,.24,2.5,oak,0,i*.35);
 });
 for(let side of [-1,1]){
  const start=s.ladders[side+1];if(!start)continue;
  const a=Math.min(1,(s.time-start)/1.25),tilt=.92*a;
  for(let k=-1;k<=1;k++){
   const x=26*side+k*2.6;
   for(const u of [-.68,.68])put(stairs,x+u,3.2*Math.sin(tilt),4-3.2*Math.cos(tilt),.16,.16,6.4,oak,tilt);
   for(let j=1;j<12;j++)put(stairs,x,j*.53*Math.sin(tilt),4-j*.53*Math.cos(tilt),1.45,.12,.14,0xd39a54);
  }
 }
 for(let q=0;q<8;q++){
  const group=s.units.filter(u=>u.hp>0&&u.squad===q);
  if(!group.length)continue;
  const u=group[Math.floor(group.length/2)];
  const bx=u.x,by=u.y,bz=u.z;
  put(men,bx,by+1.88,bz,.071,4,.071,oak);
  put(men,bx+.79,by+3.35,bz,1.61,.95,.095,0x1347b2,0,.08*Math.sin(t*3));
  put(men,bx+.77,by+3.35,bz+.055,.48,.48,.15,chosen(q)?gold:0xdce6ee,0,0,.785);
 }
 for(let j=0;j<8;j++){
  if(j>=6&&s.gates[j-6])continue;
  const x=[-20,26,-39,39,21,-21,4,-4][j],z=[-13,-27,-47,-13,-52,-59,1,-35][j],h=j>=6?.1:6;

  for(let k=0;k<12;k++){
   const v=(t*.21+k/12)%1;
   put(smoke,x+v*4+Math.sin(k*97),h+v*14,z,1+v*5,2+v*4,2+v*4,0x403e3b);
   put(effects,x+Math.cos(k*3.9),h+.44,z+Math.sin(k*3.9),1.15,3.4+2*Math.sin(t*7+k*5),1.3,k%2?0xfe6415:0xffba34);
  }
 }
}
const men=batch(box,5200),helms=batch(round,420),spots=batch(new T.CircleGeometry(.5,8),410,new T.MeshBasicMaterial({color:0x19150d,opacity:.43,transparent:true,depthWrite:false}));
const glints=batch(box,1500,lit),focus=batch(new T.RingGeometry(.49,.57,16),250,lit);
const troops=[men,helms,spots,glints,focus,portal,stairs,effects,smoke];
function soldiers(s){
 for(const u of s.units){
  const a=u.angle,c=Math.cos(a),sn=Math.sin(a),x=u.x,z=u.z;
  const color=u.team?0xc72d20:0x135dc9;
  const y=u.y+(u.stage==='wall'?.08:0);
  if(u.hp<=0){
   if(s.time-u.fell<12)put(men,x,y+.11,z,.59,.26,1.42,color,0,a);
   continue;
  }
  if(dist>83){
   put(men,x,y+.84,z,.74,1.36,.55,color,0,a);
   put(men,x,y+1.59,z,.54,.41,.54,u.team?0x54484a:0xb4cde1,0,a);
   put(men,x+.42*c,y+1.34,z-.42*sn,.085,1.68,.085,u.bow?oak:0xe3d7b9,.32+u.swing*2,a);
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
   body(v*.34,climb?1.42+v*step:1.06,v*.05,.19,.51,.3,0x596374,climb?.3:-.3);
  }
  body(0,.91,0,.62,.72,.45,color);
  body(0,.78,0,.64,.095,.47,0x3b2519);
  body(0,1.38,0,.375,.37,.36,0xb27a51);
  put(helms,x,y+1.59,z,.51,.27,.51,u.team?0x575963:0xa3afbb);
  body(0,1.73,0,.12,.14,.42,color);
  if(!climb){
   if(!u.bow){
    body(-.29,1,.36,.58,.76,.12,color);body(-.29,1,.43,.115,.64,.04,gold);
    body(.48,1.34-hit*.24,.39+hit*.37,.077,1.24,.087,0xc3d3da,.38+hit*1.43);
   }else{
    body(-.4,1.17,.44,.075,1.33,.08,oak,.12);
    body(.22,1.1,-.32,.23,1,.21,0x56351a,-.33);
   }
  }
 }
 for(const v of s.arrows){
  const a=v.life/v.total,b=v.b,dx=b.x-v.x,dz=b.z-v.z;
  put(glints,v.x+a*dx,v.y+(b.y+1-v.y)*a+16*a*(1-a),v.z+a*dz,.07,.07,1.54,0xffe0a0,Math.atan2(32*a-16+v.y-b.y-1,Math.hypot(dx,dz)),Math.atan2(dx,dz));
 }
 for(const v of s.flashes)for(let j=0;j<3;j++)
  put(glints,v.x+Math.cos(j*2)*v.t*3,v.y+(.14-v.t)*3,v.z+Math.sin(j)*v.t*3,.08,.38,.08,0xffcf51,0,0,j);
}
let state=Siege.create(),selected=1,started=false,running=false,speed=1,auto=true;
let yaw=.14,pitch=.52,dist=112,tx=0,tz=4;
function deployment(){yaw=.14;pitch=.52;dist=camera.aspect<1?Math.max(128,80/camera.aspect):123;tx=0;tz=9;}
function resize(){
 renderer.setPixelRatio(Math.min(1.35,devicePixelRatio,Math.sqrt(1600000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;
 camera.fov=camera.aspect<1?64:47;camera.updateProjectionMatrix();if(!started&&auto)deployment();
}
resize();addEventListener('resize',resize);
function look(x,z,r,p=.59){tx=T.MathUtils.clamp(x,-60,60);tz=T.MathUtils.clamp(z,-97,58);dist=r;pitch=p;auto=false;}
$('follow').onclick=()=>{auto=true;yaw=.14;if(!started)deployment();};
$('fit').onclick=()=>{look(0,-19,Math.max(211,112/camera.aspect),1.22);yaw=0;};
$('gate').onclick=()=>{look(0,state.gates[0]?1:-35,47,.61);yaw=.24;};
$('keep').onclick=()=>{look(0,-57,73,.87);yaw=-.23;};
const fingers=new Map(),ray=new T.Raycaster(),groundPlane=new T.Plane(new T.Vector3(0,1,0),0);
const marker=batch(new T.RingGeometry(.86,1,32),10,lit);
troops.push(marker);
let origin=null,lastSpan=0,lastAngle=0,notice='',until=0;
function project(e){
 ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);
 return ray.ray.intersectPlane(groundPlane,new T.Vector3());
}
function select(i){selected=i;until=0;refresh();}
function command(e){
 const p=project(e),v=new T.Vector3();
 let nearest=Infinity,which=-1;
 for(const a of state.units){
  if(a.team||a.hp<=0)continue;
  v.set(a.x,a.y+.9,a.z).project(camera);
  if(v.z>1||v.z< -1)continue;
  const delta=Math.hypot((v.x+1)*innerWidth/2-e.clientX,(1-v.y)*innerHeight/2-e.clientY);
  if(delta<nearest){nearest=delta;which=a.squad;}
 }
 if(nearest<14){select(which);return;}
 if(!p)return;
 let accepted=0;
 for(let q=0;q<8;q++)if(selected===8||selected===q){
  // Constrain the formation center first so the edge cannot collapse its ranks.
  let {x,z}=p;
  if(selected===8){
   const field=z>=0;
   const half=field?29:1;
   const [low,high]=field?[4,44]:z>=-36?[-28,-20]:[-62,-52];
   x=T.MathUtils.clamp(x,-half,half)+(field?[-17,0,17,-7,-17,0,17,7]:[-9,0,9,-5,-9,0,9,5])[q];
   z=T.MathUtils.clamp(z,low,high)+(q%4===3?10:q>3?5:0);
  }
  if(Siege.rally(state,q,x,z))accepted++;
 }
 notice=!accepted?'Archers need an open gate':selected===8&&accepted<8?'Orders sent to '+accepted+' squads':started?'Rally point set':'Rally set · Tap Assault to march';
 until=performance.now()+2300;refresh();
}
cv.oncontextmenu=e=>e.preventDefault();
cv.onpointerdown=e=>{
 cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);
 origin=fingers.size===1&&e.button===0?e:null;lastSpan=0;
};
function zoom(f){dist=T.MathUtils.clamp(dist*f,15,Math.max(235,125/camera.aspect));}
cv.onpointermove=e=>{
 const old=fingers.get(e.pointerId);if(!old)return;
 if(origin&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)<7)return;
 auto=false;origin=null;fingers.set(e.pointerId,e);
 if(fingers.size===1){
  const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY;
  if(e.buttons===2||e.shiftKey){
   yaw-=dx*.007;pitch=T.MathUtils.clamp(pitch+dy*.006,.26,1.45);
  }else{
   const r=2*dist*Math.tan(camera.fov*pi/360)/innerHeight,f=dy/Math.sin(pitch);
   look(tx-r*(dx*Math.cos(yaw)+f*Math.sin(yaw)),tz-r*(f*Math.cos(yaw)-dx*Math.sin(yaw)),dist,pitch);
  }
 }else{
  const [a,b]=fingers.values(),dx=a.clientX-b.clientX,dy=a.clientY-b.clientY;
  const span=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
  if(lastSpan&&span>0){zoom(lastSpan/span);yaw+=angle-lastAngle;pitch=T.MathUtils.clamp(pitch+(e.clientY-old.clientY)*.002,.26,1.45);}
  lastSpan=span;lastAngle=angle;
 }
};
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{
 if(!fingers.delete(e.pointerId))return;
 if(origin&&e.type==='pointerup'&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)<7)command(e);
 origin=null;lastSpan=0;
};
cv.onwheel=e=>{e.preventDefault();auto=false;zoom(Math.exp(e.deltaY*.001));};
const map2=$('mini'),m=map2.getContext('2d');
map2.onpointerdown=map2.onpointermove=e=>{
 if(!e.buttons&&e.type!=='pointerdown')return;
 if(e.type==='pointerdown')map2.setPointerCapture(e.pointerId);
 const r=map2.getBoundingClientRect();look((e.clientX-r.left)/r.width*140-70,(e.clientY-r.top)/r.height*165-103,Math.min(95,dist),pitch);
};
function mini(){
 m.fillStyle='#424b35';m.fillRect(0,0,240,220);m.save();m.scale(240/140,220/165);m.translate(70,103);
 for(const [x,z,w,h] of [[-54,-98,108,98],[-29,-86,58,50]]){
  m.fillStyle=w>60?'#806948':'#504039';m.fillRect(x,z,w,h);m.strokeStyle='#e2c998';m.strokeRect(x,z,w,h);
 }
 m.fillStyle='#ffce65';m.fillRect(-10,-80,20,12);
 Siege.gates.forEach((z,k)=>{m.fillStyle=state.gates[k]?'#ff9a50':'#334327';m.fillRect(-5,z-2,10,4);});
 for(const a of state.units)if(a.hp>0){m.fillStyle=a.team?'#ff6958':chosen(a.squad)?'#fff499':'#61b7ff';m.fillRect(a.x-1,a.z-1,2,2);}
 state.targets.forEach((p,q)=>{
  if(!p||!chosen(q))return;
  const a=state.units.find(a=>a.squad===q&&a.hp>0);if(!a)return;
  m.beginPath();m.moveTo(a.x,a.z);m.lineTo(p.x,p.z);m.strokeStyle='#ffe179';m.lineWidth=1.2;m.stroke();
 });
 m.strokeStyle='#fff8cb';m.lineWidth=1;m.beginPath();m.arc(tx,tz,dist*.165,0,Math.PI*2);m.stroke();m.restore();
}
function chosen(q){return q<8&&(selected===8||selected===q);}
const buttons=Siege.squads.map((n,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(i%4===3?'M3 2Q22 4 22 21Q19 9 3 2M4 20L17 5L20 4L19 8Z':i%4===1?'M3 2L20 19L18 21L2 4ZM22 2L6 21L4 19L19 2Z':'M3 3H21V12Q20 18 12 22Q4 18 3 12Z')+'"/></svg><strong></strong><em>'+n+'</em><div class="track"><i></i></div>';
 b.onclick=()=>{select(i);};
 $('cards').append(b);return b;
});
const routes=[...$('routes').querySelectorAll('button')].slice(0,3);
const group=()=>Siege.squads.map((_,q)=>q).filter(q=>chosen(q)&&state.units.some(a=>a.squad===q&&a.hp>0));
routes.forEach((b,i)=>b.onclick=()=>{for(const q of group())Siege.order(state,q,i);until=0;refresh();});
$('all').onclick=()=>select(8);
$('hold').onclick=()=>{
 const qs=group(),hold=!qs.every(q=>state.held[q]);
 for(const q of qs)state.held[q]=hold;
 until=0;refresh();
};
$('pause').onclick=()=>{running=!running;refresh();};
$('speed').onclick=()=>{speed=speed===1?2:1;$('speed').textContent=speed+'×';};
$('sound').onclick=async()=>{
 const a=$('music');a.volume=.43;
 if(a.paused){try{await a.play();}catch{$('guide').textContent='Music unavailable';return;}}else a.pause();
 $('sound').setAttribute('aria-pressed',String(!a.paused));
};
function reset(){until=0;acc=0;state=Siege.create();started=running=false;auto=true;deployment();selected=1;$('end').hidden=true;refresh();}
$('again').onclick=reset;
$('start').onclick=()=>{
 if(started){reset();return;}
 started=running=true;refresh();
};
function refresh(){
 const s=state;
 $('blue').textContent=s.score[0];$('red').textContent=s.score[1];
 for(let i=0;i<2;i++)$('health'+i).style.width=s.score[i]/2+'%';
 const left=Math.max(0,Math.ceil(180-s.time));
 $('clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 $('objective').textContent=(!started?'Tap ground to move · Drag to pan':!running?'Paused':s.phase+' · '+(s.control?'Keep '+Math.ceil(s.control)+'%':s.gates[0]?'Outer gate '+Math.ceil(s.gates[0])+'%':s.gates[1]?'Inner gate '+Math.ceil(s.gates[1])+'%':'Capture the keep'));
 $('start').textContent=started?'Reset':'Assault';$('pause').disabled=!started;$('pause').textContent=running?'Ⅱ':'▷';
 buttons.forEach((b,i)=>{
  const n=s.units.filter(u=>u.squad===i&&u.hp>0).length;
  b.querySelector('strong').textContent=n;b.querySelector('i').style.width=n/Siege.sizes[i]*100+'%';
  b.setAttribute('aria-pressed',String(chosen(i)));b.disabled=!n;
 });
 const qs=group(),held=qs.every(q=>s.held[q]),point=qs.some(q=>s.targets[q]);
 const name=selected===8?'All squads':Siege.squads[selected];
 const status=!qs.length?'Defeated':held?'Holding':point?'Rally · Gate to resume':selected===8?'Formation orders':selected%4===3?'Volley support':Siege.routes[s.orders[selected]];
 routes.forEach((b,i)=>{b.disabled=!qs.length;b.setAttribute('aria-pressed',String(!held&&!point&&qs.length>0&&qs.every(q=>s.orders[q]===i)));});
 $('hold').disabled=!qs.length;$('hold').textContent=held?'March':'Hold';
 $('hold').setAttribute('aria-pressed',String(held));
 $('all').setAttribute('aria-pressed',String(selected===8));
 $('follow').setAttribute('aria-pressed',String(auto));
 $('unit').textContent=name;$('orders').textContent=status;
 $('hint').textContent='Tap ground to rally. Drag to pan. Pinch to zoom. Gate resumes the assault.';
 $('guide').textContent=name+' · '+status;
 if(performance.now()<until)$('objective').textContent=notice;
 if(s.winner){
  running=false;$('result').textContent=s.winner;
  $('summary').textContent='Survivors · Merrow '+s.score[0]+' / Ravenhost '+s.score[1];$('end').hidden=false;
 }
 mini();
}
let last=0,acc=0,ui=0,elapsed=0;
function render(now){
 const dt=Math.min(.12,(now-last)/1000);last=now;
 if(!started||running)elapsed+=dt;
 if(running){
  acc+=dt*speed;
  while(acc>=1/30){Siege.tick(state,1/30);acc-=1/30;}
  if(auto){
   const t=state.time;
   const f=1-Math.exp(-dt*1.45);
   const inner=!state.gates[0]&&state.units.some(a=>!a.team&&a.hp>0&&a.zone>0);
   const final=!state.gates[1];
   tx+=(0-tx)*f;
   tz+=((final?-53:inner?Math.max(-33,-7-(t-21)*1.12):4)-tz)*f;
   dist+=((t<10?(camera.aspect<1?Math.max(115,75/camera.aspect):107):inner?74:86)-dist)*f;
   pitch+=((t<16?.54:.97)-pitch)*f;
   yaw+=(t<18?-.012:.014)*dt;
  }
 }
 camera.position.set(tx+dist*Math.sin(yaw)*Math.cos(pitch),1+dist*Math.sin(pitch),tz+dist*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(tx,1,tz);
 for(const mesh of troops)mesh.count=0;
 state.targets.forEach((p,q)=>{
  if(p&&chosen(q)){
   const size=5+Math.sin(elapsed*4)*.42;
   put(marker,p.x,.11,p.z,size,size,1,0xffda52,-pi/2);
   put(men,p.x,2,p.z,.11,4,.11,oak);put(men,p.x+1,3.6,p.z,2,1,.16,gold);
  }
 });
 scenery(state,elapsed);soldiers(state);
 for(const mesh of troops){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
 if(now-ui>130||state.winner&&running){ui=now;refresh();}
 renderer.render(scene,camera);requestAnimationFrame(render);
}
refresh();requestAnimationFrame(render);
})();
