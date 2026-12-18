// Slice battle: an army is made of squads, each squad one troop type. Pure code, no screen.
// Orders are paths (drawn by finger). Squads without orders hold until an enemy comes close.
(function(root){
'use strict';
const TYPES={
  infantry:{label:'Infantry',hp:12,dps:1.0,range:1.2,speed:2.2},
  archers:{label:"Archers",hp:6,dps:1.5,range:12,speed:2.4},
  cavalry:{label:'Cavalry',hp:14,dps:1.3,range:1.4,speed:5.0,charge:1.6},
};
const BEATS={cavalry:'archers',archers:'infantry',infantry:'cavalry'}; // what each type counters
const COUNTER=1.3,SETUP=12,SHAKEN=.4,ROUT=.2;
function squad(id,side,type,count,x,y){return {id,side,type,count,start:count,x,y,path:null,seg:0,attack:null,slow:0,charged:false,routed:false,dead:false}}
function create(player,foe,size={w:40,h:24}){
  const b={t:0,setup:SETUP,size,squads:[],over:null,log:[]};
  const lay=(list,side,x0,dx)=>list.forEach((q,i)=>b.squads.push(squad(side+'-'+(i+1),side,q.type,q.count,x0,size.h*(i+1)/(list.length+1))));
  lay(player,'you',size.w*.15);lay(foe,'foe',size.w*.85);
  return b;
}
const moraleOf=q=>q.count/q.start;
const shaken=q=>moraleOf(q)<SHAKEN;
// Walking away from a fight that has begun slows the squad for a few seconds (the DISENGAGE debuff).
const DISENGAGE_SLOW=4,DISENGAGE_SPEED=.55;
function engaged(b,q){return b.t>0&&b.squads.some(o=>o.side!==q.side&&!o.dead&&!o.routed&&Math.hypot(o.x-q.x,o.y-q.y)<=TYPES[q.type].range+1.2)}
function setPath(b,id,pts){const q=b.squads.find(s=>s.id===id);if(!q||q.dead||q.routed)return false;
  if(pts&&pts.length&&engaged(b,q)&&q.slow<=0)q.slow=DISENGAGE_SLOW;
  q.forced=!!(pts&&pts.length&&b.setup<=0&&b.squads.some(o=>o.side!==q.side&&!o.dead&&!o.routed&&Math.hypot(o.x-q.x,o.y-q.y)<=TYPES[q.type].range+.5)); // ordered to move while an enemy is in range: keep moving (retreat)
  q.attack=null;q.path=pts&&pts.length?pts.map(p=>({x:p.x,y:p.y})):null;q.seg=0;return true}
// During setup a squad can be put anywhere in its own deployment zone (your side: the left 40% of the field).
function place(b,id,x,y){const q=b.squads.find(s=>s.id===id);if(!q||b.setup<=0||q.side!=='you'||q.dead)return false;
  q.x=Math.max(1,Math.min(b.size.w*.4,x));q.y=Math.max(1,Math.min(b.size.h-1,y));q.path=null;q.seg=0;q.attack=null;return true}
// Tap an enemy squad: chase it and fight it until it falls or breaks.
function setTarget(b,id,targetId){const q=b.squads.find(s=>s.id===id),o=b.squads.find(s=>s.id===targetId);
  if(!q||!o||q.dead||q.routed||o.dead||o.routed||o.side===q.side)return false;q.attack=targetId;q.path=null;q.seg=0;return true}
// During the 12-second setup squads can be repositioned instantly-by-order but nothing fights.
function step(b,dt){
  if(b.over)return b;
  if(b.setup>0){b.setup-=dt;if(b.setup>0)return b;dt=-b.setup;b.setup=0}
  b.t+=dt;const live=b.squads.filter(q=>!q.dead&&!q.routed);
  for(const q of live){
    const def=TYPES[q.type],foes=live.filter(o=>o.side!==q.side);
    let tgt=null,td=1e9;for(const o of foes){const d=Math.hypot(o.x-q.x,o.y-q.y);if(d<td){td=d;tgt=o}}
    q.target=tgt&&td<=def.range+.5?tgt.id:null;
    let move=q.path&&q.seg<q.path.length;
    if(q.attack){const a=live.find(o=>o.id===q.attack);if(!a)q.attack=null;else{tgt=a;td=Math.hypot(a.x-q.x,a.y-q.y);q.target=td<=def.range+.5?a.id:null}}
    if(!(q.path&&q.seg<q.path.length)&&tgt&&td>def.range&&(q.attack||q.side==='foe'||td<9))q.chase={x:tgt.x,y:tgt.y}; else q.chase=null;
    let dest=null;
    if(q.path&&q.seg<q.path.length)dest=q.path[q.seg];else if(q.chase)dest=q.chase;
    if(!q.target)q.forced=false;
    const stopToShoot=q.target&&def.range>2&&q.path&&!q.forced&&!q.attack; // ranged squads halt their route and fire at anything in range
    if(dest&&!stopToShoot&&!(q.target&&!q.path)){ // squads fight when in range unless told to move
      const dx=dest.x-q.x,dy=dest.y-q.y,d=Math.hypot(dx,dy),s=def.speed*dt*(shaken(q)?.7:1)*(q.slow>0?DISENGAGE_SPEED:1);
      if(d<=s){q.x=dest.x;q.y=dest.y;if(q.path&&q.seg<q.path.length)q.seg++}else{q.x+=dx/d*s;q.y+=dy/d*s}}
  }
  for(const q of live)if(q.slow>0)q.slow=Math.max(0,q.slow-dt);
  // damage is worked out against the counts at the start of the step, so order does not matter
  const dmg=new Map();
  for(const q of live){if(!q.target||(q.path&&q.seg<q.path.length&&TYPES[q.type].range<2))continue;
    const o=live.find(z=>z.id===q.target),def=TYPES[q.type];
    let m=BEATS[q.type]===o.type?COUNTER:BEATS[o.type]===q.type?1/COUNTER:1;
    if(q.type==='cavalry'&&!q.charged){m*=def.charge;q.charged=true}
    if(shaken(q))m*=.75;
    dmg.set(o.id,(dmg.get(o.id)||0)+q.count*def.dps*m*dt/TYPES[o.type].hp);if(o.side==='foe'&&!o.attack){o.hitBy=q.id}}
  for(const[id,d]of dmg){const o=b.squads.find(s=>s.id===id);o.count=Math.max(0,o.count-d);
    // an enemy squad that is attacked drops its path and turns on whoever hit it
    if(o.side==='foe'&&o.hitBy&&!o.dead){o.path=null;o.seg=0;o.attack=o.hitBy;o.hitBy=null}
    if(o.count<.5)o.dead=true;else if(moraleOf(o)<ROUT){o.routed=true;b.log.push(o.id+' routs')}}
  for(const side of['you','foe'])if(!b.squads.some(q=>q.side===side&&!q.dead&&!q.routed)){b.over={winner:side==='you'?'foe':'you'}}
  return b;
}
const total=(b,side)=>Math.round(b.squads.filter(q=>q.side===side&&!q.dead).reduce((n,q)=>n+q.count,0));
const Squads={TYPES,BEATS,COUNTER,SETUP,DISENGAGE_SLOW,DISENGAGE_SPEED,create,step,setPath,place,setTarget,engaged,total,moraleOf};
if(typeof module!=='undefined'&&module.exports)module.exports=Squads;else root.Squads=Squads;
})(typeof globalThis!=='undefined'?globalThis:this);
