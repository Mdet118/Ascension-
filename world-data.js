'use strict';
// The Crownlands v1: fixed authored strategic coordinates.
// Each of 100 potential kingdoms has an identical 3x3 starter neighborhood.
// Seeds continue to affect the city only; campaign terrain is invariant.
const fixedWorldId='crownlands-v1',fixedWorldSize=48;
const fixedStartAxis=[4,8,12,16,20,24,28,32,36,40];
const fixedRiverColumns=[18,30],fixedMountainRows=[14,34];
const fixedRivers=['Silverwater','Blackwater'],fixedRanges=['Frostwall','Ashen Spine'];
function fixedStartSites(){
 return fixedStartAxis.flatMap(y=>fixedStartAxis.map(x=>y*fixedWorldSize+x));
}
function fixedWorld(kingdoms){
 const n=fixedWorldSize,at=(x,y)=>y*n+x;
 const cells=Array(n*n).fill('Plains'),deposits={},landmarks={};
 // Authored coastline, highlands and water barriers. Starter blocks are
 // deliberately not overwritten by any geographical decoration.
 for(let k=0;k<n;k++){cells[at(k,0)]=cells[at(k,n-1)]=cells[at(0,k)]=cells[at(n-1,k)]='Ocean'}
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
   if(y<=2||y>=43){cells[at(x,y)]=y<=2?'Tundra':'Desert'}
   if(x<=2||x>=43)cells[at(x,y)]='Forest';
 }
 for(const [j,x] of fixedRiverColumns.entries())for(let y=1;y<n-1;y++){
   const bridge=fixedStartAxis.includes(y);
   cells[at(x,y)]=bridge?'Bridge':'River';
   if(bridge)landmarks[at(x,y)]=fixedRivers[j]+' Bridge '+(fixedStartAxis.indexOf(y)+1);
 }
 for(const [j,y] of fixedMountainRows.entries())for(let x=1;x<n-1;x++){
   const pass=fixedStartAxis.includes(x);
   cells[at(x,y)]=pass?'Plains':'Mountains';
   if(pass)landmarks[at(x,y)]=fixedRanges[j]+' Pass '+(fixedStartAxis.indexOf(x)+1);
 }
 const sites=fixedStartSites();
 for(const id of sites){
   // Same resources, four passable approaches and two deposits one move away.
   // The diagonals add visual variety without changing resource counts.
   for(const [dx,dy,terrain] of [[0,0,'Plains'],[-1,0,'Forest'],[1,0,'Plains'],[0,-1,'Plains'],[0,1,'Plains'],[-1,-1,'Forest'],[1,1,'Forest'],[1,-1,'Plains'],[-1,1,'Plains']])
     cells[id+dy*n+dx]=terrain;
   deposits[id+1]={kind:'gold',remaining:16};
   deposits[id+n]={kind:'stone',remaining:16};
 }
 // Hand-placed compensation sites equalize access within four traversable moves.
 for(const [x,y,kind] of [[4,6,'gold'],[2,12,'gold'],[4,18,'gold'],[4,26,'gold'],[2,32,'gold'],[4,38,'gold'],[6,4,'stone'],[14,4,'stone'],[22,4,'stone'],[28,2,'stone'],[34,4,'stone'],[40,2,'stone']])
   deposits[at(x,y)]={kind,remaining:16};
 // Fewer kingdoms use a deterministic farthest-first subset, avoiding a
 // privileged cluster near the player. All unused start plots remain land.
 const capital=at(n/2,n/2),selected=[capital],pool=sites.filter(id=>id!==capital),homes={};
 const dist=(a,b)=>Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n));
 while(selected.length<kingdoms&&pool.length){
   let best=0,score=-1;
   for(let j=0;j<pool.length;j++){const d=Math.min(...selected.map(id=>dist(id,pool[j])));if(d>score){score=d;best=j}}
   const id=pool.splice(best,1)[0];homes[id]=selected.length-1;selected.push(id);
 }
 return {mapId:fixedWorldId,cells,deposits,landmarks,homes};
}
function worldPassable(id,g=s.generation){
 if(!Number.isInteger(id)||id<0||id>=(g?.size??20)**2)return false;
 const biome=g?.cells?.[id];
 return !(g?.mapId===fixedWorldId?['Ocean','Lake','Mountains','River']:['Ocean','Lake']).includes(biome);
}
function worldLandmark(id,g=s.generation){return g?.landmarks?.[id]||''}

function isChokepoint(id,g=s.generation){return g?.mapId===fixedWorldId&&worldPassable(id,g)&&!!worldLandmark(id,g)}
