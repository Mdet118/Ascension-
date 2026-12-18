// Redesign slice: a painted world, free movement, terrain speed, finger-drawn paths, contact options.
(function(){
'use strict';
const T=Terrain,N=96,w=T.generate(7,N);
const $=id=>document.getElementById(id),cv=$('c'),ctx=cv.getContext('2d');
const ids=Sim.createIds();let S={armies:[],places:[],time:0,speed:1,selected:null,sel:null};
const cmds=Sim.createCommands(()=>S);

// ---- places and armies (placed on land, joined by carved passes/fords when needed)
function find(biome,near,rad){let best=null,bd=1e9;
  for(let i=0;i<N*N;i++)if(T.NAMES[w.biome[i]]===biome){const x=i%N,y=(i/N)|0,d=Math.hypot(x-near.x,y-near.y);if(d>=rad&&d<bd){bd=d;best={x,y}}}
  return best}
const castle=find('plains',{x:34,y:52},0),village=find('plains',{x:58,y:46},8),camp=find('forest',{x:40,y:76},0),hub=find('plains',{x:20,y:30},0);
T.connect(w,castle,village);T.connect(w,castle,camp);T.connect(w,castle,hub);
S.places=[{id:ids.make('place'),kind:'castle',x:castle.x,y:castle.y,owner:'you',name:'Your castle'},
  {id:ids.make('place'),kind:'village',x:village.x,y:village.y,owner:'neutral',name:'Village'},
  {id:ids.make('place'),kind:'camp',x:camp.x,y:camp.y,owner:'bandit',name:'Bandit camp'}];
S.armies=[{id:ids.make('army'),owner:'you',x:castle.x+1,y:castle.y+1,count:240,path:null,prog:null},
  {id:ids.make('army'),owner:'foe',x:camp.x,y:camp.y,count:160,path:null,prog:null,home:camp}];
const BASE=.9;
cmds.register('move',{
  check:(s,c)=>{const a=s.armies.find(a=>a.id===c.army);if(!a)return 'No such army';
    const p=c.path||T.findPath(w,{x:Math.round(a.x),y:Math.round(a.y)},c.to);return p?null:'Cannot reach that place'},
  apply:(s,c)=>{const a=s.armies.find(a=>a.id===c.army);
    a.path=c.path||T.findPath(w,{x:Math.round(a.x),y:Math.round(a.y)},c.to);a.path[0]={x:a.x,y:a.y};a.prog={seg:0,f:0};return a.path}});
cmds.register('setSpeed',{apply:(s,c)=>{s.speed=c.value}});

// ---- painted ground: elevation shading, soft biome colours, drawn once to a small canvas
const COL={ocean:[44,86,128],coast:[196,184,132],plains:[132,162,74],forest:[78,124,60],desert:[214,178,104],snow:[236,240,244],hills:[150,142,86],mountain:[120,112,104],river:[80,140,190]};
const g=document.createElement('canvas');g.width=N;g.height=N;const gc=g.getContext('2d'),im=gc.createImageData(N,N);
for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=y*N+x,c=COL[T.NAMES[w.biome[k]]];
  const e=(xx,yy)=>w.elev[Math.min(N-1,Math.max(0,yy))*N+Math.min(N-1,Math.max(0,xx))];
  const sh=((e(x-1,y-1)-e(x+1,y+1))*6),f=1+Math.max(-.35,Math.min(.35,sh));
  const j=((x*73856093^y*19349663)&255)/255*.06;
  im.data.set([Math.min(255,c[0]*(f+j)),Math.min(255,c[1]*(f+j)),Math.min(255,c[2]*(f+j)),255],k*4)}
gc.putImageData(im,0,0);
// decorations: trees on forests, side-on peaks on mountains and hills
const deco=[],R=T.rng(5);
for(let i=0;i<N*N;i++){const nm=T.NAMES[w.biome[i]],x=i%N,y=(i/N)|0;
  if(nm==='forest'&&R()<.8)deco.push({t:'tree',x:x+R(),y:y+R()});
  if(nm==='mountain'&&R()<.9)deco.push({t:'peak',x:x+R(),y:y+R(),s:1+R()*.6});
  if(nm==='hills'&&R()<.12)deco.push({t:'hill',x:x+R(),y:y+R()});
  if(nm==='snow'&&R()<.06)deco.push({t:'tree',x:x+R(),y:y+R(),snow:1})}
deco.sort((a,b)=>a.y-b.y);

// ---- camera
let cam={s:8,x:0,y:0};
function fit(){cv.width=innerWidth*devicePixelRatio;cv.height=innerHeight*devicePixelRatio;
  if(!cam.set){cam.s=Math.max(cv.width,cv.height)/(N*.5);cam.x=castle.x-cv.width/cam.s/2;cam.y=castle.y-cv.height/cam.s/2;cam.set=1}clamp()}
function clamp(){cam.s=Math.max(cam.s,Math.max(cv.width,cv.height)/N);cam.x=Math.max(0,Math.min(N-cv.width/cam.s,cam.x));cam.y=Math.max(0,Math.min(N-cv.height/cam.s,cam.y))}
addEventListener('resize',fit);fit();
const toWorld=(px,py)=>({x:cam.x+px*devicePixelRatio/cam.s,y:cam.y+py*devicePixelRatio/cam.s});
const toScreen=(x,y)=>[(x-cam.x)*cam.s,(y-cam.y)*cam.s];

// ---- drawing
function draw(){
  ctx.fillStyle='#1b1a14';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(g,0,0,N,N,-cam.x*cam.s,-cam.y*cam.s,N*cam.s,N*cam.s);
  const u=cam.s;
  for(const d of deco){const[x,y]=toScreen(d.x,d.y);if(x<-30||y<-30||x>cv.width+30||y>cv.height+30)continue;
    if(d.t==='tree'){ctx.fillStyle=d.snow?'#cfd8d8':'#2f5a2a';ctx.beginPath();ctx.moveTo(x,y-u*.7);ctx.lineTo(x-u*.32,y);ctx.lineTo(x+u*.32,y);ctx.fill();ctx.fillStyle='#4f3a22';ctx.fillRect(x-u*.04,y,u*.08,u*.18)}
    else if(d.t==='peak'){const h=u*1.5*d.s;ctx.fillStyle='#6f6a62';ctx.beginPath();ctx.moveTo(x-h*.55,y);ctx.lineTo(x,y-h);ctx.lineTo(x+h*.55,y);ctx.fill();ctx.fillStyle='#e8ecef';ctx.beginPath();ctx.moveTo(x-h*.17,y-h*.68);ctx.lineTo(x,y-h);ctx.lineTo(x+h*.17,y-h*.68);ctx.fill()}
    else{ctx.fillStyle='rgba(90,84,50,.5)';ctx.beginPath();ctx.ellipse(x,y,u*.6,u*.28,0,Math.PI,0);ctx.fill()}}
  for(const p of S.places){const[x,y]=toScreen(p.x+.5,p.y+.5);drawPlace(p,x,y,u)}
  // planned path as a big translucent arrow
  for(const a of S.armies)if(a.owner==='you'&&a.path&&a.prog&&!a.prog.done)arrow(a);
  if(S.sel&&S.sel.pts)arrowPts(S.sel.pts);
  for(const a of S.armies){const[x,y]=toScreen(a.x+.5,a.y+.5);squad(a,x,y,u)}
}
function drawPlace(p,x,y,u){
  if(p.kind==='castle'){const s=u*1.8;ctx.fillStyle='#8c8678';ctx.fillRect(x-s,y-s*.6,s*2,s*1.2);ctx.fillStyle='#6e695d';
    for(const dx of[-s,s])ctx.fillRect(x+dx-s*.28,y-s*.95,s*.56,s*1.55);ctx.fillStyle='#a49d8a';ctx.fillRect(x-s*.4,y-s*1.05,s*.8,s*1.1);
    ctx.fillStyle='#3a6bc4';ctx.fillRect(x-s*.04,y-s*1.5,s*.5,s*.3);ctx.fillStyle='#3b2c1a';ctx.fillRect(x-s*.22,y-s*.1,s*.44,s*.7)}
  else if(p.kind==='village'){ctx.fillStyle='#8a5a34';for(const[dx,dy]of[[-.8,.2],[.2,.5],[.9,-.1]]){ctx.fillRect(x+dx*u,y+dy*u,u*.9,u*.6);ctx.fillStyle='#b3472f';ctx.beginPath();ctx.moveTo(x+dx*u-u*.1,y+dy*u);ctx.lineTo(x+dx*u+u*.45,y+dy*u-u*.5);ctx.lineTo(x+dx*u+u*1.0,y+dy*u);ctx.fill();ctx.fillStyle='#8a5a34'}}
  else{ctx.fillStyle='#4a2c2c';ctx.beginPath();ctx.arc(x,y,u*1.1,0,7);ctx.fill();ctx.fillStyle='#b13030';ctx.fillRect(x-u*.05,y-u*1.6,u*.12,u*1.4);ctx.fillRect(x,y-u*1.6,u*.7,u*.4)}
  ctx.fillStyle='#fff';ctx.font=(u*.9)+'px system-ui';ctx.textAlign='center';ctx.strokeStyle='#000';ctx.lineWidth=3;ctx.strokeText(p.name,x,y+u*2.4);ctx.fillText(p.name,x,y+u*2.4)}
function squad(a,x,y,u){const col=a.owner==='you'?'#3a73d6':'#c63a34';
  // a tight line of small soldiers
  ctx.fillStyle=col;const rows=3,cols=9;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const sx=x+(c-cols/2)*u*.34,sy=y+(r-rows/2)*u*.34;ctx.beginPath();ctx.arc(sx,sy,u*.13,0,7);ctx.fill();}
  ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(x,y-u*1.3,u*.55,0,7);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold '+(u*.55)+'px system-ui';ctx.textAlign='center';ctx.fillText(a.count,x,y-u*1.1);
  if(S.selected===a.id){ctx.strokeStyle='#ffd978';ctx.lineWidth=3;ctx.strokeRect(x-u*1.8,y-u*.8,u*3.6,u*1.6)}}
