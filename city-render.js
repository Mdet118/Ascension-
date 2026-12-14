'use strict';

// Keep the interactive grid stable. Only tile artwork is disposable, so a
// redraw during a gesture never moves the pointer target or resets focus.
let paintedBounds=null;
function buildCityTiles(){
  const fragment=document.createDocumentFragment();
  paintedBounds=null;
  s.tiles.forEach((t,i)=>{
    const tile=document.createElement('div');
    tile.className='tile '+(t.building?'built':t.terrain);
    tile.title=t.building||t.terrain;
    tile.setAttribute('role','button');
    tile.setAttribute('aria-label',tile.title);
    tile.tabIndex=0;
    tile.onclick=e=>{if(!e.detail)place(i)};
    tile.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();place(i)}
    };
    if(t.remaining){
      const tag=document.createElement('span');
      tag.className='construction';
      tile.append(tag);
    }
    if(!s.capitalGrid)tile.insertAdjacentHTML('afterbegin',art(t,i));
    fragment.append(tile);
  });
  $('map').replaceChildren(fragment);
}

function inBounds(box,x,y){
  return box&&x>=box.left&&x<box.right&&y>=box.top&&y<box.bottom;
}

function paintVisibleTiles(w,h,width,height){
  if(!s.capitalGrid||!w||!h)return;
  const tw=w/cityWidth,th=h/cityRows();
  const box={
    left:Math.max(0,Math.floor(-camera.x/tw)-1),
    right:Math.min(cityWidth,Math.ceil((width-camera.x)/tw)+1),
    top:Math.max(0,Math.floor(-camera.y/th)-1),
    bottom:Math.min(cityRows(),Math.ceil((height-camera.y)/th)+1)
  };
  const old=paintedBounds;
  if(old&&old.left===box.left&&old.right===box.right&&old.top===box.top&&old.bottom===box.bottom)return;
  const tiles=$('map').children;
  function difference(from,to,visit){
    if(!from)return;
    for(let y=from.top;y<from.bottom;y++){
      for(let x=from.left;x<from.right;x++){
        if(!inBounds(to,x,y))visit(y*cityWidth+x);
      }
    }
  }
  difference(old,box,i=>tiles[i].querySelector(':scope > svg')?.remove());
  difference(box,old,i=>tiles[i].insertAdjacentHTML('afterbegin',art(s.tiles[i],i)));
  paintedBounds=box;
}

function updateConstructionTiles(active){
  const tiles=$('map').children;
  for(const i of active){
    const tile=tiles[i],t=s.tiles[i];
    if(!t.remaining){
      tile.querySelector('.construction')?.remove();
      tile.classList.remove('queued');
      tile.title=t.building;
      tile.setAttribute('aria-label',t.building);
    }
    // The scaffold changes at two milestones and on completion.
    if(t.remaining>1&&t.remaining!==Math.ceil(constructionDuration(t.building)*2/3))continue;
    if(s.capitalGrid&&!inBounds(paintedBounds,tileColumn(i),tileRow(i)))continue;
    tile.querySelector(':scope > svg')?.remove();
    tile.insertAdjacentHTML('afterbegin',art(t,i));
  }
}

// Project the frontier around the capital. The camera remains in capital
// pixels, so placement, raids and worker positions keep their original origin.
const countryside={nodes:new Map(),signature:null};
function cityLimits(offset,span,viewport,origin,n){
  return Math.max(viewport/2-(n-origin)*span,
    Math.min(viewport/2+origin*span,offset));
}

function refreshCountry(){
  const f=s.frontier,known=f?.known||[capitalIndex()],towns=f?.towns||[];
  const signature=known.length+'/'+towns.length;
  if(countryside.source===s&&signature===countryside.signature){
    if(!$('countryLabel').hidden&&countryside.afford!==(s.r.food>=2))paintCountry();
    return;
  }
  countryside.source=s;
  countryside.signature=signature;
  countryside.known=new Set(known);
  countryside.towns=new Map(towns.map(t=>[t.id,t]));
  countryside.nodes.clear();
  $('country').replaceChildren();
  paintCountry();
}

