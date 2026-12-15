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
function villageArt(t,i){
  if(t.remaining)return '';
  const variant=(Math.imul(i+11,2654435761)>>>12);
  const b=t.building;
  let asset,size=72;
  if(b){
    if(b==='House')asset='home'+(variant%3);
    else asset=villageModels[b];
    if(!asset)return '';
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
