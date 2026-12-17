'use strict';
// Shared by the main game and preview. No state, economy or pathfinding changes.
const ascensionStagedArtEnabled = new URLSearchParams(location.search).get('stagedArt') !== '0';
// Keep the classic city rendering until the new sprite registration is corrected.
// Preview remains available; the campaign map keeps its own existing graphics.
const ascensionCityStagedEnabled = ascensionStagedArtEnabled && (new URLSearchParams(location.search).get('cityArt') === '1' || (location.pathname.endsWith('/graphics-preview.html') && new URLSearchParams(location.search).get('cityArt') !== '0'));
const ascensionStagedFortEnabled = ascensionCityStagedEnabled && new URLSearchParams(location.search).get('stagedFortifications') !== '0';
const ascensionStagedModels = Object.freeze({Forge:['armory',58],'Scout Post':['watchtower',37],Hall:['town_hall',78],Farm:['farm',59],Warehouse:['warehouse',59],Clinic:['hospital',56],Barracks:['barracks',60],Stable:['stable',59],Workshop:['siege_workshop',58],Armory:['armory',58],Market:['marketplace',59],'Trade Post':['marketplace',59],Lumbermill:['lumber_camp',58],Quarry:['stone_quarry',58],Mine:['iron_mine',59],Mill:['mill',49],'Training Yard':['archery_range',58],Watchtower:['watchtower',33],Gate:['wall_gate_closed',61]});
// Width refers to visible alpha bounds, not padded canvas. All variants use intact registration.
const ascensionStagedBounds = {"town_hall":[16,30,305,300],"keep":[31,14,289,300],"barracks":[28,109,293,300],"archery_range":[32,125,289,300],"stable":[26,90,294,300],"siege_workshop":[21,84,299,300],"armory":[28,54,293,300],"marketplace":[30,89,290,300],"warehouse":[30,92,291,300],"lumber_camp":[24,85,296,300],"stone_quarry":[16,73,305,300],"iron_mine":[26,75,294,300],"farm":[27,72,293,300],"mill":[55,41,266,300],"hospital":[23,91,298,300],"watchtower":[76,26,244,300],"wall_gate_closed":[27,102,293,300]};
function ascensionStagedImage(id,state,cx,base,width,legacy,extra=''){
 const bounds=ascensionStagedBounds[id], payload=ascensionPreviewURL(id+'_'+state+'.webp'); if(!bounds||!payload)return legacy;
 const k=width/(bounds[2]-bounds[0]),x=cx-(bounds[0]+bounds[2])*k/2,y=base-bounds[3]*k;
 return '<g class="staged-art" pointer-events="none"><g class="staged-fallback">'+legacy+'</g><image class="staged-image" opacity="0" x="'+x.toFixed(3)+'" y="'+y.toFixed(3)+'" width="'+(320*k).toFixed(3)+'" height="'+(320*k).toFixed(3)+'" href="'+payload+'"/>'+extra+'</g>';
}
function ascensionStagedBuilding(t,legacy,i=0){
 if(!ascensionCityStagedEnabled||!t||t.remaining)return legacy;
 const b=t.building;if(b==='House')return ascensionHouseImage(tier(t),i,100,32,57,57,legacy);const m=ascensionStagedModels[b];if(!m)return legacy;
 // Fortifications also need their connected wall geometry.
 if(b==='Gate'||b==='Watchtower')return legacy;
 const level=tier(t);
 const marks=level>1?'<g class="staged-decoration" visibility="hidden"><rect x="49" y="44" width="11" height="13" rx="2" fill="#482524" stroke="#e3bf6d"/><text x="54.5" y="53" text-anchor="middle" font-size="8" fill="#ffda88">'+level+'</text></g>':'';
 const flag=b==='Scout Post'?'<g class="staged-decoration" visibility="hidden"><path d="M31 19V1l14 4-14 5" fill="#d59b41" stroke="#50331b"/></g>':b==='Hall'?'<g class="staged-decoration" visibility="hidden"><path d="M32 17V34" stroke="#432d14" stroke-width="1.2"/><path d="M33 18h10v8l-5 3-5-3Z" style="fill:var(--banner,#efbd54)" stroke="#432d14" stroke-width=".6"/></g>':'';
 return ascensionStagedImage(ascensionUpgradeId(m[0],level),100,32,b==='Farm'?59:57,m[1],legacy,flag+marks);
}
function ascensionStagedDistrictHut(type,x,y,legacy,quality=1){
 if(!ascensionCityStagedEnabled||!['Farm','Barracks'].includes(type))return legacy;
 return ascensionStagedImage(ascensionUpgradeId(type==='Farm'?'farm':'barracks',quality),100,x,y+11,type==='Farm'?24:22,legacy);
}
function ascensionStagedFort(t,legacy,i){
 if(!ascensionStagedFortEnabled||t.remaining)return legacy;
 if(t.building==='Watchtower')return ascensionPreviewWall(t,i,'',false)+ascensionStagedImage('watchtower',100,32,56,33,legacy);
 // Gate body alone is not sufficient to replace the existing connected wall paths.
 return legacy;
}
function ascensionStagedGateBody(t,legacy){
 if(!ascensionStagedFortEnabled||t.remaining)return legacy;
 const ratio=gateMaxHP(t)>0?gateHP(t)/gateMaxHP(t):1;
 const state=ratio>=1?100:ratio>.5?75:ratio>.25?50:ratio>0?25:0;
 return ascensionStagedImage('wall_gate_closed',state,32,53,61,legacy);
}
// Load/error capture keeps old art until the replacement actually decodes.
function ascensionStagedImageEvent(e){
 const img=e.target;if(!img.classList?.contains('staged-image'))return;
 const group=img.parentElement;if(!group)return;
 const ok=e.type==='load';img.setAttribute('opacity',ok?'1':'0');
 group.querySelector(':scope > .staged-fallback')?.setAttribute('visibility',ok?'hidden':'visible');
 for(const el of group.querySelectorAll(':scope > .staged-decoration'))el.setAttribute('visibility',ok?'visible':'hidden');
}
document.addEventListener('load',ascensionStagedImageEvent,true);
document.addEventListener('error',ascensionStagedImageEvent,true);
// Some browsers do not dispatch SVG <image> load to the document. Decode the
// URL with an HTML Image as well, reusing one pending decode per distinct URL.
const ascensionStagedDecodeCache=new Map();
function ascensionStagedDecode(img){
 if(img.dataset.stagedDecode)return;img.dataset.stagedDecode='1';
 const url=img.getAttribute('href');if(!url)return;
 let ready=ascensionStagedDecodeCache.get(url);
 if(!ready){ready=new Promise(resolve=>{const probe=new Image();probe.onload=()=>resolve(true);probe.onerror=()=>resolve(false);probe.src=url;});ascensionStagedDecodeCache.set(url,ready);}
 ready.then(ok=>{if(img.isConnected)ascensionStagedImageEvent({target:img,type:ok?'load':'error'});});
}
const ascensionStagedObserver=new MutationObserver(records=>{
 for(const r of records)for(const el of r.addedNodes){if(el.nodeType!==1)continue;if(el.matches('.staged-image'))ascensionStagedDecode(el);for(const img of el.querySelectorAll('.staged-image'))ascensionStagedDecode(img);}
});
ascensionStagedObserver.observe(document.documentElement,{subtree:true,childList:true});

