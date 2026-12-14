'use strict';

// Both maps use the same frontier actions. Only adjacent fog costs food.
function regionReachable(id,known,n){
  return known.has(id)||known.has(id-n)||known.has(id+n)||
    (id%n>0&&known.has(id-1))||(id%n<n-1&&known.has(id+1));
}
function visitRegion(id){
  const f=frontier(),n=worldWidth(),known=new Set(f.known);
  if(!Number.isInteger(id)||id<0||id>=n*n||!regionReachable(id,known,n))return false;
  if(!known.has(id)){
    if(!spend({food:2},regionNotice))return false;
    f.known.push(id);
    realm().explored++;
  }
  regionNotice();
  f.position=id;
  stats();
  return true;
}

// Region-space camera, independent of the city transform and save data.
const strategic={open:false,source:null,pending:null,scale:54,x:0,y:0,frame:0};
const regionColors={Plains:'#83965c',Forest:'#35674c',Mountains:'#737882',
  River:'#508eaa',Lake:'#357594',Ocean:'#20516e',Tundra:'#a6bec0',Desert:'#c4a363'};

function setWorldView(open){
  if(open===strategic.open)return;
  strategic.open=open;
  document.body.classList.toggle('world-view',open);
  $('worldLayer').hidden=!open;
  $('viewport').inert=open;
  $('viewSwitch').textContent=open?'City':'World';
  $('viewSwitch').setAttribute('aria-label',open?'Return to City':'Show World');
  if(open){
    if(mapFirst())closePanel();
    $('navigator').hidden=true;
    $('overview').setAttribute('aria-expanded','false');
    if(strategic.source!==s){
      const n=worldWidth(),id=s.frontier?.position??capitalIndex();
      Object.assign(strategic,{source:s,second:false,scale:54,x:id%n+.5,y:Math.floor(id/n)+.5,pending:null});
    }
    updateWorldView(true);
  }else{
    strategic.cancel();
    if(mapFirst())closePanel();
  }
}

function updateWorldView(force=false){
  const v=strategic;
  if(!v.open){
    if(v.source&&v.source!==s)Object.assign(v,{source:null,known:null,towns:null});
    return;
  }
  const raid=s.realm?.battle;
  const cityLabel=raid&&raid.at>=0?'City · Raid':'City';
  if($('viewSwitch').textContent!==cityLabel)$('viewSwitch').textContent=cityLabel;
  const f=s.frontier,capital=capitalIndex(),pos=f?.position??capital;
  const towns=f?.towns||[],known=f?.known||[capital];
  if(v.pending!==null&&known.includes(v.pending))v.pending=null;
  const id=v.pending??pos,town=towns.find(t=>t.id===id);
  const count=known.length;
  let label;
  if(v.pending!==null){
    label='Unexplored · '+(TEST_UNLIMITED?'Free in test mode':s.r.food<2?'Need 2 food':'Costs 2 food');
  }else{
    const place=id===capital?(s.kingdom?.name||'Capital')+' · '+s.pop+' people':
      town?'Town '+id+' · '+town.pop+' people'+(town.road?' · Trade road':''):
      territory(id)?.name||'Region '+id;
    label=place+' · '+(s.generation?.cells[id]||'Region '+id);
    if(count===1)label+=' · Tap ? to scout';
  }
  if(v.scale<=36&&v.pending===null&&!town&&id!==capital)label=s.generation?.cells[id]||'Region '+id;
  label+=worldOrders(id);
  const bandLabel=banditInfo(id);
  if(bandLabel)label=bandLabel;
  const summary=$('regionSummary'),action=$('regionAction');
  if(summary.textContent!==label)summary.textContent=label;
  $('visitTown').hidden=!town||v.pending!==null;
  const text=v.pending!==null?'Scout':id===capital?'City':town?'Manage':'Inspect';
  if(action.textContent!==text)action.textContent=text;
  action.disabled=v.pending!==null&&!TEST_UNLIMITED&&s.r.food<2;
  const signature=[id,count,s.realm?.army,f?.armyAt,f?.goal,f?.second?.armyAt,f?.second?.goal,f?.second?.size,v.second,f?.hubs?.length,f?.band?.id,towns.length,towns.filter(t=>t.road).length,!!s.generation?.deposits[id]?.remaining].join('/');
  if(force||v.signature!==signature){
    v.signature=signature;
    v.known=new Set(known);
    v.towns=new Map(towns.map(t=>[t.id,t]));
    requestWorldPaint();
  }
}

