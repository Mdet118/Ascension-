// Standalone deterministic sandbox. All dimensions, troop stats and timings are GUESS tuning values.
(function(){
'use strict';
const squads=['Left guard','Vanguard','Right guard','Archers'];
const routes=['West ladders','Gate','East ladders'];
function create(){
 const units=[];
 function add(team,squad,n,x,z,cols,high=false){
  for(let i=0;i<n;i++){
   const id=units.length;
   const dx=i%cols-(cols-1)/2;
   units.push({id,team,squad,x:x+dx*(high?.97:1.19),z:z+Math.floor(i/cols)*(team?-1:1)*1.21,
    y:high?5:0,hp:team?84:110,angle:team?0:Math.PI,high,bow:high||squad===3,
    dx,rank:Math.floor(i/cols),lane:squad-1,stage:team?'guard':'field',cool:id%17*.08,
    swing:0,walk:0,moving:false});
  }
 }
 add(0,0,24,-16,22,6);add(0,1,36,0,19,9);add(0,2,24,16,22,6);add(0,3,16,0,30,8);
 for(const side of [-1,1])add(1,4,16,side*17,0,16,true);
 add(1,4,36,0,-8,9);add(1,4,32,0,-21,8);
 return {units,time:0,gate:100,orders:[0,1,2,1],held:[false,false,false,false],ladders:[0,0,0],
  arrows:[],flashes:[],score:[100,100],control:0,phase:'Deployment',winner:null};
}
function order(s,q,lane){
 if(s.winner||q<0||q>3||!Number.isInteger(q)||![0,1,2].includes(lane))return false;
 const group=s.units.filter(a=>a.squad===q&&a.hp>0&&a.stage==='field');
 if(!group.length)return false;
 s.orders[q]=lane;s.held[q]=false;
 for(const a of group)a.lane=lane-1;
 return true;
}
function move(a,x,z,speed,dt){
 const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
 if(d<.08)return true;
 const step=Math.min(speed*dt,d);
 a.x+=dx*step/d;a.z+=dz*step/d;a.angle=Math.atan2(dx,dz);a.walk+=step*3.9;a.moving=true;
 return step===d;
}
function hurt(s,a,n){
 if(a.hp<=0)return;
 a.hp-=n;
 if(a.hp<=0){a.fell=s.time;s.score[a.team]--;}
}
function strike(s,a,b,ranged){
 a.angle=Math.atan2(b.x-a.x,b.z-a.z);
 if(a.cool>0)return;
 a.swing=.43;
 a.cool=(ranged?3.9:1.32)+a.id%7*.083;
 if(ranged)s.arrows.push({x:a.x,z:a.z,y:a.y+1.4,b,life:0,total:.55+Math.hypot(b.x-a.x,b.z-a.z)/39,damage:a.team?18:25});
 else{hurt(s,b,a.high?12:a.team?19:27);s.flashes.push({x:b.x,y:b.y+1,z:b.z,t:.14});}
}
function tick(s,dt){
 if(s.winner)return;
 s.time+=dt;
 s.flashes=s.flashes.filter(v=>(v.t-=dt)>0);
 s.arrows=s.arrows.filter(v=>{v.life+=dt;if(v.life<v.total)return true;hurt(s,v.b,v.damage);return false;});
 const live=s.units.filter(a=>a.hp>0);
 const sides=[live.filter(a=>!a.team),live.filter(a=>a.team)];
 for(const a of live){
  if(a.hp<=0)continue;
  a.cool-=dt;a.swing=Math.max(0,a.swing-dt);a.moving=false;
  const x=a.lane*17;
  if(!a.team&&s.held[a.squad]&&a.stage==='field')continue;
  if(a.stage==='field'){
   if(a.bow){
    if(!move(a,x+a.dx*1.2,10+a.rank*1.2,2.8,dt))continue;
   }else if(!x){
    if(!s.gate){
     if(move(a,a.dx*.72,2,3,dt))a.stage='gate';
    }else if(move(a,a.dx*.8,1.7+a.rank*.88,2.65,dt)){
     a.angle=Math.PI;
     if(a.rank<2&&a.cool<=0){
      a.swing=.44;a.cool=1.2+a.id%4*.08;
      s.gate=Math.max(0,s.gate-1.05);
      s.flashes.push({x:a.x,z:.76,y:1.4,t:.13});
     }
    }
    continue;
   }else{
    const slot=x+((a.id%3)-1)*2.6;
    const ahead=sides[0].filter(b=>b.stage==='field'&&!b.bow&&b.lane===a.lane&&b.id%3===a.id%3&&b.id<a.id&&!s.held[b.squad]).length;
    if(move(a,slot,4+ahead,2.85,dt)&&!ahead){
     const k=a.lane+1;
     if(!s.ladders[k])s.ladders[k]=s.time;
     if(s.time-s.ladders[k]>1.25&&!live.some(b=>b.stage==='climb'&&b.x===slot&&b.y<1.5)){
      a.stage='climb';a.x=slot;a.angle=Math.PI;
     }
    }
    continue;
   }
  }
  if(a.stage==='gate'){if(move(a,a.dx*.72,-3,2.65,dt))a.stage='street';continue;}
  if(a.stage==='climb'){
   a.y=Math.min(5,a.y+1.28*dt);a.z=4-.8*a.y;a.walk+=5*dt;a.moving=true;
   if(a.y>=5)a.stage='wall';
   continue;
  }
  if(a.stage==='down'){
   if(move(a,x,-6,1.8,dt)){a.stage='court';a.y=0;}
   else a.y=Math.max(0,5+a.z*5/6);
   continue;
  }
  if(a.stage==='court'){
   if(move(a,a.dx*.84,-6,3,dt))a.stage='street';
   continue;
  }
  let target=null,best=Infinity;
  for(const b of sides[1-a.team]){
   if(b.hp<=0)continue;
   if(a.high&&b.z< -8)continue;
   if(a.bow&&!a.team&&!b.high&&s.gate>0)continue;
   if(!a.bow){
    if(a.stage==='wall'){if(!b.high||b.x*a.lane<0)continue;}
    else if(b.y>0||b.z> -1)continue;
   }
   const d=(b.x-a.x)**2+(b.z-a.z)**2;
   if(d<best){best=d;target=b;}
  }
  if(a.stage==='wall'&&!target){
   if(move(a,x,0,2.8,dt))a.stage='down';
   continue;
  }
  if(a.bow){
   if(target&&best<30**2)strike(s,a,target,!(a.high&&target.y>=4.9&&best<3));
   continue;
  }
  if(target&&best<1.85**2)strike(s,a,target,false);
  else if(a.stage==='wall')move(a,target.x,0,2.2,dt);
  else if(a.team){
   if(target&&best<14**2)move(a,Math.max(-5,Math.min(5,target.x)),Math.min(-1.7,target.z),1.8,dt);
  }else if(target&&best<11**2)move(a,target.x,target.z,2.6,dt);
  else move(a,a.dx,-25+a.rank,2.7,dt);
 }
 // Separate nearby troops in the open and in the central street.
 for(const group of sides)for(const a of group){
  if(a.y||a.stage==='gate'||a.stage==='climb'||a.stage==='court')continue;
  for(const b of group){
   if(a===b||b.y)continue;
   const dx=a.x-b.x,dz=a.z-b.z,d=dx*dx+dz*dz;
   if(d>.001&&d<.84){const k=(.92/Math.sqrt(d)-1)*.32;a.x+=dx*k;a.z+=dz*k;}
  }
  if(a.stage==='field')a.z=Math.max(1.5,a.z);
  else {a.x=Math.max(-5,Math.min(5,a.x));a.z=Math.min(-1.5,a.z);}
 }
 const atKeep=live.filter(a=>a.hp>0&&a.z<=-19&&Math.abs(a.x)<6);
 if(atKeep.some(a=>!a.team)&&!atKeep.some(a=>a.team))s.control=Math.min(100,s.control+dt*25);
 else s.control=Math.max(0,s.control-10*dt);
 const inside=sides[0].some(a=>a.z< -2);
 s.phase=s.control?'Taking the keep':inside?'Street fighting':!s.gate?'Gate breached':s.ladders.some(Boolean)?'Scaling the walls':'Advance';
 if(s.control>=100)s.winner='Keep captured';
 else if(!sides[0].some(a=>a.hp>0&&!a.bow)||s.time>=149.999)s.winner='Defenders hold';
}
const api={create,tick,order,squads,routes};
if(typeof window!=='undefined')window.Siege=api;
if(typeof module!=='undefined')module.exports=api;
})();
