(function(root){
'use strict';
const T=typeof module!=='undefined'?require('../../slice/terrain'):root.Terrain;
const colors=['#365e77','#d5b478','#98a55b','#45663e','#dba45d','#e4edf2','#899052','#837c73','#528ca6','#53796a','#b36440','#9fae95'];
function location(w,x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=w.N||y>=w.N||!T.cellSpeed(w,x,y))return null;
 const biome=w.biomeAt(x,y);
 return {x,y,biome,seed:(w.seed^Math.imul(x+1,4457)^Math.imul(y+1,76543))>>>0,color:colors[T.BIOME[biome]]};
}
function samples(w){
 const out={};
 for(let y=0;y<w.N;y++)for(let x=0;x<w.N;x++){
  const p=location(w,x,y);if(!p)continue;
  const r=out[p.biome];
  if(!r||p.seed>r.seed)out[p.biome]=p;
 }
 return out;
}
const api={location,samples,colors};
if(typeof module!=='undefined')module.exports=api;else root.Encounter=api;
})(globalThis);
