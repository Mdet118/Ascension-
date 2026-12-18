// AI armies and the new battle tactics: mixed armies, roles, charge, flanking, determinism.
const assert=require('assert');
const B=require('../group-battle.js'),A=require('../ai-armies.js');
const stats={Guard:{hp:100,damage:18,armor:35,range:1},Archer:{hp:70,damage:14,armor:12,range:4},Cavalry:{hp:130,damage:24,armor:45,range:1},Mage:{hp:80,damage:26,armor:8,range:3},Raider:{hp:80,damage:16,armor:15,range:1},Ram:{hp:220,damage:6,armor:20,range:1,siege:60}};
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
const rams=A.planArmy({count:80,style:'Aggressive',day:30,seed:2,stats});
ok(rams.units.Ram>0&&rams.groups.some(g=>g.role==='siege'),'aggressive late armies bring rams');
ok(!defensive.units.Ram&&!A.planArmy({count:80,style:'Aggressive',day:5,seed:2,stats}).units.Ram,'no rams for defensive rulers or early raids');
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

// ---- Walls, towers, reserves and rams ----
{
const B2=require('../group-battle.js');
const stats2={...stats,Ram:{hp:220,damage:6,armor:20,range:1,siege:60}};
const ctx2=(extra={})=>({stats:stats2,route:ctx.route,passable:()=>true,mods:{},...extra});
const mk=(allies,foes,extra)=>{const b=B2.createBattle({allies,foes,stats:stats2,width:W,hall:at(0,0)});Object.assign(b,extra||{});return b};
const play=(b,c,n)=>{let ev=[];for(let i=0;i<n&&!b.result;i++)ev=ev.concat(B2.stepBattle(b,c));return ev};
// Melee cannot touch soldiers on a wall; archers can, and the wall is cover.
{const wall=at(3,0),c=ctx2({rampart:i=>i===wall});
 const b=mk([{id:1,name:'Wall',units:{Archer:10},at:wall}],[{id:200,name:'Melee',units:{Guard:10},at:at(4,0)}]);
 play(b,c,30);ok(b.groups[0].units.Archer===10,'melee cannot reach a garrison on the wall');
 const b2=mk([{id:1,name:'Wall',units:{Archer:10},at:wall}],[{id:200,name:'Bows',units:{Archer:10},at:at(4,0)}]);
 play(b2,c,10);ok(b2.groups[0].pool.Archer<700,'archers can still be shot');
 // Cover: same shot on the wall hurts less.
 const open=mk([{id:1,name:'Open',units:{Archer:10},at:at(3,5)}],[{id:200,name:'Bows',units:{Archer:10},at:at(4,5)}]);
 const hitWall=B2.stepBattle(b2,c).filter(e=>e.t==='hit'&&e.to===1).reduce((n,e)=>n+e.dmg,0)||1,hitOpen=B2.stepBattle(open,ctx2()).filter(e=>e.t==='hit'&&e.to===1).reduce((n,e)=>n+e.dmg,0);
 ok(hitWall<hitOpen,'stone is cover ('+hitWall+' < '+hitOpen+')');
 // Archers on a wall out-range archers below.
 const hi=mk([{id:1,name:'W',units:{Archer:10},at:wall}],[{id:200,name:'B',units:{Archer:10},at:at(8,0)}]);
 const e=B2.stepBattle(hi,c);ok(e.some(x=>x.t==='hit'&&x.from===1),'wall archers reach a tile further');ok(!e.some(x=>x.t==='hit'&&x.from===200),'archers below are out of range');}
// Towers shoot.
{const b=mk([{id:1,name:'G',units:{Guard:5},at:at(0,5)}],[{id:200,name:'F',units:{Guard:10},at:at(4,0)}],{towers:[{at:at(2,0),range:5,damage:20}]});
 const ev=play(b,ctx2(),5);ok(ev.some(e=>e.t==='shot'),'towers fire');ok(b.groups[1].pool.Guard<1000,'towers hurt raiders');
 let bad=false;B2.validateBattle(b,x=>{if(!x)bad=true},stats2);ok(!bad,'valid with towers');}
// Reserves arrive on a timer or when the line is hurt, and the fight does not end while they wait.
{const b=mk([{id:1,name:'G',units:{Guard:30},at:at(0,0)}],[{id:200,name:'L',role:'line',units:{Guard:3},at:at(10,0)},{id:201,name:'R',role:'reserve',units:{Guard:30},at:at(11,0),pending:true,auto:true,releaseAt:40}]);
 play(b,ctx2(),39);ok(b.groups[2].pending===true&&!b.result,'reserve waits and the fight continues');
 const ev=play(b,ctx2(),5);ok(ev.some(e=>e.t==='arrive')||b.groups[2].pending===false,'reserve arrives');
 const c2=mk([{id:1,name:'G',units:{Guard:30},at:at(0,0)}],[{id:200,name:'L',role:'line',units:{Guard:30},at:at(1,0)},{id:201,name:'R',units:{Guard:30},at:at(11,0),pending:true,auto:true}]);
 play(c2,ctx2(),100);ok(c2.groups[2].pending===false,'reserve comes in when the line is hurting');
 const d=mk([{id:1,name:'G',units:{Guard:30},at:at(0,0)},{id:2,name:'Res',units:{Guard:10},at:at(0,1),pending:true}],[{id:200,name:'L',units:{Guard:30},at:at(6,0)}]);
 ok(B2.releaseGroup(d,2)&&d.groups[1].pending===false,'the player can send a reserve in');}
// Rams smash gates and go for the hall, not the soldiers.
{let gate=500;const c=ctx2({passable:i=>i!==at(3,0),breach:(i,dmg)=>{gate-=dmg;return gate<=0},route:(a,b)=>{const o=[a];let x=a%W;while(x>b%W){x--;o.push(at(x,0))}return o}});
 const b=mk([{id:1,name:'G',units:{Guard:5},at:at(0,5)}],[{id:200,name:'Ram',role:'siege',units:{Ram:2},at:at(6,0)}]);
 const ev=play(b,c,200);ok(ev.some(e=>e.t==='breach'&&e.destroyed),'rams break the gate ('+gate+' left)');}
// Counters, cavalry splash and commander passives.
{const B3=require('../group-battle.js');
 const mk=(a,f)=>B3.createBattle({allies:a,foes:f,stats,width:W,hall:at(0,0)});
 const dmgTo=(b,id,kind)=>B3.stepBattle(b,{stats,route:ctx.route,passable:()=>true,mods:{}}).filter(e=>e.t==='hit'&&e.to===id&&(!kind||e.kind===kind)).reduce((n,e)=>n+e.dmg,0);
 // Archers hurt infantry more than cavalry would (same armor class aside): compare counter factor directly.
 ok(B3.counterOf('Archer','Guard')>1&&B3.counterOf('Guard','Cavalry')>1&&B3.counterOf('Cavalry','Archer')>1,'the counter triangle exists');
 ok(B3.counterOf('Guard','Archer')===1&&B3.counterOf('Archer','Cavalry')===1,'no counter the other way');
 // Same attackers, targets of different classes: the counter shows up in the damage.
 const vs=(target)=>dmgTo(mk([{id:1,name:'T',units:{[target]:10},at:at(5,5)}],[{id:200,name:'A',units:{Guard:10},at:at(5,4)}]),1);
 const guardHit=vs('Cavalry')/(1-stats.Cavalry.armor/100),archerHit=vs('Archer')/(1-stats.Archer.armor/100);
 ok(Math.abs(guardHit/archerHit-1.3)<.02,'infantry deal 30% more to cavalry ('+guardHit/archerHit+')');
 // Cavalry splash hits a neighbouring group.
 const b=mk([{id:1,name:'A',units:{Guard:10},at:at(5,5)},{id:2,name:'B',units:{Guard:10},at:at(6,5)}],[{id:200,name:'C',units:{Cavalry:10},at:at(5,4)}]);
 const ev=B3.stepBattle(b,{stats,route:ctx.route,passable:()=>true,mods:{}});
 ok(ev.some(e=>e.t==='hit'&&e.to===2&&e.from===200),'cavalry splash reaches the next group');
 // Commander passive: the main class hits harder.
 const run=(cd)=>dmgTo(mk([{id:1,name:'T',units:{Guard:10},at:at(5,5)}],[{id:200,name:'A',units:{Guard:10},at:at(5,4)}]),1);
 const withMods=(m)=>{const bb=mk([{id:1,name:'T',units:{Guard:10},at:at(5,5)}],[{id:200,name:'A',units:{Guard:10},at:at(5,4)}]);return B3.stepBattle(bb,{stats,route:ctx.route,passable:()=>true,mods:{foe:m}}).filter(e=>e.t==='hit'&&e.to===1).reduce((n,e)=>n+e.dmg,0)};
 ok(Math.abs(withMods({classDamage:{Guard:.2}})/withMods({})-1.2)<.01,'commander passive adds damage to the chosen class');
 ok(withMods({classDamage:{Cavalry:.2}})===withMods({}),'and only to that class');
}
{const B3=require('../group-battle.js');// morale and formations
 const mk=(a,f)=>B3.createBattle({allies:a,foes:f,stats,width:W,hall:at(0,0)});
 const taken=(form)=>{const bb=mk([{id:1,name:'T',units:{Guard:10},at:at(5,5)}],[{id:200,name:'A',units:{Guard:10},at:at(5,4)}]);
   if(form)ok(B3.setFormation(bb,1,form),'formation accepted');
   return B3.stepBattle(bb,{stats,route:ctx.route,passable:()=>true,mods:{}}).filter(e=>e.t==='hit'&&e.to===1).reduce((n,e)=>n+e.dmg,0)};
 ok(taken('shield')<taken(),'a shield wall takes less damage');
 ok(taken('wedge')>taken(),'a wedge is more exposed');
 const bb=mk([{id:1,name:'T',units:{Guard:10},at:at(5,5)}],[{id:200,name:'A',units:{Guard:10},at:at(5,4)}]);
 ok(!B3.setFormation(bb,1,'bogus')&&!B3.setFormation(bb,200,'shield'),'bad formations and foe groups are refused');
 // A group that shakes hits softer, and one at zero morale breaks even with numbers left.
 const dealt=m=>{const b2=mk([{id:1,name:'T',units:{Guard:10},at:at(5,5)}],[{id:200,name:'A',units:{Guard:10},at:at(5,4)}]);b2.groups[1].morale=m;
   return B3.stepBattle(b2,{stats,route:ctx.route,passable:()=>true,mods:{}}).filter(e=>e.t==='hit'&&e.to===1).reduce((n,e)=>n+e.dmg,0)};
 ok(dealt(30)<dealt(100),'shaken groups deal less');
 const b3=mk([{id:1,name:'T',units:{Guard:10},at:at(5,5)},{id:2,name:'U',units:{Guard:10},at:at(6,5)}],[{id:200,name:'A',units:{Guard:30},at:at(5,4)}]);
 b3.groups[0].morale=0;const ev=B3.stepBattle(b3,{stats,route:ctx.route,passable:()=>true,mods:{}});
 ok(ev.some(e=>e.t==='rout'&&e.group===1),'zero morale breaks a group');
 ok(B3.moraleOf(b3.groups[1])<100,'and neighbours lose heart');
 {let bad=0;B3.validateBattle(JSON.parse(JSON.stringify(b3)),x=>{if(!x)bad++},stats);ok(bad===0,'morale and formation state validates')}
}
console.log('walls, towers, reserves and rams passed');
}
