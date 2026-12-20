(()=>{
'use strict';
const $=id=>document.getElementById(id),T=THREE,cv=$('world');
let renderer;
try{renderer=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});}
catch{document.body.textContent='This siege requires WebGL. Try opening the link in Safari or Chrome with graphics acceleration enabled.';return;}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.3,410),pi=Math.PI;
const sky=0xd2dcd4;
scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.0067);
scene.add(new T.HemisphereLight(0xfff7df,0x9da4bb,1.65));
const sun=new T.DirectionalLight(0xffe0aa,2.2);sun.position.set(-44,63,34);scene.add(sun);
let seed=616;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const box=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,7),round=new T.CylinderGeometry(.5,.5,1,12);
const d=new T.Object3D(),paint=new T.Color(),stone=0x9d9280,slate=0x414655,oak=0x573623,gold=0xf1b952;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-53,right:53,top:56,bottom:-56,near:1,far:180});
sun.shadow.normalBias=.085;sun.shadow.bias=-.0003;
const solid=new T.MeshLambertMaterial({flatShading:true}),lit=new T.MeshBasicMaterial();
function batch(geo,n,mat=solid){
 const m=new T.InstancedMesh(geo,mat,n);m.castShadow=m.receiveShadow=mat===solid;m.frustumCulled=false;m.count=0;scene.add(m);return m;
}
const blocks=batch(box,6000),towers=batch(round,120),spires=batch(cone,1800),lights=batch(box,400,lit);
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
 const a=rand()*pi*2,r=104+rand()*71;
 put(spires,r*Math.cos(a),-2,r*Math.sin(a),48+rand()*42,25+rand()*55,67,rand()<.5?0x636e69:0x5c6550);
}
for(let i=0;i<360;i++){
 const x=rand()*200-100,z=rand()*190-105,h=1.8+rand()*5;
 if(Math.abs(x)<37&&Math.abs(z)<51)continue;
 shade(x+1,z,4,2.8);cube(x,h*.26,z,.45,h*.49,.45,oak);
 for(let j=0;j<3;j++)put(spires,x,h*(.41+j*.2),z,h*(.67-j*.09),h*.65,h*(.67-j*.09),[0x374831,0x465834,0x526637][j]);
}
for(let i=-30;i<60;i++){
 const width=i>0?8:10;
 cube(0,-.05,i,width+rand()*.9,.125,1.15,rand()<.5?0xae936b:0xb49a72);
 for(let j=0;j<5;j++)cube((rand()-.5)*(width+2),.022,i+rand(),.15+rand()*.62,.02,.15+rand()*.35,0x988260);
}
cube(0,0,-6,43,.04,4,0xaf946e);
cube(0,0,-23,26,.042,5,0xaf946e);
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
 put(spires,x,h+2.15,z,w-.24,4.7,w-.24,slate);
 cube(x,h+5.18,z,.1,2,.1,oak);
 cube(x+.91,h+5.65,z,1.85,.94,.1,0xb6281b);
}
for(const a of [-1,1]){
 wall(16.25*a,0,23.5);wall(a*28,-20,40,true);
 tower(a*28,0,7.6,5.8);tower(a*28,-40,8.2,6);tower(a*6.6,0,9.1,5.3);
 cube(17*a,2.48,-3,3,.44,8,0x867568,-.695);
}
wall(0,-40,56);cube(0,5.29,0,9,1.45,2.45,stone);
for(let x=-4;x<=4;x+=2)cube(x,6.4,1,1,.85,.63,stone);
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
for(const a of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<5;j++){
 if(i===0&&j>2)continue;
 house(a*(9+i*6),-11-j*5.94,4+rand()*1.24,2.6+rand()*2.6,4.1+rand()*.9);
}
cube(0,5,-32,13,10,9,stone);cube(0,2.3,-27.42,3.5,4.6,.28,oak);
for(let a of [-1,1]){tower(a*6,-29.2,11.7,4.55);tower(a*4,-35,13,4.3);cube(a*3,7,-27.4,1.5,4.6,.2,0x922419)}
tower(0,-33,15.6,6.22);
const portal=batch(box,24),stairs=batch(box,100),effects=batch(cone,90,lit),smoke=batch(new T.IcosahedronGeometry(.5),42,new T.MeshBasicMaterial({transparent:true,opacity:.35,depthWrite:false}));
function scenery(s,t){
 if(s.gate){
  for(let i=-4;i<=4;i++)put(portal,i,2.26,.2,.97,4.55,.91,i%2?0x683817:0x7d4826);
  for(const y of [.62,2,3.9])put(portal,0,y,.71,9,.28,.18,0x343136);
 }else for(let i=-4;i<=4;i++)put(portal,i,.1,i%3,.87,.24,2.5,oak,0,i*.35);
 for(let side of [-1,1]){
  const start=s.ladders[side+1];if(!start)continue;
  const a=Math.min(1,(s.time-start)/1.25),tilt=.92*a;
  for(let k=-1;k<=1;k++){
   const x=17*side+k*2.6;
   for(const u of [-.68,.68])put(stairs,x+u,3.2*Math.sin(tilt),4-3.2*Math.cos(tilt),.16,.16,6.4,oak,tilt);
   for(let j=1;j<12;j++)put(stairs,x,j*.53*Math.sin(tilt),4-j*.53*Math.cos(tilt),1.45,.12,.14,0xd39a54);
  }
 }
 for(const q of [0,1,2,3]){
  const group=s.units.filter(u=>u.hp>0&&u.squad===q);
  if(!group.length)continue;
  const u=group[Math.floor(group.length/2)];
  const bx=u.x,by=u.y,bz=u.z;
  put(men,bx,by+1.88,bz,.071,4,.071,oak);
  put(men,bx+.79,by+3.35,bz,1.61,.95,.095,0x1347b2,0,.08*Math.sin(t*3));
  put(men,bx+.77,by+3.35,bz+.055,.48,.48,.15,selected===q?gold:0xdce6ee,0,0,.785);
 }
 for(let j=0;j<3;j++){
  if(j===2&&s.gate)continue;
  const x=[-15,21,4][j],z=[-17,-29,1][j],h=[5,5,.1][j];
  for(let k=0;k<12;k++){
   const v=(t*.21+k/12)%1;
   put(smoke,x+v*4+Math.sin(k*97),h+v*14,z,1+v*5,2+v*4,2+v*4,0x403e3b);
   put(effects,x+Math.cos(k*3.9),h+.44,z+Math.sin(k*3.9),1.15,3.4+2*Math.sin(t*7+k*5),1.3,k%2?0xfe6415:0xffba34);
  }
 }
}
const men=batch(box,2700),helms=batch(round,225),spots=batch(new T.CircleGeometry(.5,8),210,new T.MeshBasicMaterial({color:0x19150d,opacity:.43,transparent:true,depthWrite:false}));
const glints=batch(box,650,lit),focus=batch(new T.RingGeometry(.49,.57,16),40,lit);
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
  const climb=u.stage==='climb',step=u.moving?Math.sin(u.walk)*.37:0;
  const hit=Math.sin(Math.max(0,u.swing)*7);
  const body=(i,j,k,w,h,l,col,r=0)=>put(men,x+i*c+k*sn,y+j,z-i*sn+k*c,w,h,l,col,r,a);
  put(spots,x,y+.045,z,1.34,.93,1,0xffffff,-pi/2);
  if(u.squad===selected)put(focus,x,y+.06,z,1,1,1,0xffdf73,-pi/2);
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
let yaw=.23,pitch=.44,dist=75,tx=0,tz=13;
function deployment(){yaw=.23;pitch=.44;dist=camera.aspect<1?Math.max(84,49/camera.aspect):76;tx=0;tz=13;}
function resize(){
 renderer.setPixelRatio(Math.min(1.35,devicePixelRatio,Math.sqrt(1600000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;
 camera.fov=camera.aspect<1?64:47;camera.updateProjectionMatrix();if(!started&&auto)deployment();
}
resize();addEventListener('resize',resize);
function look(x,z,r,p=.59){tx=x;tz=z;dist=r;pitch=p;auto=false;}
$('follow').onclick=()=>{auto=true;yaw=.23;if(!started)deployment();};
$('fit').onclick=()=>{look(0,-3,camera.aspect<1?116:93,.91);yaw=.08;};
$('gate').onclick=()=>{look(0,1,33,.46);yaw=.34;};
$('keep').onclick=()=>{look(0,-19,42,.8);yaw=-.23;};
const fingers=new Map();
let lastSpan=0;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e);lastSpan=0;auto=false;};
function zoom(f){dist=T.MathUtils.clamp(dist*f,12,138);}
cv.onpointermove=e=>{
 const old=fingers.get(e.pointerId);if(!old)return;
 fingers.set(e.pointerId,e);
 if(fingers.size===1){
  yaw-=(e.clientX-old.clientX)*.007;
  pitch=T.MathUtils.clamp(pitch+(e.clientY-old.clientY)*.006,.19,1.4);
 }else{
  const [a,b]=fingers.values(),span=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  if(lastSpan&&span>0)zoom(lastSpan/span);lastSpan=span;
 }
};
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{fingers.delete(e.pointerId);lastSpan=0;};
cv.onwheel=e=>{e.preventDefault();auto=false;zoom(Math.exp(e.deltaY*.001));};
const map2=$('mini'),m=map2.getContext('2d');
map2.onpointerdown=e=>{const r=map2.getBoundingClientRect();look((e.clientX-r.left)/r.width*96-48,(e.clientY-r.top)/r.height*88-44,dist,pitch);};
function mini(){
 m.fillStyle='#424b35';m.fillRect(0,0,240,220);m.save();m.translate(120,110);m.scale(2.5,2.5);
 m.fillStyle='#806948';m.fillRect(-28,-40,56,40);m.strokeStyle='#e2c998';m.strokeRect(-28,-40,56,40);
 m.fillStyle='#ffce65';m.fillRect(-5,-34,10,7);
 if(!state.gate){m.fillStyle='#424b35';m.fillRect(-4,-2,8,4);}
 for(const a of state.units)if(a.hp>0){m.fillStyle=a.team?'#ff6958':a.squad===selected?'#fff499':'#61b7ff';m.fillRect(a.x-.67,a.z-.67,1.35,1.35);}
 const group=state.units.filter(a=>a.squad===selected&&a.hp>0&&a.stage==='field');
 if(group.length&&!state.held[selected]){
  m.beginPath();m.moveTo(group[0].x,group[0].z);
  m.lineTo((state.orders[selected]-1)*17,selected===3?10:0);m.strokeStyle='#ffe179';m.lineWidth=.8;m.stroke();
 }
 m.strokeStyle='#fff8cb';m.lineWidth=.62;m.beginPath();m.arc(tx,tz,dist*.165,0,Math.PI*2);m.stroke();m.restore();
}
const buttons=Siege.squads.map((n,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(i===3?'M3 2Q22 4 22 21Q19 9 3 2M4 20L17 5L20 4L19 8Z':i===1?'M3 2L20 19L18 21L2 4ZM22 2L6 21L4 19L19 2Z':'M3 3H21V12Q20 18 12 22Q4 18 3 12Z')+'"/></svg><strong></strong><em>'+n+'</em><div class="track"><i></i></div>';
 b.onclick=()=>{selected=i;refresh();};
 $('cards').append(b);return b;
});
const routes=[...$('routes').querySelectorAll('button')].slice(0,3);
routes.forEach((b,i)=>b.onclick=()=>{Siege.order(state,selected,i);refresh();});
$('hold').onclick=()=>{state.held[selected]=!state.held[selected];refresh();};
$('pause').onclick=()=>{running=!running;refresh();};
$('speed').onclick=()=>{speed=speed===1?2:1;$('speed').textContent=speed+'×';};
$('sound').onclick=async()=>{
 const a=$('music');a.volume=.43;
 if(a.paused){try{await a.play();}catch{$('guide').textContent='Music unavailable';return;}}else a.pause();
 $('sound').setAttribute('aria-pressed',String(!a.paused));
};
function reset(){state=Siege.create();started=running=false;auto=true;deployment();selected=1;$('end').hidden=true;refresh();}
$('again').onclick=reset;
$('start').onclick=()=>{
 if(started){reset();return;}
 started=running=true;refresh();
};
function refresh(){
 const s=state;
 $('blue').textContent=s.score[0];$('red').textContent=s.score[1];
 for(let i=0;i<2;i++)$('health'+i).style.width=s.score[i]+'%';
 const left=Math.max(0,Math.ceil(150-s.time));
 $('clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 $('objective').textContent=(!started?'Varnholt · Capture the keep':!running?'Paused':s.phase+' · '+(s.control?'Keep '+Math.ceil(s.control)+'%':'Gate '+Math.ceil(s.gate)+'%'));
 $('start').textContent=started?'Reset':'Assault';$('pause').disabled=!started;$('pause').textContent=running?'Ⅱ':'▷';
 buttons.forEach((b,i)=>{
  const n=s.units.filter(u=>u.squad===i&&u.hp>0).length;
  b.querySelector('strong').textContent=n;b.querySelector('i').style.width=n/[24,36,24,16][i]*100+'%';
  b.setAttribute('aria-pressed',String(i===selected));b.disabled=!n;
 });
 const can=s.units.some(u=>u.squad===selected&&u.hp>0&&u.stage==='field');
 routes.forEach((b,i)=>{b.disabled=!can;b.setAttribute('aria-pressed',String(s.orders[selected]===i&&!s.held[selected]));});
 $('hold').disabled=!can;$('hold').textContent=s.held[selected]?'March':'Hold';
 $('hold').setAttribute('aria-pressed',String(s.held[selected]));
 $('follow').setAttribute('aria-pressed',String(auto));
 $('unit').textContent=Siege.squads[selected];
 $('orders').textContent=!can?'Committed':s.held[selected]?'Holding position':selected===3?'Volley support':Siege.routes[s.orders[selected]];
 $('hint').textContent=selected===3?'Choose a flank for covering fire.':!started?'West and east take ladders. The center breaks the gate.':'Orders apply to troops still outside the walls.';
 $('guide').textContent=Siege.squads[selected]+' · '+(!can?'Committed':s.held[selected]?'Holding':selected===3?['West volley','Gate volley','East volley'][s.orders[selected]]:Siege.routes[s.orders[selected]]);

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
   tz+=((t<9?Math.max(3,13-t*1.3):t<17?3:t<27?-5:-16)-tz)*f;
   dist+=((camera.aspect<1?(t<15?Math.max(76,46/camera.aspect):55):(t<7?70:t<23?42:48))-dist)*f;
   pitch+=((t<16?.49:.9)-pitch)*f;
   yaw+=(t<18?-.012:.014)*dt;
  }
 }
 camera.position.set(tx+dist*Math.sin(yaw)*Math.cos(pitch),1+dist*Math.sin(pitch),tz+dist*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(tx,1,tz);
 for(const mesh of troops)mesh.count=0;
 scenery(state,elapsed);soldiers(state);
 for(const mesh of troops){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
 if(now-ui>130||state.winner&&running){ui=now;refresh();}
 renderer.render(scene,camera);requestAnimationFrame(render);
}
refresh();requestAnimationFrame(render);
})();
