// Dens and ruins: placement from the seed, strength by distance, loot, refill, search.
const T=require('../slice/terrain.js'),D=require('../game/discoveries.js'),Places=require('../slice/places.js');let n=0;
const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);n++};
const w=T.generate(7,128),castle={x:45,y:71},taken=[castle,{x:76,y:61},{x:25,y:41},{x:97,y:38},{x:74,y:90},{x:54,y:102}];
const a=D.generate(w,T,castle,taken),b=D.generate(w,T,castle,taken);
ok(JSON.stringify(a)===JSON.stringify(b),'the same world always gets the same dens and ruins');
ok(a.dens.length>=5&&a.dens.length<=D.DEN_COUNT&&a.ruins.length>=5&&a.ruins.length<=D.RUIN_COUNT,'a handful of each ('+a.dens.length+' dens, '+a.ruins.length+' ruins)');
const ids=[...a.dens,...a.ruins].map(x=>x.id);ok(new Set(ids).size===ids.length,'ids are unique and stable');
const c=D.generate(T.generate(11,128),T,castle,taken);ok(JSON.stringify(c)!==JSON.stringify(a),'another world gets different ones');
const all=[...a.dens,...a.ruins];
for(const o of all){ok(T.cellSpeed(w,o.x,o.y)>0,o.id+' stands on walkable land');ok(Math.hypot(o.x-castle.x,o.y-castle.y)>=16,o.id+' is out from the castle');
  ok(!taken.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<11),o.id+' keeps away from places');ok(!!T.findPath(w,castle,{x:o.x,y:o.y}),o.id+' can be reached on foot')}
for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)ok(Math.hypot(all[i].x-all[j].x,all[i].y-all[j].y)>=9,'dens and ruins keep apart');
// strength and loot grow with distance from the castle
ok(D.tierAt(16)===1&&D.tierAt(36)===2&&D.tierAt(56)===3&&D.tierAt(200)===D.MAX_TIER&&D.tierAt(5)===1,'tier by distance');
ok(D.strengthOf(4)>D.strengthOf(1)*1.8,'far dens are much stronger');
for(const d of a.dens){ok(d.tier===D.tierAt(Math.hypot(d.x-castle.x,d.y-castle.y)),d.id+' tier matches its distance');ok(d.max>=D.strengthOf(d.tier)*.9&&d.max<=D.strengthOf(d.tier)*1.1,d.id+' pack size near its tier');ok(d.garrison===d.max&&d.owner==='neutral'&&d.loot.gold>0,d.id+' starts full with loot')}
const lo=D.generate(w,T,castle,taken).dens.filter(d=>d.tier===1)[0],hi=a.dens.filter(d=>d.tier>=3)[0];
if(lo&&hi)ok(hi.loot.gold>lo.loot.gold*1.8&&hi.max>lo.max,'risk and reward rise together');
ok(a.dens.every(d=>!!d.name)&&a.ruins.every(r=>!!r.name),'everything has a name');
// places.js knows dens (garrison, regrow, battle layout without walls) and never colours territory
ok(Places.KINDS.den&&Places.KINDS.den.regrow>0,'Places has a den kind');
{const den=Object.assign({},a.dens[0]);Places.init(den);ok(den.max===a.dens[0].max,'init keeps the den\'s own strength');
  const l=Places.layout(den);ok(l.length>0&&l.every(r=>r.t==='rock'),'a den battle is fought in the open among rocks');
  ok(Places.influence([den],den.x,den.y).total===0,'a neutral den holds no territory')}
// clearing and refilling
{const den=Object.assign({},a.dens[0]),t0=D.refillSeconds(den);ok(t0===0,'a full den is ready');
  const r=D.clearDen(den,100);ok(r.share===1&&r.pay.gold===den.loot.gold&&den.garrison===0&&den.cleared===1&&den.clearedAt===100,'beating a full den pays the whole loot and empties it');
  const wait=D.refillSeconds(den);ok(wait>1800&&wait<3*3600,'a cleared den takes a while to refill ('+Math.round(wait/60)+' min)');
  Places.init(den);Places.tick([den],wait);ok(den.garrison>=den.max*.5-1&&D.refillSeconds(den)<=1,'ticking the places refills it by the same clock');
  const half=Object.assign({},a.dens[0]);half.garrison=half.max*.5;const r2=D.clearDen(half,5);ok(Math.abs(r2.share-.5)<1e-9&&r2.pay.gold===Math.round(half.loot.gold*.5),'a half-refilled den pays half');
  const dead=Object.assign({},a.dens[0]);dead.garrison=0;ok(Object.keys(D.clearDen(dead,1).pay).length===0,'an empty den pays nothing')}
// searching ruins
{const rs=a.ruins.map(r=>Object.assign({},r)),r=rs[0];
  ok(D.ruinNear(rs,r.x+1,r.y)===r&&D.ruinNear(rs,r.x+5,r.y+5)===null,'an army beside a ruin finds it, far away does not');
  const loot=D.searchRuin(r);ok(loot&&loot.gold>0&&r.searched,'searching pays loot');ok(D.searchRuin(r)===false,'a ruin can be searched once');ok(D.ruinNear(rs,r.x,r.y)===null,'a searched ruin is no longer offered')}
console.log('game-discoveries: '+n+' checks passed');