function requestWorldPaint(){
  const v=strategic;
  if(!v.open||v.frame)return;
  v.frame=requestAnimationFrame(()=>{
    v.frame=0;
    if(v.open)paintWorld();
  });
}

// Small original terrain stamps. Cache only biome variants, never a world-sized bitmap.
const terrainStamps=new Map();
function terrainStamp(biome,variant){
  const key=biome+variant;
  if(terrainStamps.has(key))return terrainStamps.get(key);
  const tile=document.createElement('canvas');
  tile.width=tile.height=96;
  const g=tile.getContext('2d');
  g.scale(1.5,1.5);
  const tone=g.createLinearGradient(0,0,30,64);
  tone.addColorStop(0,regionColors[biome]||'#788863');
  tone.addColorStop(1,({Forest:'#174437',Plains:'#567642',Mountains:'#434958',
    Ocean:'#153850',Lake:'#1d5b79',Desert:'#966039',Tundra:'#638295'})[biome]||'#31647f');
  g.fillStyle=tone;g.fillRect(0,0,64,64);
  function path(color,d){
    g.fillStyle=color;
    g.fill(new Path2D(d));
  }
  if(variant){g.translate(64,0);g.scale(-1,1)}
  if(biome==='Mountains'){
    path('#343e48','M2 52 21 19 31 31 42 9 63 52Z');
    path('#a6adb3','M6 50 21 19 17 45 42 9 34 45Z');
    path('#f5f3dd','M14 31 21 19 29 29 21 26 19 30 18 27ZM31 25 42 9 51 27 41 21 39 27 37 22Z');
  }else if(biome==='Forest'){
    for(const [x,y] of [[30,6],[44,14],[13,15],[24,25],[40,29]]){
      g.save();g.translate(x,y);
      path('#102e2c','M-3 31V27H-13L-6 17H-10L0 0 10 17H6L13 27H3V31Z');
      path('#689455','M0 0 0 23 -12 26 -5 16 -9 17Z');
      path('#37734b','M0 0 9 16 5 15 11 25 0 23Z');
      g.restore();
    }
  }else if(biome==='Desert'){
    path('#f4ce83','M0 40Q20 19 40 27Q27 24 25 39ZM18 50Q45 27 64 35Q51 33 43 48Z');
    path('#86532c','M25 39 40 27 48 33ZM43 48 57 36 64 46Z');
  }else if(['River','Lake','Ocean'].includes(biome)){
    for(let y=14;y<61;y+=14){
      g.save();g.translate(y%4?4:19,y);
      path('#bce9de99','M0 1 Q8 -4 18 0 T40 0 Q28 7 18 3 T0 1Z');
      g.restore();
    }
  }else{
    path('#ffffff1a','M0 14 Q23 38 64 10 V26 Q34 46 0 24Z');
    path('#14291f24','M0 43 Q41 23 64 45 V62 Q38 37 0 58Z');
    for(let i=1;i<9;i++){
      g.save();g.translate(6+(i*23)%52,9+(i*37)%50);
      path('#fff5b380','M0 0 -4 -5 0 -3 1 -8 2 -2 6 -4 3 0Z');
      g.restore();
    }
  }
  terrainStamps.set(key,tile);
  return tile;
}

