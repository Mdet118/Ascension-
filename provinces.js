'use strict';

// Public influence is travel distance from holdings, never a deed to land.
// A FIFO wave finishes all ties at one distance before expanding the next.
function provinceField(n,sites,passable){
  const reach=new Int32Array(n*n).fill(-1),distance=new Int32Array(n*n).fill(-1);
  const queue=[];
  for(const [i,site] of sites.entries()){
    // Empty camps remain selectable without holding the surrounding land.
    if(site.staffed===false)continue;
    reach[site.id]=i;
    distance[site.id]=0;
    queue.push(site.id);
  }
  for(let head=0;head<queue.length;head++){
    const id=queue[head],col=id%n,from=reach[id],steps=distance[id]+1;
    for(const next of [id-n,id+n,col?id-1:-1,col<n-1?id+1:-1]){
      if(next<0||next>=reach.length)continue;
      if(distance[next]<0){
        if(!passable(next))continue;
        distance[next]=steps;
        reach[next]=from;
        queue.push(next);
      }else if(distance[next]===steps){
        const other=reach[next];
        if(other!==from && !(sites[other]?.own && sites[from]?.own))reach[next]=-2;
      }
    }
  }
  return reach;
}

let provinceCache=null;
function provinceMap(sites){
  const g=s.generation;
  const fixed=g?.mapId===fixedWorldId;
  // Older frontier maps have no Crownlands projection. Only show influence
  // when there is a rival seat, so a lone capital never paints the whole map.
  if(!fixed&&(!g||!sites.some(site=>!site.own&&site.staffed!==false)))return null;
  const war=s.conquest;
  const key=JSON.stringify([sites,war?.land]);
  if(provinceCache?.source===g&&provinceCache.key===key)return provinceCache;
  const n=worldWidth(),unit=12,layer=document.createElement('canvas');
  layer.width=layer.height=n*unit;
  const c=layer.getContext('2d',{willReadFrequently:true}),indices=new Map();
  sites.forEach((site,i)=>{if(!indices.has(site.flag))indices.set(site.flag,i)});
  const reach=war?Int32Array.from(war.land,key=>indices.get(key)??-1):provinceField(n,sites,id=>worldPassable(id,g));
  const owners=sites.map((site,i)=>site.own?0:i);
  const sizes=new Uint16Array(sites.length);
  for(const i of reach)if(i>=0)sizes[owners[i]]++;
  const hit=fixed?provinceInk(c,n,reach,sites,owners):frontierInk(c,n,unit,reach,sites);
  if(fixed)projectAtlas(layer);
  provinceCache={source:g,key,layer,reach,sites,sizes,owners,hit};
  return provinceCache;
}

function provincePick(x,y){
  const map=provinceMap(politicalSites());
  if(!map)return;
  const canvas=$('strategicMap'),n=worldWidth(),v=strategic;
  const [u,t]=atlasPoint(v.x+(x-canvas.clientWidth/2)/v.scale,v.y+(y-canvas.clientHeight/2)/v.scale,n,true);
  const col=Math.floor(u),row=Math.floor(t);
  if(col<0||col>=n||row<0||row>=n)return;
  const side=map.layer.width;
  const px=Math.floor(u*side/n),py=Math.floor(t*side/n);
  const id=row*n+col,index=map.hit[py*side+px];
  return index===-2?{frontier:id}:map.sites[index];
}

// Only active friendly marches and enemies in current sight are public here.
function campaignMarkers(c,left,top,k,n){
  const screen=(x,y)=>{
    const [a,b]=atlasPoint(x,y,n);
    return [left+a*k,top+b*k];
  };
  c.save();
  for(const army of s.frontier?.armies||[]){
    if(!armyVisible(army))continue;
    const pos=armyTravelPosition(army),[x,y]=screen(pos.x,pos.y);
    if(army.goal!=null){
    c.beginPath();c.moveTo(x,y);
    for(const id of marchPath(army.goal,army)||[])
      c.lineTo(...screen(id%n+.5,Math.floor(id/n)+.5));
    c.lineWidth=3;c.strokeStyle='#2d251f';c.stroke();
    c.setLineDash([4,3]);c.lineWidth=1.5;c.strokeStyle='#ffe692';c.stroke();c.setLineDash([]);
    }
    c.beginPath();c.arc(x,y,10,0,Math.PI*2);
    c.fillStyle='#183c52';c.fill();c.strokeStyle=commandedArmy()===army?'#ffce54':'#fcf4dc';
    c.lineWidth=2;c.stroke();c.fillStyle='#fff';c.font='bold 13px system-ui';
    c.textAlign='center';c.textBaseline='middle';c.fillText(String(army.id),x,y);
  }
  drawRivalMarches(c,strategic.visible,id=>screen(id%n+.5,Math.floor(id/n)+.5),k);
  const id=s.frontier?.band?.id;
  if(id!=null&&strategic.visible.has(id)){
    const [x,y]=screen(id%n+.5,Math.floor(id/n)+.5);
    artPoly(c,[[x,y-7],[x+7,y],[x,y+7],[x-7,y]],'#a22220','#411818',1.5);
    c.fillStyle='#fff5cf';c.font='bold 11px sans-serif';c.fillText('!',x,y);
  }
  c.restore();
}

 // Frontier charts use square coordinates and have no Crownlands coastline.
function frontierInk(c,n,unit,reach,sites){
  const side=n*unit,hit=new Int16Array(side*side).fill(-1);
  c.save();
  c.globalAlpha=.48;
  reach.forEach((index,id)=>{
    if(index===-1)return;
    const x=id%n*unit,y=Math.floor(id/n)*unit;
    c.fillStyle=index===-2?'#efdbac':sites[index].color;
    c.fillRect(x,y,unit,unit);
    if(index===-2){
      c.fillStyle='#685028';
      for(let i=0;i<unit;i++)c.fillRect(x+i,y+unit-1-i,1,1);
    }
    for(let row=y;row<y+unit;row++)hit.fill(index,row*side+x,row*side+x+unit);
  });
  c.restore();
  return hit;
}
