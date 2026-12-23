// The lords on the field. Each rides with his standard, gives heart to the squads near him, fights, and can meet the other lord in a duel.
// Pure rules, no screen, no clock. The dice are seeded, so the same battle rolls the same. GUESS: all numbers.
(function(root){
'use strict';
const HP=700,NEAR=15,HEART=.9,ZEAL=1.06,REACH=2.7,EVERY=1.15,HIT=22,BITE=4.2,RIDE=5.4,FALL=16,LIFT=8,REFUSE=7;
const MOVES=['strike','guard','feint'],BEATS={strike:'feint',guard:'strike',feint:'guard'};      // a strike catches a feint, a guard turns a strike, a feint goes round a guard
const TELL={strike:['He lifts his blade high','He leans in, teeth bare','He spurs his horse at you'],guard:['He hides behind his shield','He sits still and waits','He draws his elbow in'],feint:['His eyes flick to your side','His wrist turns, too quick','He smiles for no reason']};
const roll=s=>(s.dice=(Math.imul((s.dice||616)>>>0,1664525)+1013904223)>>>0)/4294967296;
function setup(s,list){s.heroes=[null,null];s.inspired={};s.duel=s.dare=null;s.duels=0;for(const t of[0,1]){const h=list&&list[t];if(!h)continue;const sg=t?-1:1;s.heroes[t]={team:t,name:h.name,id:h.id,p:h.p||{},might:Math.max(3,Math.min(5,h.might||3)),hp:HP,max:HP,x:0,z:s.field?sg*62:t?-9:74,y:0,angle:t?0:Math.PI,cool:1,swing:0,walk:0,moving:false,way:null,foe:null,bold:!!h.bold}}s.dice=(616+(list&&list.seed||0))>>>0;}
const up=h=>!!h&&h.hp>0,both=s=>!!s.heroes&&up(s.heroes[0])&&up(s.heroes[1]);
function shake(s,team,n){for(const q in s.lines||{})if(s.lines[q].team===team&&s.morale[q]!=null)s.morale[q]=Math.max(1,Math.min(100*(s.nerve[q]||1),s.morale[q]+n/(n<0?s.nerve[q]||1:1)))}
function down(s,h,how){if(!up(h))return;h.hp=0;h.fell=s.time;h.how=how;shake(s,h.team,-FALL);shake(s,1-h.team,LIFT);if(s.fx)s.fx.push({n:s.fxn++,kind:'lord',x:h.x,z:h.z,t:s.time,team:h.team,how})}
function order(s,team,points,foe){const h=s.heroes&&s.heroes[team];if(!up(h)||s.duel||!points.length)return false;h.way=points.map(p=>({x:Math.max(-54,Math.min(54,p.x)),z:Math.max(-80,Math.min(80,p.z))}));h.foe=foe==null?null:foe;h.told=true;return true}
function home(s,team){const h=s.heroes&&s.heroes[team];if(!h)return false;h.way=null;h.foe=null;h.told=false;return true}
// in a siege the lords keep to their side of a standing gate, and go through an open one in the middle
const ward=z=>z>1?0:z>-36?1:2;
function lead(s,h,x,z){if(s.field)return[x,z];const open=[!(s.gates[0]>0),!(s.gates[1]>0)];if(h.team)z=Math.max(-61,Math.min(-4,z));else z=Math.max(!open[0]?5:!open[1]?-32:-61,z);const from=ward(h.z),to=ward(z);x=Math.max(z<1?-11:-44,Math.min(z<1?11:44,x));if(from===to)return[x,z];const k=to>from?from:from-1,gate=k?-36:0,sg=to>from?1:-1;if(h.team&&!open[k])return[x,Math.min(h.z,gate-4)];return Math.abs(h.x)>1.5&&(h.z-gate)*sg>0?[0,gate+sg*4]:[0,gate-sg*4.5]}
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
  if(go){const [x,z]=lead(s,h,go.x,go.z),there=ride(h,x,z,v,dt);if(there&&(Math.hypot(h.x-go.x,h.z-go.z)<1||!s.field&&ward(z)===ward(h.z)&&Math.abs(z-h.z)<.5&&Math.abs(x-h.x)<.5&&(ward(go.z)===ward(h.z)||h.team||s.gates[ward(h.z)]>0)))h.way.shift();if(!h.way.length)h.way=null}
  else if(h.foe!=null&&foes.some(f=>f.q===h.foe&&!f.run)){const f=foes.find(f=>f.q===h.foe);if(Math.hypot(f.x-h.x,f.z-h.z)>3)ride(h,...lead(s,h,f.x,f.z),v,dt)}
  else if(!s.field&&!h.told){h.foe=null;const l=mine.filter(m=>!m.run).sort((a,b)=>b.n-a.n)[0],inside=foes.filter(f=>ward(f.z)>0).length;const at=h.team?[2.5,inside?s.gates[1]>0?-22:-44:-10]:l?[l.x*.4+3,Math.max(s.gates[0]>0?30:-61,l.z+9)]:[h.x,h.z];const [x,z]=lead(s,h,...at);if(Math.hypot(x-h.x,z-h.z)>1.5)ride(h,x,z,v,dt)}
  else if(!h.told||h.foe!=null){h.foe=null;const l=mine.filter(m=>!m.run).sort((a,b)=>b.n-a.n)[0];if(l){const near=foes.filter(f=>!f.run).sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[0];if(h.bold&&!hurt&&near&&Math.hypot(near.x-l.x,near.z-l.z)<9)ride(h,near.x,near.z+sg*1.5,v,dt);else ride(h,l.x+3,l.z+sg*6.5,Math.min(v,Math.hypot(l.x+3-h.x,l.z+sg*6.5-h.z)*2),dt)}}
  const near=[];for(const u of api.live)if(u.team!==h.team&&u.hp>0&&!u.high&&(s.field||(u.zone||0)===ward(h.z))){const d=Math.hypot(u.x-h.x,u.z-h.z);if(d<REACH&&!s.rout[u.squad])near.push([d,u])}
  if(near.length){near.sort((a,b)=>a[0]-b[0]);h.hp-=Math.min(7,near.length)*BITE*dt;const u=near[0][1];if(!go)h.angle=Math.atan2(u.x-h.x,u.z-h.z);if(h.cool<=0){h.cool=EVERY;h.swing=.43;for(const [,b]of near.slice(0,3))api.hurt(b,HIT*(b.weight||1),1.5)}if(h.hp<=0){h.hp=1;down(s,h,'cut down')}}
  else if(h.hp<h.max)h.hp=Math.min(h.max,h.hp+dt*2.5)}
 // a bold lord calls you out when the fight has begun
 const e=s.foe!=null&&s.heroes[s.foe];if(up(e)&&both(s)&&!s.duels&&!s.duel&&!s.dare&&!s.deputy&&(e.p.B||3)>=4&&s.time>(s.dareAt||(s.dareAt=22+roll(s)*18))){s.dare={by:s.foe,at:s.time};s.duels=1}}
