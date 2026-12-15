'use strict';

// The coastline passes between the outer ocean and the first playable cells.
// The same outline clips the province overlay and the paper relief.
function atlasCoast(c,size){
  c.beginPath();
  for(let side=0;side<4;side++){
    const point=(u,v)=>[[u,v],[1-v,u],[1-u,1-v],[v,1-u]][side].map(t=>t*size);
    if(!side)c.moveTo(...point(.073,.020));
    for(let j=0;j<32;j++){
      const t=.073+.854*(j+1)/32;
      const v=.020+.008*Math.sin(j*.9+side*5)+.006*Math.sin(j*2.4+side);
      c.quadraticCurveTo(...point(t-.012,v+.01*Math.cos(j+side)),...point(t,v));
    }
    c.quadraticCurveTo(...point(.982,.013),...point(.980,.073));
  }
  c.closePath();
}

function atlasGeography(c,n,u){
  const size=n*u;
  c.save();
  atlasCoast(c,size);
  for(const [width,color] of [[19,'#578c902d'],[9,'#70b3ae47'],[3,'#ecd497']]){
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  c.clip();
  const sand=c.createLinearGradient(0,0,0,size);
  for(const [at,color] of [[0,'#c6d4c3'],[.19,'#a8b997'],[.64,'#9ca97c'],[1,'#d6b17a']])sand.addColorStop(at,color);
  c.fillStyle=sand;c.fillRect(0,0,size,size);
  for(let i=0;i<3800;i++){
    const x=organicNoise(i,1)*size,y=organicNoise(i,2)*size;
    c.fillStyle=i%2?'#fdf1bb13':'#243e360d';
    c.beginPath();c.ellipse(x,y,3+organicNoise(i,3)*25,2+organicNoise(i,4)*10,i,0,Math.PI*2);c.fill();
  }
  c.restore();
  projectAtlas(c.canvas);
  c.save();
  c.globalCompositeOperation='source-atop';
  const point=(x,y)=>atlasPoint(x,y,n).map(v=>v*u);
  // Sort the whole woodland by ground position, including overlapping cells.
  const trees=[];
  for(const [id,biome] of s.generation.cells.entries()){
    if(biome!=='Forest')continue;
    const [x,y]=point(id%n+.5,Math.floor(id/n)+.5);
    for(let i=0;i<11;i++){
      const a=x+(organicNoise(id,i)-.5)*u*1.9,b=y+(organicNoise(i,id)-.5)*u*1.7;
      const h=4+organicNoise(i+7,id)*8;
      trees.push({a,b,h,tone:organicNoise(id+81,i)});
      c.fillStyle='#19342b35';
      c.beginPath();c.ellipse(a+h*.18,b,h*.59,h*.21,.2,0,Math.PI*2);c.fill();
    }
  }
  trees.sort((p,q)=>p.b-q.b);
  for(const {a,b,h,tone} of trees){
    if(tone<.32){
      c.fillStyle='#294734';c.beginPath();c.ellipse(a,b-h*.45,h*.48,h*.49,0,0,Math.PI*2);c.fill();
      c.fillStyle='#809954';c.beginPath();c.ellipse(a-h*.13,b-h*.65,h*.33,h*.3,0,0,Math.PI*2);c.fill();
    }else{
      const tip=b-h;
      artPoly(c,[[a-h*.46,b],[a-h*.21,b-h*.46],[a-h*.34,b-h*.4],[a,tip],[a+h*.36,b-h*.4],[a+h*.2,b-h*.46],[a+h*.43,b]],tone>.7?'#193e34':'#30543a');
      artPoly(c,[[a-h*.4,b-.5],[a,tip],[a-h*.06,b-h*.23]],tone>.7?'#587956':'#92a75f');
    }
  }
  for(const y of fixedMountainRows){
    for(let j=0;j<n*3;j++){
      const x=j/3;
      if(fixedStartAxis.some(a=>Math.abs(x-a-.5)<.4))continue;
      const h=10+organicNoise(j,y)*20;
      const [a,b]=point(x,y+.8+.4*Math.sin(x*1.3)+.29*Math.cos(x*.7)+organicNoise(y,j)*.5);
      if(organicNoise(j,y+1)>.36){
        const spur=1.6*Math.sin(x*.52+y);
        artPeak(c,a-4,b+spur*u,h*.69,h*.57);
      }
      // Cast foothill shadows away from the lit western faces.
      c.fillStyle='#332e392e';
      c.beginPath();c.ellipse(a+h*.32,b,h*.87,h*.18,.14,0,Math.PI*2);c.fill();
      artPeak(c,a,b,h,h*.76);
    }
  }
  for(const col of fixedRiverColumns){
    const river=t=>point(col+.5+riverBend(t,col),t);
    c.beginPath();
    for(let j=0;j<=n*4;j++){
      if(j)c.lineTo(...river(j/4));else c.moveTo(...river(0));
    }
    c.lineJoin='round';
    for(const [w,color] of [[13,'#ddcb97'],[10,'#254e58'],[7,'#418796'],[2,'#80bab6']]){
      c.lineWidth=w;c.strokeStyle=color;c.stroke();
    }
    // Short water glints follow the same channel as the bridge anchors.
    c.lineWidth=.85;c.strokeStyle='#e1f6e7b0';c.beginPath();
    for(let j=0;j<n*2;j++){
      const t=j*.5,dx=(organicNoise(j,col)-.5)*4;
      const [x,y]=river(t),[ex,ey]=river(t+.09+organicNoise(col,j)*.17);
      c.moveTo(x+dx,y);c.lineTo(ex+dx,ey);
    }
    c.stroke();
    for(const row of fixedStartAxis){
      const [x,y]=river(row+.5),[x2,y2]=river(row+.65);
      c.save();c.translate(x,y);c.rotate(Math.atan2(y2-y,x2-x)-Math.PI/2);
      c.fillStyle='#513f2b';c.fillRect(-10,-3,20,6);
      c.fillStyle='#e9ce9a';c.fillRect(-10,-1.5,20,3);
      c.fillStyle='#795338';
      for(let i=-8;i<=8;i+=2)c.fillRect(i,-1.5,.55,3);
      for(const end of [-9,9])for(const rail of [-3,3]){
        c.fillStyle='#3b3328';c.fillRect(end-1.5,rail-1.5,3,3);
        c.fillStyle='#dfc395';c.fillRect(end-1,rail-1,1.8,1.6);
      }
      c.restore();
    }
  }
  c.restore();
}

function riverBend(t,col){
  return .26*Math.sin(t*1.14+col)+.105*Math.sin(t*2.32+col*.5);
}

// Interpolate competing realm weights in warped world space. Keep the
// winning sample for hit testing so the drawn frontier is the input target.
function provinceInk(c,n,reach,sites,owners){
  const side=c.canvas.width,u=side/n;
  const image=c.createImageData(side,side),data=image.data;
  const palette=sites.map(site=>{
    c.fillStyle=site.color;c.fillRect(0,0,1,1);
    return c.getImageData(0,0,1,1).data;
  });
  const hit=new Int16Array(side*side).fill(-1);
  const ids=new Int32Array(4),weights=new Float32Array(4);
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const a=(x+.5)/u-.5,b=(y+.5)/u-.5;
    const p=a+.22*Math.sin(b*1.5+a*.42)+.075*Math.cos(a*3+b*4);
    const q=b+.21*Math.sin(a*1.3-b*.54)+.08*Math.sin(b*3-a*4);
    const i=Math.floor(p),j=Math.floor(q),fx=p-i,fy=q-j;
    let count=0;
    for(let h=0;h<4;h++){
      const dx=h&1,dy=h>>1;
      if(i+dx<0||i+dx>=n||j+dy<0||j+dy>=n)continue;
      const id=reach[(j+dy)*n+i+dx];
      const w=(dx?fx:1-fx)*(dy?fy:1-fy);
      let t=0;
      while(t<count&&ids[t]!==id&&!(id>=0&&owners[ids[t]]===owners[id]))t++;
      if(t===count){ids[t]=id;weights[t]=0;count++}
      weights[t]+=w;
    }
    let best=0,second=0;
    for(let t=1;t<count;t++){
      if(weights[t]>weights[best]){second=weights[best];best=t}
      else second=Math.max(second,weights[t]);
    }
    const id=ids[best],pixel=y*side+x;
    if(id===-1)continue;
    hit[pixel]=id;
    const gap=weights[best]-second;
    const color=gap<.07?[51,43,32,205]:gap<.14?[251,220,161,173]:
      id===-2?((x+y)%10<3?[104,76,40,144]:[250,225,166,154]):palette[id];
    const offset=pixel*4;
    data[offset]=color[0];data[offset+1]=color[1];data[offset+2]=color[2];
    data[offset+3]=id>=0&&gap>=.14?122:color[3];
  }
  c.putImageData(image,0,0);
  c.globalCompositeOperation='destination-in';atlasCoast(c,side);c.fillStyle='#fff';c.fill();
  return hit;
}

