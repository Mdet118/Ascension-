// Life on the map (stage 7c): merchant caravans and wandering bandit patrols. Pure code: no screen, no clock of its own.
//   Caravans walk between villages, towns and trade hubs carrying goods. Beat the guards for the cargo; one that reaches a
//   place you hold pays you a trade fee. Patrols leave a bandit camp and wander its surroundings; you meet them in the fog.
// Both are armies in S.armies with owner 'foe' and a `role` ('caravan' | 'patrol'), so contact, attack orders, battles and fog work unchanged.
// Every number marked GUESS is a first guess to tune in play.
(function(root){
'use strict';
const CARAVAN_MAX=3,CARAVAN_EVERY=75,FIRST_CARAVAN=25;   // GUESS: up to 3 on the road, a new one about every 75 s of game time
const CARAVAN_SPEED=.7,PATROL_SPEED=.85;                 // share of the base walking speed
const CARAVAN_MAX_TRIP=110,   // GUESS: about two minutes at speed 1; on a big world merchants trade with their region, not the far coast
  CARAVAN_MIN_TRIP=12,STOP_SECONDS=8;                // routes are at least 12 cells; a caravan rests 8 s at each stop
const PATROL_MAX=2,PATROL_EVERY=100,FIRST_PATROL=35,PATROL_RANGE=16,PATROL_PAUSE=[4,12]; // GUESS: 2 per camp, wander up to 16 cells out
// packs of beasts leave the dens near your land and roam close by. Beating a pack weakens its den
const PACK_EVERY=170,PACK_MAX=6,PACK_NEAR=70,PACK_RANGE=9,FIRST_PACK=420,BEAST=[[/wolf/i,'wolf','Wolves'],[/bear/i,'bear','Bears'],[/troll/i,'troll','Trolls'],[/bog/i,'bog','Bog beasts'],[/scorpion/i,'scorpion','Scorpions'],[/boar/i,'boar','Boars'],[/drake/i,'drake','Drakes'],[/frost/i,'frost','Frost beasts']],beastOf=name=>BEAST.find(b=>b[0].test(name||''))||BEAST[0];   // GUESS
const HOME_PEACE=24,HELD_PEACE=12;                         // GUESS: patrols keep this many cells away from your castle, and from the other places you hold
const TRADE_FEE=.4;                                      // GUESS: a caravan arriving at your place pays 40% of its gold as a fee
const TRADE_KINDS=['village','town','hub','fort'];

const state=()=>({n:0,nextCaravan:FIRST_CARAVAN,nextPatrol:{}});
const isTrade=p=>TRADE_KINDS.includes(p.kind)&&p.owner!=='bandit';
const tradePlaces=places=>places.filter(isTrade);
const caravans=armies=>armies.filter(a=>a.role==='caravan'&&!a.trade),patrols=armies=>armies.filter(a=>a.role==='patrol'&&!a.trade);
const rngFor=(seed,L)=>{L.n++;return env=>env.T.rng((seed*2654435761+L.n*40503)>>>0)};

// goods in a cargo grow with the length of the trip
function cargoFor(dist,r){const k=Math.max(.6,Math.min(2.2,dist/30)),j=()=>.85+r()*.3;
  return{gold:Math.round(60*k*j()),food:Math.round(45*k*j()),iron:Math.round(14*k*j()),wood:Math.round(25*k*j())}}
const guardsFor=(dist,r)=>Math.round((14+dist*.35)*(.9+r()*.2));       // GUESS: 18 to about 40 guards

// pick a destination: a trade place that is not here, at least CARAVAN_MIN_TRIP away, with a walkable route
function pickRoute(env,from,r){const opts=tradePlaces(env.places).filter(p=>p!==from&&Math.hypot(p.x-from.x,p.y-from.y)>=CARAVAN_MIN_TRIP&&Math.hypot(p.x-from.x,p.y-from.y)<=CARAVAN_MAX_TRIP);
  for(let i=0;i<opts.length;i++){const to=opts.splice(Math.floor(r()*opts.length),1)[0],path=env.T.findPath(env.w,{x:from.x,y:from.y},{x:to.x,y:to.y});
    if(path){path[0]={x:from.x,y:from.y};return{to,path,dist:Math.hypot(to.x-from.x,to.y-from.y)}}}
  return null}

function spawnCaravan(env,L,seed){const r=rngFor(seed,L)(env),pool=tradePlaces(env.places);if(pool.length<2)return null;
  const from=pool[Math.floor(r()*pool.length)],route=pickRoute(env,from,r);if(!route)return null;
  const g=guardsFor(route.dist,r),a={id:env.makeId('army'),owner:'foe',role:'caravan',x:from.x,y:from.y,count:g,
    troops:{infantry:Math.round(g*.6),archers:g-Math.round(g*.6),cavalry:0},cargo:cargoFor(route.dist,r),from:from.id,to:route.to.id,
    path:route.path,prog:{seg:0,f:0},speed:CARAVAN_SPEED,wait:0,paid:false};
  env.armies.push(a);return a}

function spawnPatrol(env,camp,L,seed){const r=rngFor(seed,L)(env),c=30+Math.floor(r()*18);       // GUESS: 30 to 47 men
  const a={id:env.makeId('army'),owner:'foe',role:'patrol',x:camp.x,y:camp.y,count:c,path:null,prog:null,home:{x:camp.x,y:camp.y,id:camp.id},campId:camp.id,
    speed:PATROL_SPEED,wait:2};env.armies.push(a);return a}

function spawnPack(env,den,L,seed){const r=rngFor(seed,L)(env),b=beastOf(den.name),n=Math.max(8,Math.round(den.garrison*(.3+r()*.15))),a={id:env.makeId('army'),owner:'foe',role:'patrol',beast:b[1],x:den.x,y:den.y,count:n,path:null,prog:null,home:{x:den.x,y:den.y,id:den.id},campId:den.id,speed:.7,wait:2};env.armies.push(a);return a}
// where a patrol goes next: a walkable cell within range of its camp, preferring a trade road when it can see one
// your own land is safe: bandits do not walk there. How deep a spot lies inside it (0: outside)
function inYours(env,x,y){let d=0;if(env.isHeld)env.places.forEach((p,i)=>{if(p.kind==='camp'||!env.isHeld(p))return;d=Math.max(d,(i?HELD_PEACE:HOME_PEACE)-Math.hypot(p.x-x,p.y-y))});return d}
function patrolTarget(env,a,r){const h=a.home,near=inYours(env,h.x,h.y)>0;           // a camp that lies on your land keeps its men close to its own fire
  for(let i=0;i<30;i++){const ang=r()*Math.PI*2,d=near?2+r()*3:4+r()*((a.beast?PACK_RANGE:PATROL_RANGE)-4),x=Math.round(h.x+Math.cos(ang)*d),y=Math.round(h.y+Math.sin(ang)*d);
    if(x<2||y<2||x>env.w.N-3||y>env.w.N-3)continue;if(inYours(env,x,y)>(near?inYours(env,h.x,h.y)+.5:0))continue;if(env.T.cellSpeed(env.w,x,y)>0)return{x,y}}
  return{x:h.x,y:h.y}}

function setPath(env,a,to){const p=env.T.findPath(env.w,{x:a.x,y:a.y},to,undefined,{snapTo:true});if(!p)return false;p[0]={x:a.x,y:a.y};a.path=p;a.prog={seg:0,f:0};return true}

// One step of life. env: {T,w,places,armies,makeId,seed,time,isHeld(place)->bool, onArrive(caravan,place,fee)}.
// Never moves armies itself: it only hands out routes; the game's movement loop walks them.
function tick(env,L,dt,fight){
  const seed=env.seed==null?env.w.seed:env.seed;
  // new caravans
  const cs=caravans(env.armies);
  if(env.time>=L.nextCaravan&&cs.length<Math.round(CARAVAN_MAX*Math.max(1,env.w.N/128))){if(spawnCaravan(env,L,seed))L.nextCaravan=env.time+CARAVAN_EVERY;else L.nextCaravan=env.time+20}
  else if(env.time>=L.nextCaravan)L.nextCaravan=env.time+20;
  // new patrols: each living bandit camp refills toward PATROL_MAX
  const camps=env.places.filter(p=>p.kind==='camp'&&p.owner==='bandit');
  for(const c of camps){const mine=patrols(env.armies).filter(a=>a.campId===c.id);if(L.nextPatrol[c.id]==null)L.nextPatrol[c.id]=FIRST_PATROL;
    if(mine.length<(inYours(env,c.x,c.y)>0?1:PATROL_MAX)&&env.time>=L.nextPatrol[c.id]){spawnPatrol(env,c,L,seed);L.nextPatrol[c.id]=env.time+PATROL_EVERY}}
  // packs: only from dens that lie near what you hold, one for each den, and never many at once
  const dens=env.places.filter(p=>p.kind==='den'&&p.garrison>=8);
  if(env.isHeld&&env.time>=(L.nextPack==null?L.nextPack=Math.max(FIRST_PACK,env.time+30):L.nextPack)){L.nextPack=env.time+PACK_EVERY;const own=env.places.filter(p=>env.isHeld(p)&&p.kind!=='camp'),out=env.armies.filter(a=>a.beast);if(out.length<PACK_MAX){const c=dens.filter(d=>!out.some(a=>a.campId===d.id)&&own.some(p=>Math.hypot(p.x-d.x,p.y-d.y)<PACK_NEAR)&&!inYours(env,d.x,d.y));if(c.length)spawnPack(env,c[Math.floor(rngFor(seed,L)(env)()*c.length)],L,seed)}}
  // a destroyed camp disbands its patrols, an empty den its pack
  for(let i=env.armies.length-1;i>=0;i--){const a=env.armies[i];if(a.role==='patrol'&&!a.trade&&!(a.beast?dens:camps).some(c=>c.id===a.campId))env.armies.splice(i,1)}
  if(fight)return;                                               // nobody takes a new route while a fight or an offer is open
  for(const a of env.armies){
    if(a.role!=='caravan'&&a.role!=='patrol'||a.trade)continue;                     // wagons and robbers of a trade route: trade.js
    // it has strayed onto your land (you took a place, or an older game): it turns round and goes home
    if(a.role==='patrol'&&!a.leaving&&inYours(env,a.x,a.y)>inYours(env,a.home.x,a.home.y)+1){a.leaving=true;if(setPath(env,a,a.home)){a.wait=PATROL_PAUSE[1];continue}}
    const idle=!a.path||!a.prog||a.prog.done;if(!idle){continue}
    if(a.wait>0){a.wait-=dt;continue}
    const r=rngFor(seed,L)(env);
    if(a.role==='patrol'){delete a.leaving;if(setPath(env,a,patrolTarget(env,a,r)))a.wait=PATROL_PAUSE[0]+r()*(PATROL_PAUSE[1]-PATROL_PAUSE[0]);else a.wait=3}
    else{const here=env.places.find(p=>p.id===a.to);
      if(here&&Math.hypot(here.x-a.x,here.y-a.y)<2.2){            // arrived: unload, rest, then take a fresh route from here
        if(!a.paid){a.paid=true;const fee=env.isHeld&&env.isHeld(here)?Math.round(a.cargo.gold*TRADE_FEE):0;if(env.onArrive)env.onArrive(a,here,fee)}
        const route=pickRoute(env,here,r);a.from=here.id;a.wait=STOP_SECONDS;
        if(route){a.to=route.to.id;a.path=route.path;a.prog={seg:0,f:0};a.paid=false;a.cargo=cargoFor(route.dist,r)}
        else a.to=here.id}
      else{const to=env.places.find(p=>p.id===a.to)||tradePlaces(env.places)[0];if(!to||!setPath(env,a,{x:to.x,y:to.y}))a.wait=5}}}
}
const describe=a=>a.trade?a.role==='caravan'?'Your trade wagon ('+a.count+' guards)':'Robbers ('+a.count+')':a.role==='caravan'?'Merchant caravan ('+a.count+' guards)':a.beast?(BEAST.find(b=>b[1]===a.beast)||BEAST[0])[2]+' ('+a.count+')':a.role==='patrol'?'Bandit patrol ('+a.count+')':'Enemy army ('+a.count+')';
const lootOf=a=>a.role==='caravan'?Object.assign({},a.cargo):a.beast?{food:25+Math.round(a.count*1.2),gold:5+Math.round(a.count*.4)}:a.role==='patrol'?{gold:15+Math.round(a.count*.6)+(a.loot?a.loot.gold:0)}:null;

const Life={CARAVAN_MAX,CARAVAN_EVERY,PATROL_MAX,PACK_MAX,PACK_RANGE,PATROL_EVERY,BEAST,beastOf,spawnPack,PATROL_RANGE,HOME_PEACE,HELD_PEACE,inYours,patrolTarget,TRADE_FEE,CARAVAN_SPEED,PATROL_SPEED,TRADE_KINDS,state,tick,spawnCaravan,spawnPatrol,pickRoute,cargoFor,guardsFor,describe,lootOf,caravans,patrols,isTrade,tradePlaces};
if(typeof module!=='undefined'&&module.exports)module.exports=Life;else root.Life=Life;
})(typeof globalThis!=='undefined'?globalThis:this);
