// The figure allocator: how many soldiers of each kind are drawn for a group.
const assert=require('assert');
globalThis.document={};globalThis.performance={now:()=>0};
const F=require('../fight-figures.js');
let n=0;const ok=(c,m)=>{assert(c,m);n++};
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
ok(sum(F.allocate({Guard:20},12))===12,'twelve guards for a big group');
const mix=F.allocate({Guard:10,Mage:10},12);ok(sum(mix)===12&&mix.Guard===6&&mix.Mage===6,'mixed groups split evenly');
const rare=F.allocate({Guard:29,Mage:1},12);ok(sum(rare)===12&&rare.Mage>=1,'a lone mage is still drawn');
ok(sum(F.allocate({Archer:3},3))===3,'small groups show every soldier');
ok(Object.keys(F.allocate({},5)).length===0,'nobody, nothing drawn');
ok(F.dirOf(1,1)==='SE'&&F.dirOf(-1,1)==='SW'&&F.dirOf(1,-1)==='NE'&&F.dirOf(-1,-1)==='NW','four facings');
ok(F.slots.length===F.maxFigures,'one slot per figure');
console.log('fight figure checks passed ('+n+')');
