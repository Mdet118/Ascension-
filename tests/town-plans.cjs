// Every town has its own plan: walls, streets and keep (owner, 2026-12-23). The plans are sound, neighbours differ, and the siege is fair at every one of them.
const A=require('node:assert/strict'),C=require('../slice/city'),F=require('../game/fort');global.Fort=F;
const S=require('../game/siege/siege'),L=require('../game/siege/settlement'),CB=require('../game/siege/campaign');
const ids=Object.keys(C.PLANS);A(ids.length>=20);
for(const id of ids){const P=C.PLANS[id];A(P.rows.length===11&&P.rows.every(r=>r.length===11),id);A.equal(P.rows[5][5],'H',id);A(P.name&&P.say&&P.yard,id);
 for(let seed=1;seed<9;seed++){const c=C.plan(P.wood?'village':'town',seed,0,{plan:id});A.deepEqual(c,C.plan(P.wood?'village':'town',seed,0,{plan:id}),'the same town every time');A.equal(c.tiles.filter(t=>t.building==='Hall').length,1);A.equal(c.tiles[6*12+6].building,'Hall');
  const R=C.roads(c);A(R.paths.length>1,id+' has streets');const f=[0,1,2,3].map(s=>F.front(c,s));A(f.some(x=>!x.solid),id);if(!['broken','open','hedge'].includes(id))A(F.rate(c).layers>=1,id+' is closed');
  for(let s=0;s<4;s++){const sh=F.shape(c,s);A(sh.tiles.every(t=>Number.isFinite(t.x)&&Number.isFinite(t.z)&&Math.abs(t.x)<=77&&t.z<=19&&t.z>=-152),id+' stays on the field');A(!sh.tiles.length||sh.inside(0,-74),id+': the keep is inside')}}}
// neighbours of one realm go through the list
for(const kind in C.FOR){const seen=C.FOR[kind].map((_,i)=>C.plan(kind,i*37+5,i,{empire:'aldmere',seat:kind==='seat'}).plan);A.equal(new Set(seen).size,C.FOR[kind].length,kind+': no plan twice before all were used')}
A.equal(new Set(Array.from({length:8},(_,i)=>C.plan('fort',9*i+1,i,{seat:true}).plan)).size,8,'eight capitals, eight plans');
{const sig=c=>JSON.stringify(c.tiles.map(t=>t.building||''));A(new Set(Array.from({length:30},(_,i)=>sig(C.plan('town',i*71+3,0,{plan:'round'})))).size>=25,'the same plan twice still has other streets')}
// a town you took keeps its wall on open land, and one you rebuilt fights like your own
{const c=C.wide(C.plan('town',4,0,{plan:'bent'}),4);A.equal(c.plan,'bent');A(F.front(c,0).gate||!F.front(c,0).open);const o=Object.assign({},c,{own:true});A(F.front(o,0).sc!==undefined)}
// fair: 200 men take every place with 50 defenders and keep most of their army; the shapes are not all the same work
const fight=(city,side,att,def)=>{let i=0;const groups=[];for(const[team,n,p]of[[0,att,[.42,.33,.25]],[1,def,[.5,.35,.15]]])['infantry','archers','cavalry'].forEach((type,k)=>groups.push({index:i++,team,type,count:Math.round(n*p[k]),damage:1,armor:1,range:1,siege:1,morale:1,floor:0,charge:1}));
 const s=S.trial(S.create(side));L.initialize(s,Object.assign({},city,{fronted:true}));CB.populate(s,{defending:false,city,groups,support:[],style:'careful',engines:[{},{}]},S);S.loadDefense(s,{});for(const u of s.units)A(Number.isFinite(u.x+u.z+u.y));for(let k=0;k<7000&&!s.winner;k++)S.tick(s,1/15);
 return{s,won:s.winner==='Keep captured',left:s.units.reduce((n,u)=>n+(!u.team&&u.hp>0?u.hp/u.baseHp:0),0)}};
const out={};for(const id of ids){const c=C.plan(C.PLANS[id].wood?'village':'town',3,0,{plan:id}),r=[0,1].map(s=>fight(c,s,200,50));A(r.every(x=>x.won),id+' can be taken '+JSON.stringify(r.map(x=>[x.won,Math.round(x.left)])));out[id]=Math.round((r[0].left+r[1].left)/2);A(out[id]>=45,id+' costs too much: '+out[id])}
// a third wall and a moat make the hardest places harder, but a big army still gets in; the last gate really has to fall
{const c=C.plan('fort',3,0,{plan:'rings',seat:true});A(c.third&&c.moat,'a capital has a third wall and water');A(/One more wall/.test(C.tell(c))&&/moat/.test(C.tell(c)));const p=Object.assign({},c);delete p.third;delete p.moat;const a=fight(c,1,500,200,1),b=fight(p,1,500,200);A(a.won&&b.won&&a.left<b.left-10,'third wall '+Math.round(a.left)+' against '+Math.round(b.left));A.equal(a.s.gates.length,3);A.equal(a.s.gates[2],0,'the last gate fell');A(!fight(c,1,200,120).won,'not with 200 men')}
{const c=C.plan('town',1,0,{plan:'round'}),r=c.tiles.map((t,i)=>['Wall','Gate','Watchtower'].includes(t.building)?Math.hypot(i%12-6+(t.ox||0),Math.floor(i/12)-6+(t.oz||0)):0).filter(Boolean);A(r.length>24&&r.every(x=>Math.abs(x-5.15)<.01),'a true circle')}
console.log(out);A(out.open>out.double+20,'an open village is easier than two walls');console.log('town plans OK');
