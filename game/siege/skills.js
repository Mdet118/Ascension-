// One skill for every squad, after what it carries: shield wall, brace, wild swing, charge, volley, piercing bolts. It fills while the squad fights.
// The same for both sides. The other lord has to show it first (a warning you can answer); you do not. Pure rules, no screen, no clock. GUESS: all numbers.
(function(root){
'use strict';
const root_hero=typeof module!=='undefined'&&module.exports?require('./hero'):root.BattleHero;
const LIST={
 wall:{name:'Shield wall',icon:'\u26E8',span:9,warn:.6,pace:.5,say:'Shields up: arrows bounce off, blows hit half as hard',danger:'raise a shield wall. Axes break it, or go round'},
 brace:{name:'Brace',icon:'\u21A5',span:9,warn:.7,pace:0,say:'Spears down: horses that ride in are broken',danger:'lower their spears. Keep your horses away'},
 swing:{name:'Wild swing',icon:'\u2694',span:3.6,warn:1.1,say:'Heavy blows: shields break and men fly',danger:'swing their axes. Pull back for a moment'},
 charge:{name:'Charge',icon:'\u265E',span:8,warn:2,pace:1.55,say:'Lances down!',danger:'are about to charge. Brace, or get out of the way'},
 volley:{name:'Volley',icon:'\u27B6',span:0,warn:.8,say:'Tap where the arrows shall fall',danger:'aim a volley. Move out of the red ring'},
 pierce:{name:'Piercing bolts',icon:'\u27B6',span:4.2,warn:1.5,say:'Bolts go straight through armour and shields',danger:'aim heavy bolts. Get out of reach'}};
const START=.45,TIME=1/48,FIGHT=1.1;                                          // full after about 26 seconds the first time, sooner in the thick of it
const WALL_ARROW=.25,WALL_BLOW=.5,SWING=1.75,LANCE=1.5,ON_SPEARS=.12,SPIKES=62,BOLT=2.3,RAIN=2.9,RAIN_R=7.5,FALL=1.7;
const SPEARS=['aldmere','highcairn','fenmoor'],BOLTS=['saltreach'];
// which skill: k is the kind of figure (0 swords or spears, 1 axes, 2 horse, 3 bows), empire is whose men they are
const kindFor=(k,empire)=>k===2?'charge':k===3?BOLTS.includes(empire)?'pierce':'volley':k===1?'swing':SPEARS.includes(empire)?'brace':'wall';
const titleFor=(k,empire)=>k===0&&SPEARS.includes(empire)?'Spearmen':k===3&&BOLTS.includes(empire)?'Crossbows':null;
function setup(s,looks,kind){s.skill={};s.rain=[];s.fx=[];s.fxn=0;for(const u of s.units)if(!u.ally&&!s.skill[u.squad])s.skill[u.squad]={team:u.team,kind:kindFor(kind(u.squad),(looks||[])[u.team]),fill:START,until:-1,cast:null,uses:0}}
const on=(s,q)=>{const k=s.skill&&s.skill[q];return k&&k.until>s.time?k.kind:null};
function note(s,kind,x,z,more){for(let i=s.fx.length-1;i>=0&&s.time-s.fx[i].t<.35;i--)if(s.fx[i].kind===kind&&Math.hypot(s.fx[i].x-x,s.fx[i].z-z)<5)return;s.fx.push(Object.assign({n:s.fxn++,kind,x,z,t:s.time},more));if(s.fx.length>60)s.fx.shift()}
const men=(s,q)=>s.units.filter(u=>u.squad===q&&u.hp>0);
const mid=l=>{let x=0,z=0;for(const u of l){x+=u.x;z+=u.z}return{x:x/l.length,z:z/l.length}};
const ready=(s,q)=>{const k=s.skill&&s.skill[q];return !!k&&k.fill>=1&&!k.cast&&k.until<=s.time&&!s.rout[q]&&!s.winner&&s.time>0};
// use it. at: where a volley shall fall. warn: seconds the other side sees it coming
function use(s,q,at,warn){if(!ready(s,q))return false;const k=s.skill[q],l=men(s,q);if(!l.length)return false;const me=mid(l);
 if(k.kind==='volley'&&!at){at=densest(s,k.team,me,reach(l[0]));if(!at)return false}
 if(k.kind==='volley'){const d=Math.hypot(at.x-me.x,at.z-me.z),far=reach(l[0])+6;if(d>far){at={x:me.x+(at.x-me.x)*far/d,z:me.z+(at.z-me.z)*far/d}}}
 k.fill=0;k.full=null;k.word=!warn;k.uses++;k.cast={at:s.time+(warn||0),x:at&&at.x,z:at&&at.z};if(!warn)begin(s,q);return true}
const reach=u=>(u.high?40:32)*(u.rangeMul||1)*(u.land||1);
function begin(s,q){const k=s.skill[q],c=k.cast,l=men(s,q);k.cast=null;if(!l.length||s.rout[q])return;const d=LIST[k.kind],me=mid(l);k.until=s.time+d.span*(k.word?WORD:1);note(s,k.kind,me.x,me.z,{team:k.team,q});
 if(k.kind==='volley'){let power=0;for(const u of l){power+=(u.damage||1)*(u.weight||1);u.swing=.43;u.cool=Math.max(u.cool,1.4)}s.rain.push({team:k.team,q,x:c.x,z:c.z,from:me,y:l[0].y,at:s.time+FALL,born:s.time,power:power*(k.word?WORD:1),terror:l[0].terror||1})}
 if(k.kind==='pierce'||k.kind==='swing')for(const u of l)u.cool=Math.min(u.cool,.1+u.id%5*.05);
 if(k.kind==='charge'){delete (k.team?s.fixed:s.held)[q];if(!(k.team?s.guards:s.targets)[q]&&s.focus[q]==null){const f=near(s,k.team,me,46);if(f!=null)s.focus[q]=f}}}
function squads(s,team){const o={};for(const u of s.units)if(u.team===team&&u.hp>0){const g=o[u.squad]||(o[u.squad]={q:u.squad,x:0,z:0,n:0,w:0,bow:u.bow,high:u.high,zone:u.zone});g.x+=u.x;g.z+=u.z;g.n++;g.w+=u.weight||1}return Object.values(o).map(g=>{g.x/=g.n;g.z/=g.n;return g})}
function near(s,team,p,far){let b=null,best=far;for(const g of squads(s,1-team)){if(g.high||s.rout[g.q])continue;const d=Math.hypot(g.x-p.x,g.z-p.z);if(d<best){best=d;b=g.q}}return b}
// where a volley hits the most men, walking ones led a little
function densest(s,team,me,far){let b=null,best=0;for(const g of squads(s,1-team)){if(s.rout[g.q]||g.zone>1||Math.hypot(g.x-me.x,g.z-me.z)>far)continue;let n=0;for(const u of s.units)if(u.team!==team&&u.hp>0&&Math.hypot(u.x-g.x,u.z-g.z)<RAIN_R)n+=(u.weight||1)*(on(s,u.squad)==='wall'?.3:1);if(n>best){best=n;b={x:g.x,z:g.z,n}}}return b}
// how a skill changes one blow; charge: the horse ran up to this; side: 1 in front
function deal(s,a,b,ranged,charge,side,out){const k=on(s,a.squad),d=on(s,b.squad);let n=1;
 if(k==='swing'&&!ranged){n*=SWING;out.shake=1.4;out.push=1;if(d==='wall'){s.skill[b.squad].until=s.time;note(s,'shatter',b.x,b.z,{team:b.team})}}
 else if(d==='wall'&&!(ranged&&k==='pierce'))n*=ranged?WALL_ARROW:side>1?.85:WALL_BLOW;
 if(ranged&&k==='pierce')n*=BOLT;
 if(charge){if(d==='brace'&&side===1){n*=ON_SPEARS;out.back=SPIKES*(a.weight||1);note(s,'spikes',a.x,a.z,{team:b.team})}else{if(k==='charge')n*=LANCE;out.push=k==='charge'?2:1;note(s,'crash',b.x,b.z,{team:a.team,big:k==='charge',dx:b.x-a.x,dz:b.z-a.z})}}
 return n}
const pace=(s,a)=>{const k=on(s,a.squad),p=k&&LIST[k].pace;return p==null?1:p};
// blood warms it: what a squad gives and takes fills its skill
function warm(s,q,share){const k=s.skill&&s.skill[q];if(k&&k.until<=s.time&&!k.cast)k.fill=Math.min(1,k.fill+share*FIGHT)}
// your own men, when you say nothing: they use a skill themselves, but only after it has been ready for a while. What you order comes first.
// A skill you order yourself is stronger than one they use on their own: they fight harder on your word.
const WORD=1.6,SLOW=1.5,slow=(s,k,wait)=>k.fill>=1&&s.time-(k.full==null?k.full=s.time:k.full)>=wait;
// the lord's own judgement. careful ones wait for the right moment, bold ones just go
function judge(s,team,style,kind){const mine=squads(s,team).filter(g=>ready(s,g.q)&&(style!=='own'||slow(s,s.skill[g.q],SLOW))),foes=squads(s,1-team).filter(g=>!s.rout[g.q]);if(!mine.length||!foes.length)return;const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 for(const g of mine){const k=s.skill[g.q].kind,by=foes.filter(f=>f.zone===g.zone&&!f.high).sort((a,b)=>d(a,g)-d(b,g)),f=by[0],close=f?d(f,g):99,go=(at)=>use(s,g.q,at,LIST[k].warn);
  const rained=s.rain.some(r=>r.team!==team&&Math.hypot(r.x-g.x,r.z-g.z)<RAIN_R)||foes.some(f=>{const c=s.skill[f.q]&&s.skill[f.q].cast;return c&&c.x!=null&&Math.hypot(c.x-g.x,c.z-g.z)<RAIN_R});
  if(k==='wall'){if(rained||close<5&&style!=='bold'||close<5&&s.morale[g.q]<62||close<26&&close>9&&foes.some(f=>f.bow&&d(f,g)<33)&&style==='careful')go()}
  else if(k==='brace'){if(by.some(f=>kind(f.q)===2&&d(f,g)<(style==='bold'?14:24)&&d(f,g)>3))go()}
  else if(k==='swing'){if(close<4.5||by.some(f=>on(s,f.q)==='wall'&&d(f,g)<6))go()}
  else if(k==='charge'){const t=foes.find(f=>f.q===s.focus[g.q])||f;if(t&&!t.high&&t.zone===g.zone){const D=d(t,g);if(D>10&&D<34&&(style==='bold'||on(s,t.q)!=='brace'&&!(style==='cunning'&&s.skill[t.q]&&s.skill[t.q].kind==='brace'&&s.skill[t.q].fill>=1))){if(s.focus[g.q]==null)s.focus[g.q]=t.q;go()}}}
  else if(k==='pierce'){if(foes.some(f=>f.zone<=1&&d(f,g)<30))go()}
  else{const at=densest(s,team,g,32);if(at&&at.n>=9)go(at)}}}
// hurtAt(unit, damage, terror) is given by siege.js, so the men fall by the same rules as from every other arrow
function tick(s,dt,kind,hurtAt){if(!s.skill)return;
 for(const q in s.skill){const k=s.skill[q];if(s.rout[q]){k.cast=null;k.until=Math.min(k.until,s.time);continue}if(k.cast){if(s.time>=k.cast.at)begin(s,+q)}else if(k.until<=s.time)k.fill=Math.min(1,k.fill+dt*TIME)}
 s.rain=s.rain.filter(r=>{if(s.time<r.at)return true;const hit=s.units.filter(u=>u.team!==r.team&&u.hp>0&&u.zone<2&&Math.hypot(u.x-r.x,u.z-r.z)<RAIN_R),w=hit.reduce((n,u)=>n+(u.weight||1),0);note(s,'rain',r.x,r.z,{team:r.team,hits:w});if(root_hero)root_hero.rain(s,r.team,r.x,r.z,RAIN_R);s.by=r.q;for(const u of hit)hurtAt(u,Math.min(1.5,r.power/Math.max(8,w))*RAIN*(u.id%3?.2:2.6)*(u.weight||1)*(on(s,u.squad)==='wall'?WALL_ARROW:1),r.terror);s.by=null;return false});
 if(s.time>=(s.judged||0)){s.judged=s.time+.4;if(s.style&&s.foe!=null)judge(s,s.foe,s.style,kind);if((s.deputy||s.sense)&&s.foe!=null)judge(s,1-s.foe,s.deputy||'own',kind)}}
const API={slow,WORD,LIST,kindFor,titleFor,setup,on,use,ready,deal,pace,warm,tick,note,RAIN_R,FALL,START};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.SquadSkills=API;
})(typeof globalThis!=='undefined'?globalThis:this);
