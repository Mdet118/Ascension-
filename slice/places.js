// Places, garrisons, capture and territory. Pure logic: no DOM, no wall clock (the sim clock drives it).
(function(root){
const KINDS={ // garrison = full strength, radius = territory reach in map cells
  castle:{label:'Castle',garrison:200,radius:13,regrow:.06},
  city:{label:'City',garrison:160,radius:14,regrow:.06},
  town:{label:'Town',garrison:80,radius:11,regrow:.05},
  village:{label:'Village',garrison:40,radius:8,regrow:.04},
  hub:{label:'Trade hub',garrison:60,radius:9,regrow:.04},
  camp:{label:'Bandit camp',garrison:60,radius:5,regrow:.05}};
const AFTER_CAPTURE=.15,UNREST=30; // garrison fraction after capture; seconds of unrest
// Every place trains defenders over time (neutral ones too) up to its kind's full strength.
function init(p){const k=KINDS[p.kind];p.max=k.garrison;if(p.garrison==null)p.garrison=k.garrison;p.unrest=p.unrest||0;return p}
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
  const add=(t,x,y,w,h,open)=>blocks.push({t,x,y,w,h,open}),stone=p.kind==='castle'||p.kind==='city'||p.kind==='town'||p.kind==='hub',wx=W*.66,gate=H/2,gw=4;
  if(p.kind!=='camp'){ // farms outside the gate (you can cross them), then the walled streets and the keep
    add('farm',wx-12,1,9,5,true);add('farm',wx-12,18,9,5,true);if(p.kind!=='village')add('farm',wx-6,7.2,4.5,2.4,true);add('farm',wx-6,14.4,4.5,2.4,true)}
  if(stone){add('wall',wx,0,1.4,gate-gw/2);add('wall',wx,gate+gw/2,1.4,H-gate-gw/2);add('tower',wx-1.2,gate-gw/2-3.2,3.8,3.2);add('tower',wx-1.2,gate+gw/2,3.8,3.2)}
  else for(let y=0;y<H;y+=1.6){if(Math.abs(y+.8-gate)<2.4)continue;add('stake',wx,y,.8,1.6)} // villages and camps: a wooden palisade
  if(p.kind==='camp'){[[.78,.24],[.93,.26],[.78,.76],[.93,.74],[.86,.5]].forEach(([hx,hy])=>add('tent',W*hx-1,H*hy-1,2.2,2.2));return blocks}
  add('keep',36,gate-2,3.6,4);                  // the keep: where the townsfolk run and the last defenders hold
  const cols=[W*.74,W*.94],rows=p.kind==='city'?[2.2,7.6,15.4,20.6]:[2.6,8.4,15.6,21];
  cols.forEach((cx,ci)=>rows.forEach(ry=>{if(p.kind==='village'&&r()<.35)return;if(p.kind!=='city'&&r()<.15)return;add('house',cx-1.3+r()*.6,ry-1.1+r()*.5,2.6,2.2)}));
  if(p.kind==='city')add('house',W*.835,gate-1.1,2.6,2.2);
  return blocks}
const Places={GAP,tooClose,layout,KINDS,AFTER_CAPTURE,UNREST,init,tick,capture,damage,influence,ownerAt,supplyAt};
if(typeof module!=='undefined'&&module.exports)module.exports=Places;else root.Places=Places;
})(typeof window!=='undefined'?window:globalThis);
