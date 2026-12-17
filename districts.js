'use strict';

// Append whole rows to preserve all existing flat tile references. The original
// 12-column stride is a storage contract, independent of frontier world size.
const cityWidth=12,initialRows=12,cityHall=78,districtRows=2,maxRows=44;
function hallSite(state=s){return state.tiles.findIndex(t=>t.building==='Hall')}
const districtPrice={wood:40,stone:20};
// Each expansion past the starting capital costs half as much again as the one before it (up to six times the base price).
function districtCost(state=s){const n=Math.max(0,(cityRows(state)-24)/districtRows),k=1+n/2;return Object.fromEntries(Object.entries(districtPrice).map(([r,v])=>[r,Math.round(v*k)]))}
const cityRows=(state=s)=>state.capitalGrid?.height??initialRows;
const tileColumn=i=>i%cityWidth;
const tileRow=i=>Math.floor(i/cityWidth);
function battlefieldEdge(i,length,width){
 if(!Number.isInteger(i)||i<0||i>=length)return false;
 const x=i%width,y=Math.floor(i/width);
 return x===0||x===width-1||y===0||y===length/width-1;
}
function battlefieldEntry(tiles,width,raidNumber){
 const rows=tiles.length/width,mid=Math.floor(rows/2),col=Math.floor(width/2);
 const points=[col,mid*width+width-1,(rows-1)*width+col,mid*width];
 const side=((raidNumber-1)%4+4)%4;
 const open=i=>battlefieldEdge(i,tiles.length,width)&&tiles[i].terrain==='grass'&&!tiles[i].building;
 return open(points[side])?points[side]:tiles.findIndex((t,i)=>open(i));
}
function onBoundary(i){
  return i<cityWidth||i>=s.tiles.length-cityWidth||tileColumn(i)===0||tileColumn(i)===cityWidth-1;
}
function neighbors(i){
  if(!Number.isInteger(i)||i<0||i>=s.tiles.length)return [];
  const adjacent=[];
  if(i>=cityWidth)adjacent.push(i-cityWidth);
  if(i+cityWidth<s.tiles.length)adjacent.push(i+cityWidth);
  if(tileColumn(i)>0)adjacent.push(i-1);
  if(tileColumn(i)<cityWidth-1)adjacent.push(i+1);
  return adjacent;
}

function validateCapital(state,check){
  const grid=state.capitalGrid;
  if(grid!==undefined){
    check(grid?.version===1&&grid.id==='capital'&&grid.width===cityWidth&&grid.hall===hallSite(state));
    check(Number.isInteger(grid.height)&&grid.height>initialRows&&grid.height<=maxRows&&
      (grid.height-initialRows)%districtRows===0);
  }
  check(Array.isArray(state.tiles)&&state.tiles.length===cityWidth*cityRows(state));
  const hall=hallSite(state);
  check(hall>=0&&!battlefieldEdge(hall,state.tiles.length,cityWidth)&&state.tiles.filter(t=>t.building==='Hall').length===1);
}

function districtTiles(state){
  const tiles=[],rows=cityRows(state);
  const rand=randomStream((state.generation?.seed??'legacy')+'/south/'+rows);
  // Dry capital terrain; campaign water is unchanged.
  for(let y=0;y<districtRows;y++){
    for(let x=0;x<cityWidth;x++){
      const roll=rand();
      const terrain=x===0||x===cityWidth-1||y===districtRows-1||Math.abs(x-6)<=1?'grass':
        roll<.1?'rock':roll<.38?'forest':'grass';
      tiles.push({terrain,building:null});
    }
  }
  return tiles;
}

// Preserve the original 12-column stride and every saved tile index.
function dryCapital(state){
  for(const t of state.tiles)if(t.terrain==='water')t.terrain='grass';
  if(state.capitalGrid?.dry===true)return state;
  const target=Math.min(maxRows,cityRows(state)*2);
  while(cityRows(state)<target){
    const rows=cityRows(state);
    state.tiles.push(...districtTiles(state));
    state.capitalGrid={version:1,id:'capital',width:cityWidth,height:rows+districtRows,hall:hallSite(state)};
  }
  state.capitalGrid.dry=true;
  for(let i=0;i<state.tiles.length;i++)if(battlefieldEdge(i,state.tiles.length,cityWidth)&&!state.tiles[i].building)state.tiles[i].terrain='grass';
  return state;
}
function districtControls(){
  const rows=cityRows(),expand=$('expandCity');
  if(expand.world===s&&expand.rows===rows)return;
  expand.world=s;
  expand.rows=rows;
  $('gameframe').style.setProperty('--city-rows',rows);
  $('districtSize').textContent='Capital · '+cityWidth+' × '+rows;
  expand.disabled=rows>=maxRows;
  expand.textContent=expand.disabled?'Southern limit reached':
    'Expand south · +24 tiles · '+(TEST_UNLIMITED?'Free':price(districtCost()));
  $('districtNotice').textContent='';
}

