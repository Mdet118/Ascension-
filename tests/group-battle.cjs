// Rules of the group battle: fair, slow, deterministic, and never inventing or losing soldiers.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const GB=require('../group-battle.js');
const html=fs.readFileSync('classic.html','utf8');
const a=html.indexOf('const unitStats=Object.freeze({'),stats=vm.runInNewContext(html.slice(a,html.indexOf('});',a)+2).replace('const unitStats=','(')+')');
const W=12;
// A flat city: every tile is open and routes are plain steps along the row, then the column.
const route=(from,to)=>{const out=[];let x=from%W,y=Math.floor(from/W);const tx=to%W,ty=Math.floor(to/W);
  while(x!==tx){x+=Math.sign(tx-x);out.push(y*W+x)}while(y!==ty){y+=Math.sign(ty-y);out.push(y*W+x)}return out};
const ctx={stats,route,passable:()=>true,mods:{ally:{},foe:{}}};
const at=(x,y)=>y*W+x;
const run=(b,max=600,c=ctx)=>{let n=0;while(!b.result&&n++<max)GB.stepBattle(b,c);return n};
const make=(allies,foes)=>GB.createBattle({allies,foes,stats,width:W,hall:at(6,2)});

// Even fight: thirty guards against thirty raiders takes about a minute, not a few seconds.
{const b=make([{id:1,units:{Guard:30},at:at(6,5)}],[{id:11,units:{Raider:30},at:at(6,8)}]);
 const n=run(b);assert(b.result,'the fight must end');assert(n>=40&&n<=300,'an even fight should take 40 to 300 seconds, took '+n)}
// Numbers matter: sixty beat thirty and lose fewer than half.
{const b=make([{id:1,units:{Guard:60},at:at(6,5)}],[{id:11,units:{Raider:30},at:at(6,8)}]);
 run(b);assert.equal(b.result,'victory');assert(GB.groupCount(b.groups[0])>=30,'the larger group should win with fewer than half lost')}
{const b=make([{id:1,units:{Guard:10},at:at(6,5)}],[{id:11,units:{Raider:60},at:at(6,8)}]);run(b);assert(b.result==='defeat'||b.result==='breach')}
// The same start always plays out the same.
{const f=()=>{const b=make([{id:1,units:{Guard:25,Archer:10},at:at(6,5)},{id:2,units:{Cavalry:8},at:at(3,5)}],[{id:11,units:{Raider:30},at:at(6,9)},{id:12,units:{Raider:20},at:at(2,9)}]);run(b);return JSON.stringify(b)};
 assert.equal(f(),f())}
// Archers outrange melee: they hurt a guard group before it can answer.
{const b=make([{id:1,units:{Archer:20},at:at(6,5)}],[{id:11,units:{Guard:20},at:at(6,9)}]);
 // 4 tiles apart: archers (range 4) are in reach, guards (range 1) are not.
 const ev=GB.stepBattle(b,{...ctx,stats:{...stats,Raider:stats.Raider}});
 assert(ev.some(e=>e.t==='hit'&&e.from===1),'archers hit first');assert(!ev.some(e=>e.t==='hit'&&e.from===11),'guards cannot reach yet')}
// Orders: a held group does not walk; a moving one reaches its tile.
{const b=make([{id:1,units:{Guard:5},at:at(2,2)}],[{id:11,units:{Raider:1},at:at(11,11)}]);
 for(let i=0;i<20;i++)GB.stepBattle(b,ctx);assert.equal(b.groups[0].at,at(2,2),'held group stays');
 assert.equal(GB.setOrder(b,1,{kind:'move',to:at(5,2)}),true);
 for(let i=0;i<20;i++)GB.stepBattle(b,ctx);assert.equal(b.groups[0].at,at(5,2),'ordered group arrives (3 tiles at .25/s takes 12 s)')}
{const b=make([{id:1,units:{Guard:5},at:at(2,2)}],[{id:11,units:{Raider:5},at:at(11,11)}]);
 assert.equal(GB.setOrder(b,11,{kind:'hold'}),false,'foes cannot be ordered');assert.equal(GB.setOrder(b,1,{kind:'dance'}),false);
 assert.equal(GB.setOrder(b,1,{kind:'move',to:-3}),false);assert.equal(GB.setOrder(b,1,{kind:'attack',target:99}),false)}
// Cavalry is faster than infantry.
{const b=make([{id:1,units:{Cavalry:5},at:at(0,0)},{id:2,units:{Guard:5},at:at(0,1)}],[{id:11,units:{Raider:1},at:at(11,11)}]);
 GB.setOrder(b,1,{kind:'move',to:at(8,0)});GB.setOrder(b,2,{kind:'move',to:at(8,1)});
 for(let i=0;i<8;i++)GB.stepBattle(b,ctx);assert(b.groups[0].at%W>b.groups[1].at%W,'cavalry is ahead after 8 s')}
// Beaten groups run, and the survivors never exceed what they started with.
{const b=make([{id:1,units:{Guard:12},at:at(6,5)}],[{id:11,units:{Raider:40},at:at(6,7)}]);let routed=false;
 for(let i=0;i<400&&!b.result;i++){const ev=GB.stepBattle(b,ctx);if(ev.some(e=>e.t==='rout'))routed=true;
  for(const g of b.groups)assert(GB.groupCount(g)<=g.start)}
 assert(routed,'a group that loses most of its men breaks')}
// A wall stops raiders until they break it.
{let hp=30;const wall=at(6,6);
 const c={...ctx,passable:(i,side)=>i!==wall||hp<=0,breach:(i,d)=>{hp-=d;return hp<=0}};
 const b=make([{id:1,units:{Guard:5},at:at(6,2)}],[{id:11,units:{Raider:10},at:at(6,9)}]);
 let seen=false;for(let i=0;i<300&&!b.result;i++){const ev=GB.stepBattle(b,c);if(ev.some(e=>e.t==='breach'))seen=true}
 assert(seen&&hp<=0,'raiders must wreck the wall before passing')}
// Saved battles pass validation; corrupted ones do not.
{const b=make([{id:1,units:{Guard:5},at:at(2,2)}],[{id:11,units:{Raider:5},at:at(9,9)}]);for(let i=0;i<10;i++)GB.stepBattle(b,ctx);
 const good=JSON.parse(JSON.stringify(b));let bad=0;const chk=x=>{if(!x)bad++};GB.validateBattle(good,chk,stats);assert.equal(bad,0);
 good.groups[0].units.Guard+=1;GB.validateBattle(good,chk,stats);assert(bad>0,'units that disagree with health are rejected')}
// Random stress: counts stay whole and never grow.
{let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
 for(let r=0;r<60;r++){
  const ally=['Guard','Archer','Cavalry','Mage'].map((k,i)=>({id:i+1,units:{[k]:Math.floor(rnd()*40)},at:at(Math.floor(rnd()*12),Math.floor(rnd()*4))}));
  const foe=[0,1,2].map(i=>({id:11+i,units:{Raider:Math.floor(rnd()*40)},at:at(Math.floor(rnd()*12),6+Math.floor(rnd()*5))}));
  const b=make(ally,foe);
  for(let i=0;i<400&&!b.result;i++){GB.stepBattle(b,ctx);for(const g of b.groups){assert(GB.groupCount(g)<=g.start);for(const k of Object.keys(g.units))assert(Number.isInteger(g.units[k])&&g.units[k]>=0)}}
 }}
console.log('group battle rules passed');
