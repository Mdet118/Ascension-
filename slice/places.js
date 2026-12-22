// Places, garrisons, capture and territory. Pure logic: no DOM, no wall clock (the sim clock drives it).
(function(root){
const KINDS={ // garrison = full strength, radius = territory reach in map cells
  castle:{label:'Castle',garrison:200,radius:13,regrow:.06},
  city:{label:'City',garrison:160,radius:14,regrow:.06},
  fort:{label:'Castle',garrison:95,radius:10,regrow:.05},   // a lore castle: small, high walls, soldiers and few townsfolk
  town:{label:'Town',garrison:80,radius:11,regrow:.05},
  village:{label:'Village',garrison:40,radius:8,regrow:.04},
  hub:{label:'Trade hub',garrison:60,radius:9,regrow:.04},
  camp:{label:'Bandit camp',garrison:60,radius:5,regrow:.05},
  den:{label:'Monster den',garrison:60,radius:0,regrow:.0016}};   // dens keep their own strength (p.max) and hold no territory
const AFTER_CAPTURE=.15,UNREST=30; // garrison fraction after capture; seconds of unrest
// Every place trains defenders over time (neutral ones too) up to its kind's full strength.
function init(p){const k=KINDS[p.kind];p.max=p.kind==='den'&&p.max>0?p.max:k.garrison;if(p.garrison==null)p.garrison=k.garrison;p.unrest=p.unrest||0;return p}
function tick(places,dt){for(const p of places){const k=KINDS[p.kind];if(!k)continue;if(p.max==null)init(p);
  if(p.garrison<p.max)p.garrison=Math.min(p.max,p.garrison+p.max*k.regrow*dt/10);if(p.unrest>0)p.unrest=Math.max(0,p.unrest-dt)}}
// A place changes hands only by beating its garrison in battle. The new owner starts with a small garrison that regrows.
function capture(p,newOwner){p.owner=newOwner;p.garrison=Math.max(1,Math.round(p.max*AFTER_CAPTURE));p.unrest=UNREST;return p}
function damage(p,n){p.garrison=Math.max(0,p.garrison-n);return p.garrison<1}
// Soft territory: each place pulls with radius/distance. Where two zones touch they meet in the middle of their radii,
// and the border is a smooth gradient of that pull, not a grid edge.
function influence(places,x,y){const by={};let total=0;for(const p of places){const k=KINDS[p.kind];if(!k||p.owner==='neutral')continue;
  const d=Math.hypot(p.x-x,p.y-y),v=Math.pow(k.radius/Math.max(.5,d),2.2);by[p.owner]=(by[p.owner]||0)+v;total+=v}return{by,total}}
function ownerAt(places,x,y){const{by}=influence(places,x,y);let best=null,bv=0;for(const o in by)if(by[o]>bv){bv=by[o];best=o}return bv>=1?best:null}
// Supply and healing: 1.5x on your own land, about 0.5x in enemy land, 1x elsewhere.
function supplyAt(places,owner,x,y){const o=ownerAt(places,x,y);return o==null?1:o===owner?1.5:.5}
// Spacing: no place sits on top of another. A bandit camp keeps further away from everything than other places do.
const GAP={camp:18,other:12};
function tooClose(list,x,y,kind){const g=kind==='camp'?GAP.camp:GAP.other;return list.some(p=>Math.hypot(p.x-x,p.y-y)<Math.max(g,p.kind==='camp'?GAP.camp:0))}
// The battle map of a place (a 40x24 field; you attack from the left, the garrison holds the right). Walls, towers, houses and tents
// are blocks that really stop movement and melee; the gate is the gap in the wall. Same place, same layout, every time.
function hash(str){let h=2166136261;for(const c of String(str))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
function layout(p,W=40,H=24){const blocks=[],r=(()=>{let a=hash(p.id||p.name||p.kind);return()=>((a=Math.imul(a^a>>>15,2246822519)>>>0)/4294967296)})();
  const add=(t,x,y,w,h,open)=>blocks.push({t,x,y,w,h,open}),gate=H/2,gw=4,stone=p.kind!=='village'&&p.kind!=='camp';
  const x0=15,x1=38.5,y0=1.5,y1=22.5,T=1.2; // the walled compound, like the city view: gate in the wall facing the attackers (west)
  if(p.kind==='camp'){for(let y=0;y<H;y+=1.6){if(Math.abs(y+.8-gate)<2.4)continue;add('stake',x0+3,y,.8,1.6)}
    [[.78,.24],[.93,.26],[.78,.76],[.93,.74],[.86,.5]].forEach(([hx,hy])=>add('tent',W*hx-1,H*hy-1,2.2,2.2));return blocks}
  if(p.kind==='den'){const R=r;for(let i=0;i<9;i++){const s=1.4+R()*1.6;add('rock',6+R()*(W-12),2+R()*(H-4),s,s*.8,true)}return blocks}   // an open lair: scattered rocks, no walls
  const wt=stone?'wall':'palisade';
  add(wt,x0,y0,x1-x0,T);add(wt,x0,y1-T,x1-x0,T);add(wt,x1-T,y0,T,y1-y0);               // north, south, east walls
  add(wt,x0,y0,T,gate-gw/2-y0);add(wt,x0,gate+gw/2,T,y1-gate-gw/2);                      // west wall with the gate gap
  add('gate',x0-.3,gate-gw/2-.4,1.8,.8,true);add('gate',x0-.3,gate+gw/2-.4,1.8,.8,true);  // gate posts (decor)
  for(const[cx,cy]of[[x0,y0],[x1,y0],[x0,y1],[x1,y1]])add('tower',cx-1.2,cy-1.2,2.4,2.4);  // corner watch houses
  add('road',x0,gate-.8,x1-x0-4.4,1.6,true);add('road',27.4,y0+2,1.2,y1-y0-4,true);       // the main road and a cross street
  add('well',26.4,gate+1.4,1.4,1.4,true);
  add('keep',34,gate-2,3.6,4);                                                              // the town hall/keep: where the townsfolk run
  const xs=[17.2,21.8,31.2],slots=[];
  for(const x of xs)slots.push([x,3.4],[x,15.6]);
  const want={village:4,fort:3,hub:5,town:6,castle:6,city:6}[p.kind]||5;
  if(p.kind==='town'||p.kind==='city'||p.kind==='castle'){add('house',34.4,3.6,2.2,1.9);add('house',34.4,18.4,2.2,1.9)}
  if(p.kind==='city'){add('house',34.4,7,2.2,1.9);add('house',34.4,15.2,2.2,1.9)}
  slots.slice(0,want).forEach(([sx,sy],i)=>{add('plot',sx,sy,4.2,4.2,true);const k=r();
    if(k<.3)add('farm',sx+.4,sy+.4,3.4,3.4,true);else add('house',sx+1,sy+1.1,2.2,1.9)});
  return blocks}
const Places={GAP,tooClose,layout,KINDS,AFTER_CAPTURE,UNREST,init,tick,capture,damage,influence,ownerAt,supplyAt};
if(typeof module!=='undefined'&&module.exports)module.exports=Places;else root.Places=Places;
})(typeof window!=='undefined'?window:globalThis);
