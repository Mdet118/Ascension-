'use strict';

// Only the presentation layer knows the variants. Do not consume world RNG
// or key variants on the camera, population, or number of rows.
const villageModels={
  Hall:'hall',Farm:'farm',Lumbermill:'mill',Warehouse:'store',Barracks:'barracks'
};
// Decorative plots are deterministic and do not alter placement or saves.
function villagePlot(b,i){
 if(!['House','Hall','Farm','Lumbermill','Warehouse','Barracks'].includes(b))return '';
 const shift=(Math.imul(i+17,1597334677)>>>0)%7-3;
 let out='<g pointer-events="none" transform="translate('+shift+' 0)"><path d="M5 43Q12 34 27 36L55 40Q63 48 57 59L13 62Q3 56 5 43Z" fill="#8e7852" opacity=".55"/>';
 if(b==='House'||b==='Hall')out+='<path d="M31 47Q28 54 34 64" fill="none" stroke="#b6a17b" stroke-width="5"/><path d="M5 46v12l17 2M5 50l17 2" stroke="#65523a" stroke-width="1.1" fill="none"/>';
 else for(let j=0;j<5;j++)out+='<path d="M'+(8+j*10)+' 46l-2 14" stroke="#6f5939" stroke-width="2" opacity=".7"/>';
 return out+'</g>';
}
// Original oblique architecture, drawn in the same 64-unit footprint as the
// textured models. Decorative geometry has no effect on collision or prices.
function rebornArchitecture(b,level,i){
 const specs={
  Inn:[13,29,31,19,'#98654a','#d4b38a','inn'],
  Clinic:[16,33,28,15,'#858979','#d6cbb2','clinic'],
  Forge:[12,34,31,15,'#554c46','#a9987f','forge'],
  Stable:[8,35,39,14,'#826749','#b6a17b','stable'],
  Academy:[14,30,32,20,'#696f70','#c9c0a5','academy'],
  'Trade Post':[10,33,34,16,'#92704e','#cfb48c','trade'],
  'Scout Post':[12,34,25,13,'#74644c','#b89c72','scout'],
  Temple:[16,29,28,21,'#777b73','#d4cbb0','temple'],
  'Mage Tower':[22,26,17,23,'#66677a','#b5b4aa','mage'],
  Watchtower:[23,28,16,22,'#786f5f','#b9ae97','watch'],
  Mine:[13,38,28,12,'#66584b','#ab9c80','mine']
 };
 // Open-air structures need their own silhouette, not a house-shaped icon.
 if(b==='Quarry')return '<g class="reborn-model" pointer-events="none"><path d="M4 47L14 23 38 17 59 31 55 53 26 60Z" fill="#796e5b" stroke="#514a40"/><path d="M9 44L20 30 40 25 53 34 45 46 22 51Z" fill="#b5aa92"/><path d="M9 44L22 51 45 46 53 34M16 36L29 43 47 38" fill="none" stroke="#665f52" stroke-width="2"/><path d="M10 51l9-5 7 6-4 7-12-2ZM43 49l8-5 8 4-4 9-10-1Z" fill="#a39e8d" stroke="#514a40"/><path d="M32 39V13l14 7M32 18l-8 21M46 20v15" fill="none" stroke="#765436" stroke-width="2.5"/></g>';
 if(b==='Well')return '<g class="reborn-model" pointer-events="none"><ellipse cx="32" cy="52" rx="23" ry="7" fill="#253427" opacity=".45"/><path d="M15 37v10q17 13 34 0V37Z" fill="#9e9785" stroke="#514a40"/><ellipse cx="32" cy="37" rx="17" ry="9" fill="#c2b69c" stroke="#665d4e"/><ellipse cx="32" cy="37" rx="12" ry="6" fill="#395e63"/><path d="M18 37V17M46 37V17" stroke="#654b34" stroke-width="3"/><path d="M11 19L31 6 53 19 48 25 15 25Z" fill="#88664b" stroke="#514332"/><path d="M32 9v13M32 24v11" stroke="#d2b794" stroke-width="1.4"/><path d="M28 35h8l-1 6h-6Z" fill="#9c794d"/></g>';
 if(b==='Garden')return '<g class="reborn-model" pointer-events="none"><path d="M5 19L49 12 60 47 15 57Z" fill="#8e9260" stroke="#655c42"/><path d="M30 16L39 52M9 36L55 29" stroke="#d0b88a" stroke-width="5"/><path d="M8 19L49 12 60 47 15 57Z" fill="none" stroke="#5b6843" stroke-width="2"/>'+Array.from({length:12},(_,j)=>'<circle cx="'+(12+(j%4)*11)+'" cy="'+(23+Math.floor(j/4)*11)+'" r="2.5" fill="'+['#a78c60','#647c45','#bb8d79'][j%3]+'"/>').join('')+'</g>';
 const a=specs[b];if(!a)return '';
 const [x,y,w,h,roof,wall,kind]=a,dx=9,dy=-6,base=y+h,peak=y-12-(level-1)*2;
 const path=(d,fill,stroke='#4d4133',sw=.9)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round"/>';
 let out='<g class="reborn-model" pointer-events="none"><ellipse cx="34" cy="'+(base+3)+'" rx="'+(w/2+9)+'" ry="6" fill="#253427" opacity=".48"/>';
 out+=path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',wall);
 out+=path('M'+(x+w)+' '+y+'l'+dx+' '+dy+'v'+h+'l-'+dx+' '+(-dy)+'Z','#96836b');
 out+=path('M'+(x-2)+' '+(y+1)+'L'+(x+w/2)+' '+peak+'L'+(x+w+2)+' '+(y+1)+'Z',roof);
 out+=path('M'+(x+w/2)+' '+peak+'l'+dx+' '+dy+'L'+(x+w+dx+2)+' '+(y+dy+1)+'l-'+dx+' '+(-dy)+'Z',roof);
 for(let j=1;j<=3;j++){const t=j/4;out+=path('M'+(x+w/2+(w/2+2)*t)+' '+(peak+(y+1-peak)*t)+'l'+dx+' '+dy,'none','#e0c9a1',.45);}
 for(let j=0;j<3;j++){const wx=x+3+j*(w-8)/3;out+=path('M'+wx+' '+(y+4)+'h3v4h-3Z','#493a2d');}
 out+=path('M'+(x+w/2-3)+' '+base+'v-8q3-3 6 0v8','#493b2e');
 if(['inn','stable','trade','scout'].includes(kind)){
  for(const xx of [x+1,x+w-1])out+=path('M'+xx+' '+(y+1)+'V'+base,'none','#6b513c',1.7);
  out+=path('M'+x+' '+(y+h/2)+'h'+w,'none','#6b513c',1.3);
 }
 if(kind==='forge'){out+=path('M'+(x+w-3)+' '+(y-8)+'v-10h5v12Z','#665b50');out+='<path class="plume" d="M'+(x+w)+' '+(y-19)+'q-5-4 0-9" fill="none" stroke="#d0c6b1" stroke-width="3" stroke-linecap="round"/>';}
 if(kind==='trade'){for(let j=0;j<4;j++)out+=path('M'+(x-2+j*9)+' '+(base-4)+'h9l-2 5h-9Z',j%2?'#d1b88a':'#986a49');}
 if(kind==='clinic')out+=path('M'+(x+w/2-1)+' '+(y-5)+'h2v3h3v2h-3v3h-2v-3h-3v-2h3Z','#e6ded0','#855c4e');
 // Distinct silhouettes for buildings without matching raster models.
 if(kind==='inn'){
   out+=path('M12 29V14h5v10M46 29h10v2H46Z','#6a5446');
   out+=path('M50 31v4m5-4v4','none','#463522',1);
   out+=path('M47 35h11v10H47Z','#593b26','#d2b37e');
   out+=path('M50 37h4v5h-4Zm4 1q4 1 0 3','#ecc281');
   for(let n=0;n<3;n++)out+=path('M'+(15+n*8)+' 40h5l1 6h-7Z',n%2?'#9c4731':'#e5c595');
 }
 if(kind==='academy'){
   out+=path('M10 48H51L55 54H6Z','#aea18b');
   for(const xx of [14,20,37,43])out+=path('M'+xx+' 31h4v2h-1v13h1v2h-4v-2h1V33h-1Z','#f5deb3');
   out+=path('M10 31L30 18L52 31Z','#4a636a','#d1b978');
   out+=path('M24 24l6 2 6-2v5l-6 1-6-1Z','#efd197');
 }
 if(kind==='temple'){
   out+=path('M21 27V13h13v14Z','#d2c5ac');
   out+=path('M19 14L27 0L36 14Z','#48555b');
   out+=path('M25 23v-5q2-4 5 0v5Z','#473929');
   out+=path('M23 52V40q5-10 10 0v12Z','#674b3a');
 }
 if(kind==='mage'){
   out+=path('M19 26L30 1L42 25L31 21Z','#393754','#a599bd');
   out+=path('M19 35L39 32L44 28v4L39 36L19 39Z','#7d759a');
   out+=path('M20 43L39 40','none','#75c8d1',1.5);
 }
 if(kind==='temple')out+=path('M27 -4v8m-3-5h6','none','#d3bd83',1.5);
 if(kind==='scout'||kind==='watch')out+=path('M'+(x+w+dx)+' '+(y-20)+'v19m0-18 10 3-10 4','none','#b69a5e',1.4);
 if(kind==='mage')out+='<circle cx="'+(x+w/2+dx/2)+'" cy="'+(peak-5)+'" r="3.5" fill="#aab5b7" stroke="#626b7b"/>';
 if(kind==='mine')out+=path('M'+(x+4)+' '+base+'v-9q10-12 20 0v9Z','#342e29','#80735d',1.5);
 if(level>1)out+=path('M'+x+' '+(base-3)+'h'+w,'none','#b99a65',level===3?2.5:1.3);
 return out+'</g>';
}
// Cache only known static building/tier combinations; no world or camera data.
const rebornModelCache=new Map();
function cachedRebornModel(b,level){
 const key=b+':'+level;
 if(rebornModelCache.has(key))return rebornModelCache.get(key);
 const model=rebornArchitecture(b,level,0);
 if(model&&rebornModelCache.size<48)rebornModelCache.set(key,model);
 return model;
}
function villageArt(t,i){
  if(t.remaining)return '';
  const variant=(Math.imul(i+11,2654435761)>>>12);
  const b=t.building;
  let asset,size=72;
  if(b){
    if(b==='House')asset='home'+(variant%3);
    else asset=villageModels[b];
    if(!asset)return cachedRebornModel(b,tier(t));
    size=b==='Hall'?88:b==='House'?65:74;
  }else if(t.terrain==='forest'){
    asset='grove'+(variant%5);size=79;
  }else if(t.terrain==='rock'){
    asset='ridge'+(variant%3);size=76;
  }else return '';
  // Draw from the foot of the model. The viewBox stays on the original tile
  // so visual overhangs do not change construction or gesture coordinates.
  const y=(b==='Farm'?64:57)-size*.89;
  const level=tier(t);
  const stars=level===1?'':'<path d="M48 41h12v16l-6 4-6-4Z" stroke="#e3bf6d" fill="#482524"/>'+
    '<path d="M50 50l4-3 4 3m-8 5 4-3 4 3'+(level===3?'M50 45l4-3 4 3':'')+'" stroke="#ffda88" stroke-width="1.7" fill="none"/>';
  const banner=b==='Hall'?'<path d="M31 23h6v10l-3 3-3-3Z" style="fill:var(--banner,#efbd54)" stroke="#432d14"/>':'';
  return villagePlot(b,i)+'<image class="village" x="'+(32-size/2)+'" y="'+y+'" width="'+size+'" height="'+size+
      '" href="./village/'+asset+'.webp"/>'+banner+stars;
}

