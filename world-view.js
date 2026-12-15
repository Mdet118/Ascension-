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
  for(const id of f?.hubs||[])sources.push({id,radius:1});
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
      const n=worldWidth(),id=s.frontier?.position??capitalIndex();
      Object.assign(strategic,{source:s,armyId:strategic.armyId||null,scale:54,x:id%n+.5,y:Math.floor(id/n)+.5,pending:null});
    }
    updateWorldView(true);
  }else{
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
  labelViewButton();
  const visible=refreshWorldSight(),f=s.frontier,capital=capitalIndex(),pos=f?.position??capital;
  const towns=f?.towns||[],known=f?.known||[capital];
  if(v.pending!==null&&known.includes(v.pending)){f.position=v.pending;v.pending=null;}
  const id=v.pending??f.position??pos,town=towns.find(t=>t.id===id);
  const count=known.length;
  let label;
  if(v.pending!==null){
    label='Unexplored · Send a scout or march toward the fog';
  }else{
    const place=id===capital?(s.kingdom?.name||'Capital')+' · '+s.pop+' people':
      town?'Town '+id+' · '+town.pop+' people'+(town.road?' · Trade road':''):
      (visible.has(id)?territory(id)?.name:f.intel?.homes[id]?.name)||'Region '+id;
    label=place+' · '+(s.generation?.cells[id]||'Region '+id);
    if(!visible.has(id))label+=' · Last explored; no current sight';
  }
  if(v.scale<=36&&v.pending===null&&!town&&id!==capital&&!f.intel?.homes[id])label=(s.generation?.cells[id]||'Region '+id)+(visible.has(id)?'':' · Out of sight');
  if(v.pending===null&&worldLandmark(id))label+=' · '+worldLandmark(id)+(worldPassable(id)?' · Crossing':'');
  label+=worldOrders(id)+scoutOrders(id);
  const bandLabel=banditInfo(id);
  if(bandLabel)label=bandLabel;
  else if(!visible.has(id)&&lastSeenEnemy(f)?.id===id)label+=' · Enemy last seen · '+f.intel.band.hp+' HP at sighting · '+journeyLabel(s.tick-f.intel.band.tick)+' ago';
  const rememberedDeposit=!visible.has(id)&&f.intel?.deposits?.[id];
  if(rememberedDeposit)label+=' · Known '+rememberedDeposit.kind+' deposit · '+(rememberedDeposit.remaining?'Last recorded '+rememberedDeposit.remaining:'Last recorded depleted');
  const summary=$('regionSummary'),action=$('regionAction');
  if(summary.textContent!==label)summary.textContent=label;
  $('visitTown').hidden=!town||v.pending!==null;
  const text=v.pending!==null?'Unexplored':id===capital?'City':town?'Manage':'Inspect';
  if(action.textContent!==text)action.textContent=text;
  action.disabled=v.pending!==null;
  const signature=[id,count,[...visible].join(','),s.realm?.army,JSON.stringify(f?.armies||[]),JSON.stringify(f?.scouts||[]),v.armyId,f?.hubs?.length,JSON.stringify(f.camps||[]),f?.band?.id,JSON.stringify(f.intel),towns.length,towns.filter(t=>t.road).length,towns.some(t=>t.road)?s.tick:Math.floor(s.tick/24),!!s.generation?.deposits[id]?.remaining].join('/');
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
    const index=y*side+x,offset=index*4,sight=light[index];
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
  const sources=sightSources(),n=worldWidth(),known=strategic.known||new Set([capitalIndex()]);
  const key=[...known].join(',')+'|'+sources.map(x=>x.id+':'+x.radius).join(',');
  if(terrainRaster&&terrainRasterWorld===s&&terrainRasterKey===key)return terrainRaster;
  const {side,pixels}=terrainPixels(n,s.generation?.cells,known,sources,Math.min(16,Math.floor(480/n)));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=side;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(side,side);image.data.set(pixels);ctx.putImageData(image,0,0);
  terrainRaster=canvas;terrainRasterWorld=s;terrainRasterKey=key;return canvas;
}
function drawRelief(ctx,biome,cx,cy,k,id){
  // A few compact landmarks, with no tile backgrounds or edge lines.
  ctx.save();ctx.translate(cx,cy);ctx.scale(k/54,k/54);
  const shift=(organicNoise(id,3)-.5)*14;ctx.translate(shift,shift*.5);
  if(biome==='Forest'){
    for(const [x,y] of [[-9,3],[4,-5],[11,9]]){
      ctx.fillStyle='#244932';ctx.beginPath();ctx.moveTo(x,y-11);ctx.lineTo(x-6,y+7);ctx.lineTo(x+6,y+7);ctx.closePath();ctx.fill();
      ctx.fillStyle='#77935b';ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x-5,y+5);ctx.lineTo(x,y+3);ctx.closePath();ctx.fill();
    }
  }else if(biome==='Mountains'){
    ctx.fillStyle='#525b5c';ctx.beginPath();ctx.moveTo(-17,11);ctx.lineTo(-7,-10);ctx.lineTo(1,1);ctx.lineTo(10,-15);ctx.lineTo(20,11);ctx.closePath();ctx.fill();
    ctx.fillStyle='#b6b9b2';ctx.beginPath();ctx.moveTo(10,-15);ctx.lineTo(1,4);ctx.lineTo(10,-1);ctx.lineTo(16,0);ctx.closePath();ctx.fill();
  }else if(biome==='Bridge'){
    ctx.translate(-shift,-shift*.5);ctx.fillStyle='#4c808c';ctx.fillRect(-12,-27,24,54);ctx.fillStyle='#b79b73';ctx.fillRect(-26,-7,52,14);ctx.strokeStyle='#6c563d';ctx.lineWidth=2;ctx.strokeRect(-26,-7,52,14);for(let x=-22;x<=22;x+=7){ctx.beginPath();ctx.moveTo(x,-7);ctx.lineTo(x,7);ctx.stroke()}
  }else if(['Ocean','Lake','River'].includes(biome)){
    ctx.strokeStyle='#b1d6cd55';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-11,3);ctx.quadraticCurveTo(-4,-1,3,3);ctx.quadraticCurveTo(9,6,14,3);ctx.stroke();
  }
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
  ctx.fillStyle='#0e2028';ctx.fillRect(0,0,w,h);
  const n=worldWidth(),k=v.scale,capital=capitalIndex();
  const selected=v.pending??s.frontier?.position??capital;
  const left=w/2-v.x*k,top=h/2-v.y*k;
  const centerX=id=>left+(id%n+.5)*k,centerY=id=>top+(Math.floor(id/n)+.5)*k;
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+Math.round(k*.43)+'px system-ui';
  ctx.imageSmoothingEnabled=true;ctx.drawImage(worldTerrain(),left,top,n*k,n*k);
  const markers=[],rivalHomes=[];
  for(let y=Math.max(0,Math.floor(-top/k));y<Math.min(n,(h-top)/k);y++){
    for(let x=Math.max(0,Math.floor(-left/k));x<Math.min(n,(w-left)/k);x++){
      const id=y*n+x,cx=centerX(id),cy=centerY(id);
      const seen=v.known.has(id),live=v.visible.has(id);
      const biome=seen?s.generation?.cells[id]:null;
      const owned=id===capital||v.towns.has(id);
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
      if(seen&&hasWarCamp(id)){
        ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=.95;
        const z=Math.max(8,k*.30);ctx.fillStyle='#283a32';ctx.strokeStyle='#d8bc74';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,z,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.fillStyle='#dfc18b';ctx.beginPath();ctx.moveTo(-z*.68,z*.42);ctx.lineTo(0,-z*.65);ctx.lineTo(z*.68,z*.42);ctx.closePath();ctx.fill();ctx.strokeStyle='#58452f';ctx.beginPath();ctx.moveTo(0,-z*.65);ctx.lineTo(0,z*.42);ctx.stroke();
        if(k>=40){ctx.font='bold 9px system-ui';ctx.fillStyle='#ffe5ad';ctx.fillText('WAR CAMP',0,z+7)}ctx.restore();
      }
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
  // The wagon represents existing daily trade, not a separately attackable unit.
  for(const t of tradeTowns.slice(0,24)){
    const path=paths.get(t.id);if(!path||t.stock.wood<4)continue;
    const p=caravanPosition(path,s.tick,t.id%12);
    if(!p||!v.visible.has(p.from)||!v.visible.has(p.to))continue;
    const x=centerX(p.from)+(centerX(p.to)-centerX(p.from))*p.fraction;
    const y=centerY(p.from)+(centerY(p.to)-centerY(p.from))*p.fraction;
    ctx.save();ctx.translate(x,y);const z=Math.max(.55,k/54);ctx.scale(z,z);
    ctx.fillStyle='#9b7042';ctx.strokeStyle='#342e25';ctx.lineWidth=1.5;ctx.fillRect(-10,-5,14,9);ctx.strokeRect(-10,-5,14,9);
    ctx.fillStyle='#e1d0a4';ctx.fillRect(-8,-7,10,5);
    ctx.fillStyle='#4d3b2b';for(const dx of [-7,2]){ctx.beginPath();ctx.arc(dx,5,3,0,Math.PI*2);ctx.fill()}
    ctx.fillStyle='#c6ae83';ctx.fillRect(5,-4,7,7);ctx.restore();
  }
  for(const {id,ai,owner} of rivalHomes){
    const a=s.factions[ai],x=centerX(id),y=centerY(id),z=Math.max(.5,k/54);
    ctx.save();ctx.translate(x,y);ctx.scale(z,z);ctx.fillStyle='#20382bdc';ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=owner.color;ctx.lineWidth=2;ctx.stroke();
    const houses=Math.min(4,Math.max(1,Math.floor(Math.sqrt(a.land||1))));
    for(let j=0;j<houses;j++){const dx=(j%2)*9-9,dy=Math.floor(j/2)*9-7;ctx.fillStyle='#b4aa90';ctx.fillRect(dx,dy,8,7);ctx.fillStyle='#695745';ctx.beginPath();ctx.moveTo(dx-1,dy);ctx.lineTo(dx+4,dy-5);ctx.lineTo(dx+9,dy);ctx.fill()}
    ctx.fillStyle='#f1dfb6';ctx.font='bold 9px system-ui';ctx.fillText(String(a.land),0,20);ctx.restore();
  }
  for(const army of fieldArmies()){
    if(!forceSize(army))continue;
    const pos=armyTravelPosition(army),offset=(army.id-2)*k*.32;
    drawCommander(ctx,left+pos.x*k+offset,top+pos.y*k-k*.28,k,army,army===selectedArmy());
  }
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
      ctx.fillStyle='#16282bd9';ctx.beginPath();ctx.arc(cx,cy,k*.33,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fff4cb';
      ctx.fillText(id===capital?'♜':'⌂',cx,cy);
      ctx.strokeStyle=s.kingdom?.color||'#ffcf6a';ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(cx,cy,k*.36,0,Math.PI*2);ctx.stroke();
    }
    if(selected===id){
      ctx.strokeStyle='white';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(cx,cy,k*.43,0,Math.PI*2);ctx.stroke();
    }
  }
}

