'use strict';

// Region selection does not reveal terrain; friendly vision does.
function regionReachable(id,known,n){
  return known.has(id)||known.has(id-n)||known.has(id+n)||
    (id%n>0&&known.has(id-1))||(id%n<n-1&&known.has(id+1));
}
// Known terrain persists in existing saves; sight is recomputed from friendly units.
const armySightRadius=2.4, settlementSightRadius=1.65;
function sightSources(){
  const f=s.frontier, sources=[{id:capitalIndex(),radius:settlementSightRadius}];
  for(const t of f?.towns||[])sources.push({id:t.id,radius:settlementSightRadius});
  for(const id of f?.hubs||[])if(!(s.conquest?.land[id]>0))sources.push({id,radius:1});
  if(s.realm?.army)for(const army of fieldArmies())if(forceSize(army)>0)
    sources.push({id:forcePosition(army),radius:armySightRadius});
  for(const scout of f?.scouts||[])sources.push({id:scout.at,radius:scout.radius});
  return sources;
}
function visibleRegions(n,sources){
  const seen=new Set();
  for(const {id,radius} of sources){
    const x=id%n,y=Math.floor(id/n),reach=Math.ceil(radius);
    for(let dy=-reach;dy<=reach;dy++)for(let dx=-reach;dx<=reach;dx++)
      if(x+dx>=0&&x+dx<n&&y+dy>=0&&y+dy<n&&dx*dx+dy*dy<=radius*radius)
        seen.add((y+dy)*n+x+dx);
  }
  return seen;
}
// Display preference only. Never pass the revealed map into rememberIntel.
let fogEnabled=false,fullMapSight=null;
function mapSight(){
  const count=worldWidth()**2;
  if(fullMapSight?.size!==count)fullMapSight=new Set(Array.from({length:count},(_,i)=>i));
  return fullMapSight;
}
function setupFog(){
  try{fogEnabled=localStorage.getItem('ascension-fog')==='on'}catch{}
  const toggle=button($('panel-settings'),'',()=>{
    fogEnabled=!fogEnabled;
    try{localStorage.setItem('ascension-fog',fogEnabled?'on':'off')}catch{}
    label();
    if(strategic.open)updateWorldView(true);
    if($('atlas').open)atlas();
  });
  function label(){
    toggle.textContent='Fog of war · '+(fogEnabled?'On':'Off');
    toggle.setAttribute('aria-pressed',String(fogEnabled));
  }
  toggle.id='toggleFog';toggle.style.minHeight='44px';
  $('panel-settings').prepend(toggle);label();
}
function currentSight(){return visibleRegions(worldWidth(),sightSources())}
function isRegionVisible(id){return currentSight().has(id)}
// Remember observations, never the hidden current position of an enemy.
const enemyIntelLifetime=7*24; // one tick per game hour
function lastSeenEnemy(f,tick=s.tick){const b=f?.intel?.band;return b&&tick-b.tick<enemyIntelLifetime?b:null}
function rememberIntel(f,visible){
  const intel=f.intel??={homes:{},band:null};
  intel.deposits??={};
  for(const id of visible){
    const ai=s.generation?.homes?.[id],a=s.factions?.[ai];
    if(a)intel.homes[id]={ai,name:a.name,tick:s.tick};
    else delete intel.homes[id];
    const vein=s.generation?.deposits?.[id];
    if(vein)intel.deposits[id]={kind:vein.kind,remaining:vein.remaining,tick:s.tick};
  }
  const band=f.band;
  if(band&&visible.has(band.id))intel.band={id:band.id,tick:s.tick,hp:band.hp};
  else if(intel.band&&(visible.has(intel.band.id)||!lastSeenEnemy(f)))intel.band=null;
}
function refreshWorldSight(){
  const f=frontier(),known=new Set(f.known),visible=currentSight();
  for(const id of visible)if(!known.has(id)){f.known.push(id);known.add(id);const q=realm();q.explored=(q.explored||0)+1}
  rememberIntel(f,visible);
  return visible;
}
function visitRegion(id){
  const f=frontier(),n=worldWidth();refreshWorldSight();
  if(!Number.isInteger(id)||id<0||id>=n*n||!f.known.includes(id))return false;
  regionNotice();f.position=id;stats();return true;
}

// Region-space camera, independent of the city transform and save data.
const strategic={open:false,source:null,pending:null,scale:54,x:0,y:0,frame:0};
const regionColors={Plains:'#83965c',Forest:'#35674c',Mountains:'#737882',
  River:'#508eaa',Lake:'#357594',Ocean:'#20516e',Tundra:'#a6bec0',Desert:'#c4a363',Bridge:'#b69868'};

function setWorldView(open){
  if(open===strategic.open)return;
  strategic.open=open;
  document.body.classList.toggle('world-view',open);
  $('worldLayer').hidden=!open;
  $('viewport').inert=open;
  labelViewButton();
  if(open){
    if(mapFirst())closePanel();
    setMini(false);
    if(strategic.source!==s){
      chart.selected=capitalIndex();chart.fitted=false;chart.marks=[];
      const n=worldWidth(),id=s.frontier?.position??capitalIndex();
      Object.assign(strategic,{source:s,armyId:strategic.armyId||null,scale:54,x:id%n+.5,y:Math.floor(id/n)+.5,pending:null});
    }
    updateWorldView(true);
    startLivingMap();
  }else{
    stopLivingMap();
    syncPolitical();
    strategic.cancel();
    if(mapFirst())setMini(miniVisible);
    if(mapFirst())closePanel();
  }
}

