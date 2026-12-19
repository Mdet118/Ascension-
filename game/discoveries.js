// Things to find on the map (design doc: monsters and "other life"). Pure code: no screen, no clock.
//   Monster dens: guarded loot. The pack is stronger the farther the den is from your castle. Beat it and the loot is yours;
//   the den then refills slowly (loot is worth the share of its strength it had come back to), so the same den can be farmed.
//   Ruins: nobody guards them. Park an army beside one and it searches them once for loot.
// Both are placed from the world seed, so a given world always has the same ones, and both hide in the fog until scouted.
// Every number marked GUESS is a first guess to tune in play.
(function(root){
'use strict';
const DEN_COUNT=7,RUIN_COUNT=8;                         // GUESS
const MIN_FROM_CASTLE=16,TIER_STEP=20,MAX_TIER=4;       // a den/ruin is at least 16 cells out; one tier per 20 cells farther
const DEN_GAP=12,RUIN_GAP=9,PLACE_GAP=11;               // spacing from each other and from towns, villages and camps
const REGROW=.0016;                                      // GUESS: den strength regained per 10 s, as a share of full (about 1.7 real hours to full)
const WORTH_AGAIN=.5;                                    // a cleared den counts as ready (visible timer ends) at half strength
const DEN_BASE=34,DEN_PER_TIER=26;                       // GUESS: pack size 60 near the castle up to about 140 at the edge
const NAMES={forest:'Wolf den',hills:'Bear cave',mountain:'Troll hollow',swamp:'Bog lair',desert:'Scorpion nest',plains:'Boar warren',badlands:'Drake roost',tundra:'Frost lair',snow:'Frost lair'};
const FIRST=['Old','Grey','Lost','Hollow','Broken','Sunken','Silent','Mossy'],LAST={ruin:['Watchtower','Chapel','Shrine','Barrow','Bridgehead','Outpost','Hall']};
const SEARCH_RADIUS=2.2;                                 // an army this close (and not marching) searches a ruin

const lootOf=(kind,tier,r)=>{const t=tier,j=()=>.85+r()*.3;                            // GUESS: gold with iron/stone; dens pay more iron, ruins more stone
  return kind==='den'?{gold:Math.round(70*t*j()),iron:Math.round(22*t*j()),food:Math.round(40*t*j())}
                     :{gold:Math.round(55*t*j()),stone:Math.round(45*t*j()),iron:Math.round(12*t*j()),wood:Math.round(30*t*j())}};
const tierAt=d=>Math.max(1,Math.min(MAX_TIER,1+Math.floor((d-MIN_FROM_CASTLE)/TIER_STEP)));
const strengthOf=tier=>DEN_BASE+DEN_PER_TIER*tier;

// w: the world, T: Terrain, castle: {x,y}, taken: [{x,y}] places that exist already. Returns {dens, ruins}.
function generate(w,T,castle,taken,seed){const N=w.N,R=T.rng((seed==null?w.seed:seed)*7919+13),dens=[],ruins=[],all=taken.map(p=>({x:p.x,y:p.y,gap:PLACE_GAP}));
  const biomeAt=(x,y)=>T.NAMES[w.biome[y*N+x]];
  const okCell=(x,y,gap)=>{if(x<3||y<3||x>N-4||y>N-4)return false;if(T.cellSpeed(w,x,y)<=0)return false;const b=biomeAt(x,y);if(b==='ocean'||b==='river')return false;
    for(const o of all)if(Math.hypot(o.x-x,o.y-y)<Math.max(gap,o.gap))return false;return true};
  const lab=T.regions(w),home=lab[castle.y*N+castle.x],reachable=(x,y)=>T.cellSpeed(w,x,y)>0&&lab[y*N+x]===home;   // same land region as the castle = a path exists (cheaper than a search per cell)
  const place=(list,count,gap,make)=>{let tries=0;while(list.length<count&&tries++<4000){const x=3+Math.floor(R()*(N-6)),y=3+Math.floor(R()*(N-6)),d=Math.hypot(x-castle.x,y-castle.y);
      if(d<MIN_FROM_CASTLE||!okCell(x,y,gap)||!reachable(x,y))continue;list.push(make(x,y,d));all.push({x,y,gap})}};
  const AREA=(N/128)*(N/128);   // counts were set for a 128 x 128 map
  place(dens,Math.round(DEN_COUNT*AREA),DEN_GAP,(x,y,d)=>{const tier=tierAt(d),b=biomeAt(x,y),max=Math.round(strengthOf(tier)*(.92+R()*.16));
    return{id:'den-'+(dens.length+1),kind:'den',x,y,owner:'neutral',name:NAMES[b]||'Beast lair',tier,max,garrison:max,loot:lootOf('den',tier,R),cleared:0,clearedAt:null,unrest:0}});
  place(ruins,Math.round(RUIN_COUNT*AREA),RUIN_GAP,(x,y,d)=>{const tier=tierAt(d);
    return{id:'ruin-'+(ruins.length+1),kind:'ruin',x,y,tier,name:FIRST[Math.floor(R()*FIRST.length)]+' '+LAST.ruin[Math.floor(R()*LAST.ruin.length)],loot:lootOf('ruin',tier,R),searched:false}});
  return{dens,ruins}}

// a den beaten at `share` of its strength (0..1) pays that share of its loot; the den is emptied and refills over time
function clearDen(den,time){const share=Math.max(0,Math.min(1,den.max>0?den.garrison/den.max:0)),pay={};
  for(const k in den.loot){const v=Math.round(den.loot[k]*share);if(v>0)pay[k]=v}
  den.garrison=0;den.cleared=(den.cleared||0)+1;den.clearedAt=time;return{share,pay}}
// seconds until a cleared den is back to the point where it is worth fighting again (0 = ready)
function refillSeconds(den,regrow){const k=regrow==null?REGROW:regrow,need=den.max*WORTH_AGAIN-den.garrison;return need<=0?0:Math.ceil(need/(den.max*k/10))}
// the loot of a ruin, once; false if it was already searched
function searchRuin(ruin){if(ruin.searched)return false;ruin.searched=true;return Object.assign({},ruin.loot)}
function ruinNear(ruins,x,y){return ruins.find(r=>!r.searched&&Math.hypot(r.x-x,r.y-y)<SEARCH_RADIUS)||null}

const Discoveries={DEN_COUNT,RUIN_COUNT,REGROW,WORTH_AGAIN,SEARCH_RADIUS,MAX_TIER,tierAt,strengthOf,generate,clearDen,refillSeconds,searchRuin,ruinNear};
if(typeof module!=='undefined'&&module.exports)module.exports=Discoveries;else root.Discoveries=Discoveries;
})(typeof globalThis!=='undefined'?globalThis:this);