// House add-on: presentation only; no new simulation health or capacity rules.
const ascensionHouseBounds = {"house_t1_a":[25,78,296,299],"house_t1_b":[25,78,296,299],"house_t1_c":[25,78,296,299],"house_t2_a":[24,74,295,299],"house_t2_b":[24,74,295,299],"house_t2_c":[24,74,295,299],"house_t3_a":[25,45,295,299],"house_t3_b":[25,45,295,299],"house_t3_c":[25,45,295,299]};
Object.assign(ascensionStagedBounds,ascensionHouseBounds);
function ascensionHouseState(health=100){
 if(!Number.isFinite(health))return 100;
 if(health<=0)return 0;
 if(health<=25)return 25;
 if(health<=50)return 50;
 if(health<100)return 75;
 return 100;
}
function ascensionHouseImage(level,seed,health,cx,base,width,legacy){
 if(!ascensionCityStagedEnabled)return legacy;
 const t=Math.max(1,Math.min(3,Math.trunc(level)||1));
 const v=['a','b','c'][(Math.imul((Number(seed)||0)+1,2654435761)>>>0)%3];
 return ascensionStagedImage('house_t'+t+'_'+v,ascensionHouseState(health),cx,base,width,legacy);
}

// Six core building families, staged art only.
Object.assign(ascensionStagedBounds,{"town_hall_t2": [15, 40, 304, 300], "town_hall_t3": [15, 19, 304, 300], "farm_t2": [27, 107, 293, 300], "farm_t3": [27, 67, 293, 300], "warehouse_t2": [29, 91, 290, 300], "warehouse_t3": [29, 63, 290, 300], "hospital_t2": [22, 81, 297, 300], "hospital_t3": [22, 42, 297, 300], "barracks_t2": [27, 96, 292, 300], "barracks_t3": [27, 57, 292, 300], "stable_t2": [26, 105, 294, 300], "stable_t3": [26, 63, 294, 300]});
const ascensionUpgradeFamilies = new Set(["town_hall", "farm", "warehouse", "hospital", "barracks", "stable"]);
function ascensionUpgradeId(id,level){return ascensionUpgradeFamilies.has(id)&&level>=2?id+"_t"+(level>=3?3:2):id;}
const ascensionPreviewURLs=new Map();
function ascensionPreviewURL(key){
 if(ascensionPreviewURLs.has(key))return ascensionPreviewURLs.get(key);
 const data=globalThis.ascensionPreviewAssets?.[key];if(!data)return '';
 try{const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));ascensionPreviewURLs.set(key,url);return url;}catch{return '';}
}
const ascensionUnitNodes=new Set();let ascensionUnitRAF=0,ascensionUnitLast=0;
function ascensionPreviewUnitBody(type,role,size,hp,b){
 const legacy='<use class="combat-body" href="#unit-'+type+'" x="'+(-size/2)+'" y="'+(-size/2)+'" width="'+size+'" height="'+size+'"/>';
 if(!ascensionCityStagedEnabled)return legacy;
 const m=globalThis.ascensionPreviewUnitManifest,u=m?.units[type],url=u&&ascensionPreviewURL('units/'+u.image);if(!url)return legacy;
 const action=hp<=0?'death':b.done?'idle':role==='foe'?(b.incoming?'attack':b.from!==b.at?'walk':'idle'):(b.hit?'attack':b.allyFrom!==b.home?'walk':'defend');
 const seq=u.sequences[role==='foe'?'SW':'SE'][action];const n=seq.first,cell=m.cell[0],cols=u.columns,rows=Math.ceil(Object.values(u.sequences).flatMap(v=>Object.values(v)).reduce((n,v)=>Math.max(n,v.first+v.count),0)/cols);
 return '<g class="combat-body"><g class="preview-unit-fallback">'+legacy+'</g><svg class="preview-unit-frame" opacity="0" x="'+(-size*.65)+'" y="'+(-size*.69)+'" width="'+(size*1.3)+'" height="'+(size*1.3)+'" viewBox="'+(n%cols*cell)+' '+(Math.floor(n/cols)*cell)+' '+cell+' '+cell+'" data-type="'+type+'" data-action="'+action+'" data-dir="'+(role==='foe'?'SW':'SE')+'"><image href="'+url+'" width="'+(cols*cell)+'" height="'+(rows*cell)+'"/></svg></g>';
}
function ascensionUnitTick(now){
 ascensionUnitRAF=0;const elapsed=Math.min(100,Math.max(0,now-ascensionUnitLast));ascensionUnitLast=now;
 for(const node of ascensionUnitNodes){
  if(!node.isConnected){ascensionUnitNodes.delete(node);continue;}
  if(typeof speed==='undefined'||!speed||matchMedia('(prefers-reduced-motion: reduce)').matches)continue;
  const m=globalThis.ascensionPreviewUnitManifest,u=m.units[node.dataset.type],q=u.sequences[node.dataset.dir][node.dataset.action],act=m.actions[node.dataset.action];
  node.previewElapsed=(node.previewElapsed||0)+elapsed*speed;const frame=Math.floor(node.previewElapsed*act.fps/1000),n=q.first+(act.loop?frame%q.count:Math.min(q.count-1,frame)),cell=m.cell[0];
  if(node.previewFrame!==n){node.previewFrame=n;node.setAttribute('viewBox',(n%u.columns*cell)+' '+(Math.floor(n/u.columns)*cell)+' '+cell+' '+cell);}
 }
 if(ascensionUnitNodes.size)ascensionUnitRAF=requestAnimationFrame(ascensionUnitTick);
}
function ascensionRegisterUnit(node){
 if(node.dataset.previewRegistered)return;node.dataset.previewRegistered='1';
 const url=node.querySelector('image')?.getAttribute('href');if(!url)return;
 const probe=new Image();probe.onload=()=>{if(!node.isConnected)return;node.setAttribute('opacity','1');node.parentElement?.querySelector('.preview-unit-fallback')?.setAttribute('visibility','hidden');ascensionUnitNodes.add(node);if(!ascensionUnitRAF){ascensionUnitLast=performance.now();ascensionUnitRAF=requestAnimationFrame(ascensionUnitTick);}};probe.src=url;
}
new MutationObserver(records=>{for(const r of records)for(const el of r.addedNodes){if(el.nodeType!==1)continue;if(el.matches('.preview-unit-frame'))ascensionRegisterUnit(el);for(const n of el.querySelectorAll('.preview-unit-frame'))ascensionRegisterUnit(n);}}).observe(document.documentElement,{subtree:true,childList:true});
// Separate local saves from the normal game, which is served on the same origin.
if(location.pathname.endsWith('/graphics-preview.html'))try{const storage=window.localStorage,proto=Storage.prototype,prefix='ascension-graphics-preview:';
 for(const key of ['getItem','setItem','removeItem']){const old=proto[key];proto[key]=function(k,...rest){return old.call(this,this===storage?prefix+String(k):k,...rest);};}
 const oldClear=proto.clear,oldKey=proto.key,oldRemove=proto.removeItem;proto.clear=function(){if(this!==storage)return oldClear.call(this);for(let j=this.length-1;j>=0;j--){const k=oldKey.call(this,j);if(k?.startsWith(prefix))oldRemove.call(this,k.slice(prefix.length));}};
}catch{}

