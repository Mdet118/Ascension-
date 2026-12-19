// Army groups: slots, limits, migration, reconciliation, regrouping, save shape, wiring.
const fs=require('node:fs'),assert=require('node:assert/strict');
const G=require('../army-groups.js');
let checks=0;
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++};
const ok=(c,m)=>{assert(c,m);checks++};
const classes=['Guard','Archer','Cavalry','Mage'];
const army=(level,units)=>({id:1,level,victories:0,units:{Guard:0,Archer:0,Cavalry:0,Mage:0,...units}});
const sums=a=>Object.fromEntries(classes.map(k=>[k,(a.groups||[]).reduce((n,g)=>n+g.units[k],0)]));
const invariants=a=>{
  eq(sums(a),Object.fromEntries(classes.map(k=>[k,a.units[k]])),'groups must hold exactly the army units');
  ok(a.groups.length<=G.groupSlots(a.level));
  eq(new Set(a.groups.map(g=>g.id)).size,a.groups.length,'unique ids');
  ok(a.groups.every(g=>G.groupSize(g)>0),'no empty groups');
};

// Slots unlock by commander level (3 up to 6); size limit grows 30 up to 100.
eq([1,2,3,4,5,6,7,10].map(G.groupSlots),[3,3,4,4,5,5,6,6]);
eq([1,2,3,5,10].map(G.groupLimit),[30,38,46,61,100]);
eq([G.groupSlots(0),G.groupLimit(0),G.groupLimit(99)],[3,30,100]);

// Migration: an old army with no groups gets one group per class it holds.
let a=army(1,{Guard:6,Archer:4});
ok(G.reconcileGroups(a));
eq(a.groups.map(g=>[g.id,g.units.Guard,g.units.Archer]),[[1,6,0],[2,0,4]]);
invariants(a);
// Reading again changes nothing.
const snapshot=JSON.stringify(a);
eq(G.reconcileGroups(a),false);eq(JSON.stringify(a),snapshot);
// An empty army has no groups.
a=army(1,{});G.reconcileGroups(a);eq(a.groups,[]);

// Recruits join their class group; a new class opens a new group; units beyond the limit spill over.
a=army(1,{Guard:6,Archer:4});G.reconcileGroups(a);
a.units.Guard=9;G.reconcileGroups(a);eq(a.groups[0].units.Guard,9);
a.units.Cavalry=3;G.reconcileGroups(a);eq(a.groups.map(g=>G.groupSize(g)),[9,4,3]);
a=army(1,{Guard:40});G.reconcileGroups(a);eq(a.groups.map(g=>G.groupSize(g)),[30,10]);
// When all slots are taken, a new class goes into a group with room.
a=army(1,{Guard:10,Archer:10,Cavalry:10});G.reconcileGroups(a);
a.units.Mage=5;G.reconcileGroups(a);invariants(a);eq(a.groups.length,3);
eq(a.groups[0].units.Mage,5);

// Casualties come off the largest holding; a wiped-out group disappears and frees its slot.
a=army(1,{Guard:25});G.reconcileGroups(a);a.units.Guard=40;G.reconcileGroups(a);
eq(a.groups.map(g=>G.groupSize(g)),[30,10]);
a.units.Guard=25;G.reconcileGroups(a);invariants(a);eq(a.groups.map(g=>G.groupSize(g)),[15,10],'losses come off the largest group; groups are never merged behind the player');
a=army(1,{Guard:5,Archer:4});G.reconcileGroups(a);
a.units.Archer=0;G.reconcileGroups(a);eq(a.groups.length,1);invariants(a);
a.units.Archer=2;G.reconcileGroups(a);eq(a.groups.map(g=>g.id),[1,2],'freed id is reused');

// Level-ups raise the limit; existing groups are left alone and new recruits fill them.
a=army(1,{Guard:30});G.reconcileGroups(a);
a.level=10;a.units.Guard=75;G.reconcileGroups(a);eq(a.groups.map(g=>G.groupSize(g)),[75]);

// Soldiers are never lost even if an army somehow exceeds slots x limit (not reachable under current capacity).
a=army(1,{Guard:50,Archer:50,Cavalry:50});G.reconcileGroups(a);invariants(a);

// Repairs bad saved data instead of crashing or losing soldiers.
a=army(2,{Guard:10,Archer:5});
a.groups=[{id:1,units:{Guard:99,Archer:-4,Cavalry:'x',Mage:1.5}},null,{id:1,units:{Guard:1}},{id:7}];
G.reconcileGroups(a);invariants(a);
a=army(1,{Guard:4});a.groups='nonsense';G.reconcileGroups(a);invariants(a);
a=army(1,{Guard:4});a.groups=[{id:3,units:{Guard:4,Archer:0,Cavalry:0,Mage:0},name:'Vanguard'}];
eq(G.reconcileGroups(a),false);eq(a.groups[0].name,'Vanguard','extra fields survive');