const mayCall=s=>both(s)&&!s.duels&&!s.duel&&!s.dare&&!s.winner&&s.time>4;
// you call him out. A lord who fears to lose says no, and his men hear it
function call(s,team){if(!mayCall(s))return null;s.duels=1;const e=s.heroes[1-team],me=s.heroes[team],B=e.p.B||3;if(B<=2||B===3&&e.hp<me.hp*.6){shake(s,1-team,-REFUSE);return'refused'}begin(s);return'duel'}
function reply(s,yes){if(!s.dare)return null;const mine=1-s.dare.by;s.dare=null;if(!yes||!both(s)){shake(s,mine,-REFUSE);return'refused'}begin(s);return'duel'}
function begin(s){const [a,b]=s.heroes;const gate=!s.field&&s.gates[0]>0,back=s.field?null:[a,b].map(h=>[h.x,h.z]);if(!s.field){const m=gate||ward(a.z)!==ward(b.z)?17:Math.max(-26,Math.min(a.z,(a.z+b.z)/2));a.x=b.x=0;a.z=m+4;b.z=m-4;if(ward(m)===1&&m>-8){a.z-=6;b.z-=6}}
 s.duel={back,x:(a.x+b.x)/2,z:(a.z+b.z)/2,born:s.time,hearts:[a.might,b.might],round:0,last:null};a.way=b.way=null;next(s)}
function next(s){const d=s.duel,e=s.heroes[s.foe],B=e.p.B||3,C=e.p.C||3,w=[1+B*.35,1.6-B*.1+(d.hearts[s.foe]<2?.6:0),.6+C*.3],r=roll(s)*(w[0]+w[1]+w[2]);d.real=r<w[0]?'strike':r<w[0]+w[1]?'guard':'feint';d.lie=roll(s)<.08+C*.06;const shown=d.lie?MOVES[(MOVES.indexOf(d.real)+1+Math.floor(roll(s)*2))%3]:d.real;d.shown=shown;d.tell=TELL[shown][Math.floor(roll(s)*3)];d.round++}
// one exchange of blows: your move against his
function play(s,move){const d=s.duel;if(!d||!MOVES.includes(move))return null;const me=1-s.foe,his=d.real,out=BEATS[move]===his?'won':BEATS[his]===move?'lost':'even',lied=d.lie;for(const h of s.heroes)h.swing=.43;if(out==='won')d.hearts[s.foe]--;if(out==='lost')d.hearts[me]--;d.last={move,his,out,lied};let end=null;
 if(d.hearts[0]<1||d.hearts[1]<1){const l=d.hearts[me]<1?me:s.foe;s.duel=null;s.duelWon=l!==me;sendBack(s,d);down(s,s.heroes[l],'beaten in the duel');end=l===me?'lost':'won'}else next(s);return Object.assign({end},d.last)}
// after a duel at the gate each lord goes back to his own side
function sendBack(s,d){if(d.back)s.heroes.forEach((h,i)=>{[h.x,h.z]=d.back[i]})}
function yieldIt(s){if(!s.duel)return false;const me=1-s.foe;sendBack(s,s.duel);s.duel=null;shake(s,me,-9);shake(s,1-me,4);s.heroes[me].hp=Math.max(1,s.heroes[me].hp*.6);return true}
const zeal=(s,q)=>s.inspired&&s.inspired[q]?ZEAL:1;
function rain(s,team,x,z,r){const h=s.heroes&&s.heroes[1-team];if(up(h)&&!s.duel&&Math.hypot(h.x-x,h.z-z)<r){h.hp-=110;if(h.hp<=0){h.hp=1;down(s,h,'struck by arrows')}}}
const API={ward,HP,NEAR,MOVES,BEATS,TELL,setup,tick,order,home,up,both,mayCall,call,reply,play,yieldIt,zeal,rain,down};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.BattleHero=API;
})(typeof globalThis!=='undefined'?globalThis:this);
