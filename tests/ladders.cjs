// Squads with ladders reach the wall, climb it, and help to open the gate from the inside.
const A=require('node:assert/strict'),C=require('../slice/city'),F=require('../game/fort');global.Fort=F;
const S=require('../game/siege/siege'),L=require('../game/siege/settlement'),CB=require('../game/siege/campaign');
const fight=(side,moat)=>{const c=C.plan('fort',4,0,{plan:'triangle'});if(moat)c.moat=true;else delete c.moat;let i=0;const g=[];
 for(const[team,n,p]of[[0,200,[.42,.33,.25]],[1,50,[.5,.35,.15]]])['infantry','archers','cavalry'].forEach((type,k)=>g.push({index:i++,team,type,count:Math.round(n*p[k]),damage:1,armor:1,range:1,siege:1,morale:1,floor:0,charge:1}));
 const s=S.trial(S.create(side));L.initialize(s,Object.assign({},c,{fronted:true}));CB.populate(s,{defending:false,city:c,groups:g,support:[],style:'careful',engines:[{bolt:1,stone:1},{}]},S);S.loadDefense(s,{});return s};
for(const side of[0,2])for(const moat of[false,true]){const s=fight(side,moat);let up=0,over=0,gate=0;
 while(s.time<200&&!s.winner){S.tick(s,1/30);if(!up&&s.ladders.some(l=>l>0))up=s.time;if(!over&&s.units.some(u=>!u.team&&u.hp>0&&u.zone===1&&s.gates[0]>0))over=s.time;if(!gate&&s.gates[0]<=0)gate=s.time}
 console.log('side',side,'moat',moat,'ladders up',up.toFixed(0),'first man over',over.toFixed(0),'gate open',gate.toFixed(0),s.winner);
 A(up>0&&up<45,'ladders stand within 45 seconds');A(over>0,'men are over the wall before the gate falls');A(gate>0,'the gate opens')}
console.log('ladders: ok');