// The older vector set remains available to browsers that cannot decode WebP.
document.addEventListener('error',event=>{
  const img=event.target;
  if(!img.classList?.contains('village'))return;
  const name=img.getAttribute('href').split('/').pop().split('.')[0];
  const b=name.startsWith('home')?'House':Object.keys(villageModels).find(k=>villageModels[k]===name);
  img.insertAdjacentHTML('beforebegin',b?sprite({building:b},cityHall):
    name.startsWith('grove')?woodland(0):peaks(0));
  img.remove();
},true);

// Use the simulation's centerlines for both the river and its banks.
// Irregular reed beds and stones are baked once when the water layout changes.
function riverTexture(streams,lakes){
  const height=cityRows()*64;
  const path=new Path2D(streams);
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=height;
  const ctx=canvas.getContext('2d');
  ctx.lineCap='round';
  for(const [w,color] of [[61,'#69512945'],[56,'#57492d99'],[53,'#a59167'],[49,'#93b59c'],[45,'#609587'],[41,'#397f7c'],[35,'#327377'],[24,'#2c676d']]){
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke(path);
  }
  ctx.fillStyle='#2c676d';ctx.fill(new Path2D(lakes));
  const pixels=ctx.getImageData(0,0,768,height).data;
  let seed=51;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let b=0;b<height;b++){
    for(let a=0;a<canvas.width;a++){
      if(rand()>.14)continue;
      const r=pixels[(b*768+a)*4];
      if(r>80){
        const reed=rand()<.61;
        ctx.fillStyle=reed?(rand()<.5?'#545933':'#768441'):(rand()<.5?'#c4b08e':'#715f45');
        ctx.beginPath();ctx.ellipse(a,b,rand()*1.6+.4,rand()*(reed?5:2)+.5,rand()-.5,0,Math.PI*2);ctx.fill();
      }else if(r&&rand()<.38){
        ctx.fillStyle=rand()<.5?'#b7f4df34':'#112e4742';
        ctx.fillRect(a,b,rand()*4+.5,rand()+.25);
      }
    }
  }
  return 'url('+canvas.toDataURL()+')';
}


