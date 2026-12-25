// Fog of war for the redesign. Pure code (no screen, no clock): three states per map cell.
//   0 never seen (hidden), 1 seen before (terrain and places remembered, no live units), 2 in sight right now.
// Sight comes from your armies and the places you hold. Standing high gives a longer view (a cheap stand-in for
// line of sight: hills and mountains see further, valleys less). Numbers marked GUESS are first guesses to tune in play.
(function(root){
'use strict';
const SIGHT={castle:15,fort:14,town:13,village:12,hub:12,camp:7,army:10};  // GUESS: radius in map cells (raised 2026-12-19 at the owner's request: see further into the mist)
const HIGH_BONUS=.9,HIGH_FROM=.65;                                // GUESS: +90% radius per 1.0 of elevation above 0.65 (elev runs 0..1.2, plains about 0.58, hills 0.87, mountains 1.06)
const MIN_SIGHT=4;

function create(N){return{N,seen:new Uint8Array(N*N),vis:new Uint8Array(N*N),rev:0,visRev:0}}

// the sight radius of one source: base radius, longer from high ground, times the commander's Scout bonus
function radiusOf(base,elev,bonus){const e=Math.max(0,(elev||0)-HIGH_FROM);return Math.max(MIN_SIGHT*.6,base*(1+HIGH_BONUS*e))*(bonus||1)}

// sources: [{x,y,r}] in map cells (r already includes elevation and Scout). Recomputes what is in sight now,
// adds it to what has been seen before, and says whether anything changed (so the picture is only redrawn then).
function update(f,sources){const N=f.N,prev=f.vis,next=f.spare&&f.spare!==prev&&f.spare.length===N*N?f.spare.fill(0):new Uint8Array(N*N);let newSeen=0;
  for(const s of sources){const r=s.r,r2=r*r,x0=Math.max(0,Math.floor(s.x-r)),x1=Math.min(N-1,Math.ceil(s.x+r)),y0=Math.max(0,Math.floor(s.y-r)),y1=Math.min(N-1,Math.ceil(s.y+r));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=x-s.x,dy=y-s.y;if(dx*dx+dy*dy<=r2)next[y*N+x]=1}}
  let changed=false;
  for(let i=0;i<N*N;i++){if(next[i]!==prev[i])changed=true;if(next[i]&&!f.seen[i]){f.seen[i]=1;newSeen++}}
  f.spare=prev;f.vis=next;if(changed)f.visRev++;if(newSeen)f.rev++;return changed||newSeen>0}

const clampi=(f,v)=>Math.max(0,Math.min(f.N-1,Math.round(v)));
const state=(f,x,y)=>{const i=clampi(f,y)*f.N+clampi(f,x);return f.vis[i]?2:f.seen[i]?1:0};
const visible=(f,x,y)=>state(f,x,y)===2;
const explored=(f,x,y)=>state(f,x,y)>=1;
function exploredCount(f){let n=0;for(let i=0;i<f.seen.length;i++)n+=f.seen[i];return n}

// saves: the explored map as run lengths ("first value, then run lengths"), a few hundred numbers at most
function encode(f){const a=f.seen,out=[a[0]];let run=1;for(let i=1;i<a.length;i++){if(a[i]===a[i-1])run++;else{out.push(run);run=1}}out.push(run);return out}
function decode(f,data){if(!Array.isArray(data)||data.length<2)return false;let v=data[0]?1:0,i=0;const a=new Uint8Array(f.N*f.N);
  for(let k=1;k<data.length;k++){const n=data[k];if(!(n>=0)||i+n>a.length)return false;a.fill(v,i,i+n);i+=n;v^=1}
  if(i!==a.length)return false;f.seen=a;f.rev++;return true}

// fully reveal (testing, and a future map item)
function revealAll(f){f.seen.fill(1);f.rev++}

const Fog={SIGHT,HIGH_BONUS,create,radiusOf,update,state,visible,explored,exploredCount,encode,decode,revealAll};
if(typeof module!=='undefined'&&module.exports)module.exports=Fog;else root.Fog=Fog;
})(typeof globalThis!=='undefined'?globalThis:this);