// Regrouping.
a=army(3,{Guard:20,Archer:10});G.reconcileGroups(a);
eq(G.moveGroupUnits(a,1,2,'Guard',5),true);eq(a.groups.map(g=>[g.units.Guard,g.units.Archer]),[[15,0],[5,10]]);
eq(G.moveGroupUnits(a,1,null,'Guard',15),true,'a new group opens when a slot is free');
eq(a.groups.map(g=>g.id),[2,3],'emptied group is removed');
eq(G.moveGroupUnits(a,2,3,'Guard',99),false,'cannot move more than the group holds');
eq(G.moveGroupUnits(a,2,3,'Mage',1),false);
eq(G.moveGroupUnits(a,2,2,'Guard',1),false);
eq(G.moveGroupUnits(a,2,9,'Guard',1),false);
eq(G.moveGroupUnits(a,2,3,'Guard',0),false);
eq(G.moveGroupUnits(a,2,3,'Guard',1.5),false);
invariants(a);
// Group limit and slot count are enforced when moving.
a=army(1,{Guard:30,Archer:10});G.reconcileGroups(a);
eq(G.moveGroupUnits(a,2,1,'Archer',1),false,'full group refuses more');
a=army(1,{Guard:3,Archer:3,Cavalry:3});G.reconcileGroups(a);
eq(G.moveGroupUnits(a,1,null,'Guard',1),false,'no free slot for a new group at level 1');
const frozen=army(1,{Guard:5});G.reconcileGroups(frozen);const before=JSON.stringify(frozen);
G.moveGroupUnits(frozen,1,2,'Guard',1);eq(JSON.stringify(frozen),before,'a refused move changes nothing');

// Summary lines for panels.
a=army(1,{Guard:12,Archer:5,Cavalry:0,Mage:0});
eq(G.groupSummary(a),['Group 1 · 12 Guard · 12/30','Group 2 · 5 Archer · 5/30']);

// Save shape: valid groups pass, malformed shapes fail.
const shape=g=>{let bad=false;try{G.validateArmyGroups({groups:g},c=>{if(!c)throw 0})}catch{bad=true}return !bad};
a=army(1,{Guard:6,Archer:4});G.reconcileGroups(a);
eq(shape(a.groups),true);eq(shape([]),true);
eq(shape('x'),false);eq(shape(Array.from({length:7},(_,i)=>({id:i+1,units:{Guard:1,Archer:0,Cavalry:0,Mage:0}}))),false);
eq(shape([{id:1,units:{Guard:1,Archer:0,Cavalry:0}}]),false);
eq(shape([{id:1,units:{Guard:-1,Archer:0,Cavalry:0,Mage:0}}]),false);
eq(shape([{id:1,units:{Guard:1,Archer:0,Cavalry:0,Mage:0}},{id:1,units:{Guard:1,Archer:0,Cavalry:0,Mage:0}}]),false);
// Groups survive a save round trip untouched.
a=army(4,{Guard:20,Archer:11,Mage:3});G.reconcileGroups(a);
const round=JSON.parse(JSON.stringify(a));eq(G.reconcileGroups(round),false);eq(round,a);

// Stress: random recruits, casualties, moves and level-ups never lose or duplicate a soldier.
let seed=12345;const rnd=n=>{seed=(Math.imul(seed,1103515245)+12345)>>>0;return seed%n};
for(let run=0;run<200;run++){
  a=army(1+rnd(10),{});
  for(let step=0;step<40;step++){
    const k=classes[rnd(4)],cap=10*a.level;
    const op=rnd(5);
    if(op<2)a.units[k]=Math.min(cap-(Object.values(a.units).reduce((x,y)=>x+y,0)-a.units[k]),a.units[k]+1+rnd(12));
    else if(op===2)a.units[k]=Math.max(0,a.units[k]-rnd(8));
    else if(op===3&&a.level<10)a.level++;
    else if(a.groups?.length){const f=a.groups[rnd(a.groups.length)],t=rnd(3)?a.groups[rnd(a.groups.length)]:null;G.moveGroupUnits(a,f.id,t?t.id:null,classes[rnd(4)],1+rnd(6))}
    G.reconcileGroups(a);
    invariants(a);
    ok(a.groups.every(g=>G.groupSize(g)<=G.groupLimit(a.level)),'limits hold within capacity');
    eq(G.reconcileGroups(a),false,'reconcile is idempotent');
  }
}

// Wiring in the game.
const html=fs.readFileSync('classic.html','utf8'),march=fs.readFileSync('march.js','utf8');
ok(html.includes('src="./army-groups.js'));
ok(html.indexOf('army-groups.js')<html.indexOf('src="./march.js'),'loaded before march.js');
ok(/function ensureCommanders[\s\S]*reconcileGroups/.test(march));
ok(march.includes('validateArmyGroups('));
ok(march.includes('groupSummary('));
console.log(checks+' army group assertions passed');
