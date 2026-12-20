// Battle feel helpers (game/battle-fx.js): poses never march in step, flinches are repeatable and bounded, particles are capped and expire.
const assert=require('node:assert/strict');const F=require('../game/battle-fx.js');let n=0;const ok=(c,m)=>{assert(c,m);n++};
// poses: both appear, about 62% attack over time, and a line of 12 is not in unison
let atk=0,tot=0;for(let t=0;t<200;t+=.1)for(let i=0;i<12;i++){tot++;if(F.pose(i,5,t)==='attack')atk++}
ok(Math.abs(atk/tot-.62)<.06,'about 62% of the time attacking ('+(atk/tot).toFixed(3)+')');
let unison=0,frames=0;for(let t=0;t<100;t+=.1){frames++;const s=new Set();for(let i=0;i<12;i++)s.add(F.pose(i,9,t));if(s.size===1)unison++}
ok(unison/frames<.2,'a line is rarely all attacking or all blocking at once ('+unison+'/'+frames+')');
for(let i=0;i<12;i++)for(let t=0;t<20;t+=.37){const p=F.pose(i,3,t),pt=F.poseTime(i,3,t);ok(p==='attack'||p==='defend','known pose');ok(pt>=0&&pt<3,'pose time in range')}
ok(F.pose(4,2,7.3)===F.pose(4,2,7.3),'deterministic');
// flinchers
for(let k=0;k<500;k++){const n2=1+k%12,f=F.flinchers(n2,k,k*3,1+k%5);ok(f.length>=1&&f.length<=3&&f.length<=n2,'1 to 3 flinchers, never more than figures');ok(new Set(f).size===f.length,'distinct');ok(f.every(i=>i>=0&&i<n2),'valid indexes');ok(JSON.stringify(f)===JSON.stringify(F.flinchers(n2,k,k*3,1+k%5)),'repeatable')}
ok(F.knock(0)===0&&Math.abs(F.knock(.25)-1)<1e-9&&F.knock(1)===0&&F.knock(2)===0&&F.knock(-1)===0,'knockback shoves then settles');
for(let i=0;i<30;i++){const s=F.sway(i,4,i*.7);ok(Math.abs(s.x)<=.0121&&Math.abs(s.y)<=.0061,'sway is small')}
// particles
const fx=F.create();ok(F.spawn(fx,'dust',1,2,0)&&!F.spawn(fx,'nope',0,0,0),'known kinds only');
for(let i=0;i<1000;i++)F.spawn(fx,'spark',i,0,0);ok(fx.list.length===F.MAX_PARTS,'capped at '+F.MAX_PARTS);
ok(F.prune(fx,.1)>0,'young particles stay');ok(F.prune(fx,5)===0,'all expire');
const f2=F.create();F.spawn(f2,'dust',0,0,0);const s0=F.state(f2.list[0],0),s1=F.state(f2.list[0],.45),s2=F.state(f2.list[0],.9);
ok(s0.r<s1.r&&s1.r<s2.r,'dust grows');ok(s0.a>s1.a&&s1.a>s2.a&&s2.a>=0,'dust fades');ok(s2.y<s0.y,'dust rises');
const f3=F.create();ok(F.impact(f3,5,5,1,7)>=4&&f3.list.some(p=>p.kind==='spark')&&f3.list.some(p=>p.kind==='flash'),'an impact makes a flash and sparks');
const sp=F.create();F.spawn(sp,'spark',0,0,0,{vx:1,vy:0});ok(F.state(sp.list[0],.22).x>0.9,'spark travels');
// arrows
const ar={x0:0,y0:0,x1:10,y1:0};const a0=F.arrow(ar,0,3),a5=F.arrow(ar,.5,3),a1=F.arrow(ar,1,3);
ok(a0.h===0&&Math.abs(a1.h)<1e-9&&a5.h===3&&a5.x===5,'arrow rises to the middle and lands');ok(a0.pitch>0&&a1.pitch<0,'points up on launch and down on landing');
console.log('battle-fx OK ('+n+' checks)');
