// Read-only bridge from the campaign. Never write to the campaign store.
// Scale, platform slots and combat values are GUESS prototype tuning.
(function(root){
'use strict';
const City=typeof module!=='undefined'?require('../../slice/city'):root.City,Fort=typeof module!=='undefined'?require('../fort'):root.Fort;
// GUESS, tuned with tests/own-walls.cjs: how much the attacked gate stands, in points (a town you did not design has 100 for each of its two gates)
const GATE={stone:330,wood:200,second:240,watched:1.25,solid:1.7,third:1.2,last:150},PLATFORMS=6;
function sources(raw){
 const list=[];
 try{
  const d=JSON.parse(raw);
  if(d&&d.S)for(const id in d.S.cities)City.unpack(d.S.cities[id]);
  if(d.v===2)for(const id of d.K.cityIds){
   const c=d.S.cities[id],p=d.S.places.find(p=>p.id===id);
   if(!c||!p||c.tiles.length!==c.w*c.rows||!c.tiles.every(t=>t&&typeof t==='object'))continue;
   list.push({label:'Saved · '+(p.name||id),city:c});
  }
 }catch{}
 list.push({label:'Starter castle',city:City.create('castle',1)});
 return list;
}
function layout(city,side){
 const at=(city=City.core(city)).at;                     // open land: the battle shows the old square around the keep
 // Fort battle overlay only. Preserve the original save and upgraded buildings.
 if(city.kind==='fort'&&!city.plan){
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
  result.push({...b,ti:b.ti!=null&&at?at[b.ti]:b.ti,x,z,width:w,depth,wall});
 }
 return result;
}
// Platforms you built fight from the tile they stand on: the four nearest the attack.
function arm(s,built,most=4){
 built.sort((a,b)=>b.z-a.z);
 for(const b of built.slice(0,most)){const type=b.weapon==='stone'?'stone':'bolt',L=Math.min(5,b.lvl||1),period=(type==='bolt'?5:8)*(1-.06*(L-1));
  s.engines.push({id:s.engines.length,team:1,type,x:b.x,z:b.z,y:9,hp:100,cool:2+s.engines.length*.4,period,range:(type==='bolt'?50:64)*1.3,angle:0,removed:false,shots:0,built:true});}
}
function initialize(s,city){
 if(city.fronted&&Fort)return own(s,city);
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
// a town whose walls the player drew: the line on the attacked side is the wall the enemy meets, piece by piece
function own(s,city){
 const f=s.front=Fort.front(city,s.side),used=new Set(f.used),all=layout(city,s.side);
 const shape=city.plan&&!city.own?f.shape=Fort.shape(city,s.side,f):null;
 s.village=city.kind==='village'||!!city.wood;
 s.city=all.filter(b=>b.t!=='platform'&&!(b.ti!=null&&used.has(b.ti))&&!b.wall&&b.t!=='gate'&&(b.t!=='tower'||!s.village));
 const third=f.layers>=3?GATE.third:1,worn=w=>1-Math.max(0,Math.min(.9,w||0)),top=Math.round((s.village?GATE.wood:GATE.stone)*(f.solid?GATE.solid:f.guarded?GATE.watched:1)*third);
 s.gateMax=[f.open?1:top,GATE.second];
 s.gates=[f.open?0:Math.round(top*worn(f.wear)),f.second?Math.round(GATE.second*worn(f.second.wear)):0];
 s.inner=f.second?f.second.gate?'gate':'wall':'open';
 s.lanes=f.lanes.map(l=>l.x);s.walls=f.lanes.map(l=>({x:l.x,z:0,hp:l.hole?0:100}));
 s.turrets=f.towers.map(t=>({x:t.x,z:0,y:12,level:t.level})).concat((f.second?f.second.cells:[]).filter(t=>t.type==='Watchtower').map(t=>({x:t.x,z:-36,y:13,level:t.level}))).map((t,i)=>({...t,men:TOWER_MEN+2*(t.level-1),cool:1+i%6*.6}));
 for(const e of s.engines)if(e.team)e.removed=true;
 s.platforms=[];
 if(shape){
  // towers of a planned town shoot from where they stand; a moat slows everybody who does not take the bridge
  const front=new Set(f.cells.map(x=>x.i)),T=shape.tiles.filter(t=>t.type==='Watchtower'&&front.has(t.i));s.turrets=s.turrets.filter(t=>t.z!==0).concat(T.map((t,i)=>({x:t.x,z:t.z,y:12,level:t.level,men:TOWER_MEN+2*(t.level-1),cool:1+i%6*.6})));
 }
 s.moat=!!city.moat&&!city.dry&&!f.open;
 if(city.third){s.third=true;s.gates.push(GATE.last);s.gateMax.push(GATE.last);for(const x of [-14,14])s.turrets.push({x,z:-58,y:14,level:1,men:TOWER_MEN,cool:2+(x>0?.7:0),last:true});}
 // platforms on the front line stand on it; those behind keep their place
 const M=City.mid(city),step=Math.min(9.5,74/(f.depth+1)),at=new Map(f.cells.filter(x=>x.type==='Platform').map(x=>[x.i,x.x])),P=[];
 city.tiles.forEach((t,i)=>{if(t.building!=='Platform'||t.remaining>0||city.jammed)return;const r=Math.floor(i/city.w)-M,q=i%city.w-M,cs=[1,0,-1,0][s.side],sn=[0,1,0,-1][s.side];const p=shape&&shape.tiles.find(x=>x.i===i);P.push(p?{x:p.x,z:p.z,weapon:t.weapon,lvl:t.level}:at.has(i)?{x:at.get(i),z:0,weapon:t.weapon,lvl:t.level}:{x:(q*cs-r*sn)*step,z:Math.min(-6,-74+(q*sn+r*cs)*step),weapon:t.weapon,lvl:t.level});});
 arm(s,P.filter(p=>Math.abs(p.x)<=62&&p.z>-75),PLATFORMS);
}
const TOWER_MEN=14;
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
