// Trade routes: your own wagons go between a place of yours and a market town, there and back, for as long as you like.
// They pay in gold and goods. Robbers wait on the road for them: send an army, pay for guards, or lose the load.
// Pure rules: no screen, no clock of its own. The wagon is an army in S.armies (role 'caravan', trade: route id), so the map walks and draws it. GUESS: all numbers.
(function(root){
'use strict';
const MAX_DIST=90,MIN_DIST=8,OPEN=80,GUARD_COST=[0,60,140],GUARDS=[10,24,44],REST=15,LOST=90,SPEED=.75,WATCH=5,FIRST_RAID=150,RAID_EVERY=[260,520],GANG_STAYS=240;
const GOODS={food:22,wood:16,stone:14,iron:5};
const state=k=>k.trade=k.trade||{n:0,routes:[],earned:0};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),place=(env,id)=>env.places.find(p=>p.id===id),mine=p=>p&&p.owner==='you'&&p.kind!=='camp'&&p.kind!=='den';
// one route to begin with, one more for every two places you hold
const most=env=>Math.min(5,1+Math.floor(env.places.filter(mine).length/2));
const MARKET={hub:1.35,town:1.15,castle:1.1,fort:.8,village:.75};
// who will trade with you: hubs and settled places, not of a realm that hates you
const willing=(env,p)=>!!MARKET[p.kind]&&!['bandit'].includes(p.owner)&&(p.owner==='you'||p.owner==='neutral'||(env.relation?env.relation(p.owner):0)>-20);
// what a whole trip (there and back) brings
function pay(env,a,b){const d=dist(a,b),m=MARKET[b.kind]||1,own=mine(b)?.8:1;return Math.round((8+d*.5)*m*own)}
const danger=d=>d>55?'dangerous':d>28?'risky':'quiet';
function choices(env,k,from){const T=state(k);return env.places.filter(p=>p!==from&&willing(env,p)&&!T.routes.some(r=>r.from===from.id&&r.to===p.id)).map(p=>({place:p,dist:dist(from,p),pay:pay(env,from,p),danger:danger(dist(from,p))})).filter(o=>o.dist>=MIN_DIST&&o.dist<=MAX_DIST).sort((a,b)=>b.pay/(b.dist+18)-a.pay/(a.dist+18)||a.dist-b.dist)}
function open(env,k,fromId,toId,good){const T=state(k),a=place(env,fromId),b=place(env,toId);if(!mine(a))return'You need a place of your own to start from';if(!b||!willing(env,b))return'They will not trade with you';if(T.routes.length>=most(env))return'You have wagons for '+most(env)+' route'+(most(env)>1?'s':'')+'. Hold more places for another';if(!GOODS[good])return'Choose what to bring back';if(T.routes.some(r=>r.from===fromId&&r.to===toId))return'That road is in use already';if(k.res.gold<OPEN)return'A wagon costs '+OPEN+' gold';
  const path=env.path(a,b);if(!path)return'There is no road for wagons to that place';k.res.gold-=OPEN;T.routes.push({id:'trade-'+(++T.n),from:fromId,to:toId,good,guard:0,trips:0,earned:0,state:'rest',at:env.time,wagon:null,raidAt:env.time+FIRST_RAID,gang:null});return null}
function close(env,k,id){const T=state(k),r=T.routes.find(r=>r.id===id);if(!r)return'No such route';drop(env,r.wagon);drop(env,r.gang);T.routes=T.routes.filter(x=>x!==r);return null}
function drop(env,id){const i=id?env.armies.findIndex(a=>a.id===id):-1;if(i>=0)env.armies.splice(i,1)}
function guard(k,id){const r=state(k).routes.find(r=>r.id===id);if(!r)return'No such route';if(r.guard>=2)return'The guard is as strong as it gets';const c=GUARD_COST[r.guard+1];if(k.res.gold<c)return'More guards cost '+c+' gold';k.res.gold-=c;r.guard++;return null}
const wagonOf=(env,r)=>env.armies.find(a=>a.id===r.wagon)||null,gangOf=(env,r)=>env.armies.find(a=>a.id===r.gang)||null;
function send(env,r,from,to){const path=env.path(from,to);if(!path)return false;let w=wagonOf(env,r);const g=GUARDS[r.guard],men={infantry:Math.round(g*.6),archers:g-Math.round(g*.6),cavalry:0};if(!w){w={id:env.makeId('army'),owner:'foe',role:'caravan',trade:r.id,cargo:{},speed:SPEED,wait:0,paid:true};env.armies.push(w);r.wagon=w.id}
  path[0]={x:from.x,y:from.y};Object.assign(w,{x:from.x,y:from.y,count:g,troops:men,path,prog:{seg:0,f:0},from:from.id,to:to.id});return true}
// a point on the road ahead of the wagon, not on somebody's doorstep
function ahead(env,w){const p=w.path||[],s=(w.prog&&w.prog.seg)||0,L=[];for(let i=s+1;i<p.length;i++)L.push(p[i]);const ok=[];for(let i=0;i<L.length;i++){const a=i?L[i-1]:w,b=L[i],n=Math.max(1,Math.ceil(dist(a,b)/2));for(let j=1;j<=n;j++){const q={x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n};if(dist(q,w)>8&&!env.places.some(o=>dist(o,q)<5))ok.push(q)}}return ok.length?ok[Math.floor(ok.length*.45)]:null}
// one step. env: {places, armies, time, path(a,b), makeId, rnd(), store}. Returns what happened, for the screen
function tick(env,k){const T=state(k),ev=[];if(!T.routes.length)return ev;
  // a wagon or a gang with no route behind it (an old save, a closed route) goes home
  for(let i=env.armies.length-1;i>=0;i--){const a=env.armies[i];if(a.trade&&!T.routes.some(r=>r.wagon===a.id||r.gang===a.id))env.armies.splice(i,1)}
  for(const r of T.routes.slice()){const A=place(env,r.from),B=place(env,r.to);
    if(!mine(A)||!B||!willing(env,B)){close(env,k,r.id);ev.push({type:'ended',route:r,from:A,to:B,why:!mine(A)?'home':'market'});continue}
    let w=wagonOf(env,r),g=gangOf(env,r);if(r.gang&&!g)r.gang=null;
    if(g&&env.time>=g.leaves){drop(env,g.id);r.gang=null;g=null}
    if(r.state==='rest'){if(env.time<r.at)continue;if(send(env,r,A,B)){r.state='out';r.stuck=0}else{r.at=env.time+30;if(++r.stuck>5){close(env,k,r.id);ev.push({type:'ended',route:r,from:A,to:B,why:'road'})}}continue}
    if(!w){r.wagon=null;r.state='rest';r.at=env.time+LOST;continue}
    // robbers take up a place on the road
    if(!g&&env.time>=r.raidAt){const q=ahead(env,w),d=dist(A,B);if(q){const n=Math.round(22+d*.35+env.rnd()*16+Math.min(40,r.trips*1.5));g={id:env.makeId('army'),owner:'foe',role:'patrol',trade:r.id,road:true,count:n,troops:{infantry:Math.round(n*.6),archers:Math.round(n*.3),cavalry:n-Math.round(n*.6)-Math.round(n*.3)},x:q.x,y:q.y,path:null,prog:null,home:{x:q.x,y:q.y},leaves:env.time+GANG_STAYS,wait:0};env.armies.push(g);r.gang=g.id;ev.push({type:'gang',route:r,from:A,to:B,gang:g})}r.raidAt=env.time+RAID_EVERY[0]+env.rnd()*(RAID_EVERY[1]-RAID_EVERY[0])}
    // the wagon meets them. An army of yours close by: they keep off. Otherwise it is guards against robbers
    if(g&&dist(g,w)<1.6&&!g.met){if(env.armies.some(a=>a.owner==='you'&&!a.in&&dist(a,g)<=WATCH)){g.met=true;ev.push({type:'safe',route:r,from:A,to:B});}
      else{const chance=w.count/(w.count+g.count*.8);if(env.rnd()<chance){drop(env,g.id);r.gang=null;ev.push({type:'fought',route:r,from:A,to:B,gang:g})}else{g.met=true;g.loot={gold:Math.round(pay(env,A,B)*1.6)};g.leaves=env.time+GANG_STAYS;drop(env,w.id);r.wagon=null;r.state='rest';r.at=env.time+LOST;r.robbed=(r.robbed||0)+1;ev.push({type:'robbed',route:r,from:A,to:B,gang:g});continue}}}
    if(w.path&&w.prog&&!w.prog.done)continue;
    const goal=r.state==='home'?A:B;if(dist(w,goal)>2.4){if(!send(env,r,{id:w.from,x:w.x,y:w.y},goal))w.wait=5;continue}
    if(r.state==='out'){r.state='there';r.at=env.time+REST}
    else if(r.state==='there'){if(env.time>=r.at&&send(env,r,B,A))r.state='home'}
    else if(r.state==='home'){const gold=pay(env,A,B),n=Math.round(GOODS[r.good]*(.7+dist(A,B)/60)),cap=env.store;k.res.gold+=gold;k.res[r.good]=Math.max(k.res[r.good],Math.min(cap,k.res[r.good]+n));r.trips++;r.earned+=gold;T.earned+=gold;r.state='rest';r.at=env.time+REST;ev.push({type:'home',route:r,from:A,to:B,gold,good:r.good,n})}}
  return ev}
// while the game was closed: half of what the wagons would have brought, for eight hours at most, and no robbers
function away(env,k,seconds){const T=state(k),t=Math.min(seconds,8*3600),got={gold:0};let n=0;for(const r of T.routes){const A=place(env,r.from),B=place(env,r.to);if(!A||!B)continue;const trip=dist(A,B)*3+REST*2,c=Math.floor(t/trip/2);if(c<1)continue;n+=c;const g=pay(env,A,B)*c;got.gold+=g;got[r.good]=(got[r.good]||0)+Math.round(GOODS[r.good]*(.7+dist(A,B)/60))*c;r.trips+=c;r.earned+=g;T.earned+=g}
  if(!n)return null;for(const x in got)k.res[x]=x==='gold'?k.res[x]+got[x]:Math.max(k.res[x],Math.min(env.store,k.res[x]+got[x]));return{trips:n,got}}
const status=(env,r)=>{const g=gangOf(env,r);return g&&!g.met?{text:'Robbers wait on the road ('+g.count+' men)',bad:true}:{out:{text:'On the way there'},there:{text:'Trading'},home:{text:'Coming home with the goods'},rest:{text:r.robbed&&env.time<r.at&&r.at-env.time>REST?'Robbed. A new wagon is being loaded':'Loading'}}[r.state]};
const api={away,state,most,choices,open,close,guard,tick,status,pay,danger,wagonOf,gangOf,GOODS,OPEN,GUARD_COST,GUARDS,MAX_DIST,WATCH};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Trade=api;
})(typeof globalThis!=='undefined'?globalThis:this);