function paintWorld(){
  const canvas=$('strategicMap'),ctx=canvas.getContext('2d'),v=strategic;
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle='#0e2028';ctx.fillRect(0,0,w,h);
  const n=worldWidth(),k=v.scale,capital=capitalIndex();
  const selected=v.pending??s.frontier?.position??capital;
  const left=w/2-v.x*k,top=h/2-v.y*k;
  const centerX=id=>left+(id%n+.5)*k,centerY=id=>top+(Math.floor(id/n)+.5)*k;
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+Math.round(k*.43)+'px system-ui';
  const markers=[];
  for(let y=Math.max(0,Math.floor(-top/k));y<Math.min(n,(h-top)/k);y++){
    for(let x=Math.max(0,Math.floor(-left/k));x<Math.min(n,(w-left)/k);x++){
      const id=y*n+x,cx=centerX(id),cy=centerY(id);
      const seen=v.known.has(id),near=!seen&&regionReachable(id,v.known,n);
      const biome=seen?s.generation?.cells[id]:null;
      const owned=id===capital||v.towns.has(id);
      if(seen){
        ctx.drawImage(terrainStamp(biome||'Plains',(x+y)%2),cx-k/2,cy-k/2,k,k);
      }else{
        ctx.fillStyle=near?'#38565b':(x+y)%2?'#1b323b':'#1a3039';
        ctx.fillRect(cx-k/2,cy-k/2,k,k);
        ctx.fillStyle=near?'#eadbae':'#426069';
        ctx.fillText(near?'?':'·',cx,cy);
      }
      ctx.lineWidth=1;ctx.strokeStyle='#0a1f2466';
      ctx.strokeRect(cx-k/2,cy-k/2,k,k);
      if(seen){
        const owner=territory(id);
        if(k<=36&&owner){
          ctx.fillStyle=owner.color;ctx.globalAlpha=.72;
          ctx.fillRect(cx-k/2,cy-k/2,k,k);ctx.globalAlpha=1;
        }
        const vein=s.generation?.deposits[id];
        if(vein?.remaining&&!owned){
          ctx.fillStyle=vein.kind==='gold'?'#ffe073':'#eef5ff';
          ctx.fillText(s.frontier?.hubs?.includes(id)?'⚒':'◆',cx,cy);
        }
      }
      if(owned||selected===id)markers.push(id);
    }
  }
  ctx.strokeStyle='#ffdd8e';ctx.lineWidth=2;ctx.setLineDash([5,4]);
  for(const t of v.towns.values())if(t.road){
    ctx.beginPath();ctx.moveTo(centerX(capital),centerY(capital));
    ctx.lineTo(centerX(t.id),centerY(t.id));ctx.stroke();
  }
  ctx.setLineDash([]);
  if(s.realm?.army)for(const army of fieldArmies()){
    const at=forcePosition(army),split=!!s.frontier?.second;
    const second=split&&army===s.frontier.second;
    ctx.save();ctx.translate(centerX(at)+(second?1:-1)*k*.26,centerY(at)-k*.25);
    ctx.fillStyle=second?'#53316b':'#122523';ctx.strokeStyle='#ffedb3';
    ctx.lineWidth=split&&army===selectedArmy()?3:1;
    ctx.beginPath();ctx.arc(0,0,k*.22,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#ffe3a4';ctx.font='bold '+Math.max(10,k*.32)+'px system-ui';
    ctx.fillText(split?(second?'II':'I'):'⚑',0,0);ctx.restore();
  }
  const band=s.frontier?.band;
  if(band&&v.known.has(band.id))drawBand(ctx,centerX(band.id),centerY(band.id),k);
  for(const id of markers){
    const cx=centerX(id),cy=centerY(id);
    if(id===capital||v.towns.has(id)){
      ctx.fillStyle='#16282bd9';ctx.beginPath();ctx.arc(cx,cy,k*.33,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fff4cb';
      ctx.fillText(id===capital?'♜':'⌂',cx,cy);
      ctx.strokeStyle=s.kingdom?.color||'#ffcf6a';ctx.lineWidth=4;
      ctx.strokeRect(cx-k/2+3,cy-k/2+3,k-6,k-6);
    }
    if(selected===id){
      ctx.strokeStyle='white';ctx.lineWidth=2;
      ctx.strokeRect(cx-k/2+1,cy-k/2+1,k-2,k-2);
    }
  }
}

function setupWorldView(){
  const v=strategic,bar=$('mapbar');
  const toggle=button(bar,'World',()=>setWorldView(!v.open));
  toggle.id='viewSwitch';toggle.setAttribute('aria-label','Show World');
  bar.prepend(toggle);
  $('gameframe').insertAdjacentHTML('beforeend',
    '<section id="worldLayer" hidden><canvas id="strategicMap" aria-label="World map. Select a question mark to scout. Keyboard controls are in Kingdom, Frontier."></canvas>'+
    '<div id="armyControls"><button hidden id="selectArmy"></button><button hidden id="splitArmy"></button></div>'+
    '<div id="worldInfo"><span id="regionSummary" aria-live="polite"></span><button id="march" hidden>Move</button><button id="claimHub" hidden>Claim hub</button><button id="fightBand" hidden></button><button id="visitTown" hidden>Visit</button><button id="regionAction"></button></div></section>');
  $('splitArmy').onclick=reorganize;
  $('selectArmy').onclick=()=>{
    v.second=!v.second;
    updateWorldView(true);
  };
  $('march').onclick=()=>orderMarch(s.frontier?.position??capitalIndex());
  $('claimHub').onclick=()=>placeHub(s.frontier?.position);
  const canvas=$('strategicMap'),points=new Map();
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  function cameraAt(x,y,scale){
    v.x=clamp(x,.5,worldWidth()-.5);v.y=clamp(y,.5,worldWidth()-.5);
    v.scale=scale;updateWorldView();requestWorldPaint();
  }
  const zoom=amount=>cameraAt(v.x,v.y,clamp(v.scale*amount,18,108));
  for(const [name,fn] of [['+',()=>zoom(1.25)],['−',()=>zoom(.8)],['Capital',()=>{
    const c=capitalIndex(),n=worldWidth();
    v.pending=null;visitRegion(c);
    cameraAt(c%n+.5,Math.floor(c/n)+.5,54);
  }]]){
    const b=button(bar,name,fn);
    b.className='worldControl';
    b.setAttribute('aria-label',name==='Capital'?'Center capital':name==='+'?'Zoom world in':'Zoom world out');
  }
  $('regionAction').onclick=()=>{
    if(v.pending!==null){
      visitRegion(v.pending);
    }else if((s.frontier?.position??capitalIndex())===capitalIndex()){
      setWorldView(false);
    }else{
      openPanel('realm');
      $('atlas').open=true;atlas();
      $('regionInfo').scrollIntoView({block:'nearest'});
    }
  };
  function pick(x,y){
    const n=worldWidth(),col=Math.floor(v.x+x/v.scale),row=Math.floor(v.y+y/v.scale);
    if(col<0||col>=n||row<0||row>=n)return;
    const id=row*n+col;
    if(v.known.has(id)){
      v.pending=null;
      if(id===capitalIndex()){setWorldView(false);return}
      if(v.towns.has(id)){visitRegion(id);openTown(id);return}
      if(id===(s.frontier?.position??capitalIndex()))updateWorldView();
      else visitRegion(id);
    }else if(regionReachable(id,v.known,n)){
      v.pending=id;updateWorldView();
    }else{
      v.pending=null;updateWorldView();
      $('regionSummary').textContent='Select a ? next to explored land.';
    }
  }
  function offsets(x,y){
    const r=canvas.getBoundingClientRect();
    return {x:x-r.left-r.width/2,y:y-r.top-r.height/2};
  }
  function measure(){
    const [a,b=a]=points.values();
    return {...offsets((a.x+b.x)/2,(a.y+b.y)/2),span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  let anchor,moved;
  function start(){
    const p=measure();
    anchor={...p,scale:v.scale,wx:v.x+p.x/v.scale,wy:v.y+p.y/v.scale};
  }
  let hold;
  $('fightBand').onclick=()=>engageBandits(s.frontier?.position);
  v.cancel=()=>{clearTimeout(hold);points.clear()};
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    if(e.button!==0||points.size>=2)return;
    if(mapFirst()&&activePanel){closePanel();return}
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.setPointerCapture(e.pointerId);
    clearTimeout(hold);
    moved=points.size>1;start();
    if(!moved)hold=setTimeout(()=>{
      const n=worldWidth(),x=Math.floor(anchor.wx),y=Math.floor(anchor.wy);
      if(x<0||x>=n||y<0||y>=n||s.frontier?.band?.id!==y*n+x)return;
      moved=true;
      pick(anchor.x,anchor.y);
    },500);
  };
  canvas.onpointermove=e=>{
    if(!points.has(e.pointerId))return;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const p=measure();
    if(!moved&&Math.hypot(p.x-anchor.x,p.y-anchor.y)<8)return;
    clearTimeout(hold);moved=true;
    const k=clamp(anchor.scale*p.span/anchor.span,18,108);
    cameraAt(anchor.wx-p.x/k,anchor.wy-p.y/k,k);
  };
  function end(e){
    if(!points.has(e.pointerId))return;
    if(e.type==='pointerup')canvas.onpointermove(e);
    clearTimeout(hold);points.delete(e.pointerId);
    if(points.size){moved=true;start()}
    else if(!moved&&e.type==='pointerup')pick(anchor.x,anchor.y);
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end;
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    const p=offsets(e.clientX,e.clientY),k=clamp(v.scale*Math.exp(-Math.sign(e.deltaY)*.16),18,108);
    cameraAt(v.x+p.x/v.scale-p.x/k,v.y+p.y/v.scale-p.y/k,k);
  },{passive:false});
  new ResizeObserver(requestWorldPaint).observe(canvas);
}