function drawCommander(ctx,x,y,k,a,selected){
 ctx.save();ctx.translate(x,y);const scale=Math.max(.56,k/48);ctx.scale(scale,scale);
 const colors=['#275c7d','#705099','#347360'];ctx.shadowColor='#152522';ctx.shadowBlur=5;
 const shield=new Path2D('M0-21L18-13 16 7Q14 18 0 23Q-14 18-16 7L-18-13Z');
 ctx.fillStyle=colors[a.id-1];ctx.fill(shield);ctx.strokeStyle=selected?'#fff0a3':'#d4c49a';ctx.lineWidth=selected?3:1.4;ctx.stroke(shield);ctx.shadowBlur=0;
 ctx.fillStyle='#dce4d9';ctx.fill(new Path2D('M-10-5V-10Q0-19 10-10V-5L7 1H-7Z'));
 ctx.fillStyle='#30454d';ctx.fill(new Path2D('M-8-7H8V-3H-8ZM-1-13H1V0H-1Z'));
 ctx.fillStyle='#e7b961';ctx.fill(new Path2D('M-10 4L0 1 10 4 6 14 0 17-6 14Z'));
 ctx.fillStyle='#293d42';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText(String(a.id),0,12);
 ctx.fillStyle='#182b2d';ctx.fillRect(-18,21,36,12);ctx.fillStyle='#ffe9aa';ctx.font='bold 10px system-ui';ctx.fillText('Lv'+a.level+' · '+forceSize(a),0,30);ctx.restore()
}
function setupWorldView(){
  const v=strategic,bar=$('mapbar');
  const toggle=button(bar,'World',()=>setWorldView(!v.open));
  toggle.id='viewSwitch';toggle.setAttribute('aria-label','Show World');
  bar.prepend(toggle);
  $('gameframe').insertAdjacentHTML('beforeend',
    '<section id="worldLayer" hidden><canvas id="strategicMap" aria-label="World map. March armies to explore fog. Keyboard controls are in Kingdom, Frontier."></canvas>'+
    '<div id="armyControls"><button hidden id="selectArmy"></button><button hidden id="splitArmy"></button></div>'+
    '<div id="worldInfo"><span id="regionSummary" aria-live="polite"></span><button id="march" hidden>Send Army</button><button id="blockadeCrossing" style="min-height:44px" hidden>Blockade Crossing</button><button id="buildWarCamp" style="min-height:44px" hidden>Build War Camp</button><button id="sendScout" hidden>Send scout</button><button id="claimHub" hidden>Claim hub</button><button id="fightBand" hidden></button><button id="visitTown" hidden>Visit</button><button id="regionAction"></button></div></section>');
  $('splitArmy').onclick=reorganize;
  $('selectArmy').onclick=()=>{
    selectNextArmy();
  };
  $('march').onclick=()=>showSendArmy(s.frontier?.position??capitalIndex());
  $('blockadeCrossing').onclick=()=>toggleBlockade(s.frontier?.position);
  $('buildWarCamp').onclick=()=>{const id=s.frontier?.position;if(!campBlock(id)&&confirm('Build War Camp? '+(TEST_UNLIMITED?'Free in test mode.':'30 wood and 15 stone.')+' Stationed armies gain 10% defense.'))buildWarCamp(id)};
  $('sendScout').onclick=()=>{const goal=v.pending??s.frontier?.position??capitalIndex(),eta=scoutETA(goal);
    if(eta&&confirm('Send a scout? Estimated '+journeyLabel(eta)+' outbound; returns automatically. '+(TEST_UNLIMITED?'Free in test mode.':'Costs 5 food and 5 gold.')))sendScout(goal);
  };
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
      if(x<0||x>=n||y<0||y>=n||s.frontier?.band?.id!==y*n+x||!isRegionVisible(y*n+x))return;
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