function roadGrain(i){
  const ruts=[],gravel=[],dust=[],lanes=[];
  for(const j of neighbors(i)){
    if(!['Road','Gate'].includes(s.tiles[j].building))continue;
    const dx=tileColumn(j)-tileColumn(i),dy=tileRow(j)-tileRow(i);
    lanes.push('M32 32l'+32*dx+' '+32*dy);
    for(const k of [-4,4])ruts.push('M'+(32+k*dy)+' '+(32+k*dx)+'l'+32*dx+' '+32*dy);
    for(let n=1;n<32;n++){
      const k=((n*37+i*7)%23)-11;
      const x=32+dx*n+dy*k,y=32+dy*n+dx*k;
      (n%2?gravel:dust).push('M'+x+' '+y+'h1');
    }
  }
  const course=lanes.join('');
  // Stroke the entire junction in passes. Square ends meet the next tile,
  // while round center caps join the branches without dark transverse seams.
  const lane=[[23,'#76573455'],[19,'#99754caa'],[16,'#bb986b']].map(([w,c])=>
    '<path d="'+course+'" stroke="'+c+'" stroke-width="'+w+'"/>'+
    '<circle cx="32" cy="32" r="'+w/2+'" fill="'+c+'"/>').join('');
  return lane+'<g stroke-linecap="round" stroke-width="1.6">'+
    '<path d="'+ruts.join('')+'" stroke="#78513165" stroke-width="2"/>'+
    '<path d="'+gravel.join('')+'" stroke="#684f3c72"/>'+
    '<path d="'+dust.join('')+'" stroke="#f1d7a769"/></g>';
}