// V3: modular wall models on the existing centerlines; no new collision rules.
const ascensionWallSources=new Map(),ascensionWallCache=new Map();
let ascensionWallReady=false;
const ascensionWallScale=.26;
function ascensionWallKey(n){return 'timber_'+String(n).padStart(2,'0')+'_hp100.webp';}
function ascensionWallOrientation(dx,dy){
 const length=Math.hypot(dx,dy);if(!length)return 6;
 let best=0,score=-Infinity;
 for(let n=0;n<16;n++){
  const q=n*Math.PI/8,vx=.866*(Math.cos(q)-Math.sin(q)),vy=.43*(Math.cos(q)+Math.sin(q));
  const dot=(vx*dx+vy*dy)/(Math.hypot(vx,vy)*length);
  if(dot>score){score=dot;best=n;}
 }
 return best;
}
function ascensionWallGeometry(t,i,center=true){
 const p=wallCenter(t),links=[],lanes=[],points=[];
 if(!Number.isInteger(i)||!s.tiles[i])return {p,links,lanes,points};
 for(const j of neighbors(i)){
  const other=s.tiles[j];if(!other)continue;
  const lane=t.building==='Gate'&&other.building==='Road';
  if(!lane&&!walls.includes(other.building))continue;
  const start=lane?{x:32,y:32}:p,z=lane?{x:32,y:32}:wallCenter(other);
  const dx=(tileColumn(j)-tileColumn(i))*64+z.x-start.x,dy=(tileRow(j)-tileRow(i))*64+z.y-start.y;
  const end={x:start.x+dx*.53,y:start.y+dy*.53};
  if(lane){lanes.push([start,end]);continue;}
  links.push([start,end]);const n=ascensionWallOrientation(dx,dy),len=Math.hypot(end.x-start.x,end.y-start.y);
  const angle=n*Math.PI/8,projected=.8*42*Math.hypot(.866*(Math.cos(angle)-Math.sin(angle)),.43*(Math.cos(angle)+Math.sin(angle)))*ascensionWallScale;
  const spacing=Math.max(3,projected*.84),steps=Math.max(1,Math.ceil(len/spacing));
  for(let k=0;k<steps;k++){const f=(k+.5)/steps;points.push({x:start.x+(end.x-start.x)*f,y:start.y+(end.y-start.y)*f,n});}
 }
 if(center)points.push({x:p.x,y:p.y,n:points[0]?.n??6});
 points.sort((a,b)=>a.y-b.y||a.x-b.x);
 return {p,links,lanes,points};
}
function ascensionPreviewWall(t,i,legacy,center=true){
 if(!ascensionStagedFortEnabled||!ascensionWallReady||t.remaining)return legacy;
 if(!Number.isInteger(i)||typeof s==='undefined'||!s.tiles[i])return legacy;
 const g=ascensionWallGeometry(t,i,center);
 if(!g.points.length&&!g.lanes.length)return legacy;
 const key=JSON.stringify([g.links,g.lanes,g.points]);
 let data=ascensionWallCache.get(key);
 if(!data){
  const coords=[g.p,...g.points,...g.links.flat(),...g.lanes.flat()];
  const left=Math.floor(Math.min(...coords.map(p=>p.x))-28),top=Math.floor(Math.min(...coords.map(p=>p.y))-42);
  const width=Math.ceil(Math.max(...coords.map(p=>p.x))+28-left),height=Math.ceil(Math.max(...coords.map(p=>p.y))+15-top);
  const canvas=document.createElement('canvas');canvas.width=width*2;canvas.height=height*2;
  const ctx=canvas.getContext('2d');if(!ctx)return legacy;
  ctx.scale(2,2);ctx.translate(-left,-top);ctx.lineCap='round';ctx.lineJoin='round';
  for(const [p,q] of g.lanes){ctx.strokeStyle='#90734f';ctx.lineWidth=20;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.strokeStyle='#dec89c';ctx.lineWidth=13;ctx.stroke();}
  for(const [p,q] of g.links){ctx.strokeStyle='#514b3d';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.strokeStyle='#93846c';ctx.lineWidth=4;ctx.stroke();}
  for(const p of g.points){const im=ascensionWallSources.get(p.n);if(!im)return legacy;ctx.drawImage(im,p.x-96*ascensionWallScale,p.y-184*ascensionWallScale,192*ascensionWallScale,224*ascensionWallScale);}
  data={url:canvas.toDataURL('image/png'),left,top,width,height};
  if(ascensionWallCache.size>=160){
    const oldest=ascensionWallCache.keys().next().value;
    ascensionStagedDecodeCache.delete(ascensionWallCache.get(oldest).url);
    ascensionWallCache.delete(oldest);
  }
  ascensionWallCache.set(key,data);
 }
 return '<g class="staged-art" pointer-events="none"><g class="staged-fallback">'+legacy+'</g><image class="staged-image wall-sprite" opacity="0" x="'+data.left+'" y="'+data.top+'" width="'+data.width+'" height="'+data.height+'" href="'+data.url+'"/></g>';
}
function ascensionRefreshWallTiles(){
 if(typeof s==='undefined'||typeof art!=='function')return;
 const map=document.getElementById('map');if(!map)return;
 for(const [j,t] of s.tiles.entries()){
  if(!walls.includes(t.building)||t.remaining)continue;
  const tile=map.children[j],svg=tile?.querySelector(':scope > svg');
  if(svg){svg.remove();tile.insertAdjacentHTML('afterbegin',art(t,j));}
 }
}
if(ascensionStagedFortEnabled){
 Promise.all(Array.from({length:16},(_,n)=>new Promise(resolve=>{
  const url=ascensionPreviewURL(ascensionWallKey(n));if(!url){resolve(false);return;}
  const im=new Image();im.onload=()=>{if(im.naturalWidth===192&&im.naturalHeight===224){ascensionWallSources.set(n,im);resolve(true);}else resolve(false);};im.onerror=()=>resolve(false);im.src=url;
 }))).then(results=>{
  ascensionWallReady=results.some(Boolean);
  if(ascensionWallReady){if(document.readyState==='complete')ascensionRefreshWallTiles();else window.addEventListener('load',ascensionRefreshWallTiles,{once:true});}
 });
}
// Environment: use the new grass and five existing pre-rendered tree models.
const ascensionGroveSources=new Map();
let ascensionGrassImage=null;
function ascensionPreviewEnvironment(t,legacy,i){
 if(!ascensionCityStagedEnabled||t.building||t.terrain!=='forest')return legacy;
 const n=(Math.imul(i+11,2654435761)>>>12)%5,m=(n+2)%5;
 const grove=(j,x,y,size,fallback)=>'<g class="staged-art" pointer-events="none"><g class="staged-fallback">'+fallback+'</g><image class="staged-image forest-sprite" opacity="0" x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" href="./village/grove'+j+'.webp"/></g>';
 return grove(n,-16,-28,86,legacy)+grove(m,16,-13,59,'');
}
function ascensionWorldEnvironment(ctx,biome,id,k){
 if(!ascensionStagedArtEnabled)return false;
 if(biome==='Mountains'&&k>=28){
   const ridge=campaignTexture('./village/ridge'+id%3+'.webp');
   if(ridge){ctx.drawImage(ridge,-29,-30,58,58);return true;}
 }
 if(biome==='Forest'){
  const n=(Math.imul(id+11,2654435761)>>>12)%5,a=ascensionGroveSources.get(n),b=ascensionGroveSources.get((n+2)%5);
  if(!a)return false;
  ctx.drawImage(a,-28,-38,54,54);if(k>=24&&b)ctx.drawImage(b,-5,-19,34,34);return true;
 }
 if(biome==='Plains'&&ascensionGrassImage&&k>=20){
  const prev=ctx.globalAlpha;ctx.globalAlpha=prev*.38;
  const pattern=ctx.createPattern(ascensionGrassImage,'repeat');
  if(pattern){ctx.save();ctx.scale(.20,.20);ctx.fillStyle=pattern;ctx.translate(-(id%7)*53,-(id%11)*37);ctx.fillRect(-135+(id%7)*53,-135+(id%11)*37,270,270);ctx.restore();}
  ctx.globalAlpha=prev;return true;
 }
 return false;
}
function ascensionWorldRefresh(){if(typeof requestWorldPaint==='function')requestWorldPaint();}
if(ascensionStagedArtEnabled){
 for(let n=0;n<5;n++){const im=new Image();im.onload=()=>{ascensionGroveSources.set(n,im);ascensionWorldRefresh();};im.src='./village/grove'+n+'.webp';}
 const im=new Image();im.onload=()=>{ascensionGrassImage=im;ascensionWorldRefresh();};im.src='./graphics-preview-grass.webp?v=3';
 if(ascensionCityStagedEnabled)document.documentElement.classList.add('staged-terrain');
}