function arrow(a){const pts=[{x:a.x,y:a.y}];for(let i=a.prog.seg+1;i<a.path.length;i++)pts.push(a.path[i]);arrowPts(pts)}
function arrowPts(pts){if(pts.length<2)return;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(150,190,255,.65)';ctx.lineWidth=cam.s*.55;
  ctx.beginPath();pts.forEach((p,i)=>{const[x,y]=toScreen(p.x+.5,p.y+.5);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
  const a=pts[pts.length-2],b=pts[pts.length-1],ang=Math.atan2(b.y-a.y,b.x-a.x),[x,y]=toScreen(b.x+.5,b.y+.5),h=cam.s*1.3;
  ctx.fillStyle='rgba(170,205,255,.85)';ctx.beginPath();ctx.moveTo(x+Math.cos(ang)*h,y+Math.sin(ang)*h);ctx.lineTo(x+Math.cos(ang+2.5)*h,y+Math.sin(ang+2.5)*h);ctx.lineTo(x+Math.cos(ang-2.5)*h,y+Math.sin(ang-2.5)*h);ctx.fill();ctx.restore()}

// ---- input: tap to select/order, drag to pan, drag from the army to draw a path, pinch/wheel to zoom
const ptrs=new Map();let drag=null,pinch=null;
const army=()=>S.armies.find(a=>a.id===S.selected);
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===2){drag=null;const[p,q]=[...ptrs.values()];pinch={d:Math.hypot(p.x-q.x,p.y-q.y),s:cam.s};return}
  const wp=toWorld(e.clientX,e.clientY),a=army();
  if(a&&Math.hypot(wp.x-a.x,wp.y-a.y)<Math.max(2.2,40/cam.s*devicePixelRatio))drag={mode:'draw',pts:[{x:a.x,y:a.y}],moved:0};
  else drag={mode:'pan',x:e.clientX,y:e.clientY,moved:0,start:wp}});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
  if(pinch&&ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoom(pinch.s*d/pinch.d,(a.x+b.x)/2,(a.y+b.y)/2);return}
  if(!drag)return;
  if(drag.mode==='pan'){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);cam.x-=dx*devicePixelRatio/cam.s;cam.y-=dy*devicePixelRatio/cam.s;clamp();drag.x=e.clientX;drag.y=e.clientY}
  else{const wp=toWorld(e.clientX,e.clientY),l=drag.pts[drag.pts.length-1];if(Math.hypot(wp.x-l.x,wp.y-l.y)>.5){drag.pts.push({x:wp.x,y:wp.y});drag.moved+=1;S.sel={pts:drag.pts}}}});
