const A=require('assert'),W=require('../game/warband.js'),sum=(q,t)=>q.filter(s=>!t||s.type===t).reduce((n,s)=>n+s.n,0);
// squads always add up to the men, whatever happens to the army
let seed=5;const R=n=>(seed=(seed*1103515245+12345)&0x7fffffff)%n;
for(let k=0;k<400;k++){const cap=100+R(500),a={troops:{infantry:R(200),archers:R(150),cavalry:R(120)}};for(let j=0;j<12;j++){const q=W.sync(a,cap);A.equal(q.length,6);for(const t of W.TYPES)A.equal(sum(q,t),a.troops[t]);A(q.every(s=>s.n>=0&&(s.type||!s.n)));for(const t of W.TYPES)a.troops[t]=Math.max(0,a.troops[t]+R(80)-45)}}
const a={troops:{infantry:100,archers:60,cavalry:40}},q=W.sync(a,200);A(q.filter(s=>s.type).length>=4);A(q.every(s=>s.n<=60));
// losses keep ranks and gear
q[0].tier=3;q[0].gear=[2,1,0];a.troops.infantry=40;W.sync(a,200);A.equal(q[0].tier,3);A(q[0].n>0);
// rank and gear make a kind stronger by its share of the men, and only that kind
const m=W.mods(a,'infantry');A(m.dmg>1.05&&m.dmg<1.17,m.dmg);A.equal(W.mods(a,'archers').dmg,1);const p=W.power(a);a.banners=['red'];A(W.power(a)>p);A.equal(W.speed(a),1);a.banners=['road'];A.equal(W.speed(a),1.1);
a.banners=[];a.captains=['x'];A(W.mods(a,'cavalry',()=>({personality:{B:5}})).dmg>1.07);
// costs and limits
const res={gold:1000,iron:1000},s=q[1],lim={barracks:2,keep:1};A(W.promote(s,res,lim,200));A(!W.promote(s,res,lim,200));A.match(W.cannotPromote(s,res,lim,200),/Barracks of tier 3/);A(res.gold<1000);A(W.gear(s,0,res,lim,200)&&W.gear(s,0,res,lim,200)&&!W.gear(s,0,res,lim,200));A.equal(W.cannotPromote({type:null},res,lim,200),'Empty');A(!W.promote(q[0],{gold:0,iron:0},{barracks:5,keep:5},200));
// quick fill never takes more than there is or fits
for(let k=0;k<200;k++){const cap=100+R(300),b={troops:{infantry:R(60),archers:R(40),cavalry:R(30)}},pool={infantry:R(200),archers:R(100),cavalry:R(50)};W.sync(b,cap);const t=W.fillPlan(b,cap,pool),n=t.infantry+t.archers+t.cavalry,have=b.troops.infantry+b.troops.archers+b.troops.cavalry;for(const x of W.TYPES)A(t[x]>=0&&t[x]<=pool[x]);A(n+have<=Math.max(cap,have))}
// refill after a battle: the same mix comes back, and never more than there is or fits
{const b={troops:{infantry:40,archers:10,cavalry:0},whole:{infantry:100,archers:60,cavalry:40}};A.deepEqual(W.refill(b,200,{infantry:500,archers:500,cavalry:500}),{infantry:60,archers:50,cavalry:40});A.deepEqual(W.lacks(b,200),{infantry:60,archers:50,cavalry:40});A.deepEqual(W.lacks({troops:{infantry:200,archers:0,cavalry:0}},200),{infantry:0,archers:0,cavalry:0})}
for(let k=0;k<200;k++){const cap=100+R(300),b={troops:{infantry:R(60),archers:R(40),cavalry:R(30)},whole:k%3?{infantry:R(200),archers:R(200),cavalry:R(100)}:undefined},pool={infantry:R(200),archers:R(100),cavalry:R(50)},have=W.TYPES.reduce((n,t)=>n+b.troops[t],0),t=W.refill(b,cap,pool);for(const x of W.TYPES)A(t[x]>=0&&t[x]<=pool[x]);A(have+t.infantry+t.archers+t.cavalry<=Math.max(cap,have))}
console.log('warband OK');