// Reuse the capital's original artwork without mounting hundreds of SVG paths.
const landArt=new Map();
function scenery(kind,variant){
  const key=kind+variant;
  if(!landArt.has(key)){
    const shape=kind==='crag'?peaks(variant):kind==='pine'?woodland(variant):waterArt(variant);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'+shape+'</svg>';
    landArt.set(key,'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
  }
  return landArt.get(key);
}

function countryRegion(id){
  const node=document.createElement('div'),town=countryside.towns.get(id);
  node.className='countryRegion';
  if(!countryside.known.has(id)){
    node.classList.add('mist');
    return node;
  }
  const biome=s.generation?.cells[id]||'Plains';
  const rocky=biome==='Mountains'||biome==='Tundra';
  node.style.setProperty('--land',rocky?'#687559':regionColors[biome]||'#68824a');
  // Scatter scenery independently of building plots. Never sample hidden land.
  let seed=id+1;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<(biome==='Forest'?46:20);i++){
    const x=random(),y=random();
    if(town&&Math.abs(x-.5)<.24&&Math.abs(y-.5)<.24)continue;
    const prop=document.createElement('i');
    prop.style.left=x*100+'%';prop.style.top=y*100+'%';
    prop.className=rocky&&i%4!==0?'crag':
      ['Lake','Ocean','River'].includes(biome)?'wave':biome==='Desert'?'dune':'pine';
    if(prop.className!=='dune')prop.style.backgroundImage=scenery(prop.className,i%2);
    node.append(prop);
  }
  if(town){
    for(let i=0;i<townSide**2;i++){
      const building=i===townHall?'Hall':town.layout?.plots[i];
      if(!building)continue;
      const plot=document.createElement('div');
      plot.style.left=(.5+(i%townSide-2)/cityWidth)*100+'%';
      plot.style.top=(.5+(Math.floor(i/townSide)-2)/cityWidth)*100+'%';
      plot.innerHTML=art({building},i);
      node.append(plot);
    }
  }
  return node;
}

function paintCountry(){
  const view=$('viewport'),map=$('map'),layer=$('country'),label=$('countryLabel');
  const w=map.offsetWidth*camera.z,h=map.offsetHeight*camera.z;
  if(!w||!h||!countryside.known)return;
  const n=worldWidth(),capital=capitalIndex(),cx=capital%n,cy=Math.floor(capital/n);
  const left=camera.x-cx*w,top=camera.y-cy*h;
  const width=view.clientWidth,height=view.clientHeight;
  const focus=Math.floor((width/2-left)/w)+n*Math.floor((height/2-top)/h);
  const nodes=countryside.nodes;
  layer.style.width=map.offsetWidth+'px';
  layer.style.height=map.offsetHeight+'px';
  layer.style.transform='translate('+camera.x+'px,'+camera.y+'px) scale('+camera.z+')';
  const visible=new Set();
  for(let y=Math.max(0,Math.floor(-top/h-.2));y<Math.min(n,(height-top)/h+.2);y++){
    for(let x=Math.max(0,Math.floor(-left/w-.2));x<Math.min(n,(width-left)/w+.2);x++){
      const id=y*n+x;
      if(id===capital)continue;
      visible.add(id);
      if(nodes.has(id))continue;
      const node=countryRegion(id);
      node.style.left=(x-cx)*100+'%';node.style.top=(y-cy)*100+'%';
      layer.append(node);nodes.set(id,node);
    }
  }
  for(const [id,node] of nodes)if(!visible.has(id)){node.remove();nodes.delete(id)}
  label.hidden=focus===capital;
  if(label.hidden)return;
  const known=countryside.known.has(focus),town=countryside.towns.has(focus);
  const near=!known&&regionReachable(focus,countryside.known,n);
  const text=town?'Visit town '+focus:known?(s.generation?.cells[focus]||'Land')+' · Region '+focus:
    near?'Scout '+focus+' · '+(TEST_UNLIMITED?'Free':s.r.food<2?'Need 2 food':'2 food'):'Unexplored · '+focus;
  countryside.afford=s.r.food>=2;
  label.disabled=!town&&!near||near&&!TEST_UNLIMITED&&s.r.food<2;
  if(label.textContent!==text)label.textContent=text;
  label.dataset.region=focus;
}