function updateWorldView(force=false){
  const v=strategic;
  if(!v.open){
    if(v.source&&v.source!==s)Object.assign(v,{source:null,known:null,towns:null});
    return;
  }
  syncPolitical();
  labelViewButton();
  const observed=refreshWorldSight(),visible=fogEnabled?observed:mapSight(),f=s.frontier,capital=capitalIndex(),pos=f?.position??capital;
  const towns=f?.towns||[],known=f?.known||[capital];
  if(v.pending!==null&&known.includes(v.pending)){f.position=v.pending;v.pending=null;}
  const id=v.pending??f.position??pos,town=towns.find(t=>t.id===id);
  const count=known.length;
  let label;
  if(v.pending!==null){
    label=fogEnabled?'Unexplored · Send a scout or march toward the fog':
      (territory(id)?.name||'Region '+id)+' · '+(s.generation?.cells[id]||'Land');
  }else{
    const place=id===capital?(s.kingdom?.name||'Capital')+' · '+s.pop+' people':
      town?'Town '+id+' · '+town.pop+' people'+(town.road?' · Trade road':''):
      (visible.has(id)?territory(id)?.name:f.intel?.homes[id]?.name)||'Region '+id;
    label=place+' · '+(s.generation?.cells[id]||'Region '+id);
    if(!visible.has(id))label+=' · Last explored; no current sight';
  }
  if(v.scale<=36&&v.pending===null&&!town&&id!==capital&&!f.intel?.homes[id])label=(s.generation?.cells[id]||'Region '+id)+(visible.has(id)?'':' · Out of sight');
  if((!fogEnabled||v.pending===null)&&worldLandmark(id))label+=' · '+worldLandmark(id)+(worldPassable(id)?' · Crossing':'');
  label+=worldOrders(id)+scoutOrders(id);
  syncForceDock();
  const bandLabel=banditInfo(id);
  if(bandLabel)label=bandLabel;
  else if(!visible.has(id)&&lastSeenEnemy(f)?.id===id)label+=' · Enemy last seen · '+f.intel.band.hp+' HP at sighting · '+journeyLabel(s.tick-f.intel.band.tick)+' ago';
  const rememberedDeposit=!visible.has(id)&&f.intel?.deposits?.[id];
  if(rememberedDeposit)label+=' · Known '+rememberedDeposit.kind+' deposit · '+(rememberedDeposit.remaining?'Last recorded '+rememberedDeposit.remaining:'Last recorded depleted');
  label+=' · '+livingDayLabel(s.tick)+' · '+livingWeather(s.tick);
  const summary=$('regionSummary'),action=$('regionAction');
  if(summary.textContent!==label)summary.textContent=label;
  $('visitTown').hidden=!town||v.pending!==null;
  const text=v.pending!==null?(fogEnabled?'Unexplored':'Distant'):id===capital?'City':town?'Manage':'Inspect';
  if(action.textContent!==text)action.textContent=text;
  action.disabled=v.pending!==null;
  const signature=[id,count,fogEnabled?[...visible].join(','):'all',s.realm?.army,JSON.stringify(f?.armies||[]),JSON.stringify(f?.scouts||[]),v.armyId,f?.hubs?.length,JSON.stringify(f.camps||[]),f?.band?.id,JSON.stringify(f.intel),towns.length,towns.filter(t=>t.road).length,s.tick,!!s.generation?.deposits[id]?.remaining].join('/');
  if(force||v.signature!==signature){
    v.signature=signature;
    v.known=new Set(known);v.visible=visible;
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

// A cached continuous raster, not a grid of square stamps. A small warped
// bilinear field blends biome colors; never sample undiscovered biome data.
const organicPalette={Plains:[122,144,79],Forest:[49,91,59],Mountains:[125,124,114],River:[64,126,140],Lake:[48,103,128],Ocean:[32,77,105],Tundra:[163,184,178],Desert:[191,153,91],Bridge:[171,143,96]};
function organicNoise(x,y){const z=Math.sin(x*127.1+y*311.7)*43758.5453;return z-Math.floor(z)}
function smoothstep(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
function terrainPixels(n,cells,known,sources,res=16){
  const side=n*res,pixels=new Uint8ClampedArray(side*side*4),light=new Float32Array(side*side);
  for(const {id,radius} of sources){
    const cx=(id%n+.5)*res,cy=(Math.floor(id/n)+.5)*res,rr=(radius+.5)*res;
    for(let y=Math.max(0,Math.floor(cy-rr));y<Math.min(side,Math.ceil(cy+rr));y++)
      for(let x=Math.max(0,Math.floor(cx-rr));x<Math.min(side,Math.ceil(cx+rr));x++){
        const d=Math.hypot(x+.5-cx,y+.5-cy)/res;
        const v=1-smoothstep((d-radius+.30)/.80);
        const i=y*side+x;if(v>light[i])light[i]=v;
      }
  }
  const dark=[20,34,39];
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const rx=(x+.5)/res-.5,ry=(y+.5)/res-.5;
    const wx=rx+.17*Math.sin(ry*2.4+rx*.9)+.07*Math.sin(rx*5+ry*4),
      wy=ry+.17*Math.sin(rx*2.1-ry*.8)+.07*Math.cos(ry*5-rx*4);
    const ix=Math.floor(wx),iy=Math.floor(wy),u=smoothstep(wx-ix),v=smoothstep(wy-iy);
    let red=0,green=0,blue=0,coverage=0;
    for(const [dx,dy,w] of [[0,0,(1-u)*(1-v)],[1,0,u*(1-v)],[0,1,(1-u)*v],[1,1,u*v]]){
      const a=Math.max(0,Math.min(n-1,ix+dx)),b=Math.max(0,Math.min(n-1,iy+dy)),id=b*n+a;
      if(!known.has(id))continue;
      const rgb=organicPalette[cells?.[id]]||organicPalette.Plains;
      red+=rgb[0]*w;green+=rgb[1]*w;blue+=rgb[2]*w;coverage+=w;
    }
    const index=y*side+x,offset=index*4,sight=sources.length?light[index]:1;
    if(coverage>0){
      const grain=(organicNoise(x,y)-.5)*9+Math.sin(wx*8+Math.sin(wy*6))*3;
      const fade=smoothstep(coverage)*(.40+.60*sight);
      pixels[offset]=dark[0]+(red/coverage+grain-dark[0])*fade;
      pixels[offset+1]=dark[1]+(green/coverage+grain-dark[1])*fade;
      pixels[offset+2]=dark[2]+(blue/coverage+grain-dark[2])*fade;
    }else{const haze=(organicNoise(x,y)-.5)*3;pixels[offset]=dark[0]+haze;pixels[offset+1]=dark[1]+haze;pixels[offset+2]=dark[2]+haze}
    pixels[offset+3]=255;
  }
  return {side,pixels};
}
let terrainRaster=null,terrainRasterWorld=null,terrainRasterKey='';
function worldTerrain(){
  const sources=fogEnabled?sightSources():[],n=worldWidth(),known=fogEnabled?(strategic.known||new Set([capitalIndex()])):mapSight();
  const key=fogEnabled?[...known].join(',')+'|'+sources.map(x=>x.id+':'+x.radius).join(','):'all';
  if(terrainRaster&&terrainRasterWorld===s&&terrainRasterKey===key)return terrainRaster;
  const {side,pixels}=terrainPixels(n,s.generation?.cells,known,sources,Math.min(16,Math.floor(480/n)));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=side;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(side,side);image.data.set(pixels);ctx.putImageData(image,0,0);
  terrainRaster=canvas;terrainRasterWorld=s;terrainRasterKey=key;return canvas;
}
// Original layered campaign artwork, drawn in world coordinates.
// No external artwork or network dependencies. Bounded detail at low zoom.
function artPoly(ctx,points,fill,stroke=null,width=1){
 ctx.beginPath();for(const [i,p] of points.entries())i?ctx.lineTo(...p):ctx.moveTo(...p);ctx.closePath();
 ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function artShadow(ctx,x,y,rx,ry){ctx.fillStyle='#172a2455';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function artPine(ctx,x,y,h){
 artShadow(ctx,x,y+4,h*.44,h*.17);
 ctx.fillStyle='#766146';ctx.fillRect(x-1,y-1,2,7);
 for(const [top,wide,base] of [[.8,.32,.12],[.60,.42,.22],[.39,.49,.36]].reverse()){
   const a=y-h*top,b=y+h*base*.5,r=h*wide;
   artPoly(ctx,[[x,a],[x-r,b],[x+r,b]],'#244d39');
   artPoly(ctx,[[x,a],[x-r,b],[x-1,b-3]],'#71915b');
 }
}
function artPeak(ctx,x,y,h,r){
 artShadow(ctx,x+3,y,r+4,7);
 artPoly(ctx,[[x-r,y],[x-7,y-h*.68],[x,y-h],[x+r*.40,y-h*.43],[x+r,y]],'#4e5d59','#3c4b47',.65);
 artPoly(ctx,[[x-r,y],[x-7,y-h*.68],[x,y-h],[x-3,y-h*.30]],'#899388');
 artPoly(ctx,[[x-7,y-h*.68],[x,y-h],[x+r*.40,y-h*.43],[x+2,y-h*.59],[x-1,y-h*.50],[x-4,y-h*.70]],'#e0dfd1');
 artPoly(ctx,[[x,y-h],[x+r*.40,y-h*.43],[x+r,y],[x+4,y-5]],'#5d6864');
 ctx.strokeStyle='#a1a396';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(x-4,y-h*.53);ctx.lineTo(x-10,y-h*.23);ctx.stroke();
}
function drawRelief(ctx,biome,cx,cy,k,id){
 if(!biome)return;
 ctx.save();ctx.translate(cx,cy);ctx.scale(k/54,k/54);
 // Clip at tile edge so artwork cannot reveal unexplored neighboring tiles.
 ctx.beginPath();ctx.rect(-27,-27,54,54);ctx.clip();
 const detailed=k>=32,shift=(organicNoise(id,3)-.5)*10;
 const fixed=s.generation?.mapId===fixedWorldId;
 if(ascensionWorldEnvironment(ctx,biome,id,k)){}
 else if(biome==='Forest'){
   for(let j=0;j<(detailed?6:3);j++){
     const x=(organicNoise(id,j)-.5)*36,y=-6+j*4+(organicNoise(j,id)-.5)*7;
     artPine(ctx,x,y,14+organicNoise(id,j+12)*10);
   }
 }else if(biome==='Mountains'){
   if(detailed){artPeak(ctx,-15,6,26,18);artPeak(ctx,14,8,31,17)}
   artPeak(ctx,shift,15+shift,31+organicNoise(id,9)*12,22);
 }else if(fixed&&(biome==='River'||biome==='Bridge')){
   const bend=y=>54*riverBend(Math.floor(id/worldWidth())+.5+y/54,id%worldWidth());
   ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(bend(-36),-36);
   for(let y=-33;y<=36;y+=3)ctx.lineTo(bend(y),y);
   for(const [width,color] of [[26,'#8b9a70'],[22,'#5d806d'],[18,'#285d70'],[13,'#478e9e'],[2,'#b3d4c088']]){
     ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
   }
   if(detailed){
     ctx.strokeStyle='#c0e0d18c';ctx.lineWidth=.8;
     for(const y of [-19,-5,11,20]){
       const x=bend(y);ctx.beginPath();ctx.moveTo(x-5,y);ctx.quadraticCurveTo(x,y-2,x+5,y+1);ctx.stroke();
     }
   }
   if(biome==='Bridge'){
     ctx.fillStyle='#20323588';ctx.fillRect(-27,-7,54,20);
     ctx.fillStyle='#907a5c';ctx.fillRect(-27,-10,54,19);
     ctx.fillStyle='#c3ab83';ctx.fillRect(-27,-8,54,13);
     ctx.strokeStyle='#58483c';ctx.lineWidth=1.2;
     for(let x=-25;x<27;x+=7){ctx.beginPath();ctx.moveTo(x,-8);ctx.lineTo(x,5);ctx.stroke()}
     ctx.fillStyle='#e4cfaa';ctx.fillRect(-27,-11,54,3);ctx.fillRect(-27,6,54,3);
     for(const x of [-23,-11,11,23]){ctx.fillStyle='#706450';ctx.fillRect(x-2,-13,4,24);ctx.fillStyle='#d4c7a8';ctx.fillRect(x-2,-14,4,4)}
   }
 }else if(biome==='Bridge'){
   ctx.fillStyle='#4c808c';ctx.fillRect(-12,-27,24,54);ctx.fillStyle='#c6ac86';ctx.fillRect(-27,-8,54,16);
 }else if(['Ocean','Lake','River'].includes(biome)){
   ctx.strokeStyle='#a5ccca66';ctx.lineWidth=.8;
   for(const y of [-10,6,18]){ctx.beginPath();ctx.moveTo(-22,y);ctx.quadraticCurveTo(-12,y-3,0,y);ctx.quadraticCurveTo(12,y+3,22,y);ctx.stroke()}
 }else if(fixed&&isChokepoint(id)){
   ctx.strokeStyle='#686c53';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(0,-27);ctx.quadraticCurveTo(5,0,0,27);ctx.stroke();
   ctx.strokeStyle='#b6a17a';ctx.lineWidth=8;ctx.stroke();
   if(detailed)for(const x of [-15,15]){artShadow(ctx,x,10,7,3);ctx.fillStyle='#7b8074';ctx.fillRect(x-4,-6,8,15);ctx.fillStyle='#c4bba0';ctx.fillRect(x-5,-9,10,4)}
 }else if(detailed&&biome==='Plains'){
   ctx.strokeStyle='#bdc18b70';ctx.lineWidth=1;
   for(const [x,y] of [[-13,-8],[9,2],[-6,15]]){ctx.beginPath();ctx.moveTo(x-4,y+2);ctx.quadraticCurveTo(x,y-3,x+4,y+2);ctx.stroke()}
 }else if(detailed&&biome==='Tundra'){
   artPoly(ctx,[[-18,8],[-8,-5],[4,1],[14,-7],[24,11]],'#d8ded285');
 }else if(detailed&&biome==='Desert'){
   ctx.strokeStyle='#e4c68c9c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-23,4);ctx.quadraticCurveTo(-6,-11,23,8);ctx.stroke();
 }
 ctx.restore();
}
function drawCampaignCamp(ctx,x,y,k){
 ctx.save();ctx.translate(x,y);ctx.scale(k/54,k/54);artShadow(ctx,0,5,24,19);
 ctx.strokeStyle='#b79d6a';ctx.lineWidth=2;ctx.setLineDash([3,3]);ctx.beginPath();ctx.ellipse(0,1,23,18,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
 for(const [tx,ty] of [[-12,-6],[12,-5],[-10,9],[12,11]]){
   artPoly(ctx,[[tx-8,ty+5],[tx,ty-9],[tx+8,ty+5]],'#c4ad81','#5d4f3c',.7);
   artPoly(ctx,[[tx,ty-9],[tx+8,ty+5],[tx,ty+5]],'#8f7657');
 }
 ctx.fillStyle='#f2a849';ctx.beginPath();ctx.arc(0,2,3.2,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#ffe1a0';ctx.beginPath();ctx.arc(0,1,1.7,0,Math.PI*2);ctx.fill();
 if(k>=45){ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.strokeStyle='#24332b';ctx.lineWidth=3;ctx.strokeText('WAR CAMP',0,24);ctx.fillStyle='#ffe5ad';ctx.fillText('WAR CAMP',0,24)}
 ctx.restore();
}
function drawCampaignCastle(ctx,x,y,k,color,capital){
 ctx.save();ctx.translate(x,y);ctx.scale(k/54,k/54);
 const size=capital?1:.83;ctx.scale(size,size);
 artShadow(ctx,2,11,25,13);
 // Oblique stone surfaces and roofs convey depth without changing the world tile.
 const stone=(x,y,w,h,d=4)=>{
   artPoly(ctx,[[x,y],[x+w,y],[x+w,y-h],[x,y-h]],'#b6b2a0','#555b53',.5);
   artPoly(ctx,[[x+w,y],[x+w+d,y-d],[x+w+d,y-h-d],[x+w,y-h]],'#757c72','#555b53',.5);
   artPoly(ctx,[[x,y-h],[x+d,y-h-d],[x+w+d,y-h-d],[x+w,y-h]],'#d4c9ae','#555b53',.5);
   if(k>=36){
     ctx.strokeStyle='#78796d66';ctx.lineWidth=.55;
     for(let row=1;row<h/4;row++){const yy=y-row*4;ctx.beginPath();ctx.moveTo(x+.5,yy);ctx.lineTo(x+w-.5,yy);ctx.stroke();
       for(let col=x+2+(row%2)*2;col<x+w-1;col+=5){ctx.beginPath();ctx.moveTo(col,yy);ctx.lineTo(col,yy+3);ctx.stroke()}}
   }
 };
 const tower=(x,y,h,w,roof=false)=>{
   stone(x-w/2,y,w,h);
   const top=y-h;
   if(roof){
     artPoly(ctx,[[x-w/2-2,top],[x,top-11],[x+w/2+5,top-3],[x+w/2+2,top+1]],'#884d3a','#533f34',.7);
     artPoly(ctx,[[x,top-11],[x+w/2+5,top-3],[x+w/2+2,top+1],[x,top]],'#613b31');
   }else{
     stone(x-w/2-1,top+2,w+2,4,4);
     for(let xx=x-w/2-1;xx<x+w/2;xx+=4){ctx.fillStyle='#d7cdb6';ctx.fillRect(xx,top-5,2.5,5)}
   }
   ctx.fillStyle='#394641';ctx.fillRect(x-1,top+7,2,5);
 };
 // Keep the rear keep behind the walls, then draw the foreground gatehouse.
 if(k<28||!campaignModel(ctx,capital?'keep':'town_hall',46)){
 tower(-2,2,24,13,capital);
 tower(-15,8,17,9,false);
 tower(13,6,19,9,false);
 stone(-13,13,28,12);
 ctx.fillStyle='#4a4b40';ctx.beginPath();ctx.arc(1,9,4,Math.PI,0);ctx.lineTo(5,14);ctx.lineTo(-3,14);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#d9cbb1';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(1,9,4.7,Math.PI,0);ctx.stroke();
 if(k>=36){
   for(const xx of [-9,8]){ctx.fillStyle='#3b4941';ctx.fillRect(xx,4,2,4)}
   artPoly(ctx,[[-4,15],[6,15],[10,22],[-7,22]],'#b19a75');
 }
 }
 const flagX=capital?3:0,flagTop=capital?-37:-33;
 ctx.strokeStyle='#dec28d';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(flagX,-22);ctx.lineTo(flagX,flagTop);ctx.stroke();
 ctx.drawImage(realmFlag(0,color),flagX+1,flagTop,21,14);
 ctx.restore();
}


// Routes are presentation-only, follow known traversable regions and never reveal fog.
let tradePathCache={world:null,key:'',paths:new Map()};
function visibleTradePaths(capital,towns,known){
  const key=[capital,[...known].sort((a,b)=>a-b).join(','),towns.map(t=>t.id).join(',')].join('/');
  if(tradePathCache.world===s&&tradePathCache.key===key)return tradePathCache.paths;
  const prev=new Map([[capital,null]]),queue=[capital];
  for(const id of queue)for(const next of adjacentRegions(id)){
    if(prev.has(next)||!known.has(next)||!worldPassable(next))continue;
    prev.set(next,id);queue.push(next);
  }
  const paths=new Map();
  for(const t of towns){
    if(!prev.has(t.id)||t.id===capital)continue;
    const p=[];for(let j=t.id;j!==null;j=prev.get(j))p.unshift(j);paths.set(t.id,p);
  }
  tradePathCache={world:s,key,paths};return paths;
}
function caravanPosition(path,tick,offset){
  if(path.length<2)return null;
  const phase=((tick+offset)%24+24)%24/24;
  const distance=(1-Math.abs(2*phase-1))*(path.length-1);
  const i=Math.min(path.length-2,Math.floor(distance));
  return {from:path[i],to:path[i+1],fraction:distance-i};
}
function paintWorld(){
  const canvas=$('strategicMap'),ctx=canvas.getContext('2d'),v=strategic;
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,devicePixelRatio);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(chart.fitted)Object.assign(v,politicalFit(canvas));
  if(v.scale<=politicalLimit)return paintPolitical(ctx,w,h);
  ctx.fillStyle='#0e2028';ctx.fillRect(0,0,w,h);
  const n=worldWidth(),k=v.scale,capital=capitalIndex();
  const selected=v.pending??s.frontier?.position??capital;
  const left=w/2-v.x*k,top=h/2-v.y*k;
  const centerX=id=>left+(id%n+.5)*k,centerY=id=>top+(Math.floor(id/n)+.5)*k;
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+Math.round(k*.43)+'px system-ui';
  ctx.imageSmoothingEnabled=true;ctx.drawImage(worldTerrain(),left,top,n*k,n*k);
  const markers=[],rivalHomes=[],ambientTiles=[];
  for(let y=Math.max(0,Math.floor(-top/k));y<Math.min(n,(h-top)/k);y++){
    for(let x=Math.max(0,Math.floor(-left/k));x<Math.min(n,(w-left)/k);x++){
      const id=y*n+x,cx=centerX(id),cy=centerY(id);
      const seen=!fogEnabled||v.known.has(id),live=v.visible.has(id);
      const biome=seen?s.generation?.cells[id]:null;
      const owned=id===capital||v.towns.has(id);
      if(live&&seen)ambientTiles.push({id,x:cx,y:cy,biome,settled:owned||s.generation?.homes?.[id]!=null,camp:hasWarCamp(id)});
      if(seen){
        ctx.globalAlpha=live?1:.34;
        drawRelief(ctx,biome,cx,cy,k,id);ctx.globalAlpha=1;
        if(isChokepoint(id)&&k>=48){ctx.save();ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#182c29';ctx.fillStyle='#f3d9a3';const label=worldLandmark(id).replace(' Bridge ',' B. ').replace(' Pass ',' P. ');ctx.strokeText(label,cx,cy+k*.40);ctx.fillText(label,cx,cy+k*.40);ctx.restore()}
        if(isBlockaded(id)){ctx.save();ctx.translate(cx,cy);const r=Math.max(8,k*.25);ctx.strokeStyle='#f2c96b';ctx.fillStyle='#513a2b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-r*.6,-r*.6);ctx.lineTo(r*.6,r*.6);ctx.moveTo(r*.6,-r*.6);ctx.lineTo(-r*.6,r*.6);ctx.stroke();ctx.restore()}
        const owner=territory(id);
        if(owner&&live&&!owned){
          const ai=s.generation?.homes?.[id];
          if(ai!=null&&s.factions[ai])rivalHomes.push({id,ai,owner});
          else{ctx.fillStyle=owner.color;ctx.beginPath();ctx.arc(cx,cy,Math.max(3,k*.10),0,Math.PI*2);ctx.fill();}
        }
        const vein=live?s.generation?.deposits[id]:s.frontier?.intel?.deposits?.[id];
        if(vein&&!owned){
          ctx.save();ctx.globalAlpha=live?1:.8;
          ctx.fillStyle=vein.remaining?(vein.kind==='gold'?'#ffe073':'#eef5ff'):'#a6a9a4';
          ctx.strokeStyle='#192522';ctx.lineWidth=3;
          const symbol=s.frontier?.hubs?.includes(id)?'⚒':vein.remaining?'◆':'◇';
          ctx.strokeText(symbol,cx,cy);ctx.fillText(symbol,cx,cy);ctx.restore();
        }
      }
      if(seen&&hasWarCamp(id))drawCampaignCamp(ctx,cx,cy,k);
      if(owned||selected===id)markers.push(id);
    }
  }
  ctx.strokeStyle='#ffdd8e';ctx.lineWidth=2;ctx.setLineDash([5,4]);
  const tradeTowns=[...v.towns.values()].filter(t=>t.road),paths=visibleTradePaths(capital,tradeTowns,v.known);
  for(const path of paths.values()){
    ctx.beginPath();
    path.forEach((id,i)=>i?ctx.lineTo(centerX(id),centerY(id)):ctx.moveTo(centerX(id),centerY(id)));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const ambientTrade=tradeTowns.slice(0,24).filter(t=>t.stock.wood>=4&&paths.has(t.id)).map(t=>({id:t.id,path:paths.get(t.id)}));
  for(const {id,ai,owner} of rivalHomes){
    const a=s.factions[ai],x=centerX(id),y=centerY(id),z=Math.max(.5,k/54);
    ctx.save();ctx.translate(x,y);ctx.scale(z,z);ctx.fillStyle='#20382bdc';ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=owner.color;ctx.lineWidth=2;ctx.stroke();
    const houses=Math.min(4,Math.max(1,Math.floor(Math.sqrt(a.land||1))));
    if(k<28||!campaignModel(ctx,'keep',37))for(let j=0;j<houses;j++){const dx=(j%2)*9-9,dy=Math.floor(j/2)*9-7;ctx.fillStyle='#b4aa90';ctx.fillRect(dx,dy,8,7);ctx.fillStyle='#695745';ctx.beginPath();ctx.moveTo(dx-1,dy);ctx.lineTo(dx+4,dy-5);ctx.lineTo(dx+9,dy);ctx.fill()}
    ctx.drawImage(realmFlag(ai+1,owner.color),-12,-27,24,16);
    ctx.fillStyle='#f1dfb6';ctx.font='bold 9px system-ui';ctx.fillText(String(a.land),0,20);ctx.restore();
  }
  for(const army of fieldArmies()){
    if(army.goal==null||!forceSize(army))continue;
    const path=marchPath(army.goal,army);
    if(!path?.length)continue;
    const pos=armyTravelPosition(army);
    ctx.save();
    ctx.globalAlpha=army===commandedArmy()?1:.72;
    ctx.beginPath();ctx.moveTo(left+pos.x*k,top+pos.y*k);
    for(const id of path)ctx.lineTo(centerX(id),centerY(id));
    ctx.lineWidth=4;ctx.strokeStyle='#272119';ctx.stroke();
    ctx.setLineDash([6,4]);ctx.lineWidth=2;ctx.strokeStyle='#ffdf83';ctx.stroke();
    ctx.setLineDash([]);ctx.beginPath();
    ctx.arc(centerX(army.goal),centerY(army.goal),6,0,Math.PI*2);
    ctx.fillStyle='#242321';ctx.fill();ctx.stroke();ctx.restore();
  }
  const columns=fieldArmies().filter(armyVisible).map(army=>{
    const at=forcePosition(army),next=army.goal==null?null:marchPath(army.goal,army)?.[0];
    const fight=army.goal==null&&v.visible.has(at)&&(
      s.conquest?.assaults?.find(b=>b.id===at)||
      s.conquest?.marches?.find(b=>b.id===at&&b.def===0));
    return {army,at,next,fight};
  });
  for(const scout of s.frontier?.scouts||[]){
    const x=centerX(scout.at),y=centerY(scout.at)+k*.23;
    ctx.save();ctx.translate(x,y);ctx.fillStyle='#d7e0a2';ctx.strokeStyle='#294739';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,-k*.15);ctx.lineTo(k*.14,k*.10);ctx.lineTo(0,k*.06);ctx.lineTo(-k*.14,k*.10);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
  for(const [key,o] of Object.entries(s.frontier?.intel?.homes||{})){
    const id=+key;if(v.visible.has(id)||!v.known.has(id))continue;
    const x=centerX(id),y=centerY(id);if(x<-k||y<-k||x>w+k||y>h+k)continue;
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=.8;
    const rad=Math.max(7,k*.25);
    ctx.fillStyle='#303e39';ctx.strokeStyle='hsl('+((o.ai*137+8)%360)+' 48% 62%)';ctx.lineWidth=2;ctx.setLineDash([3,3]);
    ctx.beginPath();ctx.arc(0,0,rad,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#e6d3a5';ctx.font='bold '+Math.max(11,k*.32)+'px system-ui';ctx.fillText('⌂',0,0);
    if(k>=40){ctx.font='10px system-ui';ctx.fillText(o.name,0,rad+8)}ctx.restore();
  }
  const band=s.frontier?.band,remembered=lastSeenEnemy(s.frontier);
  if(band&&v.visible.has(band.id))drawBand(ctx,centerX(band.id),centerY(band.id),k);
  else if(remembered&&v.known.has(remembered.id)&&!v.visible.has(remembered.id)){
    const x=centerX(remembered.id),y=centerY(remembered.id);
    ctx.save();const radius=Math.max(10,k*.27);ctx.fillStyle='#422c29';ctx.strokeStyle='#f2c58a';ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);
    ctx.font='bold '+Math.max(12,k*.36)+'px system-ui';ctx.fillStyle='#ffe1ad';ctx.fillText('?',x,y);
    ctx.font='bold 10px system-ui';ctx.fillText('LAST SEEN',x,y+radius+8);ctx.restore();
  }
  for(const id of markers){
    const cx=centerX(id),cy=centerY(id);
    if(id===capital||v.towns.has(id)){
      drawCampaignCastle(ctx,cx,cy,k,s.kingdom?.color||'#c49c55',id===capital);
    }
    if(selected===id){
      ctx.strokeStyle='white';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(cx,cy,k*.43,0,Math.PI*2);ctx.stroke();
    }
  }
  prepareLivingMap({w,h,dpr,k,n,left,top,columns,tiles:ambientTiles,trade:ambientTrade,visible:v.visible,world:s});
}


// Cosmetic animation is independent of simulation RNG, stock and saved state.
const livingMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const livingMapState={scene:null,timer:null,phase:0,lastTick:-1,tickTime:0};
const livingHash=(id,salt=0)=>((Math.imul((id+1)^Math.imul(salt+17,0x9e3779b1),0x85ebca6b)>>>0)%10000)/10000;
function livingDayLabel(tick){const h=tick%24;return h<5?'Night':h<8?'Dawn':h<17?'Daylight':h<20?'Dusk':'Night'}
function livingWeather(tick){return ['Clear','Breezy','Cloudy','Clear','Light rain','Clear','Breezy','Cloudy'][Math.floor(livingHash(Math.floor(tick/24),7)*8)]}
function livingNight(tick){const h=tick%24;return h<5||h>=21?.25:h<8?.25*(8-h)/3:h>=17?.25*(h-17)/4:0}
function livingWildlife(tiles,k){
 if(k<30)return [];
 const out=[];
 for(const t of tiles){
   if(t.settled||t.camp)continue;
   const h=livingHash(t.id,1);let kind=null;
   if(t.biome==='Forest'&&h<.24)kind=h<.08?'wolf':'deer';
   else if(t.biome==='Plains'&&h<.13)kind='deer';
   else if(['Mountains','River','Lake','Bridge','Ocean'].includes(t.biome)&&h<.11)kind='bird';
   if(kind)out.push({...t,kind,phase:livingHash(t.id,2)*Math.PI*2});
 }
 return out.sort((a,b)=>livingHash(a.id,4)-livingHash(b.id,4)).slice(0,18);
}
function prepareLivingMap(scene){
 const c=$('livingMap');if(!c)return;const st=livingMapState;
 if(st.scene?.world!==scene.world){st.phase=0;st.lastTick=-1;st.tickTime=0}
 trackRetreats(st,scene);
 st.scene={...scene,wildlife:livingWildlife(scene.tiles,scene.k),
 settlements:scene.tiles.filter(t=>t.settled||t.camp).slice(0,16),
 water:scene.tiles.filter(t=>['River','Bridge','Lake','Ocean'].includes(t.biome)).slice(0,24)};
 const width=Math.round(scene.w*scene.dpr),height=Math.round(scene.h*scene.dpr);
 if(c.width!==width||c.height!==height){c.width=width;c.height=height}
 if(st.lastTick!==s.tick){st.lastTick=s.tick;st.tickTime=st.phase}
 drawLivingMap();
}
function livingAnimationAllowed(open,hidden,reduced,gameSpeed){return !!open&&!hidden&&!reduced&&gameSpeed>0}
function startLivingMap(){
 if(strategic.scale<=politicalLimit||livingMapState.timer!==null||livingMotion.matches||document.hidden||!strategic.open)return;
 let last=performance.now();
 livingMapState.timer=setInterval(()=>{
   const now=performance.now(),elapsed=Math.min(.15,(now-last)/1000);last=now;
   if(!livingAnimationAllowed(strategic.open,document.hidden,livingMotion.matches,speed))return;
   livingMapState.phase+=elapsed;drawLivingMap();
 },1000/24);
}
function stopLivingMap(){if(livingMapState.timer!==null)clearInterval(livingMapState.timer);livingMapState.timer=null}
function livingAnimal(ctx,t,k,time){
 const p=t.phase+time*(t.kind==='bird'?.66:t.kind==='wolf'?.9:.48);
 const x=t.x+Math.sin(p)*k*.20,y=t.y+Math.cos(p*1.6)*k*.17;
 const z=Math.max(.45,k/80),step=Math.sin(time*10+t.phase)*1.4;
 ctx.save();ctx.beginPath();ctx.rect(t.x-k/2,t.y-k/2,k,k);ctx.clip();ctx.translate(x,y);ctx.scale(Math.cos(p)>=0?z:-z,z);
 if(t.kind==='bird'){
   ctx.strokeStyle='#e4dfbf';ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(-5,step);ctx.quadraticCurveTo(-2,-3,0,0);ctx.quadraticCurveTo(2,-3,5,step);ctx.stroke();
 }else{
   artShadow(ctx,0,5,6,2);const deer=t.kind==='deer',fur=deer?'#ba8c56':'#9a9f98';
   artPoly(ctx,[[-7,-2],[-4,-5],[4,-4],[7,-7],[10,-5],[8,-1],[4,2],[-5,2]],fur,'#473c30',.65);
   ctx.strokeStyle=deer?'#735138':'#4c524d';ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(-4,1);ctx.lineTo(-4+step,6);ctx.moveTo(3,1);ctx.lineTo(3-step,6);ctx.stroke();
   if(deer){ctx.strokeStyle='#b4a180';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(7,-6);ctx.lineTo(7,-12);ctx.lineTo(4,-14);ctx.moveTo(7,-10);ctx.lineTo(10,-13);ctx.stroke()}
   else artPoly(ctx,[[6,-6],[7,-10],[9,-6]],'#777d76');
   ctx.strokeStyle=fur;ctx.beginPath();ctx.moveTo(-6,-1);ctx.lineTo(-10,-3);ctx.stroke();
 }ctx.restore();
}
function livingSettlement(ctx,t,k,time,night){
 const z=Math.max(.45,k/54);ctx.save();ctx.translate(t.x,t.y);ctx.scale(z,z);
 const sx=t.camp?0:-13,sy=t.camp?0:-17;
 for(let i=0;i<3;i++){const p=(time*.25+i/3+livingHash(t.id,8))%1;ctx.fillStyle='rgba(206,210,190,'+(.22*(1-p))+')';ctx.beginPath();ctx.arc(sx+6*p,sy-8-13*p,2+p*3,0,Math.PI*2);ctx.fill()}
 if(night>0){
   const glow=ctx.createRadialGradient(t.camp?0:2,t.camp?2:7,1,t.camp?0:2,t.camp?2:7,11);
   glow.addColorStop(0,'rgba(255,191,85,'+(.32+night)+')');glow.addColorStop(1,'rgba(255,191,85,0)');ctx.fillStyle=glow;ctx.fillRect(-12,-10,26,30);
 }
 if(k>=45&&night<.22&&!t.camp)for(let j=0;j<2;j++){
   const p=time*.65+livingHash(t.id,j+11)*Math.PI*2,x=Math.sin(p)*15,y=17+Math.cos(p)*4;
   artShadow(ctx,x,y+3,2,1);ctx.fillStyle=j?'#b9a17b':'#8eab94';ctx.fillRect(x-1.3,y-4,2.6,4);ctx.fillStyle='#d8bd95';ctx.beginPath();ctx.arc(x,y-5,1.2,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
function livingWater(ctx,t,k,time){
 if(k<28)return;const phase=(time*.2+livingHash(t.id,12))%1,y=t.y+(phase-.5)*k*.65;
 ctx.save();ctx.strokeStyle='rgba(177,220,215,'+(.13+.15*Math.sin(phase*Math.PI))+')';ctx.lineWidth=Math.max(.65,k*.013);ctx.beginPath();ctx.moveTo(t.x-k*.09,y);ctx.quadraticCurveTo(t.x,y-2,t.x+k*.09,y+1);ctx.stroke();ctx.restore();
}
function livingWagon(ctx,x,y,k){
 ctx.save();ctx.translate(x,y);ctx.scale(Math.max(.45,k/54),Math.max(.45,k/54));artShadow(ctx,0,5,13,4);ctx.fillStyle='#9b7042';ctx.strokeStyle='#342e25';ctx.lineWidth=1;ctx.fillRect(-10,-5,14,9);ctx.strokeRect(-10,-5,14,9);ctx.fillStyle='#e1d0a4';ctx.fillRect(-8,-7,10,5);
 ctx.fillStyle='#4d3b2b';for(const dx of [-7,2]){ctx.beginPath();ctx.arc(dx,5,2.7,0,Math.PI*2);ctx.fill()}
 artPoly(ctx,[[5,-4],[11,-4],[13,-7],[15,-5],[13,3],[5,3]],'#bca07a','#4d3b2b',.7);ctx.restore();
}
// Interpolate only the committed leg. Never advance simulation or reveal terrain.
function columnPose(column,n,fraction){
 const {at,next,army}=column;
 const dx=next==null?0:next%n-at%n,dy=next==null?0:Math.floor(next/n)-Math.floor(at/n);
 const t=next==null?0:Math.min(1,((army.travel||0)+fraction)/marchHours(army));
 return {x:at%n+.5+dx*t,y:Math.floor(at/n)+.5+dy*t,
   direction:dx<0?'SW':dy<0?'NE':'SE'};
}
function drawColumns(ctx,scene,time,fraction){
 const {k,n,left,top,w,h}=scene;
 const marked=new Set();
 strategic.paintedArmies=new Map();
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 for(const column of scene.columns||[]){
   const {army,at,next,fight}=column;
   const pos=columnPose(column,n,fraction);
   strategic.paintedArmies.set(army,pos);
   const x=left+(pos.x+(army.id-2)*.32)*k,y=top+(pos.y-.28)*k;
   if(x < -2*k||x>w+2*k||y < -2*k||y>h+2*k)continue;
   const action=fight?'attack':next!=null?'walk':'idle';
   drawCommander(ctx,x,y,k,army,army===commandedArmy(),{action,direction:pos.direction,time});
   if(!fight||marked.has(at)||k<28)continue;
   marked.add(at);
   const end=fight.end??fight.eta,remaining=Math.max(0,end-s.tick);
   const siege=fortifiedSite(s,at);
   const label=(siege?siegeLabel(fight):'Round '+((fight.round||0)+1))+' · '+remaining+'h';
   ctx.save();ctx.translate(left+pos.x*k,top+pos.y*k);
   ctx.save();ctx.scale(k/54,k/54);
   if(k>=44)for(const y of [-10,22])
     drawCampaignSoldier(ctx,25,y,'Raider','#a43328',0,{action:'attack',direction:'NW',time:time+y*.013+.2});
   drawCampaignSoldier(ctx,19,6,'Raider','#a43328',0,{action:'attack',direction:'NW',time:time+.3});
   ctx.restore();
   ctx.font='bold 12px system-ui';
   const width=ctx.measureText(label).width+14;
   const y0=.69*k;
   ctx.fillStyle='#351b19';ctx.fillRect(-width/2,y0,width,22);
   ctx.fillStyle='#ffe4bb';ctx.fillText(label,0,y0+10);
   ctx.fillStyle='#e7a456';ctx.fillRect(-width/2,y0+20,width*Math.min(1,remaining/(siege?siegeHours:fieldHours)),2);
   ctx.restore();
 }
 ctx.restore();
}
// Keep visual departures outside saves and never grant vision along a retreat.
function trackRetreats(st,scene){
 const prior=st.scene,war=s.conquest;
 scene.retreats=[];
 scene.fronts=(war?.marches||[]).filter(m=>m.def!==undefined&&scene.visible.has(m.id)&&scene.visible.has(m.from))
   .map(({key,id,from})=>({key,id,from}));
 if(!war||prior?.world!==scene.world||livingMotion.matches)return;
 scene.retreats=(prior.retreats||[]).filter(r=>st.phase-r.start<1.6);
 for(const {key,id,from} of prior.fronts||[]){
   const ai=s.factions[key-1];
   if(ai?.power>0&&ai.fieldAt===from&&war.land[from]===key&&war.land[id]!==key&&
      !war.marches.some(m=>m.key===key&&m.id===id))
     scene.retreats.push({key,id,to:from,start:st.phase});
 }
 for(const {army,at,fight} of prior.columns||[]){
   if(!fight||at===capitalIndex()||army.armyAt!==capitalIndex()||!forceSize(army))continue;
   const to=marchPath(capitalIndex(),{...army,armyAt:at})?.[0];
   if(to!=null)scene.retreats.push({key:0,id:at,to,start:st.phase,unit:campaignFormation(army.units)[0]||'Guard'});
 }
}
function drawRetreats(ctx,scene,time){
 const {visible,n,k,left,top}=scene;
 for(const {id,to,key,unit,start} of scene.retreats||[]){
   const t=(time-start)/1.6;
   if(t<0||t>=1||!visible.has(id)||!visible.has(to))continue;
   const dx=to%n-id%n,dy=Math.floor(to/n)-Math.floor(id/n);
   const x=left+(id%n+.5+dx*t)*k,y=top+(Math.floor(id/n)+.5+dy*t)*k;
   ctx.save();ctx.translate(x,y);ctx.scale(k/54,k/54);
   ctx.globalAlpha=Math.min(1,(1-t)*4);
   const color=key?factionColor(key-1):'#4687bf';
   for(const offset of [-1,1]){
     drawCampaignSoldier(ctx,-dy*offset*6,dx*offset*6,unit||'Raider',color,offset*2*Math.sin(time*15),
       {action:'walk',direction:dx<0?'SW':dy<0?'NE':'SE',time:time+offset*.1});
   }
   ctx.restore();
 }
}
function drawReinforcements(ctx,scene,time,fraction){
 const {visible,k,n,left,top,w,h,columns}=scene;
 if(!s.conquest||k<28)return;
 for(const battle of activeBattles(s.conquest)){
   if(!visible.has(battle.id))continue;
   for(const aid of battle.aid||[]){
     if(!visible.has(aid.from))continue;
     const army=aid.key?null:columns.find(c=>c.army.id===aid.army)?.army;
     if(!aid.key&&!army)continue;
     const hours=army?marchHours(army):6;
     const progress=Math.max(0,Math.min(1,1-(aid.eta-s.tick-fraction)/hours));
     const dx=battle.id%n-aid.from%n,dy=Math.floor(battle.id/n)-Math.floor(aid.from/n);
     const t=.15+.6*progress;
     const x=left+(aid.from%n+.5+dx*t-dy*.19)*k;
     const y=top+(Math.floor(aid.from/n)+.5+dy*t+dx*.19)*k;
     if(x<-k||x>w+k||y<-k||y>h+k)continue;
     const color=army?'#4687bf':factionColor(aid.key-1);
     ctx.save();ctx.translate(x,y);ctx.scale(k/62,k/62);
     ctx.fillStyle=color;ctx.fillRect(-8,6,16,4);
     drawCampaignSoldier(ctx,0,0,army?campaignFormation(army.units)[0]||'Guard':'Raider',color,
       progress<1?2*Math.sin(time*12):0,{action:progress<1?'walk':'attack',direction:dx<0?'SW':dy<0?'NE':'SE',time});
     ctx.restore();
   }
 }
}
function drawLivingMap(){
 const st=livingMapState,a=st.scene,c=$('livingMap');
 if(!a||!c||a.world!==s||!strategic.open)return;const ctx=c.getContext('2d');if(!ctx)return;
 const {w,h,dpr,k,n,left,top}=a,time=livingMotion.matches?0:st.phase;
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const night=livingNight(s.tick),weather=livingWeather(s.tick);
 if(night){ctx.fillStyle='rgba(15,28,57,'+night+')';ctx.fillRect(0,0,w,h)}
 else if(weather==='Cloudy'||weather==='Light rain'){ctx.fillStyle='rgba(57,76,82,.07)';ctx.fillRect(0,0,w,h)}
 for(const t of a.water)livingWater(ctx,t,k,time);
 for(const t of a.wildlife)livingAnimal(ctx,t,k,time);
 for(const t of a.settlements)livingSettlement(ctx,t,k,time,night);
 if(st.lastTick!==s.tick){st.lastTick=s.tick;st.tickTime=st.phase}
 if(speed>0)st.rate=speed===6?3:1.5/Math.ceil(3/speed);
 const fraction=livingMotion.matches?0:Math.min(1,Math.max(0,(st.phase-st.tickTime)*(st.rate||0)));
 drawRivalMarches(ctx,a.visible,id=>[left+(id%n+.5)*k,top+(Math.floor(id/n)+.5)*k],k,fraction,time);
 drawReinforcements(ctx,a,time,fraction);
 drawRetreats(ctx,a,time);
 drawColumns(ctx,a,time,fraction);
 for(const t of a.trade){
   const p=caravanPosition(t.path,s.tick+fraction,t.id%12);if(!p||!a.visible.has(p.from)||!a.visible.has(p.to))continue;
   const x=left+(p.from%n+.5+(p.to%n-p.from%n)*p.fraction)*k,y=top+(Math.floor(p.from/n)+.5+(Math.floor(p.to/n)-Math.floor(p.from/n))*p.fraction)*k;
   if(x>=-k&&y>=-k&&x<=w+k&&y<=h+k)livingWagon(ctx,x,y,k);
 }
 if(weather==='Light rain'&&k>=28){ctx.strokeStyle='rgba(185,211,211,.20)';ctx.lineWidth=.7;for(let i=0;i<32;i++){const x=(livingHash(i,23)*w+time*17)%w,y=(livingHash(i,24)*h+time*80)%h;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3,y+9);ctx.stroke()}}
}

// Scaled, composition-aware original army miniatures. At most 12 models.
function campaignFormation(units){
 const types=['Guard','Cavalry','Archer','Mage'],total=types.reduce((n,k)=>n+(units[k]||0),0);
 if(!total)return [];
 const count=Math.min(12,Math.max(1,Math.ceil(total/5)));
 const present=types.filter(k=>units[k]>0);
 const n=Math.min(12,Math.max(count,present.length));
 const modelCounts=Object.fromEntries(present.map(k=>[k,1]));
 while(Object.values(modelCounts).reduce((a,b)=>a+b,0)<n){
   const k=present.reduce((a,b)=>units[a]/modelCounts[a]>=units[b]/modelCounts[b]?a:b);
   modelCounts[k]++;
 }
 return types.flatMap(k=>Array(modelCounts[k]||0).fill(k));
}
// Presentation-only ranks: infantry front, ranged support behind, cavalry on the wings.
function campaignRanks(models,stance){
 if(stance==='Wedge')return models.map((type,i)=>({
   type,x:(i%2?1:-1)*Math.ceil(i/2)*7,y:Math.ceil(i/2)*10-Math.floor(models.length/2)*5
 }));
 if(stance==='Square'){
   const width=Math.ceil(Math.sqrt(models.length));
   return models.map((type,i)=>({type,x:(i%width-(width-1)/2)*13,
     y:(Math.floor(i/width)-(Math.ceil(models.length/width)-1)/2)*14}));
 }
 const ranks=[models.filter(t=>t==='Guard'),models.filter(t=>t==='Archer'||t==='Mage')];
 const horses=models.filter(t=>t==='Cavalry');
 const rows=[];
 for(const rank of ranks)for(let i=0;i<rank.length;i+=4)rows.push(rank.slice(i,i+4));
 const width=Math.max(1,...rows.map(row=>row.length));
 const result=[];
 rows.forEach((row,i)=>row.forEach((type,j)=>result.push({type,x:(j-(row.length-1)/2)*13,y:(i-(rows.length-1)/2)*15})));
 horses.forEach((type,i)=>{
   const side=i%2?1:-1;
   const rank=Math.floor(i/2);
   result.push({type,x:side*(width*6.5+8),y:(rank-(Math.ceil(horses.length/2)-1)/2)*16});
 });
 return result.sort((a,b)=>a.y-b.y||a.x-b.x);
}
function drawCampaignSoldier(ctx,x,y,type,color,step,motion){
 ctx.save();ctx.translate(x,y);
 artShadow(ctx,0,6,type==='Cavalry'?8:5,2.4);
 if(campaignUnit(ctx,type,step,motion)){ctx.restore();return}
 if(type==='Cavalry'){
   artPoly(ctx,[[-9,1],[-6,-5],[5,-5],[8,-11],[11,-8],[8,0],[6,4],[-7,4]],'#a48964','#493f32',.8);
   ctx.strokeStyle='#443e34';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(-6,3);ctx.lineTo(-7+step,8);ctx.moveTo(5,3);ctx.lineTo(6-step,8);ctx.stroke();
   ctx.translate(0,-7);
 }
 ctx.strokeStyle='#303e39';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-2,1);ctx.lineTo(-2+step,7);ctx.moveTo(2,1);ctx.lineTo(2-step,7);ctx.stroke();
 artPoly(ctx,[[-4,-6],[4,-6],[5,2],[-5,2]],type==='Mage'?'#88749f':type==='Archer'?'#6e8054':'#859696','#333e3b',.6);
 artPoly(ctx,[[-4,-5],[-1,-7],[1,0],[-5,2]],color);
 ctx.fillStyle='#c8b99c';ctx.beginPath();ctx.arc(0,-8,2.8,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=type==='Mage'?'#57456d':'#bac5bd';ctx.beginPath();ctx.arc(0,-9,3.0,Math.PI,0);ctx.fill();
 ctx.strokeStyle='#dccba5';ctx.lineWidth=1.1;
 if(type==='Archer'){ctx.beginPath();ctx.arc(4,-4,4,-1.4,1.4);ctx.stroke();ctx.beginPath();ctx.moveTo(4,-8);ctx.lineTo(4,0);ctx.stroke()}
 else if(type==='Mage'){ctx.beginPath();ctx.moveTo(5,5);ctx.lineTo(5,-13);ctx.stroke();ctx.fillStyle='#a6e3e6';ctx.fillRect(3.5,-14,3,3)}
 else{artPoly(ctx,[[-6,-3],[-1,-4],[0,2],[-4,5],[-7,2]],color,'#d4c29a',.65);ctx.strokeStyle='#d7d8cb';ctx.beginPath();ctx.moveTo(5,2);ctx.lineTo(6,-12);ctx.stroke()}
 ctx.restore();
}
function drawCommander(ctx,x,y,k,a,selected,motion){
 const total=forceSize(a),models=campaignFormation(a.units||{}),color=['#37678d','#7956a0','#468369'][a.id-1]||'#a99162';
 ctx.save();ctx.translate(x,y);const scale=Math.max(.45,k/54);ctx.scale(scale,scale);
 if(k<28){
   artPoly(ctx,[[0,-15],[12,-9],[10,8],[0,14],[-10,8],[-12,-9]],color,selected?'#fff0a3':'#b7aa8b',1.5);
   ctx.fillStyle='#f9e8bb';ctx.font='bold 11px system-ui';ctx.fillText(String(total),0,0);ctx.restore();return;
 }
 const positions=campaignRanks(models,a.formation);
 const extentX=Math.max(8,...positions.map(p=>Math.abs(p.x)))+9;
 const extentY=Math.max(8,...positions.map(p=>Math.abs(p.y)))+9;
 artShadow(ctx,0,3,extentX+4,extentY+4);
 if(selected){ctx.strokeStyle='#e4c77b';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,2,extentX+6,extentY+6,0,0,Math.PI*2);ctx.stroke()}
 const marching=a.goal!=null,phase=marching?((s.tick+(a.travel||0))%2?1.5:-1.5):0;
 for(let j=0;j<positions.length;j++){const p=positions[j];drawCampaignSoldier(ctx,p.x,p.y,p.type,color,(j%2?1:-1)*phase,motion&&{...motion,time:motion.time+j*.07})}
 const flagX=extentX-4,flagY=-extentY-3;ctx.strokeStyle='#e1c99d';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(flagX,flagY+22);ctx.lineTo(flagX,flagY-11);ctx.stroke();
 artPoly(ctx,[[flagX+1,flagY-11],[flagX+18,flagY-9],[flagX+14,flagY-3],[flagX+18,flagY+3],[flagX+1,flagY+1]],color,'#d9c799',.8);
 ctx.fillStyle='#edcd7f';ctx.font='bold 9px system-ui';ctx.fillText(String(a.id),flagX+7,flagY-4);
 const labelY=extentY+10;ctx.fillStyle='#192c2bea';ctx.fillRect(-27,labelY-7,54,14);ctx.strokeStyle=selected?'#e1bd76':'#6c7966';ctx.lineWidth=.7;ctx.strokeRect(-27,labelY-7,54,14);
 ctx.fillStyle='#f9e8bb';ctx.font='bold 10px system-ui';ctx.fillText('Lv'+a.level+' · '+total,0,labelY);
 const hp=armyHP(a),ratio=hp/Math.max(1,hp,a.departureHP||0);
 ctx.fillStyle='#301f1c';ctx.fillRect(-27,labelY+7,54,4);
 ctx.fillStyle=ratio<.35?'#ef7663':'#83cf90';ctx.fillRect(-27,labelY+7,54*ratio,4);
 ctx.restore();
}

// Selection is local to this map session. A saved march resumes independently.
function commandedArmy(){
  const a=strategic.commanding;
  return a&&forceSize(a)&&a===selectedArmy()?a:null;
}
function armyVisible(a){
  return forceSize(a)>0&&(deployed(a)||a===commandedArmy());
}
function commandArmy(a){
  if(a)$('forceDock').dataset.folded='no';
  strategic.commanding=a;
  strategic.wasDeployed=false;
  if(a)strategic.armyId=a.id;
  updateWorldView(true);
}
function syncForceDock(){
  const selected=commandedArmy();
  if(!selected||(!deployed(selected)&&strategic.wasDeployed))strategic.commanding=null;
  strategic.wasDeployed=!!selected&&deployed(selected);
  const dock=$('forceDock');
  if(!dock)return;
  dock.hidden=false;
  const list=fieldArmies(),active=commandedArmy();
  dock.quick.hidden=!active;
  dock.stop.disabled=!active||active.goal==null||!!marchBusy(active);
  dock.fold.textContent=dock.dataset.folded==='yes'?'Armies · '+list.length:'Hide armies';
  dock.fold.setAttribute('aria-expanded',String(dock.dataset.folded!=='yes'));
  for(const row of dock.querySelectorAll('button[data-force]')){
    const a=list.find(u=>u.id===Number(row.dataset.force));
    row.hidden=!a;
    if(!a){row.style.display='none';continue}
    row.style.display='';
    const hp=armyHP(a),max=deployed(a)?Math.max(hp,a.departureHP||0):hp;
    const status=!hp?'Empty':a.goal!=null?(a.pursuit?'Chase ':a.patrolFrom!=null?'Patrol ':'→ '+a.goal+' · ')+journeyLabel(marchETA(a.goal,a)):deployed(a)?'At '+forcePosition(a):active===a?'Ready':'Activate';
    row.firstChild.textContent=armyNames[a.id-1]+' · '+forceSize(a);
    const at=forcePosition(a);
    const battle=s.conquest?.assaults?.find(b=>b.id===at)||
      s.conquest?.marches?.find(m=>m.def===0&&m.id===at);
    const timer=battle&&hp&&a.goal==null?(fortifiedSite(s,at)?siegeLabel(battle)+' ':'R'+((battle.round||0)+1)+' ')+journeyLabel((battle.end??battle.eta)-s.tick):status;
    row.lastChild.textContent=timer+' · '+hp+' HP';
    const bar=row.children[1];bar.max=max||1;bar.value=hp;
    bar.setAttribute('aria-label',hp+' of '+max+' HP');
    row.setAttribute('aria-pressed',String(active===a));
  }
  dock.lastChild.textContent=active?'Tap to move · Hold a destination for more orders':list.length?'Select an army':'No armies yet';
}
function armyHit(x,y){
  const v=strategic,k=v.scale,political=k<=politicalLimit;
  let hit=null,best=political?13:Math.max(17,k*.36);
  for(const a of fieldArmies()){
    if(!armyVisible(a))continue;
    const p=(!political&&v.paintedArmies?.get(a))||armyTravelPosition(a);
    const [u,t]=political?atlasPoint(p.x,p.y,worldWidth()):[p.x+(a.id-2)*.32,p.y-.28];
    const distance=Math.hypot(x-(u-v.x)*k,y-(t-v.y)*k);
    if(distance<best){best=distance;hit=a}
  }
  return hit;
}
function setupWorldView(){
  setupFog();
  const v=strategic,bar=$('mapbar');
  const toggle=button(bar,'World',()=>setWorldView(!v.open));
  toggle.id='viewSwitch';toggle.setAttribute('aria-label','Show World');
  bar.prepend(toggle);
  $('gameframe').insertAdjacentHTML('beforeend',
    '<section id="worldLayer" hidden><canvas id="strategicMap" aria-label="World map. March armies to explore fog. Keyboard controls are in Kingdom, Frontier."></canvas>'+
    '<canvas id="livingMap" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas><div id="armyControls"><button hidden id="selectArmy"></button><button hidden id="splitArmy"></button></div>'+
    '<div id="worldInfo"><span id="regionSummary" aria-live="polite"></span><button id="march" hidden>Send Army</button><button id="blockadeCrossing" style="min-height:44px" hidden>Blockade Crossing</button><button id="buildWarCamp" style="min-height:44px" hidden>Build War Camp</button><button id="sendScout" hidden>Send scout</button><button id="claimHub" hidden>Claim hub</button><button id="fightBand" hidden></button><button id="visitTown" hidden>Visit</button><button id="regionAction"></button></div></section>');
  const dock=document.createElement('aside');
  dock.id='forceDock';dock.hidden=true;dock.setAttribute('aria-label','Field armies');
  $('worldLayer').append(dock);
  if(typeof matchMedia==='function'&&matchMedia('(max-width: 600px)').matches)dock.dataset.folded='yes';
  for(let i=1;i<=armyLimit;i++){
    const row=button(dock,'',()=>{
      const a=fieldArmies().find(u=>u.id===i);
      if(!forceSize(a))return reorganize();
      commandArmy(commandedArmy()===a?null:a);
    });
    row.dataset.force=i;
    row.append(document.createElement('span'),document.createElement('progress'),document.createElement('small'));
  }
  const quick=document.createElement('div');
  dock.quick=quick;quick.className='armyQuick';dock.append(quick);
  button(quick,'Locate',()=>{
    const a=commandedArmy();if(!a)return;
    const pos=armyTravelPosition(a);
    cameraAt(pos.x,pos.y,Math.max(54,v.scale));
  });
  button(quick,'Orders',()=>{
    const a=commandedArmy();if(a)orders.open(a.goal??forcePosition(a));
  });
  dock.stop=button(quick,'Stop',()=>{
    const a=commandedArmy();
    if(a&&a.goal!=null&&!marchBusy(a))orderMarch(forcePosition(a),a);
  });
  button(quick,'Deselect',()=>commandArmy(null));
  button(dock,'Manage armies',reorganize);
  dock.fold=button(dock,'Hide armies',()=>{
    const hide=dock.dataset.folded!=='yes';
    dock.dataset.folded=hide?'yes':'no';
    // A hidden selection must never turn an inspection tap into a move.
    if(hide)commandArmy(null);
    else syncForceDock();
    dock.scrollTop=0;
  });
  dock.fold.className='armyFold';
  dock.append(document.createElement('small'));
  $('splitArmy').onclick=reorganize;
  $('selectArmy').onclick=()=>{
    selectNextArmy();commandArmy(selectedArmy());
  };
  $('march').onclick=()=>showSendArmy(v.pending??s.frontier?.position??capitalIndex());
  $('blockadeCrossing').onclick=()=>toggleBlockade(s.frontier?.position);
  $('buildWarCamp').onclick=()=>{const id=s.frontier?.position;if(!campBlock(id)&&confirm('Build War Camp? '+(TEST_UNLIMITED?'Free in test mode.':'30 wood and 15 stone.')+' Stationed armies gain 10% defense.'))buildWarCamp(id)};
  $('sendScout').onclick=()=>{const goal=v.pending??s.frontier?.position??capitalIndex(),eta=scoutETA(goal);
    if(eta&&confirm('Send a scout? Estimated '+journeyLabel(eta)+' outbound; returns automatically. '+(TEST_UNLIMITED?'Free in test mode.':'Costs 5 food and 5 gold.')))sendScout(goal);
  };
  $('claimHub').onclick=()=>{
    const id=s.frontier?.position;
    if(!hasWarCamp(id))placeHub(id);
    else if(confirmCampChange(id,'resource hub',{wood:15,stone:5}))placeHub(id,true);
  };
  const canvas=$('strategicMap'),points=new Map();
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  function cameraAt(x,y,scale,fit=false){
    const min=politicalFit(canvas);
    chart.fitted=fit||(scale<=min.scale&&scale<v.scale);
    if(chart.fitted)({x,y,scale}=min);
    v.x=clamp(x,.5,worldWidth()-.5);v.y=clamp(y,.5,worldWidth()-.5);
    v.scale=scale;updateWorldView();requestWorldPaint();
  }
  const zoomScale=value=>clamp(value,politicalFit(canvas).scale,108);
  function zoomAt(x,y,from,k,dx=0,dy=0){
    if((from<=politicalLimit)!==(k<=politicalLimit)){
      const n=worldWidth();
      [x,y]=atlasPoint(clamp(x,0,n),clamp(y,0,n),n,k>politicalLimit);
    }
    cameraAt(x-dx/k,y-dy/k,k);
  }
  const zoom=amount=>zoomAt(v.x,v.y,v.scale,zoomScale(v.scale*amount));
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
      return;
    }else if((s.frontier?.position??capitalIndex())===capitalIndex()){
      setWorldView(false);
    }else{
      openPanel('realm');
      $('atlas').open=true;atlas();
      $('regionInfo').scrollIntoView({block:'nearest'});
    }
  };
  function pick(x,y){
    const hit=armyHit(x,y),a=commandedArmy();
    if(hit&&hit!==a)return commandArmy(hit);
    if(a){
      const n=worldWidth(),wx=v.x+x/v.scale,wy=v.y+y/v.scale;
      const [u,t]=v.scale<=politicalLimit?atlasPoint(wx,wy,n,true):[wx,wy];
      if(u<0||t<0||u>=n||t>=n)return;
      const id=Math.floor(t)*n+Math.floor(u);
      if(id===forcePosition(a))return commandArmy(null);
      if(s.frontier.band?.id===id&&(!fogEnabled||isRegionVisible(id)))return orders.open(id);
      if(!orderMarch(id,a))orders.open(id);
      return;
    }
    if(v.scale<=politicalLimit)return pickPolitical(x+canvas.clientWidth/2,y+canvas.clientHeight/2);
    const n=worldWidth(),col=Math.floor(v.x+x/v.scale),row=Math.floor(v.y+y/v.scale);
    if(col<0||col>=n||row<0||row>=n)return;
    const id=row*n+col;
    if(v.known.has(id)){
      v.pending=null;
      if(id===capitalIndex()){setWorldView(false);return}
      if(v.towns.has(id)){visitRegion(id);openTown(id);return}
      if(id===(s.frontier?.position??capitalIndex()))updateWorldView();
      else visitRegion(id);
    }else{
      v.pending=id;updateWorldView();
    }
  }
  setupPolitical(bar,canvas,cameraAt);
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
  const orders=setupFieldOrders();
  let hold;
  $('fightBand').onclick=()=>engageBandits(s.frontier?.position);
  v.cancel=()=>{v.commanding=null;clearTimeout(hold);points.clear();orders.close()};
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    if(e.button!==0||points.size>=2)return;
    if(mapFirst()&&activePanel){closePanel();return}
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.setPointerCapture(e.pointerId);
    clearTimeout(hold);
    moved=points.size>1;start();
    if(!moved)hold=setTimeout(()=>{
      const n=worldWidth();
      const [u,t]=v.scale<=politicalLimit?atlasPoint(anchor.wx,anchor.wy,n,true):[anchor.wx,anchor.wy];
      const x=Math.floor(u),y=Math.floor(t);
      if(x<0||x>=n||y<0||y>=n||!v.open)return;
      moved=true;
      points.clear();
      const hit=armyHit(anchor.x,anchor.y);
      if(hit)commandArmy(hit);
      orders.open(hit?forcePosition(hit):y*n+x);
    },500);
  };
  canvas.onpointermove=e=>{
    if(!points.has(e.pointerId))return;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const p=measure();
    if(!moved&&Math.hypot(p.x-anchor.x,p.y-anchor.y)<8)return;
    clearTimeout(hold);moved=true;
    const k=zoomScale(anchor.scale*p.span/anchor.span);
    const x=anchor.wx-p.x/k,y=anchor.wy-p.y/k;
    zoomAt(anchor.wx,anchor.wy,anchor.scale,k,p.x,p.y);
    // Discard travel past an edge so reversing the same drag moves at once.
    // Keep the original two-finger anchor for continuous pinch zoom.
    if(points.size===1&&(x!==v.x||y!==v.y))start();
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
    clearTimeout(hold);e.preventDefault();
    const p=offsets(e.clientX,e.clientY),k=zoomScale(v.scale*Math.exp(-Math.sign(e.deltaY)*.16));
    zoomAt(v.x+p.x/v.scale,v.y+p.y/v.scale,v.scale,k,p.x,p.y);
  },{passive:false});
  new ResizeObserver(requestWorldPaint).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLivingMap();else if(strategic.open){requestWorldPaint();startLivingMap()}});
  livingMotion.addEventListener?.('change',()=>{if(strategic.open){drawLivingMap();if(!livingMotion.matches)startLivingMap();else stopLivingMap()}});
}
