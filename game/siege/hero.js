// The lords on the field. Each rides with his standard, gives heart to the squads near him, fights, and can meet the other lord in a duel.
// Pure rules, no screen, no clock. The dice are seeded, so the same battle rolls the same. GUESS: all numbers.
(function(root){
'use strict';
const HP=700,NEAR=15,HEART=.9,ZEAL=1.06,REACH=2.7,EVERY=1.1,HIT=30,BITE=4.2,RIDE=5.4,FALL=16,LIFT=8,REFUSE=7;
const roll=s=>(s.dice=(Math.imul((s.dice||616)>>>0,1664525)+1013904223)>>>0)/4294967296;
function setup(s,list){s.heroes=[null,null];s.inspired={};s.duel=s.dare=null;s.duels=0;for(const t of[0,1]){const h=list&&list[t];if(!h)continue;const sg=t?-1:1;s.heroes[t]={team:t,name:h.name,id:h.id,p:h.p||{},might:Math.max(3,Math.min(5,h.might||3)),hit:1+(h.gear?.dmg||0),hp:Math.round(HP*(1+(h.gear?.hp||0))),max:Math.round(HP*(1+(h.gear?.hp||0))),x:0,z:s.field?sg*62:t?-9:74,y:0,angle:t?0:Math.PI,cool:1,swing:0,walk:0,moving:false,way:null,foe:null,bold:!!h.bold}}s.dice=(616+(list&&list.seed||0))>>>0;}
const up=h=>!!h&&h.hp>0,both=s=>!!s.heroes&&up(s.heroes[0])&&up(s.heroes[1]);
function shake(s,team,n){for(const q in s.lines||{})if(s.lines[q].team===team&&s.morale[q]!=null)s.morale[q]=Math.max(1,Math.min(100*(s.nerve[q]||1),s.morale[q]+n/(n<0?s.nerve[q]||1:1)))}
function down(s,h,how){if(!up(h))return;h.hp=0;h.fell=s.time;h.how=how;shake(s,h.team,-FALL);shake(s,1-h.team,LIFT);if(s.fx)s.fx.push({n:s.fxn++,kind:'lord',x:h.x,z:h.z,t:s.time,team:h.team,how})}
function order(s,team,points,foe){const h=s.heroes&&s.heroes[team];if(!up(h)||s.duel||!points.length)return false;h.way=points.map(p=>({x:Math.max(-54,Math.min(54,p.x)),z:Math.max(-80,Math.min(80,p.z))}));h.foe=foe==null?null:foe;h.told=true;return true}
function home(s,team){const h=s.heroes&&s.heroes[team];if(!h)return false;h.way=null;h.foe=null;h.told=false;return true}
// in a siege the lords keep to their side of a standing gate, and go through an open one in the middle
const ward=z=>z>1?0:z>-36?1:2;
function lead(s,h,x,z){if(s.field)return[x,z];const open=[!(s.gates[0]>0),!(s.gates[1]>0)];if(h.team)z=Math.max(-61,Math.min(-4,z));else z=Math.max(!open[0]?5:!open[1]?-32:s.gates[2]>0?-54:-61,z);const from=ward(h.z),to=ward(z);x=Math.max(z<1?-11:-44,Math.min(z<1?11:44,x));if(from===to)return[x,z];const k=to>from?from:from-1,gate=k?-36:0,sg=to>from?1:-1;if(h.team&&!open[k])return[x,Math.min(h.z,gate-4)];return Math.abs(h.x)>1.5&&(h.z-gate)*sg>0?[0,gate+sg*4]:[0,gate-sg*4.5]}
function ride(h,x,z,v,dt){const dx=x-h.x,dz=z-h.z,d=Math.hypot(dx,dz);if(d<.4)return true;const n=Math.min(d,v*dt);h.x+=dx/d*n;h.z+=dz/d*n;h.angle=Math.atan2(dx,dz);h.walk+=n*2.6;h.moving=true;return false}
// api: {live, hurt(unit,damage,shake), stride, pace(hero)}
function tick(s,dt,api){if(!s.heroes)return;s.inspired={};
 if(s.duel){const d=s.duel,a=(s.time-d.born)*.9;for(const h of s.heroes){h.moving=false;h.swing=Math.max(0,h.swing-dt);const k=a+(h.team?Math.PI:0),x=d.x+Math.sin(k)*2.7,z=d.z+Math.cos(k)*2.7;ride(h,x,z,9,dt);h.angle=Math.atan2(d.x-h.x,d.z-h.z)+.5}
  for(const u of api.live){const x=u.x-d.x,z=u.z-d.z,r=Math.hypot(x,z);if(r<7.5&&r>.1&&(!api.siege||!u.high&&['field','street','sortie','relief'].includes(u.stage)&&(u.z>9||u.zone===1))){u.x+=x/r*dt*7;u.z+=z/r*dt*7}}   // both armies make a ring
 }
 for(const h of s.heroes){if(!up(h))continue;const sg=h.team?-1:1;
  for(const q in s.lines||{}){const l=s.lines[q];if(l.team===h.team&&Math.hypot(l.x-h.x,l.z-h.z)<NEAR){s.inspired[q]=1;if(!s.rout[q]||Math.hypot(l.x-h.x,l.z-h.z)<9)s.morale[q]=Math.min(100*(s.nerve[q]||1),s.morale[q]+HEART*dt)}}
  if(s.duel)continue;h.moving=false;h.cool-=dt;h.swing=Math.max(0,h.swing-dt);const v=RIDE*(api.stride||1)*(api.pace?api.pace(h):1),mine=[],foes=[];for(const q in s.lines||{}){const l=s.lines[q];(l.team===h.team?mine:foes).push(Object.assign({q:+q,run:!!s.rout[q]},l))}
  const hurt=h.hp<h.max*.35,go=h.way&&h.way[0];
  if(go){const [x,z]=lead(s,h,go.x,go.z),there=ride(h,x,z,v,dt);if(there&&(Math.hypot(h.x-go.x,h.z-go.z)<1||!s.field&&ward(z)===ward(h.z)&&Math.abs(z-h.z)<.5&&Math.abs(x-h.x)<.5&&(ward(go.z)===ward(h.z)||h.team||s.gates[ward(h.z)]>0)))h.way.shift();if(!h.way.length){h.way=null;h.since=s.time}}
  else if(h.foe!=null&&foes.some(f=>f.q===h.foe&&!f.run)){const f=foes.find(f=>f.q===h.foe);if(Math.hypot(f.x-h.x,f.z-h.z)>3)ride(h,...lead(s,h,f.x,f.z),v,dt)}
  else if(!s.field&&!h.told&&!hurt&&(()=>{const f=foes.filter(f=>!f.run&&ward(f.z)===ward(h.z)&&(f.z<1||f.z>2)).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];if(!f||Math.hypot(f.x-h.x,f.z-h.z)>13)return false;if(Math.hypot(f.x-h.x,f.z-h.z)>2)ride(h,...lead(s,h,f.x,f.z),v,dt);return true})());   // the fight has come to him: he joins it
  else if(!s.field&&!h.told){h.foe=null;const l=mine.filter(m=>!m.run).sort((a,b)=>b.n-a.n)[0],inside=foes.filter(f=>ward(f.z)>0).length;const at=h.team?[2.5,inside?s.gates[1]>0?-22:-44:-10]:l?[l.x*.4+3,Math.max(s.gates[0]>0?30:-61,l.z+9)]:[h.x,h.z];const [x,z]=lead(s,h,...at);if(Math.hypot(x-h.x,z-h.z)>1.5)ride(h,x,z,v,dt)}
  else if(!h.told||h.foe!=null){h.foe=null;const l=mine.filter(m=>!m.run).sort((a,b)=>b.n-a.n)[0];if(l){const near=foes.filter(f=>!f.run).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];if(!hurt&&near&&Math.hypot(near.x-l.x,near.z-l.z)<(h.bold?12:8))ride(h,near.x,near.z+sg*1.5,v,dt);else ride(h,l.x+3,l.z+sg*6.5,Math.min(v,Math.hypot(l.x+3-h.x,l.z+sg*6.5-h.z)*2),dt)}}
  // he waits where you sent him, but not for ever: when the fight has moved on he goes after his men
  if(h.told&&!h.way&&h.foe==null&&s.time-(h.since??s.time)>14&&!foes.some(f=>!f.run&&Math.hypot(f.x-h.x,f.z-h.z)<16))h.told=false;
  const near=[];for(const u of api.live)if(u.team!==h.team&&u.hp>0&&!u.high&&(s.field||Math.min(2,u.zone||0)===ward(h.z)&&!(u.zone===3&&s.gates[2]>0))){const d=Math.hypot(u.x-h.x,u.z-h.z);if(d<REACH&&!s.rout[u.squad])near.push([d,u])}
  if(near.length){near.sort((a,b)=>a[0]-b[0]);h.hp-=Math.min(7,near.length)*BITE*dt;const u=near[0][1];if(!go)h.angle=Math.atan2(u.x-h.x,u.z-h.z);if(h.cool<=0){h.cool=EVERY;h.swing=.43;for(const [,b]of near.slice(0,3))api.hurt(b,HIT*(h.hit||1)*(b.weight||1),1.5)}if(h.hp<=0){h.hp=1;down(s,h,'cut down')}}
  else if(h.hp<h.max)h.hp=Math.min(h.max,h.hp+dt*2.5)}
 // a bold lord calls you out when the fight has begun
 const e=s.foe!=null&&s.heroes[s.foe];if(up(e)&&both(s)&&!s.duels&&!s.duel&&!s.dare&&!s.deputy&&(e.p.B||3)>=4&&s.time>(s.dareAt||(s.dareAt=22+roll(s)*18))){s.dare={by:s.foe,at:s.time};s.duels=1}}