// Bend the chart near its margins. Each pass is affine along one axis,
// so touch coordinates can follow the exact inverse in reverse order.
function atlasSpan(t,axis){
  const edge=Math.pow(Math.abs(2*t-1),4);
  const a=.028+.135*edge+.023*Math.sin(17*t+axis*4)+.017*Math.cos(31*t+axis);
  const b=.042+.096*edge+.031*Math.sin(13*t+axis*2)+.018*Math.sin(41*t+axis*3);
  // Different meanders on each bank keep the two watersheds independent.
  const phase=t*Math.PI*2;
  const bend=axis ? .049*Math.sin(phase*2.2+.3)+.012*Math.sin(phase*4.7)
                  : .044*Math.cos(phase*2.4)+.010*Math.sin(phase*5);
  const fan=.029*Math.sin(phase*2.8+axis*3);
  return [a,.36+bend+fan,.64+bend-fan,1-b];
}
const atlasStops=[0,.36,.64,1];
function atlasAxis(value,t,axis,inverse){
  const span=atlasSpan(t,axis),from=inverse?span:atlasStops,to=inverse?atlasStops:span;
  const i=value<from[1]?0:value<from[2]?1:2;
  return to[i]+(value-from[i])*(to[i+1]-to[i])/(from[i+1]-from[i]);
}
function atlasPoint(x,y,n,inverse=false){
  if(s.generation?.mapId!==fixedWorldId)return [x,y];
  if(inverse){
    y=n*atlasAxis(y/n,x/n,1,true);
    x=n*atlasAxis(x/n,y/n,0,true);
  }else{
    x=n*atlasAxis(x/n,y/n,0,false);
    y=n*atlasAxis(y/n,x/n,1,false);
  }
  return [x,y];
}
function projectAtlas(canvas){
  const side=canvas.width,temp=document.createElement('canvas');
  temp.width=temp.height=side;
  const c=temp.getContext('2d'),out=canvas.getContext('2d');
  // Round shared boundaries together to avoid transparent stitching.
  for(let axis=0;axis<2;axis++){
    if(axis){out.globalCompositeOperation='source-over';out.clearRect(0,0,side,side)}
    for(let t=0;t<side;t++){
      const span=atlasSpan((t+.5)/side,axis);
      for(let i=0;i<3;i++){
        const start=atlasStops[i]*side,length=(atlasStops[i+1]-atlasStops[i])*side;
        const p=Math.round(span[i]*side),w=Math.round(span[i+1]*side)-p;
        if(axis)out.drawImage(temp,t,start,1,length,t,p,1,w);
        else c.drawImage(canvas,start,t,length,1,p,t,w,1);
      }
    }
  }
}