cv.addEventListener('pointerup',e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!drag)return;const d=drag;drag=null;
  if(d.mode==='draw'&&d.moved>3){S.sel=null;drawnPath(d.pts);return}
  S.sel=null;if(d.mode==='pan'&&d.moved<8)tap(d.start)});
cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);drag=null;pinch=null});
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(cam.s*(e.deltaY<0?1.12:.89),e.clientX,e.clientY)},{passive:false});
function zoom(s,px,py){const before=toWorld(px,py);cam.s=Math.min(40,s);const after=toWorld(px,py);cam.x+=before.x-after.x;cam.y+=before.y-after.y;clamp()}
function tap(wp){const hit=S.armies.find(a=>a.owner==='you'&&Math.hypot(wp.x-a.x,wp.y-a.y)<2.4);
  if(hit){S.selected=hit.id;info('Army selected: '+hit.count+' soldiers. Tap the map to send it, or drag from it to draw a route.');return}
  const a=army();if(!a){info('Tap your blue army first.');return}
  order(a,{x:Math.round(wp.x),y:Math.round(wp.y)})}
function order(a,to){const r=cmds.dispatch({type:'move',army:a.id,to},{tick:Math.floor(S.time)});
  if(!r.ok){info('Order refused: '+r.reason+'.');return}report(a)}
