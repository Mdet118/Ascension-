// Pre-battle assignments only. Slot spacing and formation footprints are GUESS tuning.
(function(root){
'use strict';
function posts(s){
 const out=[];
 function add(x,z,y,zone,vertical=false,span=12){
  x=Math.round(x*100)/100;z=Math.round(z*100)/100;
  out.push({x,z,y,zone,vertical,span,key:[x,z,y].join('/')});
 }
 for(const c of s.front?s.front.cells:[])if(Math.abs(c.x)<=(s.front.shape?s.front.shape.flat:60)){if(c.type==='Wall')add(c.x,0,5,1,false,Math.min(16,s.front.sc-1));if(c.type==='Watchtower')add(c.x,0,s.village?7:11,1);}
 const own=s.front?.shape;if(own)for(const t of own.tiles){if(t.flat)continue;const v=t.to.length===2&&t.to.every(n=>Math.abs(n.x-t.x)<1),h=t.to.length===2&&t.to.every(n=>Math.abs(n.z-t.z)<1);if(t.type==='Watchtower')add(t.x,t.z,s.village?7:11,1);else if(t.type==='Wall'&&(v||h))add(t.x,t.z,5,1,v,12);}
 else for(let side=s.front?1:0;side<4;side++){
  const c=[1,0,-1,0][side],d=[0,1,0,-1][side];
  const edge=(x,h,span)=>add(c*x+d*74,c*74-d*x-74,h,1,!!(side%2),span);
  if(!s.village)edge(74,12);
  for(const sign of [-1,1]){
   for(const [x,h] of (s.village?[[41,7]]:[[7.35,12],[41,10],[59,11]]))edge(sign*x,h);
   for(const x of [15,26,35,50,66])edge(sign*x,5,x===26?11:7);
  }
 }
 for(const b of s.city||[]){
  if(b.wear>=1)continue;
  if(b.t==='tower')add(b.x,b.z,11,2);
  if(!b.wall)continue;
  const vertical=b.depth>b.width,length=Math.max(b.width,b.depth);
  const n=Math.max(1,Math.round(length/14));
  for(let i=0;i<n;i++){
   const a=length*((i+.5)/n-.5);
   const x=b.x+(vertical?0:a),z=b.z+(vertical?a:0);
   if(Math.abs(z+36)<1&&Math.abs(x)<5)continue;
   add(x,z,5,2,vertical,Math.min(14,length/n));
  }
 }
 return out;
}
function assign(s,q,key){
 const p=s.posts?.find(p=>p.key===key);
 if(!p||s.time||s.winner||s.units.some(u=>u.hp>0&&u.post===key&&u.squad!==q))return false;
 const group=s.units.filter(u=>u.team&&!u.ally&&u.bow&&u.squad===q&&u.hp>0);
 if(!group.length)return false;
 const tower=p.y>5,cols=tower?4:Math.min(16,Math.max(4,Math.floor(p.span)));
 const rows=Math.ceil(group.length/cols);
 group.forEach((a,i)=>{
  const along=(i%cols-(Math.min(cols,group.length-Math.floor(i/cols)*cols)-1)/2)*(tower?.8:Math.min(.96,p.span/cols));
  const across=(Math.floor(i/cols)-(rows-1)/2)*(tower?.8:Math.min(.88,2.3/rows));
  Object.assign(a,{stage:"guard",high:true,post:key,x:p.x+(p.vertical?across:along),z:p.z+(p.vertical?along:across),y:p.y,zone:p.zone,angle:Math.atan2(p.x,p.z+74)});
 });
 return true;
}
function init(s,plan={}){
 if(s.time||s.winner)return false;
 s.posts=posts(s);s.pins={};
 for(const a of s.units)if(a.team&&!a.ally){
  if(!a.home)a.home={stage:a.stage,high:a.high,x:a.x,z:a.z,y:a.y,zone:a.zone,angle:a.angle};
  Object.assign(a,a.home);delete a.post;
 }
 for(const q of [8,9])if(assign(s,q,plan?.[q]))s.pins[q]=plan[q];
 const preferred=s.posts.filter(p=>p.zone===1&&p.z===0&&p.y===5).sort((a,b)=>Math.abs(Math.abs(a.x)-26)-Math.abs(Math.abs(b.x)-26));
 for(const q of [8,9])if(!s.pins[q])preferred.some(p=>assign(s,q,p.key));
 // no wall to stand on: the archers wait on the ground behind the gate
 if(s.front)for(const q of [8,9])if(!s.pins[q]&&!s.units.some(a=>a.squad===q&&a.post))s.units.filter(a=>a.squad===q&&a.team&&!a.ally).forEach((a,i)=>Object.assign(a,{high:false,y:0,zone:1,stage:'guard',x:(q===8?-9:9)+(i%6-2.5)*.95,z:-20-Math.floor(i/6)*1.1}));
 return true;
}
const api={posts,assign,init};
if(typeof module!=='undefined')module.exports=api;else root.Defense=api;
})(globalThis);