// Auto paths are presentation derived from building demand, never purchased.
let localRoads=new Map();
function deriveLocalRoads(tiles,width,hall){
 const roads=new Map(),prev=new Map([[hall,-1]]),queue=[hall],dist=new Map([[hall,0]]);
 const adjacent=i=>[i%width>0?i-1:-1,i%width<width-1?i+1:-1,i-width,i+width].filter(j=>j>=0&&j<tiles.length);
 const pass=i=>!battlefieldEdge(i,tiles.length,width)&&tiles[i].districtOwner==null&&tiles[i].terrain==='grass'&&(!tiles[i].building||['Road','Gate'].includes(tiles[i].building));
 for(const i of queue)for(const j of adjacent(i))if(!prev.has(j)&&pass(j)){prev.set(j,i);dist.set(j,dist.get(i)+1);queue.push(j)}
 function edge(a,b,weight){
  for(const [i,j] of [[a,b],[b,a]]){
   let links=roads.get(i);if(!links)roads.set(i,links=new Map());
   links.set(j,(links.get(j)||0)+weight);
  }
 }
 for(let i=0;i<tiles.length;i++){
  const name=tiles[i].building;
  if(i===hall||!name||['Road','Wall','Watchtower'].includes(name)||battlefieldEdge(i,tiles.length,width))continue;
  const weight=['Trade Post','Warehouse','Barracks','Stable','Forge','Gate'].includes(name)?3:1;
  // A large parcel may have its entrance on any of its four cells.
  const cells=tiles[i].districtPlot===2?districtPlotCells(i,width,tiles.length):[i];
  const candidates=cells.flatMap(cell=>adjacent(cell).filter(j=>dist.has(j)).map(j=>({cell,j}))).sort((a,b)=>dist.get(a.j)-dist.get(b.j)||a.cell-b.cell||a.j-b.j);
  if(!candidates.length)continue;
  const {cell,j:entry}=candidates[0];let j=entry;edge(cell,j,weight);
  while(prev.get(j)>=0){const k=prev.get(j);edge(j,k,weight);j=k}
 }
 return roads;
}
function refreshLocalRoads(){localRoads=deriveLocalRoads(s.tiles,cityWidth,hallSite())}
function localRoadWidth(n){return n>=6?20:n>=3?13:7}
function localRoadArt(i){
 const links=localRoads.get(i);if(!links)return '';
 const t=s.tiles[i],building=t.building;
 if(building&&!['Gate','Road','Hall'].includes(building)&&t.districtPlot!==2)return '';
 let under='',top='';
 for(const [j,n] of links){
  const w=localRoadWidth(n),d='M32 32L'+(32+(j%cityWidth-i%cityWidth)*32)+' '+(32+(Math.floor(j/cityWidth)-Math.floor(i/cityWidth))*32);
  under+='<path d="'+d+'" stroke="#765d3e88" stroke-width="'+(w+3)+'"/>';
  top+='<path d="'+d+'" stroke="'+(n>=6?'#b7aa8e':n>=3?'#b29a70':'#a58b60')+'" stroke-width="'+w+'"/>';
  if(n>=6)top+='<path d="'+d+'" stroke="#dfd2b066" stroke-width="1.2" stroke-dasharray="3 3"/>';
 }
 return '<g fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" class="auto-road">'+under+top+'</g>';
}