const mayCall=s=>both(s)&&!s.duels&&!s.duel&&!s.dare&&!s.winner&&s.time>4;
// you call him out. A lord who fears to lose says no, and his men hear it
function call(s,team){if(!mayCall(s))return null;s.duels=1;const e=s.heroes[1-team],me=s.heroes[team],B=e.p.B||3;if(B<=2||B===3&&e.hp<me.hp*.6){shake(s,1-team,-REFUSE);return'refused'}begin(s);return'duel'}
function reply(s,yes){if(!s.dare)return null;const mine=1-s.dare.by;s.dare=null;if(!yes||!both(s)){shake(s,mine,-REFUSE);return'refused'}begin(s);return'duel'}
// ---- the duel: sword against sword, in real time. Blades and guards have four sides as you see them: left, right, high, low.
// He guards one side (strike another), then draws back for a blow (put your blade on that side). The later you turn it, the better: a perfect parry leaves him open.
const DIRS=['left','right','high','low'],PERFECT=.36,HOLD=1.25,WOUND=9,CUT=15,DEEP=13,FINISH=14,CHIP=3;
const other=(s,not)=>{const l=DIRS.filter(d=>!not.includes(d));return l[Math.floor(roll(s)*l.length)]};
function begin(s,lesson){const [a,b]=s.heroes;const gate=!s.field&&s.gates[0]>0,back=s.field?null:[a,b].map(h=>[h.x,h.z]);if(!s.field){const m=gate||ward(a.z)!==ward(b.z)?17:Math.max(-26,Math.min(a.z,(a.z+b.z)/2));a.x=b.x=0;a.z=m+4;b.z=m-4;if(ward(m)===1&&m>-8){a.z-=6;b.z-=6}}
 a.way=b.way=null;const me=s.heroes[1-s.foe],e=s.heroes[s.foe],full=[0,0];full[me.team]=100+(me.might-3)*15;full[e.team]=250+(e.might-3)*40;
 s.duel={back,x:(a.x+b.x)/2,z:(a.z+b.z)/2,born:s.time,t:0,full,hp:full.slice(),state:'guard',dir:other(s,[]),since:0,until:1.4,feint:null,quick:false,blows:0,hits:0,combo:[],me:{busy:0,guard:null,guardUntil:0,last:null},log:[]};s.duelEnd=null}
