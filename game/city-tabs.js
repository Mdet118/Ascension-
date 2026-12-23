// City tabs (owner choice 2026-12-19: bring the live game's city tabs over: Build, Kingdom, Citizens, Army, Economy).
// Pure code, no screen: turns the kingdom state (game/economy.js) into the rows each tab shows. Numbers marked GUESS mirror the economy module.
(function(root){
'use strict';
const HOUR=3600;
const TABS=[['build','\u{1F528}','Build'],['citizens','\u{1F465}','Citizens'],['army','\u2694','Army'],['economy','\u{1FA99}','Economy'],['kingdom','\u{1F451}','Kingdom']];
// Economy tab: one row per resource. etaSec is seconds until the store is full (gaining) or empty (losing); gold has no store cap.
function economyRows(E,k){const r=E.rates(k),cap=E.storage(k);
  return E.RES.map(x=>{const stock=Math.floor(k.res[x]),rate=r[x],capped=x!=='gold',full=capped&&stock>=cap;
    let status='steady',eta=null;
    if(rate<-1e-9){eta=stock/(-rate)*HOUR;status=stock<=0?'empty':eta<6*HOUR?'running out':'falling'}
    else if(rate>1e-9){if(capped){if(full)status='full';else{eta=(cap-stock)/rate*HOUR;status='rising'}}else status='rising'}
    else status=full?'full':'steady';
    return{res:x,stock,rate,cap:capped?cap:null,fill:capped?Math.min(1,stock/cap):null,status,etaSec:eta}})}
const moodWord=m=>m>=.95?'Cheerful':m>=.8?'Content':m>=.6?'Uneasy':m>=.4?'Unhappy':'Angry';
// Citizens tab: people against housing, mood and the tax trade-off, with plain advice.
function citizens(E,k){const housing=E.housing(k),cap=housing+10,pop=Math.min(cap,k.pop!=null?k.pop:cap),m=E.morale(k),mult=E.moraleMult(k),tax=k.tax,
    civ=(k.tech&&k.tech.Civics)||0,taxGold=tax*pop*24*(1+((k.posts&&k.posts.treasurer&&k.posts.treasurer.v)||0)+(E.LEARN?E.LEARN.Commerce*((k.tech&&k.tech.Commerce)||0):0)),penalty=Math.max(0,tax-.2)*(0.9-.06*civ),advice=[];
  if(pop>=cap)advice.push('Every home is full. Build Houses so the town can grow.');
  if(m<.6)advice.push('Mood is low and trims output by '+Math.round((1-mult)*100)+'%. Lower the tax, or build a Well or Garden.');
  else if(m<.8)advice.push('Your people are uneasy. A Well, a Garden or a lower tax lifts the mood.');
  if(penalty>.25)advice.push('The tax costs '+Math.round(penalty*100)+' points of mood. Gold from tax: '+Math.round(taxGold)+' an hour.');
  if(E.rates(k).food<0)advice.push('Food is falling; the people and soldiers eat more than the farms grow.');
  if(!advice.length)advice.push('Your people are doing well.');
  return{pop,housing,cap,mood:m,moodPct:Math.round(m*100),moodWord:moodWord(m),outputPct:Math.round(mult*100),tax,taxPct:Math.round(tax*100),taxGold,taxPenalty:penalty,advice}}
// Build tab: what is under construction (soonest first), builders, and what each building costs now.
function buildQueue(E,k){const items=[];for(const b of E.allBuildings(k))if(b.remaining>0&&!b.quick)items.push({name:b.building,tier:b.pending||b.level||1,remaining:b.remaining,upgrade:!!b.pending});
  items.sort((a,b)=>a.remaining-b.remaining);return{items,builders:E.builders(k),busy:items.length}}
function catalog(E,k){const all=E.allBuildings(k),out=[];
  for(const name of Object.keys(E.BUILDINGS)){if(name==='Hall')continue;const done=all.filter(b=>b.building===name&&!(b.remaining>0)).length,going=all.filter(b=>b.building===name&&b.remaining>0).length,cost=E.costOf(name,1);
    let lack=null;for(const r in cost)if(k.res[r]<cost[r]){lack='Needs '+(cost[r]-Math.floor(k.res[r]))+' more '+r;break}
    out.push({name,done,going,cost,affordable:!lack,lack})}
  return out}
// Army tab: soldiers by place and the training queue.
function army(E,k){const res=k.reserve||{},q=(k.training||[]).map(t=>({type:t.type,count:t.count,left:Math.max(0,t.count*t.per-t.prog)/E.trainSpeed(k)}));
  const total=E.soldierCount(k);return{barracks:E.barracksTier(k),inKeep:res,fielded:k.fielded||0,total,queue:q,queued:E.queued(k),cap:E.queueCap(k),upkeep:{food:total*.25,gold:total*.12},unpaid:k.unpaid||0}}
// Tab badges: something the player should look at without opening each tab. text '' means none; level 'warn' (red) or 'info' (green).
function badges(E,k){const out={build:{text:'',level:''},citizens:{text:'',level:''},army:{text:'',level:''},economy:{text:'',level:''},kingdom:{text:'',level:''}};
  const q=buildQueue(E,k),idle=Math.max(0,q.builders-q.busy);if(idle>0&&catalog(E,k).some(c=>c.affordable))out.build={text:String(idle),level:'info'};
  const z=citizens(E,k);if(z.moodPct<60||z.pop>=z.cap)out.citizens={text:'!',level:'warn'};
  const a=army(E,k);if(a.unpaid>0||(a.total>0&&E.rates(k).food<0&&k.res.food<=0))out.army={text:'!',level:'warn'};else if(a.queue.length)out.army={text:String(a.queued),level:'info'};
  const bad=economyRows(E,k).some(r=>r.status==='empty'||r.status==='running out');if(bad)out.economy={text:'!',level:'warn'};
  return out}
// Trade section of the Economy tab (wires ChatGPT's market.js + adapt-market.js). A hub is open to you when you own it or one of your
// armies stands within 4 cells of it, and you hold a finished Warehouse. Quotes come from AdaptMarket.quote (5% handling fee, GUESS).
const TRADE_KEYS=['food','wood','stone','iron'],TRADE_LOTS=[10,50];
function hubAccess(places,armies){const out=[];for(const p of places){if(p.kind!=='hub')continue;
  if(p.owner==='you')out.push({hub:p,why:'yours'});else if(armies.some(a=>a.owner==='you'&&Math.hypot(a.x-p.x,a.y-p.y)<=4))out.push({hub:p,why:'army'})}return out}
function tradeRows(AM,M,E,k,hub){const rows=[],book=(k.marketBooks&&k.marketBooks[hub.id])||null;
  for(const key of TRADE_KEYS){const stock=book?book.stock[key]:100,price=M.price({id:hub.id,stock:{[key]:stock},demand:{[key]:100}},key),cells=[];
    for(const side of['buy','sell'])for(const n of TRADE_LOTS){const q=AM.quote(k,hub,side,key,n,false);cells.push({side,n,ok:!!q,gross:q?q.gross:0,fee:q?q.fee:0,net:q?(side==='buy'?-(q.gross+q.fee):q.gross-q.fee):0})}
    rows.push({key,stock,price:Math.round(price*10)/10,cells})}
  return{rows,gold:book?book.gold:2000,warehouse:E.allBuildings(k).some(t=>['Warehouse','Market'].includes(t.building)&&!(t.remaining>0))}}
// Rank line of the Kingdom tab: current title, points, and how many more for the next rank (wires renown.js; K.renownLedger holds the points).
function renownInfo(R,k){const points=Math.max(0,Math.floor((k.renownLedger&&k.renownLedger.points)||0)),r=R.rank(points),nx=R.ranks.find(x=>x.threshold>points);
  return{points,title:r.title,next:nx?nx.title:null,need:nx?nx.threshold-points:0,retinueSlots:r.retinueSlots,influence:r.influence}}
const CityTabs={renownInfo,hubAccess,tradeRows,TRADE_KEYS,TRADE_LOTS,TABS,economyRows,citizens,buildQueue,catalog,army,badges,moodWord};
if(typeof module!=='undefined'&&module.exports)module.exports=CityTabs;else root.CityTabs=CityTabs;
})(typeof globalThis!=='undefined'?globalThis:this);