// First district visual prototype. Derived occupancy is presentation only;
// existing housing, jobs, costs and military capacity remain authoritative.
const districtNames={House:'Housing district',Farm:'Food district',Barracks:'Military district'};
const districtLabel=name=>districtNames[name]||name;
let districtVisuals=new Map();
function deriveDistrictVisuals(world){
 const result=new Map();
 for(const type of Object.keys(districtNames)){
  const sites=world.tiles.flatMap((t,i)=>t.building===type&&!t.remaining?[i]:[]);
  const demand=Math.max(0,type==='Barracks'?(world.realm?.army||0):type==='House'?Math.max(0,world.pop-4):Math.ceil(world.pop/2));
  for(const [n,i] of sites.entries()){
   const load=Math.floor(demand/sites.length)+(n<demand%sites.length?1:0);
   const level=Math.max(1,Math.min(3,world.tiles[i].level||1));
   const count=Math.min(6,1+Math.floor(load/(type==='Barracks'?3:2)),2*level+2);
   const quality=load>=8||level===3?3:load>=4||level===2?2:1;
   const total=Math.max(level,count);
   if(world.tiles[i].districtPlot===2){
    const cells=districtPlotCells(i,cityWidth,world.tiles.length);
    for(const [part,j] of cells.entries())result.set(j,{type,count:Math.floor(total/4)+(part<total%4?1:0),quality,plot:part,owner:i,total});
   }else result.set(i,{type,count:total,quality});
  }
 }
 return result;
}
function districtVisualKey(d){return d?d.type+':'+d.count+':'+d.quality+':'+(d.plot??'-')+':'+(d.total??'-'):''}
// Deterministic, depth-sorted village parcels. All detail is original vector art.
function districtArt(d,i,entrance=''){
 if(!d)return '';
 const {type,count,quality}=d,seed=Math.imul(i+1,2654435761)>>>0;
 const rnd=n=>((Math.imul(seed^(n+11),1597334677)>>>0)%1000)/1000;
 const path=(d,fill,stroke='none',sw=.65)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round"/>';
 const rect=(x,y,w,h,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
 const ellipse=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
 const legacyHut=(x,y,n)=>{
  const military=type==='Barracks',variant=Math.floor(rnd(n)*3);
  const w=(military?19:15)+variant*2,h=quality===3?12:8+quality,roofH=quality===1?8:11+variant,dx=4,dy=-3;
  const roof=quality===1?['#aa925a','#99834e','#b29a65'][variant]:quality===2?['#8b6c50','#9d7954','#79684f'][variant]:['#8d5340','#786050','#625e53'][variant];
  const wall=quality===1?'#ad9669':quality===2?'#c6b58d':'#dbceb0';
  const left=-w/2,right=w/2;
  let out='<g class="district-structure" transform="translate('+x+' '+y+')">'+ellipse(3,h, w*.72,4,'#23322650');
  out+=path('M'+left+' 0H'+right+'V'+h+'H'+left+'Z',wall,'#514535');
  out+=path('M'+right+' 0l'+dx+' '+dy+'v'+h+'l-'+dx+' '+(-dy)+'Z','#908269','#514535');
  out+=path('M'+(left-1)+' 0L0 -'+roofH+'L'+(right+1)+' 0Z',roof,'#594a37');
  out+=path('M0 -'+roofH+'l'+dx+' '+dy+'L'+(right+dx+1)+' '+dy+'L'+(right+1)+' 0Z',roof,'#594a37');
  for(let k=1;k<=3;k++){
   const t=k/4,xx=(right+1)*t,yy=-roofH*(1-t);
   out+=path('M'+xx+' '+yy+'l'+dx+' '+dy,'none',quality===1?'#c7b27c':'#c7ab86',.45);
  }
  out+=rect(-2,h-5,4,5,'#514030');
  if(quality>1){
   out+=path('M'+(left+1)+' 1V'+h+'M'+(right-1)+' 1V'+h+'M'+left+' '+(h-1)+'H'+right+'M'+left+' 1L-3 '+(h-1)+'M'+right+' 1L3 '+(h-1),'none','#6e5741',.75);
   out+=rect(left+3,2,3,3,'#514c40')+rect(right-6,2,3,3,'#514c40');
   if(quality===3)out+=path('M'+(right-3)+' -4v-8h3v9Z','#928678','#615747',.6);
  }else for(let k=2;k<h;k+=2)out+=path('M'+left+' '+k+'H'+right,'none','#806d4c',.4);
  if(military)out+=path('M'+left+' -1v-12m0 0 8 3-8 3','#a67b52','#634835',1);
  return out+'</g>';
 };
 const hut=(x,y,n)=>type==='House'?ascensionHouseImage(quality,i*7+n,100,x,y+8+quality,18,legacyHut(x,y,n)):ascensionStagedDistrictHut(type,x,y,legacyHut(x,y,n),quality);
 const grass=['#829160','#899665','#778958'][Math.floor(rnd(1)*3)];
 let out='<g class="reborn-model district-model" pointer-events="none">'+path('M2 9Q20 3 44 7L60 17 59 49 51 60 17 61 3 49Z',grass,'#6d7b5038');
 // Quiet surface detail, not a rectangular tile border.
 for(let j=0;j<9;j++){const x=5+Math.floor(rnd(j+20)*54),y=7+Math.floor(rnd(j+40)*50);out+=ellipse(x,y,1.5, .6,j%2?'#c0b58a70':'#586c4570')}
 if(d.plot!=null){
  const p=d.plot,ex=p%2===0?64:0,ey=p<2?64:0;
  out+=path('M'+ex+' 32Q32 30 32 32T32 '+ey,'none','#806a4860',5)+path('M'+ex+' 32Q32 30 32 32T32 '+ey,'none','#bca881',3);
 }
 if(entrance)out+=entrance;
 if(!count)return out+'</g>';
 if(type==='Farm'){
  for(let n=0;n<count;n++){
   const x=d.plot==null?5+(n%3)*18:6+n*27,y=d.plot==null?12+Math.floor(n/3)*25:9;
   const w=d.plot==null?15:23,h=d.plot==null?19:31;
   out+='<g class="district-structure">'+path('M'+x+' '+y+'l'+w+' -2 2 '+h+' -'+w+' 2Z','#796443','#a89a6a');
   for(let row=0;row<Math.floor(w/3);row++){const xx=x+3+row*3;out+=path('M'+xx+' '+(y+2)+'l1 '+(h-4),'none',quality===1?'#a5a56a':'#c0af61',1.5);for(let k=0;k<3;k++)out+=ellipse(xx+1,y+5+k*(h-6)/3,1.1,1.6,'#a7a865')}
   out+='</g>';
  }
  if(d.plot==null||d.plot===0)out+=hut(47,49,0);
  out+=path('M5 51h11m-11 3h11m-10-5v7m9-7v7','none','#82704d',.8);
 }else{
  const military=type==='Barracks',positions=d.plot==null?[[14,22],[43,19],[29,39],[49,43],[12,46],[34,14]]:[[20,23],[44,43]];
  if(d.plot==null)out+=path('M4 32Q26 29 60 34M31 8Q26 35 34 62','none','#b4a17b',3);
  if(military){
   out+=path('M5 38l15-3 1 17-15 3Z','#a08c65','#746849');
   for(let j=0;j<3;j++)out+=path('M'+(7+j*5)+' 45v6m-2-5h4','none','#67533a',.9);
   out+=path('M53 18v12m-3-10h6','none','#67533a',1.2);
  }else{
   out+=path('M5 42l11-2 2 13-11 2Z','#6e8151','#9c9569');
   for(let k=0;k<4;k++)out+=ellipse(8+(k%2)*5,44+Math.floor(k/2)*5,1.8,1.4,k%2?'#a69c63':'#4e6c45');
   out+=path('M4 39l13-2m-12 3v14m11-17v15','none','#796748',.8);
   if(quality>1)out+=ellipse(55,54,3,2,'#78684e')+rect(52,50,5,4,'#ac976d');
  }
  const ordered=positions.slice(0,count).map(([x,y],n)=>[x+Math.floor(rnd(n+5)*5)-2,y+Math.floor(rnd(n+10)*3),n]).sort((a,b)=>a[1]-b[1]);
  for(const [x,y,n] of ordered)out+=hut(x,y,n);
 }
 return out+'</g>';
}

// Timed, demand-driven expansion. One district grows at a time.
function districtTier(t){return Math.max(1,Math.min(3,Number.isInteger(t.level)?t.level:1))}
function districtGrowthCandidate(world){
 const tiles=world.tiles,army=world.realm?.army||0;
 if(tiles.some(t=>t.districtWork>0))return null;
 const sites=type=>tiles.flatMap((t,i)=>t.building===type&&!t.remaining?[i]:[]);
 const capacity=(type,per)=>sites(type).reduce((n,i)=>n+per*districtTier(tiles[i]),0);
 const beds=16+capacity('House',4)+capacity('Inn',2),farms=capacity('Farm',1),barracks=capacity('Barracks',4);
 const requests=[['House',world.pop>=beds-2],['Farm',farms>0&&Math.ceil((world.pop*.45+army*.25)/4)>farms],['Barracks',barracks>0&&army>=Math.max(1,barracks-1)]];
 for(const [type,needed] of requests){
  if(!needed)continue;
  const candidates=sites(type).filter(i=>districtTier(tiles[i])<3).sort((a,b)=>districtTier(tiles[a])-districtTier(tiles[b])||a-b);
  if(candidates.length)return candidates[0];
 }
 return null;
}
function districtWorkQuote(t,base){
 const level=districtTier(t),factor=level===1?.5:1.25;
 return {cost:{wood:Math.max(10,Math.ceil((base.wood||0)*factor)),stone:Math.max(5,Math.ceil((base.stone||0)*factor))},ticks:level===1?8:16};
}
function advanceDistrictGrowth(world,baseCosts,free,workers){
 if(workers<=0)return [];
 const active=world.tiles.findIndex(t=>t.districtWork>0);
 if(active>=0){
  const t=world.tiles[active];t.districtWork--;
  if(!t.districtWork){delete t.districtWork;t.level=districtTier(t)+1;return [{i:active,kind:'finished'}]}
  return [];
 }
 if(world.tick%12!==0)return [];
 const i=districtGrowthCandidate(world);if(i===null)return [];
 const t=world.tiles[i],q=districtWorkQuote(t,baseCosts[t.building]||{});
 if(!free&&Object.entries(q.cost).some(([k,v])=>(world.r[k]||0)<v))return [];
 if(!free)for(const [k,v] of Object.entries(q.cost))world.r[k]-=v;
 t.districtWork=q.ticks;return [{i,kind:'started'}];
}
function districtGrowthTick(){
 const events=advanceDistrictGrowth(s,Object.fromEntries(Object.keys(districtNames).map(k=>[k,defs[k].cost])),TEST_UNLIMITED,Math.max(0,civilians()-builders()));
 for(const {i,kind} of events){const t=s.tiles[i];note('Building',districtLabel(t.building)+(kind==='finished'?' developed to tier '+tier(t):' began expanding')+'.')}
}


function districtPlotCells(i,width,length){
 if(!Number.isInteger(i)||i<0||i>=length||i%width===width-1||i+width+1>=length)return [];
 return [i,i+1,i+width,i+width+1];
}
function districtPlotAllowed(tiles,i,width,canPlace){
 const cells=districtPlotCells(i,width,tiles.length);
 return cells.length===4&&cells.every(j=>tiles[j].districtOwner==null&&canPlace(tiles,j,null,width));
}
function reserveDistrictPlot(tiles,i,width){
 const cells=districtPlotCells(i,width,tiles.length);
 if(cells.length!==4)throw Error('Invalid district plot');
 tiles[i].districtPlot=2;
 for(const j of cells.slice(1)){tiles[j].districtOwner=i;tiles[j].terrain='grass'}
}
function releaseDistrictPlot(tiles,i,width){
 for(const j of districtPlotCells(i,width,tiles.length).slice(1))if(tiles[j].districtOwner===i)delete tiles[j].districtOwner;
 delete tiles[i].districtPlot;
}
function validateDistrictPlot(tiles,i,width){
 const t=tiles[i];
 if(t.districtPlot!=null){
  if(t.districtPlot!==2||!Object.hasOwn(districtNames,t.building)||t.districtOwner!=null||t.placement!=null)return false;
  const cells=districtPlotCells(i,width,tiles.length);
  if(cells.length!==4||cells.some(j=>battlefieldEdge(j,tiles.length,width)))return false;
  if(!cells.slice(1).every(j=>tiles[j].districtOwner===i&&!tiles[j].building))return false;
 }
 if(t.districtOwner!=null){
  const owner=t.districtOwner,anchor=tiles[owner];
  if(!Number.isInteger(owner)||owner===i||!anchor||anchor.districtPlot!==2||!Object.hasOwn(districtNames,anchor.building)||t.building||t.terrain!=='grass'||!districtPlotCells(owner,width,tiles.length).slice(1).includes(i))return false;
 }
 return true;
}
