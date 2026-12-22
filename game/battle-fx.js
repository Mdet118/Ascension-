// Battle feel (owner request 2026-12-20: "animation realism, battle feel first"). Pure helpers, no screen and no clock of their own:
// staggered attack and block poses per soldier, hit reactions, impact sparks and dust puffs, arrow flight. Render only: the sim is untouched.
// Numbers marked GUESS are tuned by eye.
(function(root){
'use strict';
const MAX_PARTS=240;   // GUESS: cap so a big battle never stalls a phone
const hash=(a,b)=>{let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
// Each soldier swings and blocks on their own rhythm so a line never moves as one. Returns 'attack' or 'defend'.
function pose(i,seed,now){const period=1.5+hash(i,seed)*1.1,ph=hash(seed,i+91)*period,u=((now+ph)%period)/period;return u<.62?'attack':'defend'}
// Time into the current pose so the sprite starts its swing at the start of the pose, not mid-frame.
function poseTime(i,seed,now){const period=1.5+hash(i,seed)*1.1,ph=hash(seed,i+91)*period,t=(now+ph)%period;return t<period*.62?t:t-period*.62}
// Which soldiers of a squad flinch when it loses men: 1 to 3 of its figures, repeatable from the same inputs.
function flinchers(n,seed,tick,lost){const out=[],want=Math.max(1,Math.min(3,lost|0||1));for(let k=0;k<want&&out.length<n;k++){const i=Math.floor(hash(seed+k,tick)*n);if(!out.includes(i))out.push(i)}return out}
// Knockback offset (field units fraction of figure size) over a reaction of length dur: quick shove, slow settle.
function knock(u){u=Math.max(0,Math.min(1,u));return u<.25?u/.25:1-(u-.25)/.75}
// Soft idle sway so a standing formation breathes (pixels at size 1).
function sway(i,seed,now){const p=hash(i,seed+7)*6.28;return{x:Math.sin(now*1.1+p)*.012,y:Math.sin(now*1.7+p*1.3)*.006}}
const KINDS={dust:{life:.9,r0:.25,r1:1.1},spark:{life:.22,r0:.1,r1:.5},ring:{life:.3,r0:.2,r1:1.2},flash:{life:.12,r0:.3,r1:.9}};
function create(){return{list:[],n:0}}
function spawn(fx,kind,x,y,now,o){if(!KINDS[kind])return false;if(fx.list.length>=MAX_PARTS)return false;o=o||{};const id=++fx.n;fx.list.push({kind,x,y,t0:now,seed:id,vx:o.vx||0,vy:o.vy||0,s:o.s||1});return true}
function prune(fx,now){fx.list=fx.list.filter(p=>now-p.t0<KINDS[p.kind].life);return fx.list.length}
// u = 0..1 through the particle's life, with its current size (in figure units) and alpha.
function state(p,now){const K=KINDS[p.kind],u=Math.max(0,Math.min(1,(now-p.t0)/K.life)),r=(K.r0+(K.r1-K.r0)*Math.sqrt(u))*p.s;
  const a=p.kind==='spark'||p.kind==='flash'?1-u:p.kind==='ring'?.8*(1-u):.5*(1-u)*(1-u);return{u,r,a,x:p.x+p.vx*u,y:p.y+p.vy*u-(p.kind==='dust'?u*.8:0)}}
// An impact where two squads meet: a spark burst and, now and then, dust.
function impact(fx,x,y,now,seed){let k=0;k+=spawn(fx,'flash',x,y,now,{s:1})?1:0;for(let i=0;i<3;i++){const a=hash(seed,i+now*7|0)*6.28;k+=spawn(fx,'spark',x,y,now,{vx:Math.cos(a)*.9,vy:Math.sin(a)*.6-.3,s:1})?1:0}
  if(hash(seed,now*3|0)<.5)k+=spawn(fx,'dust',x,y,now,{s:.8})?1:0;return k}
// Arrow in flight: position, height and its ground heading and pitch (positive rising, negative falling), u 0..1.
function arrow(f,u,lift){const x=f.x0+(f.x1-f.x0)*u,y=f.y0+(f.y1-f.y0)*u,h=Math.sin(u*Math.PI)*lift,dh=Math.cos(u*Math.PI)*Math.PI*lift;
  const dx=f.x1-f.x0,dy=f.y1-f.y0;return{x,y,h,ang:Math.atan2(dy,dx||1e-6),pitch:Math.atan2(dh,Math.hypot(dx,dy)||1)}}
const BattleFx={MAX_PARTS,KINDS,hash,pose,poseTime,flinchers,knock,sway,create,spawn,prune,state,impact,arrow};
if(typeof module!=='undefined'&&module.exports)module.exports=BattleFx;else root.BattleFx=BattleFx;
})(typeof globalThis!=='undefined'?globalThis:this);
