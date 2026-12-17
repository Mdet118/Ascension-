'use strict';

// Keep the interactive grid stable. Only tile artwork is disposable, so a
// redraw during a gesture never moves the pointer target or resets focus.
let paintedBounds=null;
function buildCityTiles(){
  refreshLocalRoads();
  districtVisuals=deriveDistrictVisuals(s);
  const fragment=document.createDocumentFragment();
  paintedBounds=null;
  s.tiles.forEach((t,i)=>{
    const tile=document.createElement('div');
    tile.className='tile '+(t.building?'built':t.terrain);
    const border=battlefieldEdge(i,s.tiles.length,cityWidth);
    if(border)tile.classList.add('battlefield-edge');
    if(t.districtOwner!=null||t.districtPlot===2)tile.classList.add('district-land');
    tile.title=t.districtOwner!=null?districtLabel(s.tiles[t.districtOwner].building)+' · reserved land':t.building?districtLabel(t.building):border?'Outer battlefield · no construction':t.terrain;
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
    // (Work finishes in fractions, so go by the stage reached rather than an exact count.)
    const stage=t.remaining<=CLOCK.workPerHour?2:t.remaining<=Math.ceil(constructionDuration(t.building)*2/3)?1:0;
    if(t.remaining>1&&tile.dataset.stage===String(stage))continue;
    tile.dataset.stage=stage;
    if(s.capitalGrid&&!inBounds(paintedBounds,tileColumn(i),tileRow(i)))continue;
    tile.querySelector(':scope > svg')?.remove();
    tile.insertAdjacentHTML('afterbegin',art(t,i));
  }
}

function refreshDistrictVisuals(){
 const next=deriveDistrictVisuals(s),previous=districtVisuals;districtVisuals=next;
 const tiles=$('map').children;
 for(const i of new Set([...previous.keys(),...next.keys()])){
  if(districtVisualKey(previous.get(i))===districtVisualKey(next.get(i)))continue;
  if(s.capitalGrid&&!inBounds(paintedBounds,tileColumn(i),tileRow(i)))continue;
  const tile=tiles[i];if(!tile||s.tiles[i].remaining)continue;
  tile.querySelector(':scope > svg')?.remove();
  tile.insertAdjacentHTML('afterbegin',art(s.tiles[i],i));
 }
}