const say2=(d,kind,more)=>{const e=Object.assign({kind,t:d.t},more);d.log.push(e);return e};
function guardUp(s,d,not){const e=s.heroes[s.foe],B=e.p.B||3;d.state='guard';d.since=d.t;d.until=d.t+1.05+roll(s)*.8-(B-3)*.09;const l=d.me.last;d.dir=l&&!(not||[]).includes(l)&&roll(s)<.55?l:other(s,not||[]);d.hits=0;d.combo=[]}
function draw(s,d,quick){const e=s.heroes[s.foe],C=e.p.C||3,first=d.blows===0;d.state='wind';d.since=d.t;d.quick=!!quick;d.dir=other(s,d.blows%3===2?[]:[d.dir]);const n=(first?1.7:quick?.95:1.2)-(e.might-3)*.09-Math.min(.3,d.blows*.025);d.until=d.t+n;d.span=n;d.feint=d.blows>1&&!quick&&roll(s)<.04+C*.07?{at:d.t+n*.5,to:other(s,[d.dir])}:null;d.blows++}
// time passes. Returns what happened, for the picture and the sounds
function fight(s,dt){const d=s.duel;if(!d)return[];const from=d.log.length,me=1-s.foe,m=d.me;d.t+=dt;
 if(d.feint&&d.t>=d.feint.at){d.dir=d.feint.to;d.feint=null;d.until=Math.max(d.until,d.t+.62);d.span=d.until-d.since;say2(d,'feint',{dir:d.dir})}
 if(d.t>=d.until){
  if(d.state==='guard')draw(s,d),say2(d,'draw',{dir:d.dir});
  else if(d.state==='wind'){if(m.guard===d.dir&&m.guardUntil>=d.t){d.hp[me]-=CHIP;say2(d,'held',{dir:d.dir});d.state='late';d.since=d.t;d.until=d.t+.62}else{d.hp[me]-=CUT+3*(s.heroes[s.foe].might-2);m.busy=d.t+.3;say2(d,'hurt',{dir:d.dir});if(d.hp[me]>0&&roll(s)<.3){draw(s,d,true);say2(d,'draw',{dir:d.dir,quick:true})}else guardUp(s,d)}m.guard=null}
  else guardUp(s,d)}
 over(s,d);return d.log.slice(from)}