function drawnPath(pts){const a=army();if(!a)return;
  // use the drawn line where it is walkable, otherwise route to where the finger ended
  const cells=[];for(const p of pts){const c={x:Math.round(p.x),y:Math.round(p.y)};if(T.cellSpeed(w,c.x,c.y)<=0){order(a,{x:c.x,y:c.y});return}cells.push(p)}
  const path=[{x:a.x,y:a.y},...cells.filter((_,i)=>i%2===0),pts[pts.length-1]];
  const r=cmds.dispatch({type:'move',army:a.id,path},{tick:Math.floor(S.time)});if(!r.ok){info('Order refused: '+r.reason+'.');return}report(a)}
function report(a){const t=T.travelTime(w,a.path,BASE),parts=Object.entries(t.byTerrain).sort((x,y)=>y[1]-x[1]).map(([k,v])=>k+' '+Math.round(v/t.seconds*100)+'%').join(', ');
  info('Marching. About '+Math.round(t.seconds)+' s. Time by terrain: '+parts+'.')}
function info(t){$('info').textContent=t}

// ---- time, movement, the foe, and contact options with a 10-second window
let contact=null,last=performance.now();
function frame(now){clamp();const dt=Math.min(.1,(now-last)/1000)*S.speed;last=now;S.time+=dt;
  for(const a of S.armies){if(a.owner==='foe'&&(!a.path||a.prog.done)&&!contact){const to=Math.random()<.5?{x:S.places[0].x+3,y:S.places[0].y+2}:{x:S.places[1].x,y:S.places[1].y};
      const p=T.findPath(w,{x:Math.round(a.x),y:Math.round(a.y)},to);if(p){a.path=p;a.path[0]={x:a.x,y:a.y};a.prog={seg:0,f:0}}}
    if(a.path&&a.prog&&!a.prog.done&&!(contact&&contact.holding)){const r=T.advance(w,a.path,a.prog,dt,BASE*(a.owner==='foe'?.8:1));a.prog=r;a.x=r.x;a.y=r.y}}
  const me=S.armies.find(a=>a.owner==='you'),foe=S.armies.find(a=>a.owner==='foe');
  if(me&&foe&&!contact&&!offer&&!battle&&S.time>(S.coolUntil||0)&&Math.hypot(me.x-foe.x,me.y-foe.y)<2.6&&S.time>2)startContact(me,foe);
  if(contact){contact.left-=dt/Math.max(S.speed,1)*(S.speed?1:0);$('ctime').textContent=Math.max(0,Math.ceil(contact.left))+' s';if(contact.left<=0)resolveContact(null)}
  if(offer){offer.left-=dt/Math.max(S.speed,1);$('ctime').textContent=Math.max(0,Math.ceil(offer.left))+' s';if(offer.left<=0)endOffer(false)}
  if(battle&&battle.view){Squads.step(battle,Math.min(.1,(now-(frame.l||now))/1000)*(battle.slow?.3:1));if(battle.over)finishBattle()}
  frame.l=now;
  $('clock').textContent='time '+Math.floor(S.time)+' s';if(battle&&battle.view)drawBattle(battle);else draw();requestAnimationFrame(frame)}