function expandCapital(){
  const rows=cityRows(),message=$('districtNotice');
  if(rows>=maxRows)return;
  const missing=shortage(districtCost());
  if(missing){
    message.textContent='Capital short by '+missing+'.';
    return;
  }
  const warning=rows===initialRows?
    'Older versions cannot load expanded capitals. Export the original kingdom or keep its manual slot. A separate copy will be kept in Settings → Pre-expansion backups.\n\n':'';
  if(!confirm(warning+'Add two southern rows for '+(TEST_UNLIMITED?'free':price(districtCost()))+
    '? This replaces Recovery. Enabled Autosave will save the larger capital during play.'))return;
  let next;
  try{
    const original=JSON.stringify(s);
    next=decodeSave(original);
    next.tiles.push(...districtTiles(next));
    next.capitalGrid={version:1,id:'capital',width:cityWidth,height:rows+districtRows,hall:hallSite(next),dry:true};
    if(!TEST_UNLIMITED)for(const [key,n] of Object.entries(districtCost()))next.r[key]-=n;
    decodeSave(JSON.stringify(next));
    if(rows===initialRows)keepOriginal(original);
    localStorage.setItem(recoveryKey,original);
  }catch{
    message.textContent='Could not validate or back up the capital. No land or resources changed.';
    return;
  }
  // Keep the running world and active guide, raid and construction references.
  s.tiles.push(...next.tiles.slice(s.tiles.length));
  s.capitalGrid=next.capitalGrid;
  Object.assign(s.r,next.r);
  note('Building','Capital expanded south to '+cityRows()+' rows.');
  setWorldView(false);
  if(mapFirst())closePanel();
  $('battleoverlay').frame=null;
  draw();
  archiveInfo();showOriginals();
  const v=$('viewport'),m=$('map');
  camera.x=(v.clientWidth-m.offsetWidth*camera.z)/2;
  camera.y=v.clientHeight/2-(rows+districtRows/2)*m.offsetHeight*camera.z/cityRows();
  cameraApply();
  if(!mapFirst())v.scrollIntoView({block:'center'});
  say('Southern district opened · 24 new tiles.');
}

// No save slot or kingdom name is a unique world ID. Keep distinct originals,
// including two kingdoms with the same name and seed, without overwriting either.
const originalPrefix='ascension-original-';
function originalKeys(){
  return Object.keys(localStorage).filter(key=>key.startsWith(originalPrefix)).sort().reverse();
}
function keepOriginal(raw){
  if(originalKeys().some(key=>localStorage.getItem(key)===raw))return;
  const key=originalPrefix+Date.now()+'-'+crypto.getRandomValues(new Uint32Array(1))[0];
  if(localStorage.getItem(key)!==null)throw Error('Backup key in use');
  localStorage.setItem(key,raw);
}
function showOriginals(){
  if(!$('originals').open)return;
  const list=$('originalList');
  list.replaceChildren();
  try{
    for(const key of originalKeys()){
      const row=document.createElement('p');
      list.append(row);
      try{
        const raw=localStorage.getItem(key),backup=decodeSave(raw);
        const when=new Date(Number(key.slice(originalPrefix.length).split('-')[0]));
        row.textContent=(backup.kingdom?.name||'Legacy kingdom')+' · Day '+
          (1+Math.floor(backup.tick/24))+' · '+when.toLocaleString()+' ';
        button(row,'Restore',()=>readSave(key));
        button(row,'Export original',()=>downloadSave(raw,'ascension-original-'+when.getTime()));
      }catch{row.textContent='Unreadable original backup.'}
    }
    if(!list.childElementCount)list.textContent='No original backups yet.';
  }catch{list.textContent='Browser storage unavailable.'}
}
