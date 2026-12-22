// Where each lord starts. Pure code: lore + the planned world in, one place per lord out.
// A clan head starts at the clan's seat. The other lords of the clan each govern a different place of the same empire near that seat.
(function(root){
'use strict';
const cache=new WeakMap();
// plan: places from WorldPlan.layout (id, empire, kind, x, y, holder). Returns {lordId: placeId}
function homes(lore,plan){
  if(cache.has(plan))return cache.get(plan);
  const by=new Map(plan.map(p=>[p.id,p])),out={},used={},gang=new Set(lore.bandits.map(b=>b.id));
  const clans=lore.clans.filter(c=>by.has(c.seat)),d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  // a seat belongs to the clan that holds it; a clan living there as guests starts elsewhere (House Varn lost Varnholt and lives at Kingsward)
  const owner={},holds=(c,p)=>p.holder===c.id||(p.holders||[]).includes(c.id);
  for(const c of clans){const p=by.get(c.seat),o=owner[p.id];if(!o||holds(c,p)&&!holds(o,p))owner[p.id]=c}
  const seats=new Set(clans.map(c=>c.seat)),count=id=>used[id]||0;
  const free=c=>plan.filter(p=>p.empire===c.empire&&!seats.has(p.id)&&!gang.has(p.holder)&&!p.capital);
  // nearest first, but spread out: a place another lord already has counts as farther away (GUESS weight)
  const take=(c,from,taken)=>{const p=free(c).filter(p=>!taken.has(p.id)).sort((a,b)=>d(a,from)+count(a.id)*40-d(b,from)-count(b.id)*40)[0];
    if(p){taken.add(p.id);used[p.id]=count(p.id)+1}return p};
  const base={};
  for(const c of clans){if(owner[c.seat]===c){base[c.id]=by.get(c.seat);continue}
    const lost=plan.find(p=>p.empire===c.empire&&(p.tenure||'').includes(c.name)&&/lost seat/.test(p.tenure));
    base[c.id]=take(c,lost||by.get(c.seat),new Set())}
  for(const c of clans){const mine=lore.lords.filter(l=>l.clan===c.id),head=mine.find(l=>l.isHead)||mine.find(l=>/^Head/i.test(l.role||''))||mine[0],taken=new Set([base[c.id].id]);
    for(const l of mine){const p=l===head?base[c.id]:take(c,base[c.id],taken);out[l.id]=(p||base[c.id]).id}}
  cache.set(plan,out);return out}
const homeOf=(lore,plan,lord)=>{const id=homes(lore,plan)[lord];return plan.find(p=>p.id===id)||null};
// The lord's own empire stays in the world as his fellow clans: friendly, never raiding him, without the place he now holds and without himself.
const KIN=40;   // GUESS: friendly (trade is open) but not yet an ally
function adopt(G,home,lord){
  const k=G.kingdoms.find(k=>k.empire===home.empire),i=G.places.findIndex(p=>Math.round(p.x)===Math.round(home.x)&&Math.round(p.y)===Math.round(home.y));
  const was=i>=0?G.places.splice(i,1)[0]:null;
  if(!k)return G;
  k.kin=true;k.relation=KIN;
  if(was&&was.capitalOf===k.id){                                       // you start in the capital: your fellow clans rule from their next best place
    const rank={town:0,fort:1,village:2},next=G.places.filter(p=>p.empire===home.empire).sort((a,b)=>rank[a.kind]-rank[b.kind]||Math.hypot(a.x-was.x,a.y-was.y)-Math.hypot(b.x-was.x,b.y-was.y))[0];
    if(next){next.owner=k.id;next.kingdom=k.id;next.capitalOf=k.id;k.capital={x:next.x,y:next.y}}}
  return G}
function withoutPlayer(k,lord){if(!k||!k.lords)return;const n=k.lords.length;k.lords=k.lords.filter(l=>l.id!==lord);if(k.lords.length!==n&&k.lords[0])k.lords.forEach((l,i)=>{l.ruler=i===0})}
const API={homes,homeOf,adopt,withoutPlayer,KIN};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Home=API;
})(typeof globalThis!=='undefined'?globalThis:this);