function startContact(me,foe){contact={left:10,me,foe,cool:0};$('cmsg').textContent='An enemy army ('+foe.count+') is in reach. What do you do?';$('contact').style.display='block'}
function resolveContact(choice){const c=contact;$('contact').style.display='none';
  if(choice==='attack')offerBattle(c.me,c.foe);
  else if(choice==='withdraw'){info('You pull back toward the castle.');order(c.me,{x:castle.x+1,y:castle.y+1})}
  else if(choice==='hold'){info('You hold position.');c.me.path=null}
  else info('No decision made. The armies move past each other.');
  contact=null;S.coolUntil=S.time+8;
  // the foe keeps its own decision: it walks on, so it leaves reach on its own
  setTimeout(()=>{},0)}
$('contact').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c==='enter'&&offer)endOffer(true);else if(contact)resolveContact(b.dataset.c)});

// ---- the squad battle: enter it and drive the squads, or let it simulate itself
let battle=null,offer=null;
const LINEUP={you:[['infantry',.42],['archers',.33],['cavalry',.25]],foe:[['infantry',.44],['archers',.31],['cavalry',.25]]};
function lineup(a,side){return LINEUP[side].map(([type,f])=>({type,count:Math.round(a.count*f)}))}
function offerBattle(me,foe){offer={me,foe,left:10};const el=$('contact');el.style.display='block';$('cmsg').textContent='Battle begins! Enter it to command your squads, or it will simulate itself.';
  el.querySelector('div:nth-child(2)').textContent='';el.querySelectorAll('button').forEach(b=>{b.style.display=b.dataset.c==='enter'?'':'none'});
  if(!el.querySelector('[data-c=enter]')){const b=document.createElement('button');b.dataset.c='enter';b.textContent='Enter battle';el.append(b)}else el.querySelector('[data-c=enter]').style.display=''}
function endOffer(enter){const el=$('contact');el.style.display='none';el.querySelectorAll('button').forEach(b=>{b.style.display=b.dataset.c==='enter'?'none':''});
  const o=offer;offer=null;battle=Squads.create(lineup(o.me,'you'),lineup(o.foe,'foe'));battle.me=o.me;battle.foe=o.foe;battle.view=enter;battle.sel=null;battle.biome=T.NAMES[w.biome[Math.round(o.me.y)*N+Math.round(o.me.x)]];
  if(!enter){while(!battle.over&&battle.t<600)Squads.step(battle,.1);finishBattle()}}
