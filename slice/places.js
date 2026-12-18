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
const Places={KINDS,AFTER_CAPTURE,UNREST,init,tick,capture,damage,influence,ownerAt,supplyAt};
if(typeof module!=='undefined'&&module.exports)module.exports=Places;else root.Places=Places;
})(typeof window!=='undefined'?window:globalThis);
