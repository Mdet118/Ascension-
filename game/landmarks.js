// Map completion 7z-1: more places and resource sites for the 128 x 128 map. Pure code: no screen, no clock.
//   Extra places (ordinary villages, trade hubs, a town, bandit camps) use the normal place kinds, so capture, cities,
//   rival expansion and bandit patrols all work on them with no special cases.
//   Resource sites: iron deposits (mountain, hills, badlands) and harbors (on the coast). Nobody guards them. Park an army
//   beside one to claim it; a claimed site pays every hour for as long as you hold it. A rival army parked beside it for
//   RAID_SECONDS takes it from you, and you take it back the same way.
// Placed from the world seed, so a given world always has the same ones. Numbers marked GUESS are first guesses to tune in play.
(function(root){
'use strict';
const IRON_COUNT=7,HARBOR_COUNT=4;                          // GUESS
const EXTRA={village:5,hub:1,town:1,camp:2};                // GUESS: extra places on top of the six starting places
const MIN_FROM_CASTLE=16,SITE_GAP=14,PLACE_GAP=11,CAMP_GAP=18;
const CLAIM_RADIUS=2.2,RAID_SECONDS=20,TIER_STEP=22,MAX_TIER=4;
// income per real hour at tier 1; a tier-t site pays t times this (tier rises with distance from the castle)
const PAYS={iron:{iron:20},harbor:{gold:12,food:18}};       // GUESS
const IRON_BIOMES={mountain:1,hills:1,badlands:1},NAMES={iron:['Ironvein','Red Seam','Blackrock','Deep Lode','Ember Pit','Cinder Cut','Slate Dig','Rustwater','Hammerfall','Old Shaft','Magpie Seam','Coldiron','Pit of Horns','Greyledge','Bellbottom','Oxblood','Stonejaw','Low Drift','Kestrel Cut','Widows Lode'],harbor:['Gull Cove','Saltmoor Quay','Tern Landing','Driftwood Pier','Lantern Wharf','Herring Steps','Broken Mast','Seal Rock','Quiet Water','Cormorant Quay','Net Loft','Ebb Landing']};
const VNAMES=['Thornby','Ashmere','Wickham','Harrow','Elderwick','Fenwick','Oakley','Marlow','Stonebridge','Dunmore'],TNAMES=['Highmarch','Kingsford'],HNAMES=['Crossroads Market','Wayfarers Rest','Pedlars Cross','Kings Fair','Copper Bazaar','Old Tollhouse','Wagonyard','Salters Halt','Drovers Market','Lantern Fair'],
  CNAMES=['Raider hideout','Cutthroat camp','Outlaw den','Broken Oar camp','Redhand hideout','Gallows den','Crows Rest camp','Deserters camp','Wolfshead den','Black Kettle camp','Nettle hideout','Dry Bones den','Smugglers camp','Hollow Hill den','Two Knives camp','Ragged Banner hideout','Toll Robbers den','Masterless camp'];
const tierAt=d=>Math.max(1,Math.min(MAX_TIER,1+Math.floor((d-MIN_FROM_CASTLE)/TIER_STEP)));

// w: the world, T: Terrain, castle: {x,y}, taken: [{x,y}] everything placed already (places, dens, ruins). Returns {places, nodes}.
function generate(w,T,castle,taken,seed){const N=w.N,R=T.rng((seed==null?w.seed:seed)*104729+29),places=[],nodes=[],all=taken.map(p=>({x:p.x,y:p.y,gap:PLACE_GAP}));
  const B=(x,y)=>T.NAMES[w.biome[y*N+x]];
  const lab=T.regions(w),home=lab[castle.y*N+castle.x],reachable=(x,y)=>T.cellSpeed(w,x,y)>0&&lab[y*N+x]===home;   // same land region as the castle = a path exists (cheaper than a search per cell)
  const free=(x,y,gap)=>{if(x<3||y<3||x>N-4||y>N-4||T.cellSpeed(w,x,y)<=0)return false;for(const o of all)if(Math.hypot(o.x-x,o.y-y)<Math.max(gap,o.gap))return false;return true};
  const nearOcean=(x,y)=>{for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const a=x+i,b=y+j;if(a>=0&&b>=0&&a<N&&b<N&&B(a,b)==='ocean')return true}return false};
  const spot=(okB,gap,extra)=>{for(let t=0;t<5000;t++){const x=3+Math.floor(R()*(N-6)),y=3+Math.floor(R()*(N-6)),d=Math.hypot(x-castle.x,y-castle.y);
      if(d<MIN_FROM_CASTLE||!okB(B(x,y))||!free(x,y,gap)||(extra&&!extra(x,y))||!reachable(x,y))continue;all.push({x,y,gap});return{x,y,d}}return null};
  const kinds=[['hub',HNAMES],['town',TNAMES],['village',VNAMES],['camp',CNAMES]],used={};
  const AREA=(N/128)*(N/128),cnt=k=>Math.round(k*AREA);   // counts were set for a 128 x 128 map; a bigger map gets proportionally more
  for(const[kind,names]of kinds){if(N>256&&(kind==='village'||kind==='town'))continue;   // a big world gets its villages and towns from the lore (game/world-plan.js)
    for(let i=0;i<cnt(EXTRA[kind]);i++){const gap=kind==='camp'?CAMP_GAP:PLACE_GAP,s=spot(kind==='camp'?(b=>b==='forest'||b==='hills'):(b=>b==='plains'),gap);if(!s)continue;
    used[kind]=(used[kind]||0)+1;
    places.push({id:'extra-'+kind+'-'+used[kind],kind,x:s.x,y:s.y,owner:kind==='camp'?'bandit':'neutral',name:names[(used[kind]-1)%names.length]})}}
  const nIron=cnt(IRON_COUNT);for(let i=0;i<nIron;i++){const s=spot(b=>IRON_BIOMES[b],SITE_GAP);if(!s)break;const tier=tierAt(s.d);
    nodes.push({id:'iron-'+(nodes.length+1),kind:'iron',x:s.x,y:s.y,tier,name:NAMES.iron[i%NAMES.iron.length]+' deposit',owner:'neutral',claimT:0})}
  for(let i=0;i<cnt(HARBOR_COUNT);i++){const s=spot(b=>b==='coast',SITE_GAP,nearOcean);if(!s)break;const tier=tierAt(s.d);
    nodes.push({id:'harbor-'+(nodes.filter(n=>n.kind==='harbor').length+1),kind:'harbor',x:s.x,y:s.y,tier,name:NAMES.harbor[i%NAMES.harbor.length]+' harbor',owner:'neutral',claimT:0})}
  return{places,nodes}}

// income per real hour of one site (a neutral or rival-held site pays nothing)
function pays(node){const p=PAYS[node.kind]||{},o={};for(const r in p)o[r]=p[r]*(node.tier||1);return o}
function rates(nodes,owner){const o={};for(const n of nodes)if(n.owner===owner){const p=pays(n);for(const r in p)o[r]=(o[r]||0)+p[r]}return o}
// who stands beside a site: `armies` are {owner,x,y,path,prog,count}; only armies that have stopped count
const stopped=a=>!a.path||(a.prog&&a.prog.done);
function visitors(node,armies){return armies.filter(a=>a.count>0&&stopped(a)&&Math.hypot(a.x-node.x,a.y-node.y)<CLAIM_RADIUS)}
// one step of dt seconds: a lone side beside a site works toward taking it. Neutral sites are taken at once (no guards);
// a held site falls only after RAID_SECONDS of the other side standing there. Returns [{node,from,to}] for each change.
function tick(nodes,armies,dt,ownerOf){const out=[];
  for(const n of nodes){const here=visitors(n,armies),sides=[...new Set(here.map(a=>ownerOf?ownerOf(a):a.owner))];
    if(sides.length!==1){n.claimT=sides.length>1?n.claimT:Math.max(0,(n.claimT||0)-dt);continue}
    const s=sides[0];if(s===n.owner){n.claimT=0;continue}
    if(n.owner==='neutral'){out.push({node:n,from:n.owner,to:s});n.owner=s;n.claimT=0;continue}
    n.claimT=(n.claimT||0)+dt;if(n.claimT>=RAID_SECONDS){out.push({node:n,from:n.owner,to:s});n.owner=s;n.claimT=0}}
  return out}
function nodeAt(nodes,x,y,r){return nodes.find(n=>Math.hypot(n.x-x,n.y-y)<(r||2.4))||null}

const Landmarks={MAX_TIER,IRON_COUNT,HARBOR_COUNT,EXTRA,CLAIM_RADIUS,RAID_SECONDS,PAYS,tierAt,generate,pays,rates,visitors,tick,nodeAt};
if(typeof module!=='undefined'&&module.exports)module.exports=Landmarks;else root.Landmarks=Landmarks;
})(typeof globalThis!=='undefined'?globalThis:this);