// your hand: a stroke or a parry towards one side
function swipe(s,dir){const d=s.duel;if(!d||!DIRS.includes(dir))return null;const m=d.me,foe=s.foe;if(d.t<m.busy)return null;let out;
 if(d.state==='wind'){m.guard=dir;m.guardUntil=d.t+HOLD;if(dir!==d.dir){m.busy=d.t+.5;return say2(d,'wrong',{dir})}
  if(d.until-d.t<=PERFECT&&!d.feint){d.state='open';d.since=d.t;d.until=d.t+1.9;d.combo=[];m.busy=d.t+.12;m.guard=null;return say2(d,'parry',{dir})}m.busy=d.t+.18;return say2(d,'guard',{dir})}
 if(d.state==='guard'&&dir===d.dir){m.busy=d.t+.5;m.last=null;out=say2(d,'blocked',{dir});draw(s,d,true);say2(d,'draw',{dir:d.dir,quick:true});return out}
 m.last=dir;m.guard=null;
 if(d.state==='open'){d.combo.push(dir);let n=DEEP;const fin=d.combo.length===3&&new Set(d.combo).size===3;if(fin)n+=FINISH;d.hp[foe]-=n;m.busy=d.t+.27;out=say2(d,fin?'finisher':'hit',{dir,n,deep:true});if(d.combo.length>=3)guardUp(s,d)}
 else{d.hp[foe]-=WOUND;m.busy=d.t+.3;d.hits++;out=say2(d,'hit',{dir,n:WOUND});if(d.state==='late')guardUp(s,d,[dir]);else{draw(s,d,true);say2(d,'draw',{dir:d.dir,quick:true})}}
 over(s,d);return out}
function over(s,d){const me=1-s.foe;if(s.duel!==d||d.hp[0]>0&&d.hp[1]>0)return;const l=d.hp[me]<=0?me:s.foe;d.hp[l]=0;s.duel=null;s.duelWon=l!==me;s.duelEnd=d;sendBack(s,d);down(s,s.heroes[l],'beaten in the duel')}
// after a duel at the gate each lord goes back to his own side
function sendBack(s,d){if(d.back)s.heroes.forEach((h,i)=>{[h.x,h.z]=d.back[i]})}
function yieldIt(s){if(!s.duel)return false;const me=1-s.foe;sendBack(s,s.duel);s.duel=null;shake(s,me,-9);shake(s,1-me,4);s.heroes[me].hp=Math.max(1,s.heroes[me].hp*.6);return true}
const zeal=(s,q)=>s.inspired&&s.inspired[q]?ZEAL:1;
function rain(s,team,x,z,r){const h=s.heroes&&s.heroes[1-team];if(up(h)&&!s.duel&&Math.hypot(h.x-x,h.z-z)<r){h.hp-=110;if(h.hp<=0){h.hp=1;down(s,h,'struck by arrows')}}}
const API={ward,DIRS,PERFECT,fight,swipe,HP,NEAR,setup,tick,order,home,up,both,mayCall,call,reply,yieldIt,zeal,rain,down};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.BattleHero=API;
})(typeof globalThis!=='undefined'?globalThis:this);