// Lazily decode only the sheets used on the detailed campaign map.
const campaignTextures=new Map();
function campaignTexture(key){
 if(!ascensionStagedArtEnabled)return null;
 if(!campaignTextures.has(key)){
   const url=key.startsWith('./')?key:ascensionPreviewURL(key);
   campaignTextures.set(key,null);
   if(url){
     const image=new Image();
     image.onload=()=>{campaignTextures.set(key,image);ascensionWorldRefresh()};
     image.src=url;
   }
 }
 return campaignTextures.get(key);
}
function campaignModel(ctx,key,width){
 const image=campaignTexture(key+'_100.webp');
 if(!image)return false;
 ctx.drawImage(image,-width/2,17-width,width,width);
 return true;
}
function campaignUnit(ctx,type,step,motion){
 const manifest=globalThis.ascensionPreviewUnitManifest;
 const unit=manifest?.units?.[type];
 if(!unit)return false;
 const image=campaignTexture('units/'+unit.image);
 if(!image)return false;
 const action=motion?.action||(step?'walk':'idle');
 const sequence=unit.sequences[motion?.direction||'SE'][action];
 const offset=motion?Math.floor(motion.time*manifest.actions[action].fps)%sequence.count:
   step<0?Math.floor(sequence.count/2):0;
 const frame=sequence.first+offset;
 const cell=manifest.cell[0],size=type==='Cavalry'?38:30;
 ctx.drawImage(image,frame%unit.columns*cell,Math.floor(frame/unit.columns)*cell,
   cell,cell,-size/2,7-size*manifest.anchor[1]/cell,size,size);
 return true;
}
