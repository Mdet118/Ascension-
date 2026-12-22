// Read-only bridge from the campaign. Never write to the campaign store.
// Scale, platform slots and combat values are GUESS prototype tuning.
(function(root){
'use strict';
const City=typeof module!=='undefined'?require('../../slice/city'):root.City;
function sources(raw){
 const list=[];
 try{
  const d=JSON.parse(raw);
  if(d.v===2)for(const id of d.K.cityIds){
   const c=d.S.cities[id],p=d.S.places.find(p=>p.id===id);
   if(!c||!p||c.w!==City.WIDTH||c.rows!==City.ROWS||c.tiles.length!==c.w*c.rows||!c.tiles.every(t=>t&&typeof t==='object'))continue;
   list.push({label:'Saved · '+(p.name||id),city:c});
  }
 }catch{}
 list.push({label:'Starter castle',city:City.create('castle',1)});
 return list;
}
function layout(city,side){
 // Fort battle overlay only. Preserve the original save and upgraded buildings.
 if(city.kind==='fort'){
  const tiles=city.tiles.map(t=>({...t}));
  for(const t of tiles)if(['House','Farm','Garden'].includes(t.building)&&!t.remaining&&!(t.level>1))delete t.building;
  for(const [r,c,building] of [[4,4,'Barracks'],[4,8,'Barracks'],[8,4,'Warehouse'],[6,4,'Watchtower'],[6,8,'Watchtower']]){
   const tile=tiles[r*city.w+c];
   if(!tile.building&&!tile.remaining)tile.building=building;
  }
  city={...city,tiles};
 }
 const rows=City.toLayout(city,40,24,{upright:true});
 const step=9.5,dx=2,dz=40/city.rows;
 const cos=[1,0,-1,0][side],sin=[0,1,0,-1][side];
 const result=[];
 for(const b of rows){
  if(['tree','rock'].includes(b.t)||b.ti!=null&&Math.floor(b.ti/city.w)>10)continue;   // the country outside the walls belongs to the attackers
  if(b.ti!=null&&(b.ti%city.w<2||b.ti%city.w>10||b.ti<2*city.w))continue;   // an outer ring counts through fort.js (a stronger gate), the battle keeps its own curtain
  const c=b.ti==null?(b.x+b.w/2)/dx-.5:b.ti%city.w;
  const r=b.ti==null?(b.y+b.h/2)/dz-.5:Math.floor(b.ti/city.w);
  const x=((c-6)*cos-(r-6)*sin)*step,z=-74+((c-6)*sin+(r-6)*cos)*step;
  const wall=['wall','palisade'].includes(b.t);
  const w=wall?Math.max(2,Math.round((sin?b.h/dz:b.w/dx))*step):7;
  const depth=wall?Math.max(2,Math.round((sin?b.w/dx:b.h/dz))*step):7;
  result.push({...b,x,z,width:w,depth,wall});
 }
 return result;
}
// Platforms you built fight from the tile they stand on: the four nearest the attack.
function arm(s,built){
 built.sort((a,b)=>b.z-a.z);
 for(const b of built.slice(0,4)){const type=b.weapon==='stone'?'stone':'bolt',L=Math.min(5,b.lvl||1),period=(type==='bolt'?5:8)*(1-.06*(L-1));
  s.engines.push({id:s.engines.length,team:1,type,x:b.x,z:b.z,y:9,hp:100,cool:2+s.engines.length*.4,period,range:(type==='bolt'?50:64)*1.3,angle:0,removed:false,shots:0,built:true});}
}
function initialize(s,city){
 const all=layout(city,s.side),built=all.filter(b=>b.t==='platform');s.city=all.filter(b=>b.t!=='platform');s.village=city.kind==="village";
 const barrier=s.city.find(b=>Math.abs(b.z+36)<2&&Math.abs(b.x)<b.width/2&&(b.wall||b.t==='gate'));
 s.inner=barrier?.t||'open';
 s.gates[1]=barrier?Math.round(100*(1-Math.max(0,Math.min(.9,barrier.wear||0)))):0;
 // GUESS: villages have one timber curtain and a lighter gate.
 if(s.village){
  s.gates=[Math.round(55*(1-Math.min(.9,barrier?.wear||0))),0];s.inner='open';
  s.city=s.city.filter(b=>!b.wall&&b.t!=='tower'&&b.t!=='gate');
  for(const e of s.engines)if(e.team)e.removed=true;
 }
 s.gateMax=[s.village?55:100,100];
 s.platforms=s.engines.filter(e=>e.team).map(e=>({building:'Siege platform',id:e.id,x:e.x,z:e.z,type:e.type}));
 arm(s,built);
}
function build(s,id,type){
 if(s.village||s.time||s.round!==1||!['bolt','stone',null].includes(type))return false;
 const site=s.platforms.find(p=>p.id===id);
 if(!site)return false;
 site.type=type;const e=s.engines[id];e.removed=!type;
 if(type)Object.assign(e,{type,period:type==='bolt'?5:8,range:(type==='bolt'?50:64)*1.3});
 return true;
}
const api={sources,layout,initialize,build};
if(typeof module!=='undefined')module.exports=api;else root.Settlement=api;
})(globalThis);
