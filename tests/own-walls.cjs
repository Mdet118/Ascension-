// A good base design must make defending easier: the same garrison against bigger and bigger attacks, on the real battle rules.
const A=require('node:assert/strict'),S=require('../game/siege/siege'),L=require('../game/siege/settlement'),CB=require('../game/siege/campaign'),C=require('../slice/city'),F=require('../game/fort');global.Fort=F;
const town=id=>{const c=C.create('castle',3);for(const t of c.tiles)if(F.isDef(t))delete t.building;if(id==='none')return c;const m=F.design(c,id==='hole'?'ring':id);for(const i in m)c.tiles[i].building=m[i];if(id==='hole')for(const q of[4,5])delete c.tiles[10*12+q].building;return c};
function fight(city,side,def,att){const b=F.bonus(city),groups=[];let i=0;for(const[team,n]of[[1,def],[0,att]])for(const[type,p]of[['infantry',.45],['archers',.3],['cavalry',.25]])groups.push({index:i++,team,type,count:Math.round(n*p),damage:1,armor:team?b.armor:1,range:team?b.range:1,siege:1,morale:1,floor:0,charge:1});
 const s=S.trial(S.create(side));L.initialize(s,Object.assign({},city,{fronted:true}));CB.populate(s,{defending:true,city,groups,support:[],style:'bold'},S);S.loadDefense(s,{});s.deputy='bold';return s}
const held=(...a)=>{const s=fight(...a);for(let k=0;k<4800&&!s.winner;k++)S.tick(s,1/15);return s.winner!=='Keep captured'};
const holds=id=>{let n=0;const c=town(id);for(const side of[0,1]){let lo=.4,hi=5;for(let i=0;i<4;i++){const m=Math.sqrt(lo*hi);held(c,side,150,Math.round(150*m))?lo=m:hi=m}n+=Math.sqrt(lo*hi)/2}return n};
// the battlefield holds what was drawn
const d=fight(town('double'),0,100,100);A(d.gates[0]>0&&d.gates[1]>0&&d.inner==='gate');const n=fight(town('none'),0,100,100);A.equal(n.gates[0],0);A(n.walls.every(w=>!w.hp));A(!n.units.some(u=>u.high),'nobody stands on air');const r=fight(town('ring'),0,100,100);A(r.gates[0]>0&&!r.gates[1]&&!r.engines.some(e=>e.team&&!e.removed),'no gift towers');
const st=fight(town('star'),0,100,100),pf=st.engines.filter(e=>e.built);A(pf.length>=2&&pf.filter(e=>e.z===0).length===2);A.equal(st.turrets.filter(t=>t.z===0).length,4);
const big=fight(town('ring'),0,100,800);A(big.gates[0]>r.gates[0]*3,'a big army does not run through');
const v={};for(const id of['none','ring','gatehouse','star','double'])v[id]=+holds(id).toFixed(2);console.log(v);
A(v.ring>v.none*1.15);A(v.gatehouse>v.ring);A(v.star>v.ring*1.15);A(v.double>v.ring*1.4);A(v.double<v.ring*4);console.log('own walls OK');