const bpos=(b,px,py)=>({x:px/(cv.width/devicePixelRatio)*b.size.w,y:(py-100)/((cv.height/devicePixelRatio)-190)*b.size.h});
function drawBattle(b){
  const W=cv.width,H=cv.height,k=devicePixelRatio,sx=W/b.size.w,sy=(H-190*k)/b.size.h,oy=100*k;
  const c=COL[b.biome==='coast'?'plains':b.biome]||COL.plains;ctx.fillStyle='rgb('+c.join(',')+')';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(0,0,0,.08)';for(let i=0;i<200;i++){ctx.fillRect(((i*97)%b.size.w)*sx,oy+((i*53)%b.size.h)*sy,sx*.4,sy*.4)}
  const P=(x,y)=>[x*sx,oy+y*sy];
  for(const q of b.squads){if(q.dead)continue;const[x,y]=P(q.x,q.y),col=q.side==='you'?'#3a73d6':'#c63a34',n=Math.max(4,Math.round(q.count/6));
    if(q.path&&q.seg<q.path.length){ctx.strokeStyle='rgba(150,190,255,.6)';ctx.lineWidth=sx*.9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);for(let i=q.seg;i<q.path.length;i++)ctx.lineTo(...P(q.path[i].x,q.path[i].y));ctx.stroke()}
    ctx.fillStyle=col;const cols=Math.ceil(Math.sqrt(n*2.2));
    for(let i=0;i<n;i++){const cx=x+((i%cols)-cols/2)*sx*.55,cy=y+(Math.floor(i/cols)-n/cols/2)*sy*.5;ctx.globalAlpha=q.routed?.4:1;ctx.beginPath();ctx.arc(cx,cy,sx*.22,0,7);ctx.fill()}
    ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y-sy*1.6,sx*.9,0,7);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle=b.sel===q.id?'#ffd978':'#fff';ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='bold '+sx*.8+'px system-ui';ctx.textAlign='center';ctx.fillText(Math.round(q.count),x,y-sy*1.2);
    ctx.font=sx*.7+'px system-ui';ctx.fillText(Squads.TYPES[q.type].label+(q.routed?' (routed)':''),x,y+sy*2.2)}
  ctx.fillStyle='rgba(32,24,14,.85)';ctx.fillRect(0,56*k,W,30*k);ctx.fillStyle='#fff';ctx.font='bold '+16*k+'px system-ui';ctx.textAlign='left';
  ctx.fillText('You '+Squads.total(b,'you')+'   vs   Enemy '+Squads.total(b,'foe'),14*k,78*k);
  if(b.setup>0){ctx.textAlign='center';ctx.font='bold '+54*k+'px system-ui';ctx.fillStyle='rgba(255,217,120,.95)';ctx.fillText(Math.ceil(b.setup),W/2,H/2);ctx.font=18*k+'px system-ui';ctx.fillText('Set up your squads: tap one, drag to draw where it goes',W/2,H/2+34*k)}}
function finishBattle(){const b=battle;const won=b.over&&b.over.winner==='you',left=Squads.total(b,'you');
  b.me.count=Math.max(1,left);if(won){S.armies=S.armies.filter(a=>a!==b.foe);info('Victory! '+left+' of your soldiers remain.')}else{S.armies=S.armies.filter(a=>a!==b.me);info('Defeat. Your army was broken.')}
  battle=null;S.selected=null}
let bdrag=null;
function battlePointer(type,e){const b=battle;if(!b||!b.view)return false;const p=bpos(b,e.clientX,e.clientY);
  if(type==='down'){const q=b.squads.filter(s=>s.side==='you'&&!s.dead&&!s.routed).sort((a,c)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(c.x-p.x,c.y-p.y))[0];
    if(q&&Math.hypot(q.x-p.x,q.y-p.y)<4){b.sel=q.id;bdrag={q,pts:[{x:q.x,y:q.y}]}}else if(b.sel&&b.setup<=0){Squads.setPath(b,b.sel,[p])}}
  else if(type==='move'&&bdrag){const l=bdrag.pts[bdrag.pts.length-1];if(Math.hypot(p.x-l.x,p.y-l.y)>1){bdrag.pts.push(p);Squads.setPath(b,bdrag.q.id,bdrag.pts.slice(1))}}
  else if(type==='up')bdrag=null;
  return true}
for(const[t,n]of[['down','pointerdown'],['move','pointermove'],['up','pointerup']])cv.addEventListener(n,e=>{if(battle&&battle.view){battlePointer(t,e);e.stopImmediatePropagation()}},true);
const baseFrame=frame;
window.slice={S,w,T,cmds,ids,cam,draw,order,tap,army,get contact(){return contact},get battle(){return battle},get offer(){return offer},endOffer,offerBattle};
requestAnimationFrame(frame);
})();
