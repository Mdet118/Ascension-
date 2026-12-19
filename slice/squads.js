// Slice battle: an army is made of squads, each squad one troop type. Pure code, no screen.
// Orders are paths (drawn by finger). Squads without orders hold until an enemy comes close.
(function(root){
'use strict';
const TYPES={
  infantry:{label:'Infantry',hp:12,dps:1.0,range:1.2,speed:1.55},
  archers:{label:"Archers",hp:6,dps:1.5,range:12,speed:1.7},
  cavalry:{label:'Cavalry',hp:14,dps:1.3,range:1.4,speed:3.5,charge:1.6},
};
const BEATS={cavalry:'archers',archers:'infantry',infantry:'cavalry'}; // what each type counters
const COUNTER=1.3,SETUP=12,SHAKEN=.4,ROUT=.2;
function squad(id,side,type,count,x,y){return {id,side,type,count,start:count,x,y,path:null,seg:0,attack:null,slow:0,charged:0,lastCharge:null,routed:false,dead:false}}
// Walls and buildings are real: b.blocks (rects) become a 1-cell grid. Squads route around them (A*), melee needs a clear line, arrows fly over.
function buildGrid(b,blocks){const W=Math.ceil(b.size.w),H=Math.ceil(b.size.h),g=new Uint8Array(W*H);
  for(const r of blocks||[])for(let y=Math.floor(r.y);y<Math.ceil(r.y+r.h);y++)for(let x=Math.floor(r.x);x<Math.ceil(r.x+r.w);x++)if(x>=0&&y>=0&&x<W&&y<H&&r.open!==true&&!r.broken)g[y*W+x]=1;
  b.grid=g;b.gw=W;b.gh=H}
const blocked=(b,x,y)=>{if(!b.grid)return false;const cx=Math.floor(x),cy=Math.floor(y);return cx<0||cy<0||cx>=b.gw||cy>=b.gh||b.grid[cy*b.gw+cx]===1};
function clearLine(b,x0,y0,x1,y1){if(!b.grid)return true;const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/.4);for(let i=1;i<n;i++){if(blocked(b,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n))return false}return true}
function nearestOpen(b,cx,cy){if(!blocked(b,cx,cy))return[cx,cy];for(let r=1;r<8;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(!blocked(b,cx+dx,cy+dy))return[cx+dx,cy+dy];return[cx,cy]}
function route(b,x0,y0,x1,y1){const W=b.gw,H=b.gh,[sx,sy]=nearestOpen(b,Math.floor(x0),Math.floor(y0)),[gx,gy]=nearestOpen(b,Math.floor(x1),Math.floor(y1));
  const key=(x,y)=>y*W+x,gS=new Map([[key(sx,sy),0]]),prev=new Map(),open=[[0,sx,sy]],h=(x,y)=>Math.hypot(x-gx,y-gy);let found=false,guard=0;
  while(open.length&&guard++<4000){let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;const[,cx,cy]=open.splice(bi,1)[0];if(cx===gx&&cy===gy){found=true;break}
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=cx+dx,ny=cy+dy;if(blocked(b,nx,ny))continue;if(dx&&dy&&(blocked(b,cx+dx,cy)||blocked(b,cx,cy+dy)))continue;
      const ng=gS.get(key(cx,cy))+Math.hypot(dx,dy);if(ng<(gS.get(key(nx,ny))??1e9)){gS.set(key(nx,ny),ng);prev.set(key(nx,ny),[cx,cy]);open.push([ng+h(nx,ny),nx,ny])}}}
  if(!found)return b.siege?null:[{x:x1,y:y1}];const pts=[];let c=[gx,gy];while(c&&!(c[0]===sx&&c[1]===sy)){pts.push({x:c[0]+.5,y:c[1]+.5});c=prev.get(key(c[0],c[1]))}pts.reverse();
  if(pts.length)pts[pts.length-1]={x:x1,y:y1};return pts}
// the next point a squad should walk to on the way to (x,y): straight when the way is clear, else along a cached A* route
// returns null when walls shut the way completely (a sealed city): the squad then holds instead of walking through stone
function stepTo(b,q,x,y){if(!b.grid||clearLine(b,q.x,q.y,x,y)){q.route=undefined;q.sealed=false;return{x,y}}
  const k=Math.floor(x)+','+Math.floor(y);if(q.route===undefined||q.routeKey!==k||b.t-q.routeAt>.8){q.route=route(b,q.x,q.y,x,y);q.routeKey=k;q.routeAt=b.t}
  q.sealed=!q.route;if(!q.route)return null;
  while(q.route.length>1&&Math.hypot(q.route[0].x-q.x,q.route[0].y-q.y)<.5)q.route.shift();return q.route[0]||{x,y}}

// ---- Sieges (stage 4b). In a siege the wall is cut into 2.4-cell sections and the gate is shut; each has hit points.
// Squads batter a section when ordered (infantry best, cavalry and archers barely scratch stone). A broken section opens the way
// for everyone. Defenders behind a sealed wall hold; archers placed on a wall shoot farther and take less from arrows, until it falls.
const GATE_ARMOR=.75,ORDINARY_VS_WALL=.2,SIEGE_DPS={infantry:.5,cavalry:.12,archers:.06},HP={wall:2400,palisade:900,gate:1500},SEG=2.4,REACH=1.7,WALL_RANGE=1.3;
function initSiege(b,opts){const out=[];let lvl=1;for(const r of b.blocks)if(r.t==='gate'&&r.ti!=null)lvl=Math.max(lvl,r.lvl||1);const L=lvl,LW=1+.5*(lvl-1); // main game rule: a gate has 240 x tier hit points (scaled here to the battle's damage); walls grow more slowly with tier
  for(const r of b.blocks){
    if(r.t==='wall'||r.t==='palisade'){const horiz=r.w>=r.h,len=horiz?r.w:r.h,n=Math.max(1,Math.round(len/SEG));
      for(let i=0;i<n;i++){const s=Object.assign({},r,horiz?{x:r.x+len*i/n,w:len/n}:{y:r.y+len*i/n,h:len/n});s.hp=s.max=HP[r.t]*LW*(len/n)/SEG;s.seg=true;out.push(s)}}
    else if(r.t==='gate'&&r.ti!=null){const hp=HP.gate*L;out.push(Object.assign({},r,{open:false,closed:true,hp:hp*(1-Math.min(.9,r.wear||0)),max:hp}))}  // damage from earlier attacks persists until repaired
    else out.push(r)}
  b.blocks=out;buildGrid(b,out);b.siege=true;
  b.attacker=(opts&&opts.attacker)||'you';b.defender=b.attacker==='you'?'foe':'you';
  b.auto=new Set((opts&&opts.auto)||[b.attacker==='you'?'foe':'you']); // sides the engine commands: the defenders always, the attackers only when nobody is at the screen
  placeWallArchers(b)}
const isStruct=r=>r&&r.max>0;
// archers of the defending side start on the wall sections (or towers) nearest the attackers
function placeWallArchers(b){const arch=b.squads.filter(q=>q.side===b.defender&&q.type==='archers');if(!arch.length)return;
  const att=b.squads.filter(q=>q.side===b.attacker),ax=att.reduce((n,q)=>n+q.x,0)/Math.max(1,att.length),ay=att.reduce((n,q)=>n+q.y,0)/Math.max(1,att.length);
  const keep=b.blocks.find(r=>r.t==='keep'),kx=keep?keep.x+keep.w/2:b.size.w/2,ky=keep?keep.y+keep.h/2:b.size.h/2;
  const walls=b.blocks.map((r,i)=>[r,i]).filter(([r])=>r.seg).map(([r,i])=>({r,i,d:Math.hypot(r.x+r.w/2-ax,r.y+r.h/2-ay)})).sort((a,z)=>a.d-z.d);
  const used=[];arch.forEach(q=>{const w=walls.find(c=>used.every(u=>Math.hypot(c.r.x+c.r.w/2-u.r.x-u.r.w/2,c.r.y+c.r.h/2-u.r.y-u.r.h/2)>=SEG*1.6));if(!w)return;used.push(w);
    const cx=w.r.x+w.r.w/2,cy=w.r.y+w.r.h/2,dx=kx-cx,dy=ky-cy,d=Math.hypot(dx,dy)||1,o=nearestOpen(b,Math.floor(cx+dx/d*1.6),Math.floor(cy+dy/d*1.6));
    q.x=o[0]+.5;q.y=o[1]+.5;q.onWall=true;q.wallIdx=w.i;q.wallMul=q.wallMul||1})}
// order: go to a wall section or gate and break it
function setStruct(b,id,idx){const q=b.squads.find(s=>s.id===id),r=b.blocks[idx];if(!q||q.dead||q.routed||!isStruct(r)||r.broken)return false;
  if(b.setup>0&&q.side===b.defender)return false;q.struct=idx;q.attack=null;q.path=null;q.seg=0;return true}
const distRect=(r,x,y)=>Math.hypot(Math.max(r.x-x,0,x-(r.x+r.w)),Math.max(r.y-y,0,y-(r.y+r.h)));
function breach(b,idx){const r=b.blocks[idx];r.hp=0;r.broken=true;buildGrid(b,b.blocks);for(const q of b.squads){q.route=undefined;if(q.struct===idx)q.struct=null}
  b.breaches=(b.breaches||0)+1;b.log.push(r.t==='gate'?'The gate is broken':'A wall section falls');(b.events=b.events||[]).push({t:b.t,kind:'breach',idx})}
// the nearest thing worth breaking for a squad that has no way in: the gate first, then the closest wall section
function pickStruct(b,q){let best=-1,bd=1e9;b.blocks.forEach((r,i)=>{if(!isStruct(r)||r.broken)return;const d=distRect(r,q.x,q.y)-(r.t==='gate'?6:0);if(d<bd){bd=d;best=i}});return best}
// opts (all optional, for big open fields): youX/foeX deployment lines, gap = spacing between squads in a line (centred), deployMax = how far right your setup zone reaches
function create(player,foe,size={w:40,h:24},blocks,opts){
  opts=opts||{};const b={t:0,setup:SETUP,size,squads:[],over:null,log:[],deployMax:opts.deployMax??size.w*.4};buildGrid(b,blocks);b.blocks=blocks||[];
  const yAt=(i,n)=>opts.gap?size.h/2+(i-(n-1)/2)*opts.gap:size.h*(i+1)/(n+1);
  const lay=(list,side,x0)=>list.forEach((q,i)=>b.squads.push(squad(side+'-'+(i+1),side,q.type,q.count,x0,yAt(i,list.length))));
  lay(player,'you',opts.youX??size.w*.15);lay(foe,'foe',opts.foeX??size.w*.85);
  if(opts.siege)initSiege(b,opts);
  if(opts.mode)setMode(b,'you',opts.mode);
  return b;
}
// Battle stance for a whole side. 'engage': every squad of that side with no order of its own attacks the nearest foe (starting the moment the
// setup timer ends, and again whenever it has nothing to do). 'hold': nobody advances, they stand and shoot what is in range, and orders in
// progress are dropped. 'free' is the old behaviour (squads move only on orders, or when a foe comes within 9). Explicit orders always win.
function setMode(b,side,mode){b.engage=b.engage||new Set();b.hold=b.hold||new Set();b.engage.delete(side);b.hold.delete(side);
  if(mode==='engage'){b.engage.add(side);for(const q of b.squads)if(q.side===side)q.autoAt=null}
  else if(mode==='hold'){b.hold.add(side);for(const q of b.squads)if(q.side===side&&!q.dead&&!q.routed){q.attack=null;q.path=null;q.seg=0;q.chase=null;q.struct=null;q.forced=false}}
  return true}
const modeOf=(b,side)=>b.engage&&b.engage.has(side)?'engage':b.hold&&b.hold.has(side)?'hold':'free';
const moraleOf=q=>Math.max(q.moraleFloor||0,q.count/q.start); // a commander can hold morale up (Aurelian: never below half)
const shaken=q=>moraleOf(q)<SHAKEN;
// Walking away from a fight that has begun slows the squad for a few seconds (the DISENGAGE debuff).
const DISENGAGE_SLOW=4,DISENGAGE_SPEED=.55;
function engaged(b,q){return b.t>0&&b.squads.some(o=>o.side!==q.side&&!o.dead&&!o.routed&&Math.hypot(o.x-q.x,o.y-q.y)<=TYPES[q.type].range+1.2)}
function setPath(b,id,pts){const q=b.squads.find(s=>s.id===id);if(!q||q.dead||q.routed)return false;
  if(pts&&pts.length&&engaged(b,q)&&q.slow<=0)q.slow=DISENGAGE_SLOW;
  q.forced=!!(pts&&pts.length&&b.setup<=0&&b.squads.some(o=>o.side!==q.side&&!o.dead&&!o.routed&&Math.hypot(o.x-q.x,o.y-q.y)<=TYPES[q.type].range+.5)); // ordered to move while an enemy is in range: keep moving (retreat)
  q.attack=null;q.struct=null;q.path=pts&&pts.length?pts.map(p=>({x:p.x,y:p.y})):null;q.seg=0;return true}
// During setup a squad can be put anywhere in its own deployment zone (your side: the left 40% of the field).
function place(b,id,x,y){const q=b.squads.find(s=>s.id===id);if(!q||b.setup<=0||q.side!=='you'||q.dead)return false;
  q.x=Math.max(1,Math.min(b.deployMax??b.size.w*.4,x));q.y=Math.max(1,Math.min(b.size.h-1,y));q.path=null;q.seg=0;q.attack=null;return true}
// Tap an enemy squad: chase it and fight it until it falls or breaks.
function setTarget(b,id,targetId){const q=b.squads.find(s=>s.id===id),o=b.squads.find(s=>s.id===targetId);
  if(!q||!o||q.dead||q.routed||o.dead||o.routed||o.side===q.side)return false;q.attack=targetId;q.struct=null;q.path=null;q.seg=0;return true}
// During the 12-second setup squads can be repositioned instantly-by-order but nothing fights.
function step(b,dt){
  if(b.over)return b;
  if(b.setup>0){b.setup-=dt;if(b.setup>0)return b;dt=-b.setup;b.setup=0}
  b.t+=dt;b._breaking=[];const live=b.squads.filter(q=>!q.dead&&!q.routed);
  for(const q of live){
    if(q.onWall){const a=b.blocks[q.wallIdx];if(!a||a.broken)q.onWall=false} // the wall under them is gone: they come down and fight
    const base=TYPES[q.type],rm=(q.rangeMul||1)*(q.onWall?WALL_RANGE*(q.wallMul||1):1),def=rm!==1?Object.assign({},base,{range:base.range*rm}):base,foes=live.filter(o=>o.side!==q.side);
    let tgt=null,td=1e9;for(const o of foes){const d=Math.hypot(o.x-q.x,o.y-q.y);if(d<td){td=d;tgt=o}}
    // an attacking side the engine commands (nobody at the screen): go for the foe if there is a way, else break the gate
    if(((b.siege&&q.side===b.attacker&&b.auto&&b.auto.has(q.side))||(b.engage&&b.engage.has(q.side)))&&b.setup<=0&&!q.onWall&&!q.path&&!q.attack&&q.struct==null&&(q.autoAt==null||b.t-q.autoAt>1)){q.autoAt=b.t;
      if(tgt){if(def.range>2||clearLine(b,q.x,q.y,tgt.x,tgt.y)||route(b,q.x,q.y,tgt.x,tgt.y))q.attack=tgt.id;else if(b.siege&&q.side===b.attacker){const i=pickStruct(b,q);if(i>=0)q.struct=i}}}
    let sr=null,batter=false;if(q.struct!=null){sr=b.blocks[q.struct];if(!sr||sr.broken){q.struct=null;sr=null}}
    if(sr)batter=distRect(sr,q.x,q.y)<=(def.range>2?6:REACH);
    const seen=o=>o&&(def.range>2||clearLine(b,q.x,q.y,o.x,o.y));
    q.target=tgt&&td<=def.range+.5&&seen(tgt)?tgt.id:null;
    let move=q.path&&q.seg<q.path.length;
    if(q.attack){const a=live.find(o=>o.id===q.attack);if(!a)q.attack=null;else{tgt=a;td=Math.hypot(a.x-q.x,a.y-q.y);q.target=td<=def.range+.5&&seen(a)?a.id:null}}
    if(!(q.path&&q.seg<q.path.length)&&tgt&&!q.target&&!sr&&!q.onWall&&(q.attack||q.side==='foe'||(td<9&&!(b.hold&&b.hold.has(q.side)))))q.chase={x:tgt.x,y:tgt.y}; else q.chase=null;
    let dest=null;
    if(q.path&&q.seg<q.path.length)dest=q.path[q.seg];else if(q.chase)dest=q.chase;
    else if(sr&&!batter){const e=1;dest={x:Math.max(sr.x-e,Math.min(q.x,sr.x+sr.w+e)),y:Math.max(sr.y-e,Math.min(q.y,sr.y+sr.h+e))}}
    if(q.onWall)dest=null;
    if(batter){q.battering=true;let sd=SIEGE_DPS[q.type]*q.count*(q.siegeMul||1)*(q.mult||1)*(shaken(q)?.75:1)*dt;
      if(sr.t==='gate')sd*=GATE_ARMOR;else if(!(q.siegeMul>1))sd*=ORDINARY_VS_WALL;  // main game: gates have 25% armor; walls shrug off ordinary troops (siege skill needed to do real harm)
      sr.hp-=sd;sr.hit=b.t;if(sr.hp<=0&&!b._breaking.includes(q.struct))b._breaking.push(q.struct)}else q.battering=false;
    if(!q.target)q.forced=false;
    const stopToShoot=q.target&&def.range>2&&q.path&&!q.forced&&!q.attack; // ranged squads halt their route and fire at anything in range
    if(dest&&!batter&&!stopToShoot&&!(q.target&&!q.path&&!sr)){ // squads fight when in range unless told to move
      let wp=stepTo(b,q,dest.x,dest.y);if(!wp&&def.range>2&&b.siege){const l=Math.hypot(dest.x-q.x,dest.y-q.y)||1,nx=q.x+(dest.x-q.x)/l*.6,ny=q.y+(dest.y-q.y)/l*.6;if(!blocked(b,nx,ny))wp={x:dest.x,y:dest.y}}  // archers shuffle up to the wall; a sealed city holds melee squads
      if(!wp)continue;
      const dx=wp.x-q.x,dy=wp.y-q.y,d=Math.hypot(dx,dy),s=def.speed*dt*(shaken(q)?.7:1)*(q.slow>0?DISENGAGE_SPEED:1);
      if(d<=s){q.x=wp.x;q.y=wp.y;if(wp===dest||(wp.x===dest.x&&wp.y===dest.y)){if(q.path&&q.seg<q.path.length)q.seg++}}else{q.x+=dx/d*s;q.y+=dy/d*s}}
  }
  for(const i of b._breaking)if(!b.blocks[i].broken)breach(b,i);
  for(const q of live)if(q.slow>0)q.slow=Math.max(0,q.slow-dt);
  // damage is worked out against the counts at the start of the step, so order does not matter
  const dmg=new Map();
  for(const q of live){if(!q.target||(q.path&&q.seg<q.path.length&&TYPES[q.type].range<2))continue;
    const o=live.find(z=>z.id===q.target),def=TYPES[q.type];
    let m=BEATS[q.type]===o.type?COUNTER:BEATS[o.type]===q.type?1/COUNTER:1;
    if(q.type==='cavalry'&&q.charged<(q.charges||1)&&q.lastCharge!==o.id){m*=def.charge*(q.chargeMul||1);q.charged++;q.lastCharge=o.id} // a charge hits a fresh target; Khaldun's cavalry gets a second one
    if(shaken(q))m*=.75;
    if(o.battering&&def.range>2)m*=.45;               // a squad at the wall works under mantlets and hurdles: arrows hurt it less
    if(o.onWall&&def.range>2)m*=.7;                    // archers behind a parapet take less from arrows
    if(b.siege&&lastStand(b,q))m*=1.25;               // the hall's last stand: defenders at the keep hit harder
    if(b.hfn)m*=1+Math.max(-.2,Math.min(.2,(b.hfn(q.x,q.y)-b.hfn(o.x,o.y))*.5)); // high ground: up to 20% better above, worse below
    dmg.set(o.id,(dmg.get(o.id)||0)+q.count*def.dps*m*(q.mult||1)*dt/(TYPES[o.type].hp*(o.armor||1)));if(o.side==='foe'&&!o.attack){o.hitBy=q.id}}
  for(const[id,d]of dmg){const o=b.squads.find(s=>s.id===id);o.count=Math.max(0,o.count-d);
    // an enemy squad that is attacked drops its path and turns on whoever hit it
    if(o.side==='foe'&&o.hitBy&&!o.dead){o.path=null;o.seg=0;o.attack=o.hitBy;o.hitBy=null}
    if(o.count<.5)o.dead=true;else if(moraleOf(o)<ROUT/(o.moraleMul||1)/(b.siege&&lastStand(b,o)?2:1)){o.routed=true;b.log.push(o.id+' routs')}}
  for(const side of['you','foe'])if(!b.squads.some(q=>q.side===side&&!q.dead&&!q.routed)){b.over={winner:side==='you'?'foe':'you'}}
  return b;
}
function lastStand(b,q){if(q.side!==b.defender)return false;if(!b.keepAt){const k=b.blocks.find(r=>r.t==='keep');b.keepAt=k?{x:k.x+k.w/2,y:k.y+k.h/2}:false}return b.keepAt&&Math.hypot(q.x-b.keepAt.x,q.y-b.keepAt.y)<5}
const total=(b,side)=>Math.round(b.squads.filter(q=>q.side===side&&!q.dead).reduce((n,q)=>n+q.count,0));
function openNear(b,x,y){const[cx,cy]=nearestOpen(b,Math.floor(x),Math.floor(y));return{x:cx+.5,y:cy+.5}}
const Squads={GATE_ARMOR,ORDINARY_VS_WALL,setStruct,breach,pickStruct,isStruct,distRect,lastStand,SIEGE_DPS,HP,REACH,WALL_RANGE,openNear,blocked,freeSpot:(b,x,y)=>{const p=nearestOpen(b,x,y);return{x:p[0],y:p[1]}},clearLine,TYPES,BEATS,COUNTER,SETUP,DISENGAGE_SLOW,DISENGAGE_SPEED,setMode,modeOf,create,step,setPath,place,setTarget,engaged,total,moraleOf};
if(typeof module!=='undefined'&&module.exports)module.exports=Squads;else root.Squads=Squads;
})(typeof globalThis!=='undefined'?globalThis:this);
