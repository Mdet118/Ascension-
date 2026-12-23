// The ground of one open battle: hills, a river with fords or a bridge, woods, and the sky above. The same for both sides: everything lies mirrored
// round the middle. Pure rules, no screen, no clock; the seed comes from the place on the map and the day. GUESS: all numbers.
(function(root){
'use strict';
const SKY={clear:{name:''},rain:{name:'Rain',range:.86,arrow:.85,charge:.9,say:'Rain: bowstrings are wet, arrows are weaker'},fog:{name:'Fog',range:.72,arrow:.9,say:'Fog: archers must come close'},
 dusk:{name:'Dusk',say:'Dusk: the sun is low'},night:{name:'Night',range:.8,arrow:.85,say:'Night: burning arrows, but archers do not see far'},snow:{name:'Snowfall',range:.9,arrow:.95,charge:.92,say:'Snow falls: arrows and horses are slower'},
 sand:{name:'Sandstorm',range:.72,arrow:.85,say:'Sandstorm: archers must come close'}};
const WIDE=3.7,FORD=6,BRIDGE=3.4;
const CHANCE={river:.85,coast:.4,swamp:.55,plains:.4,forest:.3,hills:.25,tundra:.3,snow:.25};
function make(biome,seed){let v=(seed>>>0)||1;const r=()=>((v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296);for(let i=0;i<4;i++)r();
 const g={biome,hills:[],woods:[],river:null,sky:'clear'},pair=(l,o)=>{l.push(o,Object.assign({},o,{x:-o.x,z:-o.z}))};
 if(r()<(CHANCE[biome]||0))g.river={bend:3+r()*5,ford:18+r()*12,bridge:r()<.45};
 const steep=['hills','mountain'].includes(biome),n=steep?2:['plains','desert','tundra','snow','badlands','volcanic','forest'].includes(biome)&&r()<.65?1:0;
 for(let i=0;i<n;i++)pair(g.hills,{x:(r()<.5?-1:1)*(i?30+r()*10:6+r()*16),z:17+r()*7+(g.river?3:0),r:12+r()*5,h:(steep?3.1:2.1)+r()*.9});
 const w=biome==='forest'?2:['plains','hills','river'].includes(biome)&&r()<.6?1:0;for(let i=0;i<w;i++)pair(g.woods,{x:(r()<.5?-1:1)*(i?14+r()*10:34+r()*9),z:(g.river?14:7)+r()*14,r:7+r()*3});
 const k=r(),dry=['desert','badlands'].includes(biome),cold=['snow','tundra'].includes(biome);g.sky=k<.5?'clear':k<.72?(dry?'sand':cold?'snow':'rain'):k<.8?(dry?'clear':'fog'):k<.92?'dusk':'night';return g}
// the same day as on the map (Look.hour in look/look.js): twelve minutes, the last three are night
function hour(time){const p=((time||0)/720+.18)%1;return p>.75&&p<.98?'night':p>.66&&p<=.75||p>=.98||p<.03?'dusk':'day'}
// the sky of a battle: night and dusk come from the clock, the weather of the day from the seed
const sky=(g,time)=>{const h=hour(time);return h!=='day'?h:g&&!['night','dusk'].includes(g.sky)?g.sky:'clear'};
const bed=(g,x)=>g.river?g.river.bend*Math.sin(x*.05):0;
// what lies under a man's feet in the river: deep water, a ford, a bridge, or null on dry land
function wet(g,x,z){if(!g||!g.river)return null;if(Math.abs(z-bed(g,x))>WIDE)return null;if(g.river.bridge&&Math.abs(x)<BRIDGE)return'bridge';return Math.abs(Math.abs(x)-g.river.ford)<FORD?'ford':'deep'}
function rise(g,x,z){let h=0;if(g)for(const m of g.hills){const d=Math.hypot(x-m.x,z-m.z)/m.r;if(d<1){const t=1-d;h=Math.max(h,m.h*t*t*(3-2*t))}}return h}
const height=(g,x,z)=>rise(g,x,z)+(wet(g,x,z)==='bridge'?.75:wet(g,x,z)==='deep'?-.35:0);
const wooded=(g,x,z)=>!!g&&g.woods.some(w=>Math.hypot(x-w.x,z-w.z)<w.r);
function pace(g,u,horse){if(!g)return 1;const w=wet(g,u.x,u.z);let n=w==='deep'?.45:w==='ford'?.78:1;if(wooded(g,u.x,u.z))n*=horse?.65:.9;const up=rise(g,u.x+Math.sin(u.angle)*1.5,u.z+Math.cos(u.angle)*1.5)-rise(g,u.x,u.z);return n*(up>.12?.8:up<-.12?1.08:1)}
const reach=(g,u)=>g?Math.min(1.18,1+.06*Math.max(0,rise(g,u.x,u.z)))*(SKY[g.sky].range||1):1;
function blow(g,a,b,ranged,charge){if(!g)return 1;const up=rise(g,a.x,a.z)-rise(g,b.x,b.z),S=SKY[g.sky];
 if(ranged)return(S.arrow||1)*(wooded(g,b.x,b.z)?.6:1)*(up>1?1.1:1);let n=up>.7?1.12:up<-.7?.9:1;if(wet(g,a.x,a.z)==='deep')n*=.75;
 if(charge)n*=(S.charge||1)*(up<-.5?.6:up>.5?1.2:1)*(wooded(g,b.x,b.z)||wet(g,a.x,a.z)==='deep'||wet(g,b.x,b.z)==='deep'?.35:1);return n}
function say(g){const l=[];if(!g)return l;if(SKY[g.sky].say)l.push(SKY[g.sky].say);if(g.river)l.push(g.river.bridge?'A river with a bridge: men in deep water are slow and weak':'A river: cross at the fords, deep water is slow');if(g.hills.length)l.push('Take a hill: arrows fly farther and blows fall harder from above');if(g.woods.length)l.push('Woods hide men from arrows and stop a charge');return l}
const API={hour,sky,SKY,WIDE,FORD,BRIDGE,make,bed,wet,rise,height,wooded,pace,reach,blow,say};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.BattleField=API;
})(typeof globalThis!=='undefined'?globalThis:this);
