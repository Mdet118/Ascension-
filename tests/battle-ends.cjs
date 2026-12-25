// Every battle in the open ends. Before 2026-12-25 broken squads could run beyond the field for ever, with the others after them: 2 of 480 battles never had a winner.
const A=require('node:assert/strict'),S=require('../game/siege/siege'),C=require('../game/siege/campaign'),T=['infantry','archers','cavalry'],B=['plains','forest','hills','desert','snow','river','swamp','mountain'];
let left=0,long=0;
for(const [n,style,b] of[[187,'careful','mountain'],[186,'careful','mountain'],[1,'bold','plains'],[31,'cunning','hills'],[79,'careful','swamp']]){
 const groups=[];let i=0;for(const team of[0,1])T.forEach((type,k)=>groups.push({index:i++,team,type,count:Math.round([84,66,50][k]*(team?.8:1)),damage:1,armor:1,range:1,siege:1,morale:1,charge:1}));
 const s=C.populate(S.field({x:1,y:1,biome:b}),{groups,support:[],style,ground:S.Land.make(b,n*7919+1),heroes:null,sense:true},S);
 while(!s.winner&&s.time<420)S.tick(s,1/30);
 A(s.winner,'battle '+n+' has a winner');long=Math.max(long,s.time);
 // who left is alive, belongs to a squad that broke, and is still counted
 for(const u of s.units)if(u.gone){left++;A(u.hp>0&&s.rout[u.squad]!=null)}
 for(const t of[0,1])A.equal(Math.round(s.score[t]),Math.round(s.units.reduce((k,u)=>k+(u.team===t&&u.hp>0?u.weight:0),0)),'the count matches the men alive');
}
A(left>0,'some men left the field');console.log('all ended, the longest after',Math.round(long),'s;',left,'figures left the field');
