// AI armies and the new battle tactics: mixed armies, roles, charge, flanking, determinism.
const assert=require('assert');
const B=require('../group-battle.js'),A=require('../ai-armies.js');
const stats={Guard:{hp:100,damage:18,armor:35,range:1},Archer:{hp:70,damage:14,armor:12,range:4},Cavalry:{hp:130,damage:24,armor:45,range:1},Mage:{hp:80,damage:26,armor:8,range:3},Raider:{hp:80,damage:16,armor:15,range:1}};
let checks=0;const ok=(c,m)=>{assert(c,m);checks++};

// Armies follow the ruler's style and the era.
const early=A.planArmy({count:6,style:'Aggressive',day:0,seed:1,stats});
ok(Object.keys(early.units).join()==='Raider','early raids are plain raiders');
const aggressive=A.planArmy({count:60,style:'Aggressive',day:30,seed:2,stats});
const defensive=A.planArmy({count:60,style:'Defensive',day:30,seed:2,stats});
ok((aggressive.units.Cavalry||0)>(defensive.units.Cavalry||0),'aggressive rulers field more cavalry');
ok((defensive.units.Archer||0)>(aggressive.units.Archer||0),'defensive rulers field more archers');
ok(A.planArmy({count:60,style:'Economic',day:40,seed:2,stats}).units.Mage>0,'late armies include mages');
ok(!A.planArmy({count:60,style:'Economic',day:10,seed:2,stats}).units.Mage,'no mages early');
// Same fighting power as a plain levy of the same size, or an exact head count for drills.
const power=(u)=>Object.keys(u).reduce((n,k)=>n+u[k]*stats[k].hp*stats[k].damage/(1-stats[k].armor/100)*(1+.15*(stats[k].range-1)),0);
const p=A.planArmy({count:40,style:'Expansionist',day:30,seed:5,stats});
ok(Math.abs(power(p.units)/power({Raider:40})-1)<.12,'raid strength matches the levy it replaces');
ok(A.planArmy({count:40,style:'Expansionist',day:30,seed:5,stats,headcount:true}).total===40,'drills get an exact head count');
ok(p.groups.length<=6&&p.groups.every(g=>Object.values(g.units).reduce((a,b)=>a+b,0)<=30),'groups are at most 30 and at most 6');
ok(p.groups.some(g=>g.role==='line')&&p.groups.some(g=>g.role==='ranged')&&p.groups.some(g=>g.role==='flank'),'line, ranged and flank groups');
ok(p.commander.name&&p.commander.level>=1,'a named commander');
ok(JSON.stringify(A.planArmy({count:40,style:'Expansionist',day:30,seed:5,stats}))===JSON.stringify(p),'same raid, same army');

// Fight helpers.
const W=12,at=(x,y)=>y*W+x;
const ctx={stats,route:(a,b)=>{const out=[a];let x=a%W,y=Math.floor(a/W);const tx=b%W,ty=Math.floor(b/W);while(x!==tx||y!==ty){if(x!==tx)x+=Math.sign(tx-x);else y+=Math.sign(ty-y);out.push(at(x,y))}return out},passable:()=>true,mods:{}};
const make=(allies,foes)=>B.createBattle({allies,foes,stats,width:W,hall:at(0,0)});
const run=(b,n)=>{let ev=[];for(let i=0;i<n&&!b.result;i++)ev=ev.concat(B.stepBattle(b,ctx));return ev};

// Archers trail the line: they do not walk ahead of it.
{const b=make([{id:1,name:'D',units:{Guard:30},at:at(0,0)}],[
  {id:200,name:'L',role:'line',units:{Guard:30},at:at(10,0)},{id:201,name:'A',role:'ranged',units:{Archer:30},at:at(11,0)}]);
 const lineX=()=>b.groups[1].at%W,arX=()=>b.groups[2].at%W;
 for(let i=0;i<60&&!b.result;i++){B.stepBattle(b,ctx);ok(arX()>=lineX(),'archers stay behind their line')}}
// Riders hunt the ranged groups, not the nearest.
{const b=make([{id:1,name:'G',units:{Guard:20},at:at(2,0)},{id:2,name:'Bows',units:{Archer:20},at:at(2,6)}],[{id:200,name:'R',role:'flank',units:{Cavalry:20},at:at(8,0)}]);
 run(b,40);const cav=b.groups.find(g=>g.id===200);
 ok(B.targetOf(b,cav,stats).group.id===2,'riders aim at the archers');}
// A charge hits harder than a standing fight.
{const mk=()=>make([{id:1,name:'G',units:{Guard:20},at:at(8,0)}],[{id:200,name:'R',units:{Cavalry:20},at:at(0,0)}]);
 const charged=mk(),stood=mk();stood.groups[1].at=at(7,0);
 const ev=[];for(let i=0;i<30&&!ev.some(e=>e.t==='charge');i++)ev.push(...B.stepBattle(charged,ctx));
 ok(ev.some(e=>e.t==='charge'),'cavalry charge once they gallop into contact');
 const first=ev.filter(e=>e.t==='hit'&&e.from===200).pop().dmg;
 const flat=B.stepBattle(stood,ctx).filter(e=>e.t==='hit'&&e.from===200)[0].dmg;
 ok(first>flat*1.4,'the charge hits about 60% harder ('+first+' vs '+flat+')');}
// Two groups on one target flank it.
{const one=make([{id:1,name:'G',units:{Guard:20},at:at(5,5)}],[{id:200,name:'A',units:{Guard:20},at:at(5,4)}]);
 const two=make([{id:1,name:'G',units:{Guard:20},at:at(5,5)}],[{id:200,name:'A',units:{Guard:10},at:at(5,4)},{id:201,name:'B',units:{Guard:10},at:at(5,6)}]);
 const d=b=>B.stepBattle(b,ctx).filter(e=>e.t==='hit'&&e.to===1).reduce((n,e)=>n+e.dmg,0);
 const x=d(one),y=d(two);ok(Math.abs(y/x-1.2)<.02,'flanked groups take 20% more ('+y/x+')');}
// The reserve waits.
{const b=make([{id:1,name:'G',units:{Guard:30},at:at(0,0)}],[{id:200,name:'L',role:'line',units:{Guard:30},at:at(10,0)},{id:201,name:'Res',role:'reserve',units:{Guard:30},at:at(11,5)}]);
 run(b,10);ok(b.groups[2].at===at(11,5),'the reserve holds at first');}
// Determinism with roles.
{const mk=()=>make([{id:1,name:'G',units:{Guard:30,Archer:10},at:at(0,0)}],A.planArmy({count:30,style:'Aggressive',day:30,seed:4,stats}).groups.map((g,i)=>({...g,id:200+i,at:at(9+i%2,i)})));
 const a=mk(),c=mk();run(a,200);run(c,200);ok(JSON.stringify(a)===JSON.stringify(c),'deterministic');
 let bad=false;B.validateBattle(a,x=>{if(!x)bad=true},stats);ok(!bad,'valid after a long fight');}
console.log('battle tactics passed ('+checks+' checks)');
