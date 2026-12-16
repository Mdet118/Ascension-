'use strict';
// Presentation-only, opt-in preview. No state, economy or pathfinding changes.
const ascensionStagedArtEnabled = new URLSearchParams(location.search).get('stagedArt') !== '0';
const ascensionStagedFortEnabled = ascensionStagedArtEnabled && new URLSearchParams(location.search).get('stagedFortifications') !== '0';
const ascensionStagedModels = Object.freeze({Hall:['town_hall',78],Farm:['farm',59],Warehouse:['warehouse',59],Clinic:['hospital',56],Barracks:['barracks',60],Stable:['stable',59],Workshop:['siege_workshop',58],Armory:['armory',58],Market:['marketplace',59],'Trade Post':['marketplace',59],Lumbermill:['lumber_camp',58],Quarry:['stone_quarry',58],Mine:['iron_mine',59],Mill:['mill',49],'Training Yard':['archery_range',58],Watchtower:['watchtower',33],Gate:['wall_gate_closed',61]});
// Width refers to visible alpha bounds, not padded canvas. All variants use intact registration.
const ascensionStagedBounds = {"town_hall":[16,30,305,300],"keep":[31,14,289,300],"barracks":[28,109,293,300],"archery_range":[32,125,289,300],"stable":[26,90,294,300],"siege_workshop":[21,84,299,300],"armory":[28,54,293,300],"marketplace":[30,89,290,300],"warehouse":[30,92,291,300],"lumber_camp":[24,85,296,300],"stone_quarry":[16,73,305,300],"iron_mine":[26,75,294,300],"farm":[27,72,293,300],"mill":[55,41,266,300],"hospital":[23,91,298,300],"watchtower":[76,26,244,300],"wall_gate_closed":[27,102,293,300]};
function ascensionStagedImage(id,state,cx,base,width,legacy,extra=''){
 const bounds=ascensionStagedBounds[id], payload=ascensionPreviewURL(id+'_'+state+'.webp'); if(!bounds||!payload)return legacy;
 const k=width/(bounds[2]-bounds[0]),x=cx-(bounds[0]+bounds[2])*k/2,y=base-bounds[3]*k;
 return '<g class="staged-art" pointer-events="none"><g class="staged-fallback">'+legacy+'</g><image class="staged-image" opacity="0" x="'+x.toFixed(3)+'" y="'+y.toFixed(3)+'" width="'+(320*k).toFixed(3)+'" height="'+(320*k).toFixed(3)+'" href="'+payload+'"/>'+extra+'</g>';
}
function ascensionStagedBuilding(t,legacy,i=0){
 if(!ascensionStagedArtEnabled||!t||t.remaining)return legacy;
 const b=t.building;if(b==='House')return ascensionHouseImage(tier(t),i,100,32,57,57,legacy);const m=ascensionStagedModels[b];if(!m)return legacy;
 // Fortifications are a separate experimental opt-in: their sockets still require review.
 if(b==='Gate'||b==='Watchtower')return legacy;
 const level=tier(t);
 const marks=level>1?'<g class="staged-decoration" visibility="hidden"><rect x="49" y="44" width="11" height="13" rx="2" fill="#482524" stroke="#e3bf6d"/><text x="54.5" y="53" text-anchor="middle" font-size="8" fill="#ffda88">'+level+'</text></g>':'';
 const flag=b==='Hall'?'<g class="staged-decoration" visibility="hidden"><path d="M32 17V34" stroke="#432d14" stroke-width="1.2"/><path d="M33 18h10v8l-5 3-5-3Z" style="fill:var(--banner,#efbd54)" stroke="#432d14" stroke-width=".6"/></g>':'';
 return ascensionStagedImage(ascensionUpgradeId(m[0],level),100,32,b==='Farm'?59:57,m[1],legacy,flag+marks);
}
function ascensionStagedDistrictHut(type,x,y,legacy,quality=1){
 if(!ascensionStagedArtEnabled||!['Farm','Barracks'].includes(type))return legacy;
 return ascensionStagedImage(ascensionUpgradeId(type==='Farm'?'farm':'barracks',quality),100,x,y+11,type==='Farm'?24:22,legacy);
}
function ascensionStagedFort(t,legacy){
 if(!ascensionStagedFortEnabled||t.remaining)return legacy;
 if(t.building==='Watchtower')return ascensionStagedImage('watchtower',100,32,56,33,legacy);
 // Gate body alone is not sufficient to replace the existing connected wall paths.
 return legacy;
}
function ascensionStagedGateBody(t,legacy){
 if(!ascensionStagedFortEnabled||t.remaining)return legacy;
 const ratio=gateMaxHP(t)>0?gateHP(t)/gateMaxHP(t):1;
 const state=ratio>=1?100:ratio>.5?75:ratio>.25?50:25;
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
 if(!ascensionStagedArtEnabled)return legacy;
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
 if(!ascensionStagedArtEnabled)return legacy;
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
try{const storage=window.localStorage,proto=Storage.prototype,prefix='ascension-graphics-preview:';
 for(const key of ['getItem','setItem','removeItem']){const old=proto[key];proto[key]=function(k,...rest){return old.call(this,this===storage?prefix+String(k):k,...rest);};}
 const oldClear=proto.clear,oldKey=proto.key,oldRemove=proto.removeItem;proto.clear=function(){if(this!==storage)return oldClear.call(this);for(let j=this.length-1;j>=0;j--){const k=oldKey.call(this,j);if(k?.startsWith(prefix))oldRemove.call(this,k.slice(prefix.length));}};
}catch{}
