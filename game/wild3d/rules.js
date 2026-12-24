// The three games of the wild (throw the net, fly your falcon, slay the beast): the rules only. No drawing, no clock, no dice of its own (chance is handed in).
(function(root){
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// Every number marked GUESS waits for the owner's feel on the phone.
const LAKE={rx:14,rz:17},ARENA={x:0,z:62,r:19};
const NET={time:45,nets:5,big:9,r:3.2,wider:.45,fly:.75,origin:{x:0,z:20},most:4};// GUESS
const FISH={perch:{gold:3,food:3},trout:{gold:5,food:4},salmon:{gold:7,food:5},char:{gold:7,food:4},catfish:{gold:18,food:9},pike:{gold:15,food:8},king:{gold:120,food:0},carp:{gold:25,food:6}};// GUESS
const FAL={time:45,more:3,cruise:15,turn:1.7,dive:34,diveFor:1.5,hit:1.7,see:46,goldFar:32,goldAngle:.2,chain:7,chainMost:3,duck:9,gold:{mallard:5,rare:25},most:4};// GUESS
const BEAR={hp:140,hearts:3,arrow:1.1,arrowEvery:.75,arrowFar:17,strike:13,spear:3,rage:.5,most:4,walk:3.6,ride:11.5};// GUESS
const inLake=(x,z,k=1)=>(x/(LAKE.rx*k))**2+(z/(LAKE.rz*k))**2<=1;
// pull (in screens: 1 = the height of the screen) to the place where the net lands: pull down for further, left for right
function aim(px,py){let x=NET.origin.x-px*62,z=NET.origin.z-Math.max(0,py)*125;z=clamp(z,-LAKE.rz,NET.origin.z);x=clamp(x,-LAKE.rx,LAKE.rx);return{x,z,wet:inLake(x,z,1.05),pull:Math.hypot(px,py)}}
const netSize=l=>NET.r+NET.wider*(l||0);
const caught=(L,x,z,r)=>L.filter(f=>Math.hypot(f.x-x,f.z-z)<=r);
// a big haul gives a net back, a pike in the net tears it: half of the fish get out
// unless it is nearly alone in the net: then the pike itself is caught
function haul(kinds,pike){if(pike&&kinds.length<=2){kinds=kinds.concat('pike');pike=false}const n=pike?Math.floor(kinds.length/2):kinds.length,L=kinds.slice().sort((a,b)=>FISH[b].gold-FISH[a].gold).slice(kinds.length-n);let gold=0,food=0;for(const k of L){gold+=FISH[k].gold;food+=FISH[k].food}const big=!pike&&n>=NET.big;if(big)gold=Math.round(gold*1.5);return{n,gold,food,big,back:big?1:0,kept:L}}
// how well the falcon is lined up on a bird: 0 nothing, 1 it may work, 2 gold
function lock(angle,dist){return dist>FAL.see||angle>.75?0:angle<=FAL.goldAngle&&dist<=FAL.goldFar?2:1}
const chainPay=(kind,chain)=>FAL.gold[kind]*Math.min(FAL.chainMost,Math.max(1,chain));
// each catch gives time, less every time, so a flight always ends
const moreTime=n=>Math.max(.3,FAL.more-n*.2);
const diveSpeed=l=>FAL.dive+(l||0)*2.5,duckTurn=q=>q===2?4.2:1.5;
// the beast: is the rider in the red?
const ATT={swipe:{far:8.5,half:.95,wind:.95},slam:{r:7,wind:1.05},charge:{len:30,half:2.3,wind:.9,speed:27},rocks:{r:2.9,wind:1.25}};// GUESS
function red(a,p){const dx=p.x-a.x,dz=p.z-a.z;if(a.kind==='swipe'){const d=Math.hypot(dx,dz);if(d>ATT.swipe.far)return false;if(d<1.2)return true;let t=Math.atan2(dz,dx)-a.dir;t=Math.atan2(Math.sin(t),Math.cos(t));return Math.abs(t)<=ATT.swipe.half}
 if(a.kind==='slam')return Math.hypot(dx,dz)<=ATT.slam.r;if(a.kind==='rocks')return a.at.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<=ATT.rocks.r);
 const c=Math.cos(a.dir),s=Math.sin(a.dir),along=dx*c+dz*s,off=Math.abs(dz*c-dx*s);return along>=-1.5&&along<=(a.len||ATT.charge.len)&&off<=ATT.charge.half}
// each beast you slay is followed by a stronger one
const beastHp=n=>Math.round(BEAR.hp*(1+.18*Math.min(5,n||0)));
function nextAttack(dist,rage,last,r){const L=dist<8?['swipe','slam','swipe']:['charge','charge','rocks'];if(rage)L.push(dist<8?'charge':'rocks');let k=L[Math.floor(r*L.length)];if(k===last)k=L.find(q=>q!==last)||k;return k==='rocks'&&!rage?'charge':k}
const strike=l=>BEAR.strike+BEAR.spear*(l||0);
const price=l=>[60,140,260,420][l];// GUESS
function stars(game,v){const G={net:[25,45,70],falcon:[5,9,14],beast:[1,2,3]}[game];return G.filter(x=>v>=x).length}
const API={LAKE,ARENA,NET,FISH,FAL,BEAR,ATT,clamp,inLake,aim,netSize,caught,haul,lock,chainPay,moreTime,diveSpeed,duckTurn,red,beastHp,nextAttack,strike,price,stars};
if(typeof module!=='undefined')module.exports=API;else root.Wild3Rules=API;
})(typeof window!=='undefined'?window:globalThis);
