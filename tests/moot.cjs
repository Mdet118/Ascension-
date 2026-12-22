const A=require('assert'),M=require('../game/moot.js'),L=require('../game/lore.js');
// for every empire: a stranger rarely wins a vote, a respected and helpful lord usually does, and heads do not all vote the same way
let low=0,high=0,n=0,mixed=0;for(const e of L.empires)for(const c of L.clans.filter(c=>c.empire===e.id)){const H=L.lords.filter(l=>l.isHead&&l.clan!==c.id&&L.clans.find(x=>x.id===l.clan).empire===e.id);A(H.length>=4,e.id);
 for(const m of M.MOTIONS){n++;const a=M.vote(m,H,{kin:0,points:0}),b=M.vote(m,H,{kin:60,points:300,owed:{[H[0].clan]:1}});low+=M.tally(a).passed;high+=M.tally(b).passed;if(a.some(v=>v.yes)&&a.some(v=>!v.yes))mixed++;for(const v of a.concat(b))A(v.why,m.id+' '+v.name)}}
console.log('passes: stranger '+low+', respected '+high+' of '+n+', split votes '+mixed);A(low<n*.45&&high>n*.75&&mixed>n*.4);
const k={res:{gold:500}};M.refuse(k,'x');A.equal(M.plotter(k),null);M.refuse(k,'x');A.equal(M.plotter(k),'x');A.equal(M.plot(k,'x','pay',0).revolt,false);A.equal(k.res.gold,280);A.equal(M.plotter(k),null);k.refused.x=2;A.equal(M.plot(k,'x','arrest',.9).revolt,true);k.refused.x=2;A.equal(M.plot(k,'x','ignore',.1).revolt,false);
A.equal(M.wait(k,0),0);k.moot.at=0;A.equal(M.wait(k,200),1000);console.log('moot OK');
