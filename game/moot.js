// The council of your empire, and trouble at home. Five heads of clans vote with their own reasons; clans you keep refusing start to plot. Pure rules. GUESS: all numbers.
(function(root){
'use strict';
const WAIT=1200,MOTIONS=[
 {id:'war',title:'War',target:true,text:'Your whole empire marches on them.',lean:p=>2*(p.B-3)+(3-p.M)},
 {id:'peace',title:'Peace',target:true,text:'The fighting ends, for them and for you.',lean:p=>2*(p.M-3)+(3-p.B)+1},
 {id:'levy',title:'A levy',text:'Every clan that says yes sends you 20 foot soldiers.',lean:p=>(p.L-3)+(p.H-3)},
 {id:'purse',title:'A common purse',text:'Every clan that says yes sends you 90 gold.',lean:p=>(3-p.G)*1.5+(p.L-3)},
 {id:'fairs',title:'Open fairs',text:'Every realm you are not at war with likes you 8 better.',lean:p=>(p.G-3)+(p.M-3)}];
const moot=k=>k.moot=k.moot||{at:-1e9,held:0},wait=(k,t)=>Math.max(0,moot(k).at+WAIT-t);
const trait=p=>Object.assign({B:3,M:3,G:3,H:3,L:3,A:3},p||{});
// heads: [{id, clan, name, personality, bond}]. x: {kin (goodwill -100..100), points, owed{clan:n}, refused{clan:n}}
function vote(m,heads,x){return heads.map(h=>{const p=trait(h.personality),lean=m.lean(p),F=[['the empire speaks well of you',x.kin/22,'the empire is cold to you'],['your name carries weight',Math.min(3,x.points/90)-.8,'your name is still young'],['remembers your help',2.5*((x.owed||{})[h.clan]||0),''],['',-2*((x.refused||{})[h.clan]||0),'remembers your refusals'],['old friendship',h.bond==='friend'?3:h.bond==='family'?2.5:h.bond?-3:0,'an old quarrel'],['it suits their temper',lean,'it goes against their temper']],v=F.reduce((s,f)=>s+f[1],0),yes=v>0,top=F.filter(f=>yes?f[1]>0:f[1]<0).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0];return{id:h.id,clan:h.clan,name:h.name,yes,score:Math.round(v*10)/10,why:top?yes?top[0]:top[2]:''}})}
const tally=v=>{const yes=1+v.filter(x=>x.yes).length;return{yes,no:v.length+1-yes,passed:yes>(v.length+1)/2}};
// ---- refusals turn into plots
const PLOT={at:2,cost:220,arrest:.65,ignore:.55};
const refuse=(k,clan)=>{const r=k.refused=k.refused||{};r[clan]=(r[clan]||0)+1};
const plotter=k=>Object.keys(k.refused||{}).find(c=>k.refused[c]>=PLOT.at)||null;
// gives {revolt} when a place of yours should break away
function plot(k,clan,answer,r){k.refused[clan]=0;if(answer==='pay'){k.res.gold-=PLOT.cost;return{revolt:false,kin:4,say:'They eat at your table and look at their plates. It is over.'}}
  if(answer==='arrest')return r<PLOT.arrest?{revolt:false,kin:-6,renown:4,say:'Taken in their beds, before the first torch was lit.'}:{revolt:true,kin:-10,say:'Someone warned them. The beds were empty, and the bells began to ring.'};
  return r<PLOT.ignore?{revolt:false,kin:0,say:'It was talk, and it stayed talk.'}:{revolt:true,kin:-4,say:'It was not only talk.'}}
const API={WAIT,MOTIONS,moot,wait,vote,tally,PLOT,refuse,plotter,plot};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Moot=API;
})(typeof globalThis!=='undefined'?globalThis:this);
