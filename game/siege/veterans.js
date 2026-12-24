// The second skill of a squad that has reached rank III: shield push, long thrust, war cry, run them down, fire arrows, pinning shot.
// It fills more slowly than the first. The other lord has to show his before it comes, like every skill. Pure rules, no screen, no clock. GUESS: all numbers.
(function(root){
'use strict';
const RANK=3,TIME=1/75,FIGHT=.7,START=.3;
const LIST={
 push:{name:'Shield push',of:'wall',warn:.8,span:0,say:'Push! They stumble back',danger:'are about to push. Step back, or stand deep'},
 thrust:{name:'Long thrust',of:'brace',warn:.9,span:0,say:'Spears out! The first rank falls',danger:'draw back their spears. Do not stand in front of them'},
 roar:{name:'War cry',of:'swing',warn:.9,span:0,say:'A roar goes over the field. They lose heart',danger:'fill their lungs. Keep your lord near your men'},
 hunt:{name:'Run them down',of:'charge',warn:1.2,span:9,say:'Ride down everyone who wavers',danger:'hunt men who waver. Rally them, or cover them'},
 fire:{name:'Fire arrows',of:'volley',warn:1.6,span:0,say:'Fire! The ground burns under them',danger:'light their arrows. Leave the red ring'},
 pin:{name:'Pinning shot',of:'pierce',warn:1.2,span:0,say:'Bolts in legs and shields: they can hardly walk',danger:'aim low. That squad will be slow'}};
const FROM=Object.fromEntries(Object.entries(LIST).map(([k,v])=>[v.of,k]));
const PUSH_AT=8,THRUST_AT=8,ROAR_AT=15,ROAR=13,HEART=9,FIRE_R=5.5,FIRE_T=7,PIN_T=8,PINNED=.45,HUNT=1.9;
// ranks: for each side the rank of its foot, bows and horse, from encounter()
function setup(s,ranks,typeOf){s.elite={};s.fires=[];s.pinned={};for(const u of s.units){const q=u.squad,k=s.skill&&s.skill[q];if(u.ally||!k||s.elite[q])continue;const r=ranks&&ranks[u.team]&&ranks[u.team][typeOf(u)]||1;if(r>=RANK)s.elite[q]={team:u.team,kind:FROM[k.kind],fill:START,until:-1,cast:null,uses:0,rank:r}}}
const men=(s,q)=>s.units.filter(u=>u.squad===+q&&u.hp>0),mid=l=>({x:l.reduce((n,u)=>n+u.x,0)/l.length,z:l.reduce((n,u)=>n+u.z,0)/l.length});
const on=(s,q)=>{const k=s.elite&&s.elite[q];return k&&k.until>s.time?k.kind:null};
const ready=(s,q)=>{const k=s.elite&&s.elite[q];return !!k&&k.fill>=1&&!k.cast&&k.until<=s.time&&!s.rout[q]&&!s.winner&&s.time>0};
// the enemy squad it would be used on: near enough, on the same ground
function mark(s,q){const l=men(s,q);if(!l.length)return null;const me=mid(l),k=s.elite[q],far={push:PUSH_AT,thrust:THRUST_AT,roar:ROAR_AT,hunt:60,fire:(l[0].high?42:32)*(l[0].rangeMul||1)*(l[0].land||1),pin:(l[0].high?40:30)*(l[0].rangeMul||1)*(l[0].land||1)}[k.kind],shoots=k.kind==='fire'||k.kind==='pin',o={};
 for(const u of s.units)if(u.team!==k.team&&u.hp>0&&u.zone<=1&&(shoots||k.kind==='roar'||u.zone===l[0].zone&&!u.high)&&!(s.rout[u.squad]&&k.kind!=='hunt')){const g=o[u.squad]||(o[u.squad]={q:u.squad,x:0,z:0,n:0,w:0});g.x+=u.x;g.z+=u.z;g.n++;g.w+=u.weight||1}
 let b=null,best=-1;for(const g of Object.values(o)){g.x/=g.n;g.z/=g.n;const d=Math.hypot(g.x-me.x,g.z-me.z);if(d>far)continue;const v=k.kind==='fire'?g.w*(s.engaged&&Object.keys(s.engaged).length?1:1)/(d+20):k.kind==='hunt'?((s.rout[g.q]?3:s.morale[g.q]<50?2:0)+1)/(d+10):1/(d+1);if(v>best){best=v;b=g}}return b}
function use(s,q,warn){if(!ready(s,q))return false;const k=s.elite[q],m=mark(s,q);if(!m)return false;k.fill=0;k.full=null;k.uses++;k.cast={at:s.time+(warn||0),x:m.x,z:m.z,on:m.q};return true}
function begin(s,q,api){const k=s.elite[q],c=k.cast,l=men(s,q);k.cast=null;if(!l.length||s.rout[q])return;const me=mid(l);k.until=s.time+LIST[k.kind].span;const near=r=>s.units.filter(u=>u.team!==k.team&&u.hp>0&&!u.high&&u.zone===l[0].zone&&Math.hypot(u.x-me.x,u.z-me.z)<r);
 api.note(k.kind,k.kind==='fire'||k.kind==='pin'?c.x:me.x,k.kind==='fire'||k.kind==='pin'?c.z:me.z,{team:k.team,q:+q});s.by=+q;
 if(k.kind==='push'||k.kind==='thrust')for(const u of near(k.kind==='push'?PUSH_AT:THRUST_AT)){const dx=u.x-me.x,dz=u.z-me.z,d=Math.hypot(dx,dz)||1;if(k.kind==='push'){api.hurt(u,1.1*(u.weight||1),1.6);api.throwBack(u,dx/d,dz/d,2.6)}else if(u.id%2)api.hurt(u,6.5*(u.weight||1),1.2)}
 if(k.kind==='roar')for(const g in s.lines||{}){const o=s.lines[g],d=Math.hypot(o.x-me.x,o.z-me.z);if(d>ROAR_AT||s.morale[g]==null)continue;if(o.team!==k.team)s.morale[g]-=ROAR/(s.nerve[g]||1)*(s.inspired&&s.inspired[g]?.5:1);else s.morale[g]=Math.min(100*(s.nerve[g]||1),s.morale[g]+HEART)}
 if(k.kind==='fire')s.fires.push({x:c.x,z:c.z,r:FIRE_R,team:k.team,q:+q,born:s.time,until:s.time+FIRE_T});
 if(k.kind==='pin')s.pinned[c.on]=s.time+PIN_T;
 if(k.kind==='hunt'){s.focus[q]=c.on;delete(k.team?s.fixed:s.held)[q]}
 s.by=null}
const pace=(s,a)=>(s.pinned&&s.pinned[a.squad]>s.time?PINNED:1)*(on(s,a.squad)==='hunt'?1.3:1);
const deal=(s,a,b)=>on(s,a.squad)==='hunt'&&(s.rout[b.squad]||s.morale[b.squad]<50)?HUNT:1;
function warm(s,q,share){const k=s.elite&&s.elite[q];if(k&&!k.cast&&k.until<=s.time)k.fill=Math.min(1,k.fill+share*FIGHT)}
function judge(s,team,style){for(const q in s.elite){const k=s.elite[q];if(k.team!==team||!ready(s,q)||style==='own'&&s.time-(k.full==null?k.full=s.time:k.full)<8)continue;const m=mark(s,q);if(!m)continue;if(k.kind==='hunt'&&!(s.rout[m.q]||s.morale[m.q]<50))continue;if(k.kind==='roar'&&style!=='bold'&&s.morale[m.q]>66)continue;use(s,q,LIST[k.kind].warn)}}
// api: {hurt(unit,arrows,shake), throwBack(unit,dx,dz,power), note(kind,x,z,more)}
function tick(s,dt,api){if(!s.elite)return;
 for(const q in s.elite){const k=s.elite[q];if(s.rout[q]){k.cast=null;k.until=Math.min(k.until,s.time);continue}if(k.cast){if(s.time>=k.cast.at)begin(s,q,api)}else if(k.until<=s.time)k.fill=Math.min(1,k.fill+dt*TIME)}
 if(s.fires.length){s.fires=s.fires.filter(f=>f.until>s.time);if(s.time>=(s.burnt||0)){s.burnt=s.time+.5;for(const f of s.fires){s.by=f.q;for(const u of s.units)if(u.team!==f.team&&u.hp>0&&!u.high&&u.zone<2&&Math.hypot(u.x-f.x,u.z-f.z)<f.r)api.hurt(u,.75*(u.weight||1),2);s.by=null}}}
 if(s.time>=(s.weighed||0)){s.weighed=s.time+.5;if(s.style&&s.foe!=null)judge(s,s.foe,s.style);if((s.deputy||s.sense)&&s.foe!=null)judge(s,1-s.foe,s.deputy||'own')}}
const API={RANK,LIST,FROM,FIRE_R,setup,on,ready,mark,use,pace,deal,warm,tick};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.SquadVeterans=API;
})(typeof globalThis!=='undefined'?globalThis:this);
