// Drawing walls: strokes, corners, ready-made designs, what a design is worth, and what it gives in battle. Pure rules. GUESS: all numbers.
// The town square for walls is rows and columns 1 to 11; the keep stands in the middle (6,6).
(function(root){
'use strict';
const LO=1,HI=11,KINDS=['Wall','Gate','Watchtower','Platform'],isDef=t=>!!t&&KINDS.includes(t.building),row=(c,i)=>Math.floor(i/c.w),col=(c,i)=>i%c.w,at=(c,r,q)=>r*c.w+q,inWard=(c,i)=>{const r=row(c,i),q=col(c,i);return r>=LO&&r<=HI&&q>=LO&&q<=HI};
const free=(c,i)=>inWard(c,i)&&(!c.tiles[i].building||isDef(c.tiles[i]));
// from one tile to the next in single steps, the longer way first, so a quick finger leaves no holes
function steps(c,a,b){const o=[];let r=row(c,a),q=col(c,a);const R=row(c,b),Q=col(c,b);while(r!==R||q!==Q){if(Math.abs(R-r)>=Math.abs(Q-q))r+=Math.sign(R-r);else q+=Math.sign(Q-q);o.push(at(c,r,q))}return o}
// add a finger position to a stroke. Going back over the last tile takes it away again
function extend(c,path,i){if(i<0||!inWard(c,i))return path;if(!path.length)return[i];if(path[path.length-1]===i)return path;const p=path.slice();for(const s of steps(c,p[p.length-1],i)){if(p.length>1&&p[p.length-2]===s)p.pop();else p.push(s)}return p}
// what a stroke will build. auto: towers on the corners, gates where a road goes through
function dress(c,path,auto,roads){const o={};path.forEach((i,k)=>{if(!free(c,i))return;let n='Wall';if(auto){const a=path[k-1],b=path[k+1];if(a!=null&&b!=null&&Math.abs(a-i)!==Math.abs(b-i))n='Watchtower';else if(roads&&roads.has(i))n='Gate'}if(!(n==='Wall'&&isDef(c.tiles[i])))o[i]=n});return o}
// ---- ready-made designs
function square(c,lo,hi,gates,o){for(let k=lo;k<=hi;k++)for(const[r,q]of[[lo,k],[hi,k],[k,lo],[k,hi]])o[at(c,r,q)]='Wall';for(const[r,q]of[[lo,lo],[lo,hi],[hi,lo],[hi,hi]])o[at(c,r,q)]='Watchtower';for(const[r,q]of gates)o[at(c,r,q)]='Gate';return o}
const DESIGNS=[
 {id:'ring',name:'Simple ring',text:'One wall, four towers, two gates. Cheap and closed.',make:c=>square(c,2,10,[[2,6],[10,6]],{})},
 {id:'gatehouse',name:'Gatehouse',text:'Two towers stand beside each gate.',make:c=>{const o=square(c,2,10,[[2,6],[10,6]],{});for(const r of[2,10])for(const q of[5,7])o[at(c,r,q)]='Watchtower';return o}},
 {id:'star',name:'Star fort',text:'Points stick out on every side, with throwers on them.',make:c=>{const o=square(c,2,10,[[2,6],[10,6]],{});for(const k of[4,8]){o[at(c,1,k)]='Platform';o[at(c,11,k)]='Platform';o[at(c,k,1)]='Watchtower';o[at(c,k,11)]='Watchtower'}for(const[r,q]of[[1,1],[1,11],[11,1],[11,11]])o[at(c,r,q)]='Watchtower';return o}},
 {id:'double',name:'Double wall',text:'Two walls, one inside the other. Slow to break, dear to build.',make:c=>{const o=square(c,1,11,[[1,6],[11,6]],{});return Object.assign(o,square(c,2,10,[[2,6],[10,6]],{}))}},
 {id:'side',name:'Side gates',text:'The gates face east and west, and towers watch the long walls.',make:c=>{const o=square(c,2,10,[[6,2],[6,10]],{});for(const k of[4,8])for(const e of[2,10]){o[at(c,k,e)]='Watchtower'}o[at(c,2,6)]='Platform';o[at(c,10,6)]='Platform';return o}}];
const design=(c,id)=>{const D=DESIGNS.find(d=>d.id===id);if(!D)return null;const m=D.make(c),o={};for(const i in m)if(free(c,+i))o[i]=m[i];return o};
// what has to change to get from the walls there are to the walls you want. clear: take down what the design does not use
function changes(c,want,clear){const build=[],gone=[];for(const i in want)if(c.tiles[i].building!==want[i])build.push({i:+i,name:want[i]});if(clear)c.tiles.forEach((t,i)=>{if(isDef(t)&&!want[i])gone.push(i)});return{build,gone}}
const read=c=>{const o={};c.tiles.forEach((t,i)=>{if(isDef(t))o[i]=t.building});return o};
function price(ch,costOf){const o={};for(const b of ch.build)for(const[r,n]of Object.entries(costOf(b.name,1)))o[r]=(o[r]||0)+n;return o}
// ---- what it is worth: how many walls lie between the field and the keep, and who watches them
function walk(c){const N=c.tiles.length,d=new Array(N).fill(1e9),from=new Array(N).fill(-1),Q=[[],[],[],[],[],[],[],[]];for(let i=0;i<N;i++){const r=row(c,i),q=col(c,i);if(r===0||q===0||r===12)if(!isDef(c.tiles[i])){d[i]=0;Q[0].push(i)}}
  for(let k=0;k<Q.length;k++)while(Q[k].length){const i=Q[k].pop();if(d[i]!==k)continue;const r=row(c,i),q=col(c,i);for(const[y,x]of[[r-1,q],[r+1,q],[r,q-1],[r,q+1]]){if(y<0||x<0||y>12||x>=c.w)continue;const j=at(c,y,x),n=k+(isDef(c.tiles[j])?1:0);if(n<d[j]){d[j]=n;from[j]=i;if(Q[n])Q[n].push(j)}}}return{d,from}}
const SIDES=['north','east','south','west'];
function rate(c){const hall=c.tiles.findIndex(t=>t.building==='Hall'),n=k=>c.tiles.filter(t=>t.building===k).length,w=walk(c),layers=hall<0?0:Math.min(3,w.d[hall]),G=[],T=[],P=[];c.tiles.forEach((t,i)=>{if(t.building==='Gate')G.push(i);if(t.building==='Watchtower')T.push(i);if(t.building==='Platform')P.push(i)});
  const near=(a,b)=>Math.max(Math.abs(row(c,a)-row(c,b)),Math.abs(col(c,a)-col(c,b)))<=2,guarded=G.filter(g=>T.some(t=>near(g,t))).length;
  let hole=null;if(layers===0&&hall>=0){let i=hall;while(i>=0&&Math.max(Math.abs(row(c,i)-6),Math.abs(col(c,i)-6))<4)i=w.from[i];if(i>=0){const r=row(c,i)-6,q=col(c,i)-6;hole=Math.abs(r)>Math.abs(q)?(r<0?SIDES[0]:SIDES[2]):(q>0?SIDES[1]:SIDES[3])}else hole='open'}
  const score=Math.min(100,(layers>=1?30:0)+(layers>=2?20:0)+(layers>=3?5:0)+Math.min(6,T.length)*4+(G.length&&guarded===G.length?10:guarded?5:0)+Math.min(4,P.length)*4);
  const hints=[];if(!n('Wall'))hints.push('Draw a wall around the keep.');else if(layers===0)hints.push('There is a hole on the '+hole+' side.');else{if(!G.length)hints.push('There is no gate: your people climb over the wall.');else if(guarded<G.length)hints.push('Put a tower near '+(guarded?'every gate':'the gate')+'.');if(layers<2)hints.push('A second wall makes the gate much harder to break.');if(P.length<4)hints.push('Platforms throw bolts and stones: '+P.length+' of 4.');if(T.length<6)hints.push('More towers let archers shoot farther: '+T.length+' of 6.')}
  return{layers,closed:layers>=1,hole,gates:G.length,guarded,towers:T.length,platforms:P.length,walls:n('Wall'),score,stars:layers?Math.max(1,Math.round(score/20)):0,hints}}
// in battle: a plain closed ring is the normal case. A hole weakens the gate; more walls, watched gates and many towers help
function bonus(c){const r=rate(c);return{gate:r.closed?1+.35*(r.layers-1)+(r.gates&&r.guarded===r.gates?.15:0):.6,armor:r.closed?1+.03*(r.layers-1):.96,range:1+.02*Math.min(4,Math.max(0,r.towers-4))}}
const API={LO,HI,KINDS,isDef,inWard,free,steps,extend,dress,DESIGNS,design,changes,read,price,rate,bonus};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Fort=API;
})(typeof globalThis!=='undefined'?globalThis:this);
