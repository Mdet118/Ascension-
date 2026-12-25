// Standalone deterministic sandbox. All dimensions, troop stats and timings are GUESS tuning values.
(function(){
'use strict';
const Defense=typeof module!=='undefined'?require('./defense'):window.Defense;
const Rules=typeof module!=='undefined'?require('./rules'):window.BattleRules;
const Skills=typeof module!=='undefined'?require('./skills'):window.SquadSkills;
const Land=typeof module!=='undefined'?require('./field'):window.BattleField,Hero=typeof module!=='undefined'?require('./hero'):window.BattleHero,Vets=typeof module!=='undefined'?require('./veterans'):window.SquadVeterans;
const names=['Swordsmen','Axemen','Cavalry','Archers','Ballista','Catapult'];
function kind(q){
 if(q>=30)return kind(q%10);
 if(q===3||q===8||q===9)return 3;
 if([2,12,15].includes(q))return 2;
 if([1,11,14].includes(q))return 1;
 return 0;
}
function placeGuard(s,q,x,z){
 if(s.modeDefense==="Automatic")return false;
 if(s.time||s.winner||!Number.isFinite(x+z))return false;
 const group=s.units.filter(u=>u.team&&u.squad===q&&u.hp>0);
 if(!group.length)return false;
 if(z>=2&&z<=18&&Math.abs(x)<=50&&s.posts){
  const xx=clamp(x,-46,46),zz=clamp(z,5,15);
  group.forEach((u,i)=>{
   delete u.post;
   Object.assign(u,{zone:0,stage:'sortie',high:false,y:0,x:xx+(u.bow?i%8-3.5:u.dx)*1.1,z:zz-(u.bow?Math.floor(i/8):u.rank)*.95,angle:0});
  });
  s.pins[q]={x,z};return true;
 }
 if(z>1&&s.posts)return false;
 if(group[0].bow){
  if(s.posts){
   const nearest=s.posts.slice().sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
   if(!nearest||Math.hypot(nearest.x-x,nearest.z-z)>8||!Defense.assign(s,q,nearest.key))return false;
   s.pins[q]=nearest.key;return true;
  }
  const inner=z< -18;
  const center=(x<0?-1:1)*(inner?26:clamp(Math.abs(x),26,49));
  if(inner&&!s.city?.some(b=>b.wall&&Math.abs(b.z+36)<2&&Math.abs(b.x-center)<b.width/2))return false;
  if(s.units.some(a=>a.high&&a.squad!==q&&a.hp>0&&a.z===(inner?-36:0)&&Math.abs(center-a.x)<8))return false;
  group.forEach((u,i)=>Object.assign(u,{x:center+(i-(group.length-1)/2)*.97,z:inner?-36:0,zone:inner?2:1,y:5}));
 }else{
  if(z> -3||z< -65||Math.abs(x)>16)return false;
  const zone=z< -36?2:1;
  if(s.pins)s.pins[q]={x,z};
  group.forEach(u=>Object.assign(u,{stage:'guard',zone,x:clamp(x,-10,10)+u.dx*1.1,z:clamp(z,zone===1?-29:-60,zone===1?-5:-41)-u.rank*1.1}));
 }
 return true;
}
function guardOrder(s,q,x,z){
 if(!Number.isFinite(x+z)||s.winner)return false;
 const u=s.units.find(a=>a.team&&a.hp>0&&a.squad===q);
 if(u?.stage==='sortie'&&z>=2&&z<=80&&Math.abs(x)<=55){
  delete s.engaged[q];s.guards[q]={zone:0,x,z};s.fixed[q]=false;return true;
 }
 if(!u||u.high||Math.abs(x)>16||z> -2||z< -65)return false;
 if(u.zone===3){if(z> -59)return false;delete s.engaged[q];s.guards[q]={x:clamp(x,-9,9),z:clamp(z,-64,-61),zone:3};s.fixed[q]=false;return true;}   // the men behind the last wall stay behind it
 const zone=z< -36?2:1;
 if(zone!==u.zone&&s.gates[1])return false;
 delete s.engaged[q];s.guards[q]={x:clamp(x,-10,10),z:clamp(z,zone===1?-29:s.third?-53:-60,zone===1?-5:-41),zone};
 s.fixed[q]=false;return true;
}
function aim(s,id,x,z){
 const e=s.engines[id];
 if(!e||!e.hp||e.removed||!Number.isFinite(x+z)||s.winner)return false;
 if(!s.time&&!e.team&&!s.field){
  if(Math.abs(x)>51||z<46||z>92)return false;
  e.x=x;e.z=z;return true;
 }
 if(Math.hypot(x-e.x,z-e.z)>e.range)return false;
 e.aim={x,z};e.held=false;return true;
}
const squads=Array.from({length:6},(_,q)=>names[kind(q)]);
const sizes=[24,36,24,16,24,36];
const routes=['Left ladders','Gate','Right ladders'];
const gates=[0,-36,-58];   // the third only where the town has a third wall (s.gates has three numbers then)
const MOAT=.22,deep=(s,a)=>s.moat&&!s.field&&!a.high&&a.z>3.5&&a.z<12&&(s.front?.solid||Math.abs(a.x)>5.2);   // GUESS: how fast men wade
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
// where the ladders go: 26 to each side, or the places a drawn wall offers (settlement.js)
const laneOf=(s,l)=>l?s.lanes?s.lanes[l<0?0:1]:l*26:0;
// the men in the towers of a wall you drew: they shoot at whoever is nearest, every four seconds
function turrets(s,dt,foes){for(const t of s.turrets||[]){t.cool-=dt;if(t.cool>0)continue;let b=null,best=56*56;for(const u of foes){if(u.hp<=0||u.high||(t.last?u.zone<1||u.zone>2:u.zone>1))continue;const d=(u.x-t.x)**2+(u.z-t.z)**2;if(d<best){best=d;b=u;}}if(!b)continue;t.cool=4;s.arrows.push({team:1,squad:null,x:t.x,z:t.z,y:t.y,b,life:0,total:.74+Math.sqrt(best)/36,damage:Rules.ARROW*t.men});}}
// Local +z always faces out from the chosen gate. Directions run clockwise on the ground.
const fronts=[
 {name:'South',detail:'Balanced defenses',armor:1,guards:84},
 {name:'East',detail:'Weak gates · veteran guards',armor:.73,guards:97},
 {name:'North',detail:'Heavy gates · light garrison armor',armor:1.32,guards:70},
 {name:'West',detail:'Reinforced gates · exposed guards',armor:1.14,guards:77}
];
const range=32,wallRange=40,wallProtection=.30;
const bowRange=a=>(a.high?wallRange:range)*(a.rangeMul||1)*(a.land||1);
const arrowDamage=(base,target)=>target.high?base*(1-wallProtection):base;
// A squad releases together every four seconds, with alternating flanks.
const volleyTime={3:1.35,7:2.05,8:.8,9:1.55};
const volleyOf=(s,q)=>s.campaign&&s.field?1.35:volleyTime[q];
// Keep original squad strength across rounds, including casualties left behind.
function roster(units){
 const groups={};
 for(const u of units)groups[u.squad]=(groups[u.squad]||0)+u.hp;
 return groups;
}
function formations(s){
 const groups=[];
 for(const u of s.units){
  const q=u.squad;
  const g=groups[q]||(groups[q]={q,team:u.team,hp:0,max:s.capacity[q],alive:0,x:0,y:0,z:0});
  if(u.hp<=0)continue;
  g.hp+=u.hp;const weight=u.weight||1;g.alive+=weight;g.x+=u.x*weight;g.y+=u.y*weight;g.z+=u.z*weight;
 }
 for(const g of groups)if(g){
  g.percent=g.alive?Math.max(1,Math.round(100*g.hp/g.max)):0;
  if(g.alive){g.x/=g.alive;g.y/=g.alive;g.z/=g.alive;}
 }
 return groups;
}
function reserves(s,relief){
 const pending=[];
 if(!s.surrendered&&s.winner!=='Keep captured')for(let wave=s.round+1;wave<=s.armies;wave++){
  pending.push({wave,attack:sizes.reduce((sum,n)=>sum+n,0),defense:relief[wave]?24:0});
 }
 return pending;
}
function create(side=0){
 if(!Number.isInteger(side)||!fronts[side])throw RangeError('Invalid approach');
 const units=[];
 function add(team,squad,n,x,z,cols,high=false){
  for(let i=0;i<n;i++){
   const id=units.length;
   const dx=i%cols-(cols-1)/2;
   units.push({id,team,squad,x:x+dx*(high?.97:1.19),z:z+Math.floor(i/cols)*(team?-1:1)*1.21,
    y:high?5:0,hp:team?fronts[side].guards:110,angle:team?0:Math.PI,high,bow:high||(!team&&squad%4===3),
    dx,rank:Math.floor(i/cols),zone:team?(z<-36?2:1):0,lane:squad===2?0:squad%4===3?0:squad%4-1,stage:team?'guard':'field',cool:high?0:id%17*.08,
    swing:0,walk:0,moving:false});
  }
 }
 for(let q=0;q<6;q++){
  const k=q%4;
  add(0,q,sizes[q],[-26,0,26,0,-16,8][q],q===3?77:q<4?56:67,[6,9,6,8][k]);
 }
 for(const side of [-1,1])add(1,side<0?8:9,16,side*26,0,16,true);
 for(let i=0;i<2;i++){
  const z=gates[i]-13;
  add(1,10+i*3,24,-10,z,6);add(1,11+i*3,36,0,z-7,9);add(1,12+i*3,24,10,z,6);
 }
 return {armies:3,arrived:[0,0],capacity:roster(units),round:1,history:[],initial:[160,200],engines:battery(),mode:"both",enabled:true,shells:[],impacts:[],side,units,time:0,gates:[100,100],orders:[0,1,1,1,0,1],fixed:{},guards:{},engaged:{},held:Array(6).fill(false),targets:Array(6).fill(null),
  ladders:[0,0,0],arrows:[],flashes:[],score:[160,200],control:0,phase:'Deployment',winner:null};
}
// Place whole formations atomically. No marching, damage or clock before launch.
function deploy(s,q,x,z){
 if(s.time||s.winner||!Number.isInteger(q)||q<0||q>6||!Number.isFinite(x)||!Number.isFinite(z)
    ||Math.abs(x)>52||z<50||z>92)return false;
 const all=q===6;
 const cx=clamp(x,all?-29:-46,all?29:46),cz=clamp(z,52,all?78:87);
 const moved=[],others=[];
 for(const a of s.units){
  if(a.team||a.ally)continue;
  if(!all&&a.squad!==q){others.push(a);continue;}
  const i=a.squad;
  const px=cx+(all?[-17,0,17,-7,-17,0,17,7][i]:0)+a.dx*1.19;
  const pz=cz+(all?(i%4===3?10:i>3?5:0):0)+a.rank*1.21;
  moved.push({a,px,pz});
 }
 if(moved.some(({px,pz})=>others.some(b=>Math.abs(px-b.x)<1.1&&Math.abs(pz-b.z)<1.1)))return false;
 for(const {a,px,pz} of moved){a.x=px;a.z=pz;}
 return true;
}
function valid(s,q){
 return !s.winner&&Number.isInteger(q)&&q>=0&&q<6&&s.units.some(a=>a.squad===q&&a.hp>0);
}
function order(s,q,lane){
 if(!valid(s,q)||![0,1,2].includes(lane))return false;
 if(kind(q)===2)lane=1;
 delete s.engaged[q];s.orders[q]=lane;s.held[q]=false;s.targets[q]=null;
 for(const a of s.units)if(a.squad===q&&a.stage==='field')a.lane=lane-1;
 return true;
}
// Project rally points onto open ground. Orders beyond closed gates trigger an assault.
function rally(s,q,x,z){
 if(!valid(s,q)||!Number.isFinite(x)||!Number.isFinite(z))return false;
 const zone=z>=0?0:z>=-36?1:2;
 if(q%4===3&&s.gates.slice(0,zone).some(Boolean))return false;
 const w=zone?10:46;
 const point={zone,x:clamp(x,-w,w),z:clamp(z,[4,-28,-62][zone],[88,-10,-42][zone])};
 delete s.engaged[q];s.held[q]=false;s.targets[q]=point;
 return point;
}
function move(a,x,z,speed,dt){
 const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
 if(d<.08)return true;
 const step=Math.min(speed*(a.haste||1)*dt*(kind(a.squad)===2?1.55:1),d);
 a.run=(a.run||0)+step;
 a.x+=dx*step/d;a.z+=dz*step/d;a.angle=Math.atan2(dx,dz);a.walk+=step*3.9;a.moving=true;
 return step===d;
}
// ---- campaign fights only: morale, facing, counters and charges (numbers in rules.js)
const typeOf=a=>Rules.TYPE[kind(a.squad)];
const boost=(s,team)=>s.power&&s.power.team===team&&s.power.until>s.time?Rules.ABILITY[s.power.kind]:null;
function blow(s,a,b,ranged){
 const t=typeOf(a);let n=(ranged?Rules.ARROW:a.high?Rules.WALL_MELEE:Rules.MELEE[t])*(a.damage||1)*(a.weight||1);
 if(Rules.BEATS[t]===typeOf(b))n*=Rules.COUNTER;
 const land=s.field&&Rules.GROUND[s.field.biome];if(land&&ranged)n*=land.arrow;
 if(ranged&&b.high)n*=1-wallProtection;
 if(ranged&&typeOf(b)==='cavalry')n*=Rules.ARROW_AT_HORSE;
 const side=ranged||b.high||a.high?1:Rules.facing(a,b);n*=side;
 const charge=!ranged&&t==='cavalry'&&(a.run||0)>=Rules.RUN_UP,extra={};
 if(s.land)n*=Land.blow(s.land,a,b,ranged,charge);
 n*=Hero.zeal(s,a.squad)*Vets.deal(s,a,b);
 if(s.field)n*=ranged?Rules.ARROW_PACE:Rules.PACE;
 if(s.skill)n*=Skills.deal(s,a,b,ranged,charge,side,extra);
 if(charge)n*=typeOf(b)==='infantry'&&side===1&&!b.moving?Rules.BRACED:Math.max(1,Rules.CHARGE*(a.charge||1)*(land?land.charge:1));
 if(charge&&b.brace&&side===1)n*=b.brace;                                         // a wall of spears (warbook.js)
 a.run=0;
 n*=s.trapped?.[a.squad]?Rules.DESPERATE:1;
 if(s.morale[a.squad]<Rules.WAVER)n*=Rules.WAVER_DMG;
 n*=boost(s,a.team)?.dmg||1;n*=boost(s,b.team)?.take||1;
 return {n,side,shake:side*(charge?1.5:1)*(extra.shake||1),push:extra.push,back:extra.back};
}
// One figure can stand for several men, so what a blow has left after its first target goes on to the next men of the same block.
function spill(s,b,n,shake,reach){
 n*=siegePace(s);const first=Math.min(n,Math.max(0,b.hp));hurt(s,b,first,shake,1);n-=first;
 if(n<=0)return;
 for(const u of s.files[b.squad]||[]){
  if(u.hp<=0||u===b||u.zone!==b.zone||u.high!==b.high||Math.hypot(u.x-b.x,u.z-b.z)>reach)continue;
  const m=Math.min(n,u.hp);hurt(s,u,m,shake,1);n-=m;if(n<=0)return;
 }
}
function shaken(s,b,n,shake){
 const q=b.squad;if(s.morale[q]==null)return;
 s.morale[q]-=Rules.LOSS*(s.field?.78:1)*n/s.capacity[q]*(shake||1)/(s.nerve[q]||1);s.struck[q]=s.time;
}
// Inside walls there is nowhere to run: only squads in the open can break.
const canRun=(s,u)=>s.field||!u.team&&u.zone===0&&!u.high&&u.stage==='field';
function steady(s,live,dt){
 const groups={},hp={};s.files={};s.trapped=s.trapped||{};s.traps=s.traps||[];
 for(const u of live)hp[u.squad]=(hp[u.squad]||0)+u.hp;
 for(const u of live)(s.files[u.squad]=s.files[u.squad]||[]).push(u);
 for(const u of live){const g=groups[u.squad]||(groups[u.squad]={team:u.team,n:0,x:0,z:0,run:true});g.n++;g.x+=u.x;g.z+=u.z;g.run=g.run&&canRun(s,u);}
 for(const g of Object.values(groups)){g.x/=g.n;g.z/=g.n;}
 const shock=(team,x,z,skip)=>{for(const [q,g] of Object.entries(groups))if(q!==skip&&g.team===team&&Math.hypot(g.x-x,g.z-z)<Rules.SHOCK_AT)s.morale[q]-=Rules.SHOCK/(s.nerve[q]||1);};
 for(const [q,old] of Object.entries(s.lines||{}))if(!groups[q]&&!s.rout[q])shock(old.team,old.x,old.z,q);
 for(const [q,g] of Object.entries(groups)){
  if(s.morale[q]==null)s.morale[q]=Rules.START;
  let near=Infinity;for(const o of Object.values(groups))if(o.team!==g.team)near=Math.min(near,Math.hypot(o.x-g.x,o.z-g.z));
  if(s.time-(s.struck[q]??-9)>Rules.CALM)s.morale[q]=Math.min(Rules.START*(s.nerve[q]||1),s.morale[q]+Rules.RECOVER*(s.field?.55:1)*(s.rout[q]?2:1)*dt);
  // men with no way out do not run, they fight to the end (Sun Tzu, chapter 7: leave an outlet). Enemies on three sides, close by
  if(g.run&&!s.rout[q]){let around=0;for(const [p,o] of Object.entries(groups))if(o.team!==g.team&&!s.rout[p]&&Math.hypot(o.x-g.x,o.z-g.z)<Rules.CLOSE)around|=Math.abs(o.x-g.x)>Math.abs(o.z-g.z)?(o.x>g.x?1:2):(o.z>g.z?4:8);
   const t=(around&1)+(around>>1&1)+(around>>2&1)+(around>>3&1)>=3;if(t&&!s.trapped[q])s.traps.push({q:+q,team:g.team,at:s.time});if(t)s.trapped[q]=1;else delete s.trapped[q];}
  if(!g.run||s.trapped[q]){s.morale[q]=Math.max(Rules.ROUT,s.morale[q]);delete s.rout[q];}
  else if(!s.rout[q]&&s.morale[q]<Rules.ROUT){
   s.rout[q]=s.time;s.breaks.push({q:+q,team:g.team,at:s.time});
   for(const k of ['engaged','focus','guards'])delete s[k][q];
   if(s.targets[q])s.targets[q]=null;
   shock(g.team,g.x,g.z,q);
  }else if(s.rout[q]&&s.morale[q]>Rules.RALLY&&near>Rules.SAFE&&hp[q]>Rules.SPENT*s.capacity[q])delete s.rout[q];   // a squad cut to pieces does not come back
 }
 s.lost={};for(const q in hp)s.lost[q]=hp[q]<=Rules.SPENT*s.capacity[q];
 s.lines=groups;
}
function moraleState(s,q){return !s.campaign||s.morale[q]==null?'':s.rout[q]?'Routing':s.morale[q]<Rules.WAVER?'Wavering':'';}
// One order per battle from the lord who leads the side.
// a rally before the line breaks would be thrown away: it waits until two squads run, or most men lose heart
const rallyIdle=(s,team)=>{if(s.lords?.[team]!=='rally')return false;const l=Object.keys(s.lines||{}).filter(q=>s.lines[q].team===team);return l.filter(q=>s.rout[q]).length<2&&l.reduce((n,q)=>n+(s.morale[q]??80),0)/Math.max(1,l.length)>Rules.RALLY_AT};
function power(s,team){
 const kindOf=s.lords?.[team];if(!kindOf||s.spent[team]||!s.time||s.winner||rallyIdle(s,team))return false;
 s.spent[team]=true;const a=Rules.ABILITY[kindOf];s.power={team,kind:kindOf,until:s.time+a.span};
 const mine=new Set(s.units.filter(u=>u.team===team&&u.hp>0).map(u=>u.squad));
 if(kindOf==='rally')for(const q of mine){s.morale[q]=Math.min(100*(s.nerve[q]||1),s.morale[q]+38);delete s.rout[q];}
 if(kindOf==='volley')s.volleys={team,left:2,at:s.time};
 return true;
}
// An enemy lord who defends does it in his own way, once, with the men he has:
// the bold open the gate and ride out at the men who batter it; the careful fall back behind the second wall before the first gate gives;
// the cunning clear the yard behind the gate and fall on whoever comes through, from both sides. GUESS: the moments.
function keepWalls(s){
 const say=kind=>s.fx&&s.fx.push({n:s.fxn++,kind,team:1,x:0,z:kind==='sally'?4:-12,t:s.time}),share=s.gates[0]/((s.gateMax&&s.gateMax[0])||100);
 const squads=()=>{const o={};for(const u of s.units)if(u.team&&!u.high&&!u.ally&&u.hp>0&&u.zone===1&&u.stage==='guard')(o[u.squad]=o[u.squad]||[]).push(u);return Object.entries(o).filter(([q,l])=>!l[0].bow&&!s.rout[q]).map(([q,l])=>({q:+q,l,men:l.reduce((n,u)=>n+(u.weight||1),0)}))};
 if(!s.plan1){
  if(s.style==='bold'&&share<.6&&share>0&&s.time>8){const all=squads(),out=all.filter(g=>kind(g.q)===2).sort((a,b)=>b.men-a.men)[0]||(all.length>1?all.sort((a,b)=>b.men-a.men)[0]:null);s.plan1='sally';if(out){for(const u of out.l)u.sally=true;delete s.guards[out.q];s.fixed[out.q]=false;say('sally')}}
  else if(s.style==='careful'&&share<.35&&s.gates[1]>0&&s.inner==='gate'){s.plan1='back';const all=squads();if(all.length){s.fallback=true;all.forEach((g,i)=>{s.fixed[g.q]=false;s.guards[g.q]={zone:2,x:(i-(all.length-1)/2)*6,z:-44}});say('back')}}
  else if(s.style==='cunning'&&share<.3){s.plan1='trap';const all=squads();if(all.length>1){all.forEach((g,i)=>{s.fixed[g.q]=false;s.guards[g.q]={zone:1,x:i%2?9.5:-9.5,z:-24-Math.floor(i/2)*5}});s.trapSet=true}}
 }
 if(s.trapSet){const inside=s.units.filter(u=>!u.team&&u.hp>0&&u.zone===1).reduce((n,u)=>n+(u.weight||1),0);if(inside>=Math.max(8,s.score[0]*.18)||s.gates[0]<=0&&(s.trapAt=s.trapAt||s.time)&&s.time-s.trapAt>14){s.trapSet=false;for(const g of squads())delete s.guards[g.q];say('trap')}}
}
// The other side's plan in the open field. No bonuses: only orders you could give too. Style comes from who leads it.
function command(s){
 // in a siege the enemy lord picks his moment by temper: the bold early, the cunning when one of yours breaks, the careful when his own men waver
 if(!s.field&&s.campaign&&s.style&&s.foe!=null&&s.lords[s.foe]&&!s.spent[s.foe]&&s.time>=(s.planned||0)){
  s.planned=s.time+1;const q=[...new Set(s.units.filter(u=>u.team===s.foe&&u.hp>0).map(u=>u.squad))],mood=q.reduce((n,i)=>n+(s.morale[i]??80),0)/Math.max(1,q.length),fought=s.score[0]<s.initial[0]||s.score[1]<s.initial[1];
  if(s.style==='bold'?fought&&s.time>6:s.style==='cunning'?s.breaks.some(b=>b.team!==s.foe)||mood<50:mood<62)power(s,s.foe);
 }
 // storming your walls: he looks first where the wall is thinly held (Sun Tzu, chapter 6), the bold go for the gate
 if(!s.field&&s.campaign&&s.style&&s.foe===0&&!s.probed&&s.time>.2){s.probed=true;
  if(s.style==='bold')order(s,0,1);
  else{const on=[-1,1].map(d=>s.units.filter(u=>u.team&&u.high&&u.hp>0&&u.zone<2&&u.x*d>4).reduce((n,u)=>n+(u.weight||1),0));if(Math.abs(on[0]-on[1])>3){const lane=on[0]<on[1]?0:2;for(const q of s.style==='cunning'?[0,4]:[0])order(s,q,lane);}}
 }
 if(!s.field&&s.campaign&&s.style&&s.foe===1&&!s.winner)keepWalls(s);
 if(!s.field||!s.style||s.time<(s.planned||0))return;s.planned=s.time+.5;
 lead(s,1,s.style);if(s.deputy)lead(s,0,s.deputy);if(s.sense)sense(s,0);
}
// One side's orders in the open. The other lord uses it, and so does your own captain in a fight you do not enter (deputy).
// Your own men, when you lead: a squad without an order does the sensible thing near it. It never rides round, never uses a skill and never waits
// for the right moment: that is yours. An order of yours always comes first, and lasts until it is done. s.sensed marks what a squad chose itself.
function sense(s,team){
 const wait=team?s.fixed:s.held,go=team?s.guards:s.targets,own=s.sensed=s.sensed||{},g=formations(s).filter(x=>x&&x.alive),mine=g.filter(x=>x.team===team&&!s.rout[x.q]),all=g.filter(x=>x.team!==team),foes=all.filter(x=>!s.rout[x.q]).length?all.filter(x=>!s.rout[x.q]):all;if(!foes.length)return;
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),T=q=>Rules.TYPE[kind(q)],free=q=>!wait[q.q]&&!go[q.q]&&!(s.ways&&s.ways[q.q])&&(s.focus[q.q]==null||s.focus[q.q]===own[q.q]);
 const set=(q,f)=>{if(f){s.focus[q.q]=f.q;own[q.q]=f.q;}else if(s.focus[q.q]!=null){delete s.focus[q.q];delete own[q.q];}};
 const appeal=(q,f)=>(Rules.BEATS[T(q.q)]===T(f.q)?1.35:Rules.BEATS[T(f.q)]===T(q.q)?.7:1)*(s.morale[f.q]<Rules.WAVER+8?1.3:1)*(s.trapped?.[f.q]?.6:1)*(kind(q.q)===2&&s.skill&&Skills.on(s,f.q)==='brace'?.2:1)/(12+gap(q,f)),pick=(q,far)=>foes.filter(f=>gap(q,f)<far).sort((a,b)=>appeal(q,b)-appeal(q,a))[0];
 const bows=mine.filter(q=>kind(q.q)===3),foot=mine.filter(q=>kind(q.q)<2&&free(q)),threat=bows.length?foes.filter(f=>kind(f.q)===2&&bows.some(b=>gap(b,f)<SENSE.guard)).sort((a,b)=>Math.min(...bows.map(x=>gap(x,a)))-Math.min(...bows.map(x=>gap(x,b))))[0]:null,keeper=threat&&foot.slice().sort((a,b)=>gap(a,threat)-gap(b,threat))[0];
 for(const q of mine){if(!free(q))continue;const k=kind(q.q);
  if(k===3){const r=(s.units.find(u=>u.squad===q.q&&u.hp>0)?.rangeMul||1)*range-3;set(q,foes.filter(f=>gap(q,f)<r).sort((a,b)=>(kind(b.q)<2?1.4:1)*(s.morale[b.q]<55?1.2:1)/(20+gap(q,b))-(kind(a.q)<2?1.4:1)*(s.morale[a.q]<55?1.2:1)/(20+gap(q,a)))[0]);continue;}
  if(q===keeper&&gap(q,threat)<34){set(q,threat);continue;}
  set(q,pick(q,k===2?SENSE.horse:SENSE.foot));}
 // the lord gives his one order late, if you did not
 const hearts=mine.map(q=>s.morale[q.q]??80);if(s.time>12&&hearts.reduce((a,b)=>a+b,0)/Math.max(1,hearts.length)<SENSE.late)power(s,team);
}
const SENSE={guard:30,foot:16,horse:34,late:48};
function lead(s,team,style){
 const clock=s.time*Rules.STRIDE;                                                // plans are made in marching time
 const wait=team?s.fixed:s.held,go=team?s.guards:s.targets,sg=team?1:-1,free=q=>{if(team)delete go[q];else go[q]=null;};
 const g=formations(s).filter(x=>x&&x.alive).map(x=>({...x,z:x.z*sg})),mine=g.filter(x=>x.team===team),all=g.filter(x=>x.team!==team),foes=all.filter(x=>!s.rout[x.q]).length?all.filter(x=>!s.rout[x.q]):all;if(!foes.length||!mine.length)return;
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),near=q=>Math.min(...foes.map(f=>gap(f,q))),T=q=>Rules.TYPE[kind(q)];
 const up=mine.filter(q=>!s.rout[q.q]),bows=up.filter(q=>kind(q.q)===3),foot=up.filter(q=>kind(q.q)<2);
 const men=l=>l.reduce((n,q)=>n+q.hp,0),odds=men(up)/Math.max(1,men(foes)),plan=(s.plans=s.plans||[{},{}])[team];
 // how much a squad likes to fight another: what it beats, what already wavers, what is alone, what turns its back
 const appeal=(q,f)=>{const d=gap(q,f),lone=!foes.some(o=>o!==f&&gap(o,f)<16);return (Rules.BEATS[T(q.q)]===T(f.q)?1.35:Rules.BEATS[T(f.q)]===T(q.q)?.7:1)*(s.morale[f.q]<Rules.WAVER+8?1.3:1)*(lone?1.15:1)*(s.trapped?.[f.q]?.6:1)/(12+d);};
 const pick=(q,within)=>foes.filter(f=>gap(q,f)<within).sort((a,b)=>appeal(q,b)-appeal(q,a))[0];
 const threat=bows.length?foes.filter(f=>kind(f.q)===2&&bows.some(b=>gap(b,f)<30)).sort((a,b)=>Math.min(...bows.map(x=>gap(x,a)))-Math.min(...bows.map(x=>gap(x,b))))[0]:null;
 const keeper=threat&&foot.slice().sort((a,b)=>gap(a,threat)-gap(b,threat))[0];
 // a careful lord takes the hill on his own side and waits there
 if(style==='careful'&&s.land&&s.land.hills.length&&clock<17&&up.every(q=>near(q)>19)){const h=s.land.hills.filter(m=>m.z*sg<0).sort((a,b)=>Math.abs(a.x)-Math.abs(b.x))[0];if(h){const l=[...foot,...bows];l.forEach((q,i)=>{wait[q.q]=false;go[q.q]={x:h.x+(i-(l.length-1)/2)*7,z:h.z+sg*(kind(q.q)===3?-4:3),zone:0};});for(const q of up)if(kind(q.q)===2)wait[q.q]=true;plan.hill=true;return;}}
 if(plan.hill){plan.hill=false;for(const q of up)free(q.q);}
 for(const q of mine){
  if(s.rout[q.q])continue;const k=kind(q.q);
  if(k===3){                                                                      // bows: foot first, and never the squad that is already running
   const reach=(s.units.find(u=>u.squad===q.q&&u.hp>0)?.rangeMul||1)*range-3,f=foes.filter(f=>gap(q,f)<reach).sort((a,b)=>(kind(b.q)<2?1.4:1)*(s.morale[b.q]<55?1.2:1)/(20+gap(q,b))-(kind(a.q)<2?1.4:1)*(s.morale[a.q]<55?1.2:1)/(20+gap(q,a)))[0];
   if(f&&near(q)>9)s.focus[q.q]=f.q;else delete s.focus[q.q];continue;
  }
  if(k===2){
   if(style==='bold'){const f=pick(q,34);if(f&&kind(f.q)>=2)s.focus[q.q]=f.q;else delete s.focus[q.q];continue;}
   const prey=foes.filter(f=>kind(f.q)===3).sort((a,b)=>b.hp-a.hp)[0];
   if(!prey||near(q)<9&&!s.trapped?.[q.q]){free(q.q);delete s.focus[q.q];continue;}
   const wing=(q.x<0?-1:1)*46;
   if(style!=='bold'&&clock<14&&near(q)>14){wait[q.q]=true;continue;}       // the horse is the reserve: it rides when the lines are locked
   wait[q.q]=false;
   if(q.z<prey.z-14&&Math.abs(q.x-wing)>6&&!s.wheeled?.[q.q]){go[q.q]={x:wing,z:sg*Math.min(prey.z-10,q.z+12),zone:0};continue;}
   (s.wheeled=s.wheeled||{})[q.q]=1;free(q.q);s.focus[q.q]=prey.q;continue;
  }
  // foot: one squad turns on the riders that go for the bows
  if(q===keeper&&gap(q,threat)<34){wait[q.q]=false;s.focus[q.q]=threat.q;continue;}
  // the weaker army, and the careful lord, let them come to the bows and stay close together
  if((style==='careful'||odds<.72&&bows.length)&&clock<13&&near(q)>12&&men(bows)>.12*men(up)){wait[q.q]=true;delete s.focus[q.q];continue;}
  // the cunning lord shows one squad, and draws it back when you come for it: who runs after it runs into the bows and the others
  if(style==='cunning'&&odds<1.8&&foot.length>1&&bows.length&&clock<16){
   if(plan.bait==null)plan.bait=foot.slice().sort((a,b)=>b.z-a.z)[0].q,plan.home=q.z;
   const b=mine.find(m=>m.q===plan.bait);
   if(!plan.sprung&&(!b||s.rout[plan.bait]||clock>14||foot.some(f=>f.q!==plan.bait&&near(f)<13)))plan.sprung=true;
   if(!plan.sprung){
    if(q.q===plan.bait){const n=near(q);wait[q.q]=false;if(n<17&&n>4&&!plan.back)plan.back=true;const back=Math.min(...bows.map(x=>x.z))+4;go[q.q]={x:q.x,z:sg*(plan.back?back:Math.min(-14,q.z+8)),zone:0};if(plan.back&&q.z<back+3){plan.sprung=true;free(q.q);}}
    else wait[q.q]=true;
    continue;
   }
  }
  wait[q.q]=false;free(q.q);
  const f=pick(q,12);if(f)s.focus[q.q]=f.q;else delete s.focus[q.q];
 }
 const hurtNow=mine.reduce((n,q)=>n+(s.morale[q.q]??80),0)/Math.max(1,mine.length);
 if(clock>10&&hurtNow<(style==='bold'?64:58))power(s,team);
}
const siegePace=s=>s.campaign&&!s.field?Rules.SIEGE_PACE:1;
function hurt(s,a,n,shake,exact){
 if(a.hp<=0||a.gone)return;   // dead, or he has left the field
 if(!exact)n*=siegePace(s);
 if(s.campaign){const m=Math.min(n,a.hp);shaken(s,a,m,shake);Skills.warm(s,a.squad,m/s.capacity[a.squad]);Vets.warm(s,a.squad,m/s.capacity[a.squad]);if(s.by!=null){Skills.warm(s,s.by,m/(s.capacity[s.by]||1e9));Vets.warm(s,s.by,m/(s.capacity[s.by]||1e9));}}
 heat(s,a.squad);a.hp-=n;
 if(a.baseHp){
  const left=Math.max(0,Math.ceil(a.hp/a.baseHp));
  if(s.deeds&&s.by!=null)s.deeds[s.by]=(s.deeds[s.by]||0)+a.weight-left;
  s.score[a.team]-=a.weight-left;a.weight=left;
 }else if(a.hp<=0)s.score[a.team]--;
 if(a.hp<=0)a.fell=s.time;
}
function throwBack(s,u,x,z,power){u.stun=s.time+.45+power*.25;u.thrown={at:s.time,dx:x,dz:z,power};if(s.field){u.x+=x*power*.7;u.z+=z*power*.7;}}
// a horse or an axe throws men back and down for a moment
function knock(s,a,b,power){
 const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
 for(const u of s.files[b.squad]||[]){
  if(u.high||u.zone!==b.zone||(u.id+b.id)%2&&u!==b||Math.hypot(u.x-b.x,u.z-b.z)>1.1+power*.9)continue;
  throwBack(s,u,dx/l,dz/l,power);
 }
}
// a whole squad arrives on the back of another: the men there panic, and it is said once, so everybody sees what wins the fight. Men who turn round in the crowd later do not count
function behind(s,a,b,back){if(!s.fx||a.ally||b.ally||s.rout?.[b.squad])return;const l=s.backs=s.backs||{},k=a.squad+'>'+b.squad,o=l[k]||(l[k]={t:-99,met:0,n:0});if(s.time-o.t>6)o.met=s.time,o.n=0;o.t=s.time;if(!back||o.n<0||s.time-o.met>2.6)return;
 if(++o.n<3)return;const me=s.lines?.[a.squad],f=faces(s,b.squad);if(!me||!f||Rules.facing(me,f)!==Rules.REAR){o.n=0;return;}o.n=-1;if(s.morale[b.squad]!=null)s.morale[b.squad]-=Rules.PANIC/(s.nerve[b.squad]||1);s.fx.push({n:s.fxn++,kind:'behind',x:f.x,z:f.z,team:a.team,q:a.squad,on:b.squad,t:s.time});}
// where a squad looks, all its men together; and where its back is from there: 1.5 behind, 1.25 beside, 1 in front
function faces(s,q){let x=0,z=0,n=0,sx=0,sz=0;for(const u of s.units)if(u.squad===q&&u.hp>0){x+=u.x;z+=u.z;sx+=Math.sin(u.angle);sz+=Math.cos(u.angle);n++;}return n?{x:x/n,z:z/n,angle:Math.atan2(sx,sz)}:null;}
const cameFrom=(s,q,p)=>{const f=faces(s,q);return f?Rules.facing(p,f):1;};
function strike(s,a,b,ranged){
 a.angle=Math.atan2(b.x-a.x,b.z-a.z);
 if(!s.pending&&a.high&&s.fixed[a.squad])return;
 if(a.cool>0||ranged&&!s.release[a.squad])return;
 heat(s,a.squad);a.swing=.43;
 a.cool=ranged?1.15:1.32+a.id%7*.083;
 const hit=s.campaign&&blow(s,a,b,ranged);
 if(ranged)s.arrows.push({team:a.team,squad:a.squad,x:a.x,z:a.z,y:a.y+1.4,b,life:0,total:.74+Math.hypot(b.x-a.x,b.z-a.z)/36,terror:a.terror||1,damage:hit?hit.n:arrowDamage((a.team?18:25)*(a.damage||1)*(a.weight||1),b)});
 else if(hit){behind(s,a,b,hit.side===Rules.REAR);s.by=a.squad;spill(s,b,hit.n,hit.shake,3.2);s.by=null;if(hit.push)knock(s,a,b,hit.push);if(hit.back)hurt(s,a,hit.back*(s.field?Rules.PACE*1.5:1),1.5);s.flashes.push({x:b.x,y:b.y+1,z:b.z,t:.14});}
 else{hurt(s,b,(a.high?12:(a.team?20:27)+(kind(a.squad)===1?3:0))*(a.damage||1)*(a.weight||1));s.flashes.push({x:b.x,y:b.y+1,z:b.z,t:.14});}
}
// GUESS. Engines advance with an active assault. Tower weapons defend their own ward.
function battery(){
 return [
  {type:'bolt',team:0,x:-13,z:48,y:1.6,range:50,period:5},
  {type:'stone',team:0,x:14,z:48,y:2,range:64,period:8},
  ...[-1,1].flatMap(sign=>[
   {type:'bolt',team:1,x:sign*14,z:0,y:11,range:45,period:5},
   {type:'stone',team:1,x:sign*18,z:-36,y:14,range:56,period:8}
  ])
 ].map((e,i)=>({...e,id:i,hp:100,cool:1+i*.32,angle:e.team?0:Math.PI,shots:0}));
}
// ---- engines that came with an army (campaign.js, arm). They are units: a crew rolls them where you say, they stop and shoot from there,
// and enemies who reach them with swords break them. GUESS: speed, damage
const ROLL=2.1,HACK=1.5,OPEN=.2;   // OPEN: men in the open see the stone coming
function haul(s,id,points){
 const e=s.engines[id];if(!e?.mobile||!e.hp||e.removed||s.winner||!points?.length)return false;
 const way=points.filter(p=>Number.isFinite(p.x+p.z)).map(p=>s.field?{x:clamp(p.x,-52,52),z:clamp(p.z,-80,80)}:e.team?{x:clamp(p.x,-12,12),z:clamp(p.z,-30,-6)}:{x:clamp(p.x,-50,50),z:clamp(p.z,9,92)});
 if(!way.length)return false;
 if(!s.time){const p=way.at(-1),z=s.field?(e.team?clamp(p.z,-80,-32):clamp(p.z,32,80)):e.team?p.z:clamp(p.z,46,92);e.x=p.x;e.z=z;e.post=true;return true;}
 e.way=way;e.held=false;e.post=true;e.aim=null;delete e.wall;delete s.focus?.[20+id];return true;
}
const gunOf=(s,q)=>{const v=s.focus?.[q];if(typeof v!=='string')return null;const e=s.engines[+v.slice(1)];return e&&e.hp>0&&!e.removed?e:null;};
function crews(s,live,dt){
 for(const e of s.engines){
  if(!e.mobile||e.removed||!e.hp)continue;e.rolling=false;
  if(e.way?.length){const p=e.way[0],dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz),n=ROLL*(Rules?Rules.STRIDE:1)*(s.land?Land.pace(s.land,e):1)*dt;if(d<=Math.max(.3,n)){e.way.shift();if(!e.way.length)e.way=null;}else{e.x+=dx/d*n;e.z+=dz/d*n;e.angle=Math.atan2(dx,dz);e.rolling=true;e.turn=(e.turn||0)+n;}}
  let near=0;for(const u of live)if(u.team!==e.team&&!u.bow&&!u.high&&u.hp>0&&!s.rout?.[u.squad]&&Math.hypot(u.x-e.x,u.z-e.z)<3.1&&(s.field||(e.team?u.zone===1:u.zone===0))){near++;if(u.cool<=0&&gunOf(s,u.squad)===e){u.cool=1.1;u.swing=.43;u.angle=Math.atan2(e.x-u.x,e.z-u.z);}}
  if(near){e.hp=Math.max(0,e.hp-Math.min(6,near)*HACK*dt);heat(s,20+e.id);if(!e.hp){e.way=null;if(s.fx)s.fx.push({n:s.fxn++,kind:'gun',team:e.team,x:e.x,z:e.z,t:s.time,type:e.type});}}
 }
 // the other side sends its riders at engines nobody guards
 if(!s.field||!s.style||s.time<(s.hunt||12))return;s.hunt=s.time+3;
 for(const t of [0,1]){if(t!==s.foe&&!s.deputy)continue;
  const riders=Object.entries(s.lines||{}).filter(([q,l])=>l.team===t&&+q<20&&kind(+q)===2&&!s.rout[q]&&s.focus[q]==null);if(!riders.length)continue;
  const open=s.engines.find(e=>e.mobile&&e.team!==t&&e.hp>0&&!e.removed&&Math.hypot(riders[0][1].x-e.x,riders[0][1].z-e.z)<30&&!Object.entries(s.lines).some(([q,l])=>l.team===e.team&&kind(+q)!==3&&!s.rout[q]&&Math.hypot(l.x-e.x,l.z-e.z)<13));
  if(open){s.focus[riders[0][0]]='e'+open.id;delete s.guards[riders[0][0]];}}
}
function artillery(s,dt){
 s.shells=s.shells.filter(v=>{
  v.life+=dt;if(v.life<v.total)return true;
  const rock=v.type==='stone';
  if(v.wall!==undefined&&rock){
   const w=s.walls[v.wall];w.hp=Math.max(0,w.hp-25);
   if(!w.hp)for(const a of s.units)if(a.high&&a.zone===1&&Math.abs(a.z)<2&&Math.abs(a.x-w.x)<6){
    Object.assign(a,{high:false,y:0,z:-4});hurt(s,a,35);
   }
  }
  if(v.gate!==undefined&&(rock||!v.gate||!s.inner||s.inner==='gate'))s.gates[v.gate]=Math.max(0,s.gates[v.gate]-10*siegePace(s)*(s.gateScale||1)/fronts[s.side].armor);
  if(v.engine!==undefined){
   const target=s.engines[v.engine];heat(s,20+target.id);target.hp=Math.max(0,target.hp-25);
  }
  if(v.unit!==undefined||v.ground&&rock){
   if(rock){
    for(const u of s.units)if(u.team!==v.team&&u.hp>0&&Math.hypot(u.x-v.tx,u.z-v.tz)<4.6)hurt(s,u,47*(s.field&&s.campaign?OPEN:1));
   }else hurt(s,s.units[v.unit],115*(s.field&&s.campaign?OPEN:1));
  }
  s.impacts.push({x:v.tx,z:v.tz,y:v.ty,t:.55,rock});
  return false;
 });
 s.impacts=s.impacts.filter(v=>(v.t-=dt)>0);
 if(!s.enabled)return;
 for(const e of s.engines){
  if(e.removed||e.held&&!e.mobile||!e.hp||s.mode!=='both'&&s.mode!==e.type)continue;
  if(e.mobile){e.cool-=dt;if(e.way)continue;e.cool+=dt;}
  const still=e.mobile&&(e.post||e.held);
  if(e.mobile&&s.field){if(!still&&!e.aim){let d=1e9;for(const u of s.units)if(u.hp>0&&u.team!==e.team)d=Math.min(d,Math.hypot(u.x-e.x,u.z-e.z));if(d>e.range*.8)e.z+=(e.team?1:-1)*ROLL*Rules.STRIDE*dt;}}
  else if(s.field&&!e.aim)e.z+=(e.team?1:-1)*Math.min(dt*2.8,Math.max(0,Math.abs(e.z)-19));
  if(!s.field&&!e.team&&!e.aim&&!still){
   if(!s.pending&&s.held.every(Boolean))continue;
   e.z=Math.max(e.type==='bolt'?16:24,e.z-dt*2.8);
  }
  e.cool-=dt;if(e.cool>0)continue;
  const v={x:e.x,y:e.y,z:e.z,type:e.type,team:e.team,life:0};
  const rock=e.type==='stone';
  const distance=a=>Math.hypot(a.x-e.x,a.z-e.z);
  const gate=s.gates.findIndex(h=>h>0);
  const emplacement=s.engines.find(t=>t.team&&!t.removed&&t.hp&&(s.mode==='both'||s.mode===t.type)&&distance(t)<=e.range);
  const w=s.walls?.[e.wall];
  const victim=s.units.find(u=>u.squad===s.focus?.[20+e.id]&&u.hp>0);
  if(w?.hp&&rock){
   if(distance(w)>e.range)continue;
   Object.assign(v,{wall:e.wall,tx:w.x,tz:w.z,ty:3});
  }else if(victim&&distance(victim)<=e.range){
   Object.assign(v,{unit:victim.id,tx:victim.x,tz:victim.z,ty:victim.y+1});
  }else if(e.aim){
   const {x,z}=e.aim;e.aim=null;
   const mark=s.units.filter(a=>a.hp>0&&a.team!==e.team).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
   const tower=s.engines.find(t=>!t.removed&&t.team!==e.team&&t.hp&&Math.hypot(t.x-x,t.z-z)<5);
   if(!e.team&&gate>=0&&Math.hypot(x,z-gates[gate])<6)Object.assign(v,{gate,tx:0,tz:gates[gate],ty:2});
   else if(tower)Object.assign(v,{engine:tower.id,tx:tower.x,tz:tower.z,ty:tower.y});
   else if(mark&&Math.hypot(mark.x-x,mark.z-z)<8&&distance(mark)<=e.range)Object.assign(v,{unit:mark.id,tx:mark.x,tz:mark.z,ty:mark.y+1});
   else Object.assign(v,{tx:x,tz:z,ty:0,ground:true});
  }else if(!e.team&&rock&&gate>=0&&distance({x:0,z:gates[gate]})<=e.range){
   Object.assign(v,{gate,tx:0,tz:gates[gate],ty:2});
  }else if(!s.field&&!e.team&&emplacement){
   Object.assign(v,{engine:emplacement.id,tx:emplacement.x,tz:emplacement.z,ty:emplacement.y});
  }else{
   let best=e.range,target=null;
   for(const a of s.units){
    if(a.hp<=0||a.team===e.team)continue;
    if(!s.field&&!(e.mobile&&e.team)&&(e.team?(e.z<0?a.zone===0:a.zone!==0):(!a.high&&s.gates[0]||a.zone===2&&s.gates[1]||a.zone===3&&s.gates[2])))continue;
    const d=distance(a);
    if(d<best){best=d;target=a;}
   }
   if(!target)continue;
   Object.assign(v,{unit:target.id,tx:target.x,tz:target.z,ty:target.y+1});
  }
  v.total=rock?2.1:.68;
  heat(s,20+e.id);e.cool=e.period;e.shots++;e.angle=Math.atan2(v.tx-e.x,v.tz-e.z);s.shells.push(v);
 }
}
function surrender(s,team){
 if(s.winner)return;
 s.surrendered=true;s.winner=team?'Castle surrendered':'Attackers surrendered';
}
function nextWave(old,relief=false,ally=false){
 if(old.winner!=='Defenders hold'||old.round>=old.armies)return null;
 const s=create(old.side);
 s.round=old.round+1;s.armies=old.armies;s.gates=old.gates.slice();s.mode=old.mode;s.enabled=old.enabled;
 s.history=old.history.concat({attack:old.score[0],defense:old.score[1],relief});
 s.city=old.city;s.inner=old.inner;s.platforms=old.platforms?.map(p=>({...p}));
 for(const e of s.engines)if(e.team){
  const b=old.engines[e.id];
  Object.assign(e,{hp:b.hp,type:b.type,period:b.period,range:b.range,removed:b.removed});
 }
 s.units=s.units.filter(a=>!a.team);
 for(const a of old.units)if(a.team&&a.hp>0){
  s.units.push({...a,id:s.units.length,moving:false,swing:0,cool:0});
 }
 if(relief){
  const reinforcements=create(old.side).units.filter(a=>a.squad===13);
  for(const a of reinforcements)s.units.push({...a,id:s.units.length,squad:14+s.round,x:(s.round%2?1:-1)*47+a.dx,z:16+a.rank*1.2,zone:0,stage:"relief",ally:true});
 }
 if(ally){
  const support=create(old.side).units.filter(a=>a.squad===0);
  for(const a of support)s.units.push({...a,id:s.units.length,squad:7,x:a.x+66,lane:0,ally:true});
  s.score[0]+=support.length;
 }
 s.arrived=[ally?24:0,relief?24:0];
 s.capacity={...roster(s.units),...old.capacity};
 s.score[1]=s.units.length-s.score[0];s.initial=s.score.slice();
 return s;
}
// Contact cancels the squad order rather than resuming a stale route after combat.
function contact(s,sides){
 for(const q of Object.keys(s.engaged)){
  const t=s.engaged[q];
  if(t.hp<=0||!sides[1-t.team].some(a=>a.squad===+q&&(a.bow?Math.hypot(a.x-t.x,a.z-t.z)<=bowRange(a):a.zone===t.zone)))delete s.engaged[q];
 }
 for(const allies of sides)for(const a of allies){
  const q=a.squad,order=a.team?s.guards[q]:s.targets[q];
  if(!order)continue;
  let closest=null,r2=(a.bow?bowRange(a):7)**2;
  for(const b of sides[1-a.team]){
   if(b.hp<=0||b.stage==='gate'||b.stage==='court')continue;
   if(a.bow){
    if(b.high?b.zone!==a.zone+1:b.zone!==a.zone&&(b.zone!==a.zone+1||s.gates[a.zone]))continue;
   }else if(a.zone!==b.zone||b.high||b.stage==='down')continue;
   const d=(a.x-b.x)**2+(a.z-b.z)**2;
   if(d<=r2){r2=d;closest=b;}
  }
  if(!closest)continue;
  if(a.team)delete s.guards[q];else s.targets[q]=null;
  s.engaged[q]=closest;
 }
}
// GUESS arrival times. Each contingent is independent of player orders.
// Every squad still standing on this side is running.
function fled(s,team){let any=false;for(const u of s.units)if(u.team===team&&u.hp>0){if(!u.gone&&!s.rout[u.squad])return false;any=true;}return any;}
function trial(s){
 s.pending=[
  [1,18,'Corbin Blackfeather'],[0,35,'Sir Roland Merrow'],
  [1,57,'Corbin Blackfeather'],[0,78,'Lady Aveline Merrow']
 ].map(([team,at,name],i)=>({team,at,name,count:team?24:160,i}));
 s.walls=[-26,26].map(x=>({x,z:0,hp:100}));
 s.focus={};s.hot={};
 for(const e of s.engines)if(e.team)e.range=(e.type==='bolt'?50:64)*1.3;
 return s;
}
function arrive(s){
 while(s.pending.length&&s.pending[0].at<=s.time){
  const march=s.pending.shift(),{team,count,i}=march;
  if(s.campaign){
   march.joined=true;
   const base=create(s.side).units[0];
   for(const [type,k] of [['infantry',0],['archers',3],['cavalry',2]]){
    const total=march.troops[type],n=Math.min(total,12),squad=100+10*march.index+k;
    for(let j=0;j<n;j++){
     const weight=Math.floor((j+1)*total/n)-Math.floor(j*total/n),dx=j%6-2.5,rank=Math.floor(j/6)+k*2;
     const x=(march.index%2?-1:1)*(team?45:29)+dx;
     const z=team&&!s.field?16+rank:(team?-1:1)*(76+rank);
     s.units.push({...base,squad,team,id:s.units.length,ally:true,march:march.index,type,x,z,dx,rank,
      stage:team&&!s.field?'relief':'field',angle:team?0:Math.PI,bow:k===3,lane:0,weight,baseHp:110,hp:110*weight});
     s.capacity[squad]=(s.capacity[squad]||0)+110*weight;
    }
   }
  }else
  for(const u of create(s.side).units){
   if(team?u.squad!==13:s.field?u.squad!==0:u.team)continue;
   const squad=30+i*10+(team?0:u.squad);
   const a={...u,squad,id:s.units.length,ally:true,z:u.z+12};
   if(team)Object.assign(a,{x:(i?-47:47)+a.dx,z:16+a.rank,stage:'relief',zone:0});
   if(s.field)Object.assign(a,{z:(team?-1:1)*(76+a.rank),x:(team?34:-34)+a.dx,stage:'field'});
   s.units.push(a);s.capacity[squad]=(s.capacity[squad]||0)+a.hp;
  }
  s.initial[team]+=count;s.score[team]+=count;s.arrived[team]+=count;
 }
}
function stance(s,q,hold){
 if(s.winner)return false;
 if(s.ways)delete s.ways[q];
 if(q>=20&&q<(s.campaign?100:26)){
  const e=s.engines[q-20];if(!e||!e.hp||e.removed)return false;
  e.held=hold;e.way=null;e.post=false;e.aim=null;delete e.wall;
 }else{
  const a=s.units.find(a=>a.squad===q&&a.hp>0&&!a.ally);
  if(!a)return false;
  if(a.team){s.fixed[q]=hold;delete s.guards[q];}
  else{s.held[q]=hold;s.targets[q]=null;}
  delete s.engaged[q];
 }
 delete s.focus[q];return true;
}
function attack(s,q,id){
 if(typeof id==='string'){const e=s.engines[+id.slice(1)],u=s.units.find(u=>u.squad===q&&u.hp>0);if(!e||!e.mobile||!e.hp||!u||u.team===e.team||u.bow||!s.field&&u.stage!=='sortie'||!stance(s,q,false))return false;if(s.ways)delete s.ways[q];s.focus[q]=id;return true;}
 const t=s.units.find(u=>u.squad===id&&u.hp>0);
 const a=q>=20?s.engines[q-20]:s.units.find(u=>u.squad===q&&u.hp>0);
 if(!t||!a||a.team===t.team||!stance(s,q,false))return false;
 s.focus[q]=id;
 if(q<6&&t.high&&kind(q)!==3&&kind(q)!==2)order(s,q,t.x<0?0:2);
 return true;
}
function bombard(s,id,i){
 const e=s.engines[id],w=s.walls[i];
 if(!w?.hp||!e||e.team||e.type!=='stone'||!stance(s,id+20,false))return false;
 e.wall=i;return true;
}
function heat(s,q){if(s.hot)s.hot[q]=s.time+1.8;}
// GUESS field spacing. Use the same units, orders, damage, timers and projectiles.
function field(location){
 if(!location)throw Error('Select a reachable land tile');
 const s=trial(create());s.field=location;s.walls=[];s.gates=[0,0];s.posts=[];s.pins={};
 s.pending=s.pending.slice(0,2);
 Object.assign(s.pending[1],{count:24,at:22});
 for(const a of s.units){
  const q=a.squad;
  if(a.team){
   const i=q-8;
   Object.assign(a,{x:[-12,12,-24,0,24,-28,0,28][i]+a.dx,z:-(i<2?60:i<5?40:50)-a.rank,y:0,high:false,stage:'field',zone:0});
  }else a.z-=16;
 }
 for(const e of s.engines){
  if(e.id>=4){e.removed=true;continue;}
  Object.assign(e,{x:e.type==='bolt'?-20:20,z:e.team?-66:66,range:e.type==='bolt'?50:64,y:2});
 }
 return s;
}
function direct(s,q,x,z,placing){
 if(!s.field||s.winner||!Number.isFinite(x+z)||Math.abs(x)>55||Math.abs(z)>82)return false;
 const u=s.units.filter(a=>!a.ally&&a.hp>0&&a.squad===q);
 if(!u.length)return false;
 const team=u[0].team;
 if(placing){
  if(s.time||(team?-z:z)<32)return false;
  for(const a of u){a.x=clamp(x,-47,47)+a.dx;a.z=clamp(z,-77,77)+(team?-1:1)*a.rank;}
 }else{
  stance(s,q,false);
  (team?s.guards:s.targets)[q]={x,z,zone:0};
 }
 return true;
}
// a line you drew: the squad walks it bend by bend, then goes for the enemy at its end
function route(s,q,points,foe){
 if(!s.field||s.winner||!points.length)return false;
 const u=s.units.find(a=>!a.ally&&a.hp>0&&a.squad===q);if(!u||s.rout?.[q])return false;
 const way=points.map(p=>({x:clamp(p.x,-55,55),z:clamp(p.z,-82,82),zone:0}));
 stance(s,q,false);(s.ways=s.ways||{})[q]={way:way.slice(1),foe:foe==null?null:foe};
 (u.team?s.guards:s.targets)[q]=way[0];return true;
}
function follow(s){
 if(!s.ways)return;
 for(const q in s.ways){
  const w=s.ways[q],l=s.units.filter(a=>a.squad===+q&&a.hp>0);if(!l.length||s.rout[q]){delete s.ways[q];continue;}
  const book=l[0].team?s.guards:s.targets,to=book[q];
  if(!to){delete s.ways[q];continue;}                                             // met the enemy, or you gave another order
  const x=l.reduce((n,a)=>n+a.x-a.dx,0)/l.length,z=l.reduce((n,a)=>n+a.z-(a.team?-1:1)*a.rank,0)/l.length;
  if(Math.hypot(x-to.x,z-to.z)>(w.way.length?4:2))continue;
  if(w.way.length)book[q]=w.way.shift();
  else{if(w.foe!=null){if(l[0].team)delete book[q];else book[q]=null;s.focus[q]=w.foe;}delete s.ways[q];}
 }
}
function openFight(s,a,enemies,marked,dt){
 const q=a.squad,hold=a.team?s.fixed[q]:s.held[q],dest=a.team?s.guards[q]:s.targets[q];
 let target,d=Infinity;
 for(const b of marked?.length?marked:enemies){
  if(b.hp<=0||b.zone!==0||b.high||b.stage==='gate')continue;
  const r=(a.x-b.x)**2+(a.z-b.z)**2;
  if(r<d){target=b;d=r;}
 }
 const gun=!a.bow&&gunOf(s,q);if(gun&&!(target&&d<3.2)){if(Math.hypot(gun.x-a.x,gun.z-a.z)>2.4)move(a,gun.x+a.dx*.35,gun.z,3.55,dt);return;}
 const reach=a.bow?bowRange(a):1.9;
 if(target&&d<=reach*reach){strike(s,a,target,a.bow);return;}
 if(hold)return;
 if(dest){move(a,dest.x+a.dx,dest.z+(a.team?-1:1)*a.rank,3.6,dt);return;}
 if(target)move(a,target.x,target.z,3.55,dt);
}
function tick(s,dt){
 if(s.winner)return;
 const previous=s.time;
 s.time+=dt;
 if(s.pending)arrive(s);
 s.release={};
 for(const q of [3,7,8,9]){
  const offset=volleyOf(s,q);
  s.release[q]=Math.floor((previous-offset)/4)<Math.floor((s.time-offset)/4);
 }
 for(const m of s.marches||[])s.release[103+m.index*10]=s.release[3];
 s.release[43]=s.release[63]=s.release[3];
 s.flashes=s.flashes.filter(v=>(v.t-=dt)>0);
 s.arrows=s.arrows.filter(v=>{v.life+=dt;if(v.life<v.total)return true;if(s.campaign){s.by=v.squad;spill(s,v.b,v.damage,v.terror||1,14);s.by=null;}else hurt(s,v.b,v.damage);return false;});
 artillery(s,dt);
 const live=s.units.filter(a=>a.hp>0&&!a.gone);
 if(s.campaign){
  crews(s,live,dt);steady(s,live,dt);command(s);follow(s);
  if(s.heroes)Hero.tick(s,dt,{live,siege:!s.field,stride:Rules.STRIDE,pace:h=>s.land?Land.pace(s.land,h,true):1,hurt:(u,n,shake)=>hurt(s,u,n,shake)});
  const arrow=(u,n,terror)=>{const land=s.field&&Rules.GROUND[s.field.biome];hurt(s,u,n*Rules.ARROW*(s.field?Rules.ARROW_PACE:1)*(land?land.arrow:1)*(typeOf(u)==='cavalry'?Rules.ARROW_AT_HORSE*1.5:typeOf(u)==='infantry'?Rules.COUNTER:1)*(u.high?1-wallProtection:1),terror);};
  Skills.tick(s,dt,kind,arrow);
  Vets.tick(s,dt,{hurt:arrow,throwBack:(u,x,z,p)=>throwBack(s,u,x,z,p),note:(k,x,z,m)=>Skills.note(s,k,x,z,m)});
  if(s.volleys&&s.time>=s.volleys.at){for(const u of live)if(u.bow&&u.team===s.volleys.team){s.release[u.squad]=true;u.cool=0;}s.volleys.at=s.time+1.2;if(--s.volleys.left<=0)s.volleys=null;}
 }
 const sides=[live.filter(a=>!a.team),live.filter(a=>a.team)];
 contact(s,sides);turrets(s,dt,sides[0]);
 s.reinforced=sides[1].some(u=>u.stage==="relief"||u.stage==="sortie");
 const marks={};
 if(s.focus)for(const [q,id] of Object.entries(s.focus)){
  if(typeof id==='string'){if(!gunOf(s,q))delete s.focus[q];continue;}
  marks[q]=live.filter(a=>a.squad===id);
  if(!marks[q].length)delete s.focus[q];
 }
 const queues=new Map();
 // who stands next at each ladder: the man nearest to it, not whoever comes first this tick (the order below turns round every tick)
 const next=new Map();if(s.campaign&&!s.field){const by={};for(const u of live)if(u.stage==='field'&&!u.bow&&u.hp>0&&!s.targets[u.squad]){const l=laneOf(s,u.lane);if(l)(by[l+((u.id%3)-1)*2.6]=by[l+((u.id%3)-1)*2.6]||[]).push(u);}for(const k in by)by[k].sort((p,q)=>Math.hypot(p.x-k,p.z-4)-Math.hypot(q.x-k,q.z-4)||p.id-q.id).forEach((u,i)=>next.set(u,i));}
 const turns=s.campaign&&(s.flip=!s.flip)?live.slice().reverse():live;             // take turns at striking first
 for(const a of turns){
  if(a.hp<=0)continue;
  a.cool-=dt;a.swing=Math.max(0,a.swing-dt);a.moving=false;
  if(s.campaign){
   if(s.land){a.y=Land.height(s.land,a.x,a.z);a.land=a.bow?Land.reach(s.land,a):1;}
   a.haste=Rules.STRIDE*(s.land?Land.pace(s.land,a,kind(a.squad)===2):1)*(a.pace||1)*Skills.pace(s,a)*Vets.pace(s,a)*(boost(s,a.team)?.speed||1)*(s.field&&Rules.GROUND[s.field.biome]?.speed||1)*(deep(s,a)?MOAT:1);
   if(s.rout[a.squad]&&canRun(s,a)){a.haste=1.25*Rules.STRIDE;move(a,a.x*1.02,(a.team?-1:1)*(s.field?84:96),3.7,dt);a.run=0;
    // over the edge: men who cannot come back have left the battle, alive. Otherwise both sides could chase each other for ever
    if(s.field&&Math.abs(a.z)>=83&&(s.lost?.[a.squad]||Math.abs(a.x)>120))a.gone=true;continue;}
  }
  if(a.stun>s.time)continue;
  const dest=s.targets[a.squad],lane=laneOf(s,a.lane);
  if(s.field||a.stage==='sortie'){openFight(s,a,sides[1-a.team],marks[a.squad],dt);continue;}
  if(a.stage==='gate'){
   if(move(a,a.slot,gates[a.cross]-3*a.dir,3,dt)){
    a.zone+=a.dir;a.stage=a.team?a.zone?'guard':'sortie':a.zone?'street':'field';
   }
   continue;
  }
  if(s.pending&&['field','street','guard','relief','sortie'].includes(a.stage)){
   const hold=a.team?s.fixed[a.squad]:s.held[a.squad];
   const focus=marks[a.squad];
   if(hold||focus?.length){
    let t,d=Infinity;
    for(const b of focus?.length?focus:sides[1-a.team]){
     if(b.hp<=0)continue;
     if(a.bow?a.high?b.zone!==a.zone-1&&!(a.post&&b.zone===a.zone):b.zone!==a.zone&&!(b.high&&b.zone===a.zone+1):b.high||a.zone!==b.zone)continue;
     const r=(a.x-b.x)**2+(a.z-b.z)**2;
     if(r<d){d=r;t=b;}
    }
    if(t&&d<=(a.bow?bowRange(a):1.9)**2){strike(s,a,t,a.bow);continue;}
    if(hold||a.high)continue;
    if(t){move(a,t.x,t.z,3.5,dt);continue;}
   }
  }
  if(a.zone===0&&!a.high&&(a.stage==='field'||a.stage==='relief')&&s.reinforced){
   let mark=null,r=a.team?44:7;
   for(const u of sides[1-a.team]){
    if(u.hp<=0||u.zone||u.high||u.stage==='gate'||u.stage==='climb'||u.stage==='wall'||u.stage==='down')continue;
    const d=Math.hypot(a.x-u.x,a.z-u.z);if(d<r){r=d;mark=u;}
   }
   if(mark){
    if(a.bow?r<=bowRange(a):r<1.9)strike(s,a,mark,a.bow);
    else move(a,mark.x,mark.z,3.6,dt);
    continue;
   }
   if(a.team){
    if(!s.gates[0])cross(a,0,1,dt);
    else move(a,a.dx,4+a.rank,3,dt);
    continue;
   }
  }
  if(a.stage==='climb'){
   a.y=Math.min(5,a.y+1.28*dt);a.z=4-.8*a.y;a.walk+=5*dt;a.moving=true;
   if(a.y>=5)a.stage='wall';
   continue;
  }
  if(a.stage==='down'){
   if(move(a,lane,-7,2.4,dt)){a.stage='court';a.y=0;a.zone=1;}
   else if(a.y>0)a.y=Math.max(0,5+a.z*5/7);
   continue;
  }
  if(a.stage==='court'){
   if(move(a,a.dx,-7,3,dt))a.stage='street';
   continue;
  }
  const free=!a.team&&a.stage!=='wall';
  if(free&&s.held[a.squad])continue;
  if(free&&dest&&dest.zone===a.zone&&(!a.zone||a.bow)){
   if(!move(a,dest.x+a.dx*1.15,dest.z+a.rank*1.1,3.65,dt))continue;
   a.angle=Math.PI;
  }
  if(free&&dest&&dest.zone<a.zone){
   if(!s.gates[a.zone-1])cross(a,a.zone-1,-1,dt);
   else if(!a.bow)breakGate(s,a,a.zone-1,-1,dt);
   continue;
  }
  // the gate is down: ladder squads nobody has steered stop waiting at the wall and go in with the rest
  if(s.campaign&&!a.team&&a.stage==='field'&&a.lane&&!s.gates[0]&&!dest)a.lane=0;
  if(s.campaign&&a.bow&&!a.team&&(!sides[0].some(u=>!u.bow)||!s.gates[0]&&!sides[1].some(u=>u.high&&u.zone===a.zone+1))){
   if(!s.gates[a.zone]&&a.zone<s.gates.length&&!sides[1].some(u=>u.zone===a.zone||u.high&&u.zone===a.zone+1)){
    cross(a,a.zone,1,dt);continue;
   }
  }
  if(a.stage==='field'&&!dest&&a.bow&&!s.engaged[a.squad]){
   if(!move(a,lane+a.dx*1.2,10+a.rank*1.2+(a.squad===7?4:0),3.5,dt))continue;
  }else if(a.stage==='field'&&!dest&&!a.bow&&lane){
   if(s.walls?.some(w=>w.x===lane&&!w.hp)){
    if(move(a,lane+a.dx,1.6,3.45,dt)){a.stage='down';a.y=0;}
    continue;
   }
   const slot=lane+((a.id%3)-1)*2.6;
   const ahead=next.has(a)?next.get(a):queues.get(slot)||0;queues.set(slot,ahead+1);
   // Spread the waiting ranks across the foot of the wall.
   if((move(a,slot+(ahead?((ahead%3)-1)*.9:0),4+ahead*.96,3.45,dt)||s.campaign&&!ahead&&Math.hypot(a.x-slot,a.z-4)<1.4)&&!ahead){
    const k=a.lane+1;
    if(!s.ladders[k])s.ladders[k]=s.time;
    if(s.time-s.ladders[k]>1.25&&!live.some(b=>b.stage==='climb'&&b.x===slot&&b.y<1.5)){
     a.stage='climb';a.x=slot;a.angle=Math.PI;
    }
   }
   continue;
  }
  const post=s.guards[a.squad];
  if(a.sally&&a.team&&a.zone===1&&a.stage==='guard'){cross(a,0,-1,dt);continue;}
  if(a.team&&post&&a.zone<3&&a.zone!==post.zone&&(!s.gates[1]||s.fallback&&post.zone===2)){cross(a,1,post.zone===2?1:-1,dt);continue;}
  let target=null,best=Infinity;
  if(a.zone||a.bow||a.stage==='wall'){
   for(const b of sides[1-a.team]){
    if(b.hp<=0)continue;
    if(a.high){if(b.zone!==a.zone-1&&!(a.post&&b.zone===a.zone))continue;}
    else if(a.stage==='wall'){if(!b.high||b.zone!==1||b.x*a.lane<0||b.y>5||Math.abs(b.z)>2||Math.abs(b.x)>38)continue;}
    else if(a.bow){if(b.high&&b.zone!==a.zone+1)continue;if(!b.high&&b.zone!==a.zone&&(b.zone!==a.zone+1||s.gates[a.zone]))continue;}
    else if(b.high||b.zone!==a.zone||b.stage==='court'||b.stage==='gate')continue;
    const d=(b.x-a.x)**2+(b.z-a.z)**2;
    if(d<best){best=d;target=b;}
   }
  }
  if(a.stage==='wall'){
   if(!target){if(move(a,lane,0,2.8,dt))a.stage='down';}
   else if(best<3.5)strike(s,a,target,false);
   else move(a,target.x,0,2.2,dt);
   continue;
  }
  if(a.bow&&(!dest||a.zone===dest.zone)){
   if(target&&best<=bowRange(a)**2)strike(s,a,target,!(a.high&&target.y>=4.9&&best<3));
   else if(s.campaign&&a.zone&&!a.team&&target)move(a,target.x,target.z,3,dt);
   continue;
  }
  if(target&&best<1.9**2)strike(s,a,target,false);
  else if(s.campaign&&!a.team&&!dest&&!a.bow&&a.stage==='street'&&a.zone===1&&s.gates[0]>0&&!(target&&best<4.5**2))breakGate(s,a,0,-1,dt);   // men who came over the wall lift the bar of the gate for the others
  else if(dest&&dest.zone===a.zone){
   if(a.zone)move(a,dest.x+a.dx*1.15,dest.z+a.rank*1.1,3.65,dt);
  }
  else if(a.team){
   if(s.fixed[a.squad])continue;
   if(post){if(move(a,post.x+a.dx,post.z-a.rank,3,dt))a.angle=0;continue;}
   if(target&&best<23**2)move(a,clamp(target.x,-14,14),Math.min(gates[a.zone-1]-2,target.z),2.35,dt);
  }else if(target&&best<14**2)move(a,target.x,target.z,3,dt);
  else if(a.zone<s.gates.length){
   const k=a.zone,z=gates[k];
   if(!s.gates[k])cross(a,k,1,dt);
   else breakGate(s,a,k,1,dt);
  }else move(a,a.dx,-64+a.rank,3.1,dt);
 }
 // Spatial buckets keep separation local even with every reserve deployed.
 const cells=new Map();
 for(const a of live){
  if(!['field','street','guard','relief','sortie'].includes(a.stage)||a.high)continue;
  const key=Math.floor(a.x)+Math.floor(a.z)*256;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const cell=cells.get(key+i+j*256);if(!cell)continue;
   for(const b of cell){
    if(a.team!==b.team)continue;
    const dx=a.x-b.x,dz=a.z-b.z,d=dx*dx+dz*dz;
    if(d>.0001&&d<.84){const k=(.92/Math.sqrt(d)-1)*.42;a.x+=dx*k;a.z+=dz*k;b.x-=dx*k;b.z-=dz*k;}
   }
  }
  if(!cells.has(key))cells.set(key,[]);
  cells.get(key).push(a);
 }
 for(const a of live){
  if(s.field)continue;
  if(a.stage==='field'||a.stage==='relief'||a.stage==='sortie')a.z=Math.max(1.55,a.z);
  else if(!a.high&&(a.stage==='street'||a.stage==='guard')){
   const w=a.zone===3?11:15;a.x=clamp(a.x,-w,w);a.z=clamp(a.z,a.zone===1?-34.35:s.third&&a.zone===2?-56.3:a.zone===3?-66:-65,gates[a.zone-1]-1.7);
  }
 }
 if(s.field){
  s.phase='Field battle';
  for(const team of [0,1])if((!s.score[team]||s.campaign&&fled(s,team))&&!s.pending.some(r=>r.team===team))s.winner=team?'Merrow wins':'Ravenhost wins';
  return;
 }
 const atKeep=live.filter(a=>a.hp>0&&a.z<=-58&&Math.abs(a.x)<10);
 if(atKeep.some(a=>!a.team&&!a.bow)&&!atKeep.some(a=>a.team))s.control=Math.min(100,s.control+dt*20);
 else s.control=Math.max(0,s.control-10*dt);
 const front=Math.max(0,...sides[0].map(a=>a.zone));
 s.phase=s.control?'Taking the keep':front===3?'Last stand':front===2?(s.third?'Before the last wall':'Final stand'):front?'Inner ward':!s.gates[0]?'Breach':s.ladders.some(Boolean)?'Scaling walls':'Advance';
 if(s.control>=100||s.campaign&&!s.score[1]&&s.score[0]>0)s.winner='Keep captured';
 else if(s.campaign?!s.score[0]||fled(s,0)&&!s.pending.some(r=>!r.team)||s.time>=(s.third?420:300):s.pending?!s.pending.some(r=>!r.team)&&!sides[0].some(a=>a.hp>0&&!a.bow):!sides[0].some(a=>a.hp>0&&!a.bow)||s.time>=179.999)s.winner='Defenders hold';
}
const INSIDE=4;   // GUESS: from inside a gate opens much faster
function breakGate(s,a,k,dir,dt){
 if(k===1&&s.inner&&s.inner!=='gate')return;
 const z=gates[k];
 if(!move(a,a.dx*.87,z+dir*(1.95+a.rank*.93),3.3,dt))return;
 a.angle=dir===1?Math.PI:0;
 if((a.rank<2||s.campaign)&&a.cool<=0){
  heat(s,a.squad);a.swing=.44;a.cool=1.2+a.id%4*.08;
  s.gates[k]=Math.max(0,s.gates[k]-siegePace(s)*(s.campaign&&!a.team&&dir<0?INSIDE:1)*(a.siegeMul||1)*(a.weight||1)*(kind(a.squad)===1?1.15:1)*(s.pending?(k?.46:.375):(k?.92:.75))/fronts[s.side].armor);
  s.flashes.push({x:a.x,z:z+dir*.76,y:1.4,t:.13});
 }
}
function cross(a,k,dir,dt){
 const slot=a.dx*.76;
 if((Math.abs(a.x)<3.55&&Math.abs(a.z-gates[k])<2.75)||move(a,slot,gates[k]+dir*2,3.55,dt)){
  a.stage='gate';a.dir=dir;a.cross=k;a.slot=clamp(a.x,-3.45,3.45);
 }
}
function defend(s,plan){
 if(!Defense.init(s,plan))return false;
 for(let q=8;q<=15;q++)if(q<10&&typeof plan?.[q]!=='object')continue;else if(plan?.[q]==='home')s.pins[q]='home';else if(plan?.[q])placeGuard(s,q,plan[q].x,plan[q].z);
 return true;
}
// Saved presets contain pre-battle positions only. No campaign writes.
function snapshot(s){
 const pins={...s.pins};
 for(const u of s.units){
  if(!u.team||u.ally||pins[u.squad])continue;
  pins[u.squad]=u.post||'home';
 }
 return pins;
}
function switchDefense(s,mode){
 if(!s.presets||s.time||s.winner||!['Automatic','Hybrid','Custom'].includes(mode))return false;
 const presets=s.presets;
 if(s.modeDefense==='Hybrid')presets.Hybrid={...s.pins};
 if(s.modeDefense==='Custom')presets.Custom=snapshot(s);
 if(mode==='Custom'&&!presets.Custom)presets.Custom=snapshot(s);
 s.modeDefense=mode;
 defend(s,mode==='Automatic'?{}:presets[mode]);
 if(mode==='Custom')s.pins=snapshot(s);
 return true;
}
function loadDefense(s,data){
 if(s.time||s.winner)return false;
 const saved=data?.version===2;
 s.presets={Hybrid:saved?data.Hybrid:data,Custom:saved?data.Custom:null};
 s.modeDefense=null;
 return switchDefense(s,saved?data.mode:'Hybrid')||switchDefense(s,'Hybrid');
}
function saveDefense(s){
 return {version:2,mode:s.modeDefense,Hybrid:s.modeDefense==='Hybrid'?{...s.pins}:s.presets.Hybrid,
  Custom:s.modeDefense==='Custom'?snapshot(s):s.presets.Custom};
}
function togglePin(s,q){
 if(s.modeDefense!=='Hybrid'||s.time||s.winner||!Number.isInteger(q)||q<8||q>15)return false;
 if(s.pins[q]){
  const pins={...s.pins};delete pins[q];defend(s,pins);
 }else s.pins[q]=snapshot(s)[q];
 return true;
}
const api={faces,cameFrom,rallyIdle,haul,gunOf,Vets,Land,Hero,Skills,route,Rules,moraleState,power,field,direct,switchDefense,loadDefense,saveDefense,togglePin,defend,trial,stance,attack,bombard,surrender,kind,names,placeGuard,guardOrder,aim,formations,reserves,create,nextWave,deploy,fronts,range,wallRange,wallProtection,arrowDamage,bowRange,tick,order,rally,squads,sizes,routes,gates};
if(typeof window!=='undefined')window.Siege=api;
if(typeof module!=='undefined')module.exports=api;
})();
