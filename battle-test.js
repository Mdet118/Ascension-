'use strict';
// Developer-only sandbox. No campaign state or resources are touched.
const battleTestMix=Object.freeze({Guard:40,Archer:25,Cavalry:20,Mage:15});
// Movement rates relative to infantry; used for individual movement and squad marching.
const battleTestPace=Object.freeze({Guard:4,Archer:4.4,Cavalry:8,Mage:4});
function createBattleTest(stats){
 const units=[];
 for(const side of [0,1])for(const [type,n] of Object.entries(battleTestMix)){
  const p=stats[type];
  for(let j=0;j<n;j++){
   const row=Math.floor(j/10),col=j%10;
   const x=type==='Guard'?260-row*23:type==='Archer'?166-row*23:type==='Mage'?108-row*23:230-row*24;
   const y=type==='Cavalry'?(j<10?24+j*10:376+(j-10)*10):134+col*26;
   const commander=type==='Guard'&&j===15,px=commander?182:x,py=commander?250:y;
   const hp=commander?Math.round(p.hp*1.5):p.hp;
   const k=type==='Guard'&&j>15?j-1:j,squad=commander?null:side+'-'+type+'-'+Math.floor(k/5),slot=k%5;
   units.push({id:units.length,side,type,commander,squad,slot,x:side?800-px:px,y:py,hp,maxHP:hp,damage:commander?p.damage*1.25:p.damage,armor:p.armor,range:p.range*24,pace:battleTestPace[type],cooldown:j%5,attack:-1,order:'',orderUntil:0,shout:'',shoutUntil:0});
  }
 }
 return {units,tick:0,done:false,result:'',lastDamage:0,brokenSquads:{},manual:{}};
}
function battleTestCounts(b){
 return [0,1].map(side=>b.units.filter(u=>u.side===side&&u.hp>0).length);
}
// The sandbox experiments with class-specific tactics without changing campaign balance.
const battleTestRanged=u=>u.type==='Archer'||u.type==='Mage';
const battleTestDist=(u,v)=>Math.hypot(v.x-u.x,v.y-u.y);
function battleTestFleeing(u){return !!(u.routing||u.withdrawing||u.order==='Retreat!')}
function battleTestFleeMove(u,allies,tick){
 // Fixed, individually staggered escape lanes keep fleeing troops from marching as a block.
 if(u.escapeY==null){const offset=((Math.imul(u.id+1,73)>>>0)%141)-70;u.escapeY=Math.max(20,Math.min(480,u.y+offset))}
 const y=Math.max(12,Math.min(488,u.escapeY+Math.sin((tick+u.id*3)*.22)*8));
 return battleTestMove(u,u.side?788:12,y,allies.filter(a=>!a.escaped),u.pace*(u.routing?1.35:1.2));
}
function battleTestPursuit(u,enemies){
 let runner=null,dist=Infinity,threat=Infinity;
 for(const v of enemies){
  const d=battleTestDist(u,v);
  if(battleTestFleeing(v)){if(d<dist){runner=v;dist=d}}
  else threat=Math.min(threat,d);
 }
 // Don't abandon a nearby active opponent merely to chase a runner.
 return runner&&(dist<=Math.max(110,u.range*1.25)||threat===Infinity)&&threat>Math.max(36,u.range*.6)?runner:null;
}
function battleTestRetreatArmy(b,side=0){
 if(b.done||!b.units.some(u=>u.side===side&&u.hp>0&&!u.escaped))return false;
 for(const u of b.units)if(u.side===side&&u.hp>0&&!u.escaped)u.withdrawing=true;
 return true;
}
function battleTestTarget(u,enemies,allies){
 let best=null,score=Infinity;
 for(const v of enemies){
  let cost=battleTestDist(u,v);
  if(u.type==='Cavalry'&&battleTestRanged(v))cost*=.55;
  if(u.type==='Guard'&&cost<100&&allies.some(a=>battleTestRanged(a)&&battleTestDist(v,a)<55))cost*=.60;
  if(battleTestRanged(u)&&cost<=u.range&&v.hp<v.maxHP*.3)cost*=.8;
  if(cost<score-1e-7){best=v;score=cost}
 }
 return best;
}
function battleTestMove(u,x,y,allies,pace=u.pace){
 // Friendly spacing reduces clumping; each move is bounded by class speed.
 let dx=x-u.x,dy=y-u.y;
 for(const a of allies){
  if(a===u)continue;
  const d=battleTestDist(u,a);
  if(d>1e-6&&d<15){dx+=(u.x-a.x)/d*(15-d)*.24;dy+=(u.y-a.y)/d*(15-d)*.24}
  else if(d<=1e-6){dy+=u.id<a.id?-2:2}
 }
 const length=Math.hypot(dx,dy),scale=length>pace?pace/length:1;
 return [u,Math.max(12,Math.min(788,u.x+dx*scale)),Math.max(12,Math.min(488,u.y+dy*scale))];
}
const battleTestCommanderScale=1.25;
function battleTestOrder(commander,recipients,order,tick){
 if(!commander||commander.hp<=0||!recipients.length)return;
 commander.shout=order;commander.shoutUntil=tick+22;
 for(const u of recipients){u.order=order;u.orderUntil=tick+22}
}
function battleTestOrders(b,teams){
 for(const team of teams){
  const commander=team.find(u=>u.commander);
  if(!commander)continue;
  const troops=team.filter(u=>!u.commander);
  const wounded=troops.filter(u=>u.hp/u.maxHP<.25&&u.order!=='Retreat!');
  if(b.tick%32===1&&wounded.length){battleTestOrder(commander,wounded,'Retreat!',b.tick);continue}
  const orders=[['Cavalry','Cavalry, flank!'],['Guard','Infantry, advance!'],['Archer','Archers, fire!'],['Mage','Mages, hold range!']];
  if(b.tick%24!==1)continue;
  const [type,order]=orders[Math.floor(b.tick/24)%orders.length];
  battleTestOrder(commander,troops.filter(u=>u.type===type&&u.order!=='Retreat!'),order,b.tick);
 }
}
function battleTestMorale(u,commander){
 if(!commander||commander.hp<=0||u===commander)return 1;
 return battleTestDist(u,commander)<=100?1.1:1;
}
// Squads form up for the approach, then dissolve locally when fighting starts.
function battleTestSquads(living){
 const groups=new Map();
 for(const u of living)if(u.squad&&!u.commander&&!battleTestFleeing(u)&&!u.escaped){
  if(!groups.has(u.squad))groups.set(u.squad,[]);
  groups.get(u.squad).push(u);
 }
 return groups;
}
function battleTestSquadPlan(group,enemies,allies,tick,broken){
 if(group.length<2||!enemies.length)return null;
 const first=group[0],id=first.squad;
 if(broken[id])return null;
 const reach=Math.max(first.range,36)+18;
 if(group.some(u=>enemies.some(v=>battleTestDist(u,v)<=reach))){
  broken[id]=true;return null;
 }
 const center={x:group.reduce((n,u)=>n+u.x,0)/group.length,y:group.reduce((n,u)=>n+u.y,0)/group.length};
 const target=battleTestTarget({...first,...center},enemies,allies);
 if(!target)return null;
 let x=target.x,y=target.y;
 if(first.type==='Cavalry'&&(tick<=20||first.order==='Cavalry, flank!')&&Math.abs(center.x-(first.side?320:480))>12){
  x=first.side?320:480;y=center.y<250?45:455;
 }
 const dx=x-center.x,dy=y-center.y,length=Math.hypot(dx,dy);
 if(length<1e-6)return null;
 const fx=dx/length,fy=dy/length,pace=Math.min(...group.map(u=>u.pace))*.65;
 const offsets=group.map(u=>({u,f:-Math.floor(u.slot/3)*16,l:(u.slot%3-1)*16}));
 const af=offsets.reduce((n,o)=>n+o.f,0)/group.length,al=offsets.reduce((n,o)=>n+o.l,0)/group.length;
 return new Map(offsets.map(({u,f,l})=>[u.id,{x:center.x+fx*(Math.min(pace,length)+f-af)-fy*(l-al),y:center.y+fy*(Math.min(pace,length)+f-af)+fx*(l-al)}]));
}
// Player overrides only blue squads. Move/hold remain until resumed by player.
function battleTestCommand(b,id,mode,x,y){
 if(b.done||typeof id!=='string'||!b.units.some(u=>u.side===0&&u.squad===id&&u.hp>0)||!['move','hold','auto'].includes(mode))return false;
 const manual=b.manual??={};
 if(mode==='auto'){delete manual[id];return true}
 if(mode==='hold'){manual[id]={mode};return true}
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 manual[id]={mode,x:Math.max(24,Math.min(776,x)),y:Math.max(24,Math.min(476,y))};return true;
}
function battleTestManualGoal(u,cmd){
 return {x:Math.max(12,Math.min(788,cmd.x-(Math.floor(u.slot/3)*16))),y:Math.max(12,Math.min(488,cmd.y+(u.slot%3-1)*16))};
}
// Stable per-soldier variation, independent of array traversal and rendering.
function battleTestRhythm(u,tick){return 5+((Math.imul(u.id+1,17)+tick*13)>>>0)%4}
const battleTestTurnDelay=5;
function battleTestEncircled(u,enemies){
 const angles=[];
 for(const v of enemies){
  if(v.hp<=0||v.escaped||battleTestFleeing(v)||battleTestRanged(v))continue;
  const dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy);
  if(d>1e-6&&d<=64)angles.push(Math.atan2(dy,dx));
 }
 if(angles.length<3)return false;
 angles.sort((a,b)=>a-b);
 let gap=angles[0]+2*Math.PI-angles.at(-1);
 for(let i=1;i<angles.length;i++)gap=Math.max(gap,angles[i]-angles[i-1]);
 return gap<Math.PI-1e-6;
}
function battleTestTurn(u,units,tick){
 if(u.turnAt==null||tick<u.turnAt)return;
 const enemy=units[u.turnTarget];
 if(enemy?.hp>0&&battleTestDist(u,enemy)<=Math.max(48,enemy.range||0)+12){
  const dx=enemy.x-u.x,dy=enemy.y-u.y;
  if(Math.hypot(dx,dy)>1e-6){u.guardAngle=Math.atan2(dy,dx);u.defenseAngle=u.guardAngle;if(Math.abs(dx)>1e-6)u.facing=dx>0?1:-1;u.guardUntil=tick+5}
 }
 delete u.turnAt;delete u.turnTarget;
}
function battleTestAim(u,target,tick){
 if(u.turnAt!=null||tick<(u.guardUntil??0))return;
 const dx=target.x-u.x,dy=target.y-u.y;
 if(Math.hypot(dx,dy)>1e-6){u.guardAngle=Math.atan2(dy,dx);if(Math.abs(dx)>1e-6)u.facing=dx>0?1:-1}
}
function battleTestFlank(u,target){
 const dx=u.x-target.x,dy=u.y-target.y,d=Math.hypot(dx,dy);
 if(d<1e-6)return 1;
 const angle=target.defenseAngle??target.guardAngle??((target.defenseFacing??target.facing??(target.side?-1:1))<0?Math.PI:0);
 return (dx*Math.cos(angle)+dy*Math.sin(angle))/d<-.55?1.25:1;
}
function battleTestSpirit(u,allies,commander,initial=100,hadCommander=true){
 const casualty=1-allies.length/Math.max(1,initial);
 const nearby=commander&&battleTestDist(u,commander)<=100;
 return Math.max(0,Math.min(100,Math.round(100-65*casualty-(hadCommander&&!commander?24:0)-(u.surrounded?15:0)-20*(1-u.hp/u.maxHP)+(nearby?8:0))));
}
function battleTestStrike(u,target,commander,tick,damage){
 u.attack=target.id;
 const flank=battleTestFlank(u,target);u.flanking=flank>1;
 if(u.flanking&&target.turnAt==null&&tick>=(target.guardUntil??0)){target.turnAt=tick+battleTestTurnDelay;target.turnTarget=u.id}
 const shield=target.type==='Guard'&&u.type!=='Mage'&&flank===1;
 const block=shield&&((Math.imul(u.id+target.id+1,17)+tick*13)>>>0)%5===0;
 const hit=block?0:u.damage*battleTestMorale(u,commander)*(1-target.armor/100)*flank*(u.spirit!=null&&u.spirit<40?.8:1)*(u.surrounded?.85:1);
 u.attackBlocked=block;
 target.impact=block?'block':target.impact==='block'?'block':'hit';
 if(hit>0)damage.set(target.id,(damage.get(target.id)||0)+hit);
 u.cooldown=Math.max(4,battleTestRhythm(u,tick)-(u.order==='Archers, fire!'?1:0));
}
function battleTestPose(u,b){
 const t=b.tick,phase=(t+u.id*3)%12, facing=u.facing??(u.side?-1:1);
 const action=u.moving&&battleTestFleeing(u)?'run':u.attack>=0?'attack':u.impact==='block'?'block':u.impact==='hit'?'hit':u.type==='Archer'&&u.cooldown>0&&u.cooldown<=3?'draw':u.moving?'walk':'idle';
 const lean=action==='attack'?facing*12:action==='block'?-facing*9:action==='hit'?-facing*12:action==='draw'?-facing*4:0;
 const bob=action==='run'?Math.sin(phase*Math.PI/2)*2.6:action==='walk'?Math.sin(phase*Math.PI/3)*1.6:action==='idle'?Math.sin(phase*Math.PI/6)*.4:0;
 return {action,lean,bob,facing};
}
function stepBattleTest(b){
 if(b.done)return;
 b.tick++;
 const living=b.units.filter(u=>u.hp>0&&!u.escaped),teams=[living.filter(u=>u.side===0),living.filter(u=>u.side===1)],damage=new Map(),moves=[];
 for(const u of b.units){u.attack=-1;u.attackBlocked=false;u.flanking=false;u.pursuing=false;battleTestTurn(u,b.units,b.tick);u.defenseFacing=u.facing??(u.side?-1:1);u.defenseAngle=u.guardAngle??(u.defenseFacing<0?Math.PI:0);u.impact='';u.moving=false;if(u.orderUntil<=b.tick)u.order='';if(u.shoutUntil<=b.tick)u.shout=''}
 battleTestOrders(b,teams);
 for(const [side,team] of teams.entries()){const commander=team.find(u=>u.commander),original=b.units.filter(u=>u.side===side);for(const u of team){u.surrounded=battleTestEncircled(u,teams[1-side]);u.spirit=battleTestSpirit(u,team,commander,original.length,original.some(a=>a.commander));if(u.spirit<20&&!u.commander)u.routing=true;else if(u.spirit>=40)u.routing=false;if(u.order==='Retreat!')u.withdrawing=true}}
 const march=new Map(),broken=b.brokenSquads??={};
 for(const group of battleTestSquads(living).values()){
  const side=group[0].side,plan=battleTestSquadPlan(group,teams[1-side],teams[side],b.tick,broken);
  if(plan)for(const [id,goal] of plan)march.set(id,goal);
 }
 for(const u of living){
  if(u.cooldown>0)u.cooldown--;
  const allies=teams[u.side],enemies=teams[1-u.side];
  if(battleTestFleeing(u)){if(u.squad)broken[u.squad]=true;const move=battleTestFleeMove(u,allies,b.tick);moves.push(move);continue}
  const manual=u.side===0&&b.manual?.[u.squad],runner=!manual&&battleTestPursuit(u,enemies),target=runner||battleTestTarget(u,enemies,allies);
  if(!target)continue;
  const dist=battleTestDist(u,target),ranged=battleTestRanged(u);
  let nearest=target;
  for(const v of enemies)if(battleTestDist(u,v)<battleTestDist(u,nearest)-1e-7)nearest=v;
  const danger=battleTestDist(u,nearest),commander=allies.find(a=>a.commander);
  if(runner){u.pursuing=true;if(dist<=u.range&&u.cooldown===0){battleTestAim(u,target,b.tick);battleTestStrike(u,target,commander,b.tick,damage)}if(dist>u.range)moves.push(battleTestMove(u,target.x,target.y,allies));continue}
  if(manual){
   if(dist<=u.range&&u.cooldown===0){battleTestAim(u,target,b.tick);battleTestStrike(u,target,commander,b.tick,damage)}
   if(manual.mode==='move'){const goal=battleTestManualGoal(u,manual);if(battleTestDist(u,goal)>5)moves.push(battleTestMove(u,goal.x,goal.y,allies))}
   continue;
  }
  if(march.has(u.id)){const goal=march.get(u.id);moves.push(battleTestMove(u,goal.x,goal.y,allies));continue}
  if(u.commander&&danger>u.range){
   const front=allies.filter(a=>a.type==='Guard'&&!a.commander);
   if(front.length){const x=front.reduce((n,a)=>n+a.x,0)/front.length+(u.side?48:-48),y=front.reduce((n,a)=>n+a.y,0)/front.length;
    moves.push(battleTestMove(u,x,y,allies));continue}
  }
  // Cavalry take the outer lanes before turning into the enemy back line.
  if(u.type==='Cavalry'&&(b.tick<=20||u.order==='Cavalry, flank!')&&danger>u.range&&Math.abs(u.x-(u.side?320:480))>12){
   const edge=u.y<250?45:455;
   moves.push(battleTestMove(u,u.side?320:480,edge,allies));continue;
  }
  if(dist<=u.range&&u.cooldown===0){
   battleTestAim(u,target,b.tick);battleTestStrike(u,target,commander,b.tick,damage);
  }
  if(ranged&&danger<u.range*(u.order==='Mages, hold range!'?.65:.45)&&danger>1e-6){
   // Fire when ready, then use the reload window to stay out of melee.
   moves.push(battleTestMove(u,u.x+(u.x-nearest.x)/danger*u.pace,u.y+(u.y-nearest.y)/danger*u.pace,allies));
  }else if(dist>u.range){
   const d=Math.min(u.pace,dist-u.range*(u.order==='Infantry, advance!'?.6:.85));
   moves.push(battleTestMove(u,u.x+(target.x-u.x)*d/dist,u.y+(target.y-u.y)*d/dist,allies));
  }
 }
 // Apply damage simultaneously so array order cannot decide who fires first.
 for(const [u,x,y] of moves){u.moving=Math.hypot(x-u.x,y-u.y)>.5;if(u.attack<0&&u.moving&&u.turnAt==null&&b.tick>=(u.guardUntil??0)){u.guardAngle=Math.atan2(y-u.y,x-u.x);if(Math.abs(x-u.x)>.5)u.facing=x>u.x?1:-1;}u.x=x;u.y=y}
 for(const [id,n] of damage)b.units[id].hp=Math.max(0,b.units[id].hp-n);
 for(const u of living)if(u.hp>0&&battleTestFleeing(u)&&(u.side?u.x>=787.9:u.x<=12.1)){u.escaped=true;u.moving=false;u.attack=-1}
 if(damage.size)b.lastDamage=b.tick;
 const [a,c]=battleTestCounts(b);
 const active=teams.map(team=>team.filter(u=>u.hp>0&&!u.escaped));
 const routed=active.map((team,side)=>team.length>0&&team.every(battleTestFleeing));
 if(routed.some(Boolean)&&b.pursuitSince==null)b.pursuitSince=b.tick;
 if(b.pursuitSince!=null&&(b.tick-b.pursuitSince>=150||!active[0].length||!active[1].length)){
  const lost=active.map((team,side)=>!team.length||team.every(battleTestFleeing));
  if(lost.some(Boolean)){b.done=true;b.result=lost[0]&&lost[1]?'Draw · Both withdrew':lost[0]?'Red wins · Blue withdrew':'Blue wins · Red withdrew';return}
  delete b.pursuitSince;
 }
 if(a&&c&&(!active[0].length||!active[1].length)){b.done=true;b.result=!active[0].length&&!active[1].length?'Draw · Both withdrew':!active[0].length?'Red wins · Blue withdrew':'Blue wins · Red withdrew';return}
 if(!a||!c||b.tick>=1800||(b.pursuitSince==null&&b.lastDamage!=null&&b.tick-b.lastDamage>=120)){b.done=true;b.result=!a&&!c?'Draw':!a?'Red wins':!c?'Blue wins':(b.tick>=1800?'Time limit':'Stalemate')+' · '+(a===c?'Draw':a>c?'Blue leads':'Red leads')}
}
function syncBattleTestButton(){
 const b=document.getElementById('simulateBattle');
 // The button starts a drill in your own city, which costs nothing, so it is always there.
 if(b)b.hidden=false;
 if(!TEST_UNLIMITED){const d=document.getElementById('battleTestDialog');if(d?.open)d.close()}
}
const battlePreparationMs=15000;
function battlePreparationSeconds(deadline,now){return Math.max(0,Math.ceil((deadline-now)/1000))}
// Tactical callouts use actual combat events, grouped by affected squad.
function battleTestAlerts(b){
 const groups=new Map(),prior=b.alertActive??new Set(),last=b.alertLast??new Map(),out=[];
 function add(u,type){
  const key=(u.squad||'leader-'+u.side)+':'+type;
  let g=groups.get(key);if(!g){g={key,type,side:u.side,x:0,y:0,count:0};groups.set(key,g)}
  g.x+=u.x;g.y+=u.y;g.count++;
 }
 for(const u of b.units){
  if(u.hp<=0){if(u.commander)add(u,'COMMANDER FALLEN!');continue}if(u.escaped)continue;
  if(u.routing)add(u,'ROUTING!');
  else if(u.withdrawing)add(u,'RETREAT!');
  else if(u.surrounded)add(u,'SURROUNDED!');
  if(u.attack>=0&&u.flanking){const victim=b.units[u.attack];if(victim)add(victim,'FLANKED!')}
 }
 for(const g of groups.values()){
  if(!prior.has(g.key)&&b.tick-(last.get(g.key)??-Infinity)>=25){
   out.push({...g,x:g.x/g.count,y:g.y/g.count});last.set(g.key,b.tick);
  }
 }
 b.alertActive=new Set(groups.keys());b.alertLast=last;
 return out.sort((a,b)=>Number(b.type==='COMMANDER FALLEN!')-Number(a.type==='COMMANDER FALLEN!')||Number(b.side===0)-Number(a.side===0)||b.count-a.count).slice(0,4);
}
function openBattleTest(){
 if(!TEST_UNLIMITED)return;
 let d=document.getElementById('battleTestDialog');
 if(!d){d=document.createElement('dialog');d.id='battleTestDialog';d.style.cssText='width:min(96vw,850px);max-height:92vh;background:#20352b;color:#f3e6c9;border:1px solid #87946d;border-radius:12px;padding:10px';document.body.append(d)}
 if(d.open)return;
 d.replaceChildren();
 const heading=document.createElement('h2');heading.textContent='Simulate battle · 100 vs 100';heading.style.margin='4px 0';
 const info=document.createElement('p');info.textContent='Each side: 1 commander · 39 infantry · 25 archers · 20 cavalry · 15 mages. Squads break formation on contact. Test only — no campaign casualties.';info.style.fontSize='13px';
 const status=document.createElement('p');status.setAttribute('role','status');
 const countdown=document.createElement('div');countdown.setAttribute('role','status');countdown.style.cssText='text-align:center;font:bold 22px system-ui;color:#ffdf83;padding:6px';
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 800 500');svg.style.cssText='display:block;width:100%;background:#758d58;border:1px solid #b8b18c;border-radius:8px';
 const controls=document.createElement('div'),orders=document.createElement('div'),hint=document.createElement('p'),picker=document.createElement('select');
 const field=document.createElement('div');field.style.cssText='position:relative;width:100%';field.append(svg);
 const alertLayer=document.createElement('div');alertLayer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2';alertLayer.setAttribute('aria-hidden','true');field.append(alertLayer);
 const alertStatus=document.createElement('div');alertStatus.setAttribute('role','status');alertStatus.style.cssText='min-height:1.2em;font-size:12px;color:#ffe4a0;font-weight:bold';
 hint.style.cssText='font-size:13px;margin:4px 0';picker.setAttribute('aria-label','Select friendly squad');orders.append(picker);d.append(heading,info,countdown,status,field,alertStatus,hint,orders,controls);
 function showTacticalAlerts(){
  const alerts=battleTestAlerts(b);if(!alerts.length)return;
  alertStatus.textContent=alerts.map(a=>(a.side?'Enemy':'Friendly')+' '+a.type).join(' · ');
  const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  for(const a of alerts){
   while(alertLayer.childElementCount>=6)alertLayer.firstElementChild.remove();
   const node=document.createElement('div'),friendly=a.side===0;
   const color=a.type==='FLANKED!'?'#ffe06e':a.type==='SURROUNDED!'?'#ffad72':a.type==='ROUTING!'?'#ff8b85':'#ffd2a3';
   node.textContent=(friendly?'◆ ':'⚔ ')+a.type;
   node.style.cssText='position:absolute;left:'+Math.max(15,Math.min(85,a.x/8))+'%;top:'+Math.max(12,Math.min(85,a.y/5))+'%;transform:translate(-50%,-50%);white-space:nowrap;font:900 clamp(10px,2.5vw,18px) system-ui;letter-spacing:.04em;color:'+color+';background:#251b17e8;border:2px solid '+color+';border-radius:6px;padding:3px 7px;text-shadow:1px 2px #000;box-shadow:0 0 9px '+color+';pointer-events:none';
   alertLayer.append(node);
   if(!reduce&&typeof node.animate==='function'){
    const anim=node.animate([{transform:'translate(-50%,-40%) scale(.65) rotate(-8deg)',opacity:0},{transform:'translate(-50%,-65%) scale(1.2) rotate(3deg)',opacity:1,offset:.17},{transform:'translate(-50%,-90%) scale(1)',opacity:1,offset:.65},{transform:'translate(-50%,-160%) scale(.95)',opacity:0}],{duration:1500,easing:'ease-out',fill:'forwards'});anim.onfinish=()=>node.remove();
   }else setTimeout(()=>node.remove(),1500);
  }
 }
 let b,actors=[],effects,bubbles,marker,selected=null,running=true,raf=0,last=0,prepUntil=0,shownSeconds=-1;
 function choose(id){selected=id||null;picker.value=selected||'';render()}
 picker.onchange=()=>choose(picker.value);
 const hold=button(orders,'Hold',()=>{if(battleTestCommand(b,selected,'hold'))render()});
 const auto=button(orders,'Auto',()=>{if(battleTestCommand(b,selected,'auto'))render()});
 button(orders,'Deselect',()=>choose(null));
 svg.style.touchAction='manipulation';
 svg.addEventListener('click',e=>{const hit=e.target.closest?.('[data-squad]');if(hit?.getAttribute('data-side')==='0'){choose(hit.getAttribute('data-squad'));return}
  if(!selected||b.done)return;const matrix=svg.getScreenCTM();if(!matrix)return;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const pos=p.matrixTransform(matrix.inverse());if(battleTestCommand(b,selected,'move',pos.x,pos.y))render();
 });
 function reset(){
  b=createBattleTest(unitStats);actors=[];selected=null;svg.replaceChildren();picker.replaceChildren();alertLayer.replaceChildren();alertStatus.textContent='';
  const empty=document.createElement('option');empty.value='';empty.textContent='Select a squad';picker.append(empty);
  for(const id of new Set(b.units.filter(u=>u.side===0&&u.squad).map(u=>u.squad))){const opt=document.createElement('option');opt.value=id;const [,type,n]=id.split('-');opt.textContent=(type==='Guard'?'Infantry':type)+' '+(Number(n)+1);picker.append(opt)}
  effects=document.createElementNS(ns,'g');effects.setAttribute('pointer-events','none');svg.append(effects);
  bubbles=document.createElementNS(ns,'g');bubbles.setAttribute('pointer-events','none');
  marker=document.createElementNS(ns,'g');marker.setAttribute('pointer-events','none');svg.append(marker);
  for(const u of b.units){
   const g=document.createElementNS(ns,'g'),ring=document.createElementNS(ns,'ellipse'),body=document.createElementNS(ns,'use'),bar=document.createElementNS(ns,'rect'),back=document.createElementNS(ns,'rect');
   ring.setAttribute('cy','9');ring.setAttribute('rx','9');ring.setAttribute('ry','3');ring.setAttribute('fill',u.side?'#9a3332':'#2c6099');
   const scale=u.commander?battleTestCommanderScale:1;
   body.setAttribute('href','#unit-'+u.type);body.setAttribute('x',-11*scale);body.setAttribute('y',-14*scale);body.setAttribute('width',22*scale);body.setAttribute('height',22*scale);if(u.side)body.setAttribute('transform','scale(-1 1)');
   if(u.commander){g.setAttribute('data-commander','true');const flag=document.createElementNS(ns,'path');flag.setAttribute('d','M12 9V-31h15l-4 6 4 6H12');flag.setAttribute('fill',u.side?'#bd4848':'#477ac0');flag.setAttribute('stroke','#ffdc84');flag.setAttribute('stroke-width','1.5');g.append(flag);}
   for(const el of [back,bar]){el.setAttribute('x','-9');el.setAttribute('y','-18');el.setAttribute('height','3')}
   if(u.commander)for(const el of [back,bar]){el.setAttribute('y','-22');el.setAttribute('x','-11.25')}
   back.setAttribute('width',18*scale);back.setAttribute('fill','#243027');bar.setAttribute('fill',u.side?'#ef7b65':'#80c9fa');
   if(u.squad){g.setAttribute('data-squad',u.squad);g.setAttribute('data-side',u.side);if(u.side===0){g.style.cursor='pointer';const hit=document.createElementNS(ns,'circle');hit.setAttribute('r','13');hit.setAttribute('fill','transparent');g.append(hit)}}
   const pose=document.createElementNS(ns,'g');pose.style.cssText='transition:transform 85ms ease-out;pointer-events:none';pose.append(body);
   const gesture=document.createElementNS(ns,'path');gesture.setAttribute('fill','none');gesture.setAttribute('stroke-linecap','round');gesture.setAttribute('stroke-linejoin','round');gesture.setAttribute('stroke-width','1.6');gesture.style.pointerEvents='none';pose.append(gesture);
   g.append(ring,pose,back,bar);svg.append(g);actors.push({g,bar,ring,body,pose,gesture});
  }
  svg.append(bubbles);running=true;last=0;prepUntil=performance.now()+battlePreparationMs;shownSeconds=-1;pause.textContent='Pause';updateCountdown(performance.now());render();
 }
 function render(){
  effects.replaceChildren();bubbles.replaceChildren();marker.replaceChildren();
  if(selected&&!b.units.some(u=>u.squad===selected&&u.hp>0)){selected=null;picker.value=''}
  hold.disabled=auto.disabled=!selected||b.done;
  const cmd=b.manual?.[selected];hint.textContent=selected?(picker.selectedOptions[0]?.textContent||'Squad')+' · '+(cmd?.mode==='move'?'Moving to marker':cmd?.mode==='hold'?'Holding position':'Automatic combat')+' · Tap ground to move.':'Tap a friendly soldier or choose a squad, then tap ground to move.';
  if(cmd?.mode==='move'){const mark=document.createElementNS(ns,'circle');for(const [k,v] of Object.entries({cx:cmd.x,cy:cmd.y,r:12,fill:'none',stroke:'#fff1a1','stroke-width':3,'stroke-dasharray':'4 3'}))mark.setAttribute(k,v);marker.append(mark)}
  for(const u of b.units){
   if(u.attack<0)continue;
   const v=b.units[u.attack],dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy)||1,fx=dx/d,fy=dy/d;
   const path=document.createElementNS(ns,'path'),ranged=battleTestRanged(u);
   const x=u.x+fx*8,y=u.y-4+fy*8;
   const ex=ranged?v.x:u.x+fx*Math.min(d,19),ey=(ranged?v.y:u.y+fy*Math.min(d,19))-4;
   path.setAttribute('d',ranged?'M'+x+' '+y+'L'+ex+' '+ey:'M'+(ex-fy*8)+' '+(ey+fx*8)+' Q'+(ex+fx*7)+' '+(ey+fy*7)+' '+(ex+fy*8)+' '+(ey-fx*8));
   path.setAttribute('fill','none');path.setAttribute('stroke',u.type==='Mage'?'#cda2ff':u.type==='Archer'?'#f3df9c':'#fff1b0');path.setAttribute('stroke-width',u.type==='Mage'?3:2);path.setAttribute('stroke-linecap','round');
   effects.append(path);
   if(ranged){const projectile=document.createElementNS(ns,u.type==='Mage'?'circle':'path');if(u.type==='Mage'){projectile.setAttribute('r','3');projectile.setAttribute('fill','#e5beff')}else{projectile.setAttribute('d','M-8 0H3L0 -2M3 0L0 2');projectile.setAttribute('stroke','#fff0b0');projectile.setAttribute('fill','none');projectile.setAttribute('transform','rotate('+Math.atan2(dy,dx)*180/Math.PI+')')}
    const fly=document.createElementNS(ns,'g');fly.append(projectile);const anim=document.createElementNS(ns,'animateTransform');for(const [k,val] of Object.entries({attributeName:'transform',type:'translate',from:x+' '+y,to:ex+' '+ey,dur:'.09s',fill:'freeze'}))anim.setAttribute(k,val);fly.append(anim);effects.append(fly);
   }
   const impact=document.createElementNS(ns,'circle');for(const [k,val] of Object.entries({cx:v.x,cy:v.y-4,r:u.attackBlocked?7:4,fill:'none',stroke:u.attackBlocked?'#8ee8ff':'#ffcf8c','stroke-width':2}))impact.setAttribute(k,val);effects.append(impact);
  }
  for(const u of b.units){
   const {g,bar,ring,body,pose,gesture}=actors[u.id];g.style.display=u.hp>0&&!u.escaped?'':'none';
   if(u.hp<=0||u.escaped)continue;
   g.setAttribute('transform','translate('+u.x.toFixed(1)+' '+u.y.toFixed(1)+')');
   const p=battleTestPose(u,b);g.setAttribute('data-action',p.action);body.setAttribute('transform','scale('+p.facing+' 1)');pose.setAttribute('transform','translate('+(p.action==='attack'?p.facing*3:0)+' '+p.bob.toFixed(2)+') rotate('+p.lean+')');
   gesture.setAttribute('transform','scale('+p.facing+' 1)');
   gesture.setAttribute('d',p.action==='draw'?'M7 -11L'+(2-u.cooldown)+' -3L7 5 M'+(2-u.cooldown)+' -3H11':p.action==='block'?'M5 -8L10 -5V2L5 6L1 2V-5Z':'');
   gesture.setAttribute('stroke',p.action==='block'?'#a8e8ff':'#ffe7ae');
   bar.setAttribute('width',18*(u.commander?battleTestCommanderScale:1)*u.hp/u.maxHP);ring.setAttribute('stroke',u.squad===selected?'#fff59a':u.attack>=0?'#fff1b0':'none');ring.setAttribute('stroke-width',u.squad===selected?'3':'1');
  }
  // Each recipient retains the order; stagger visible bubbles to keep 200 actors readable.
  for(const u of b.units){
   if(u.hp<=0||u.escaped)continue;
   const label=u.routing?'Routing!':u.withdrawing?'Retreat!':u.pursuing?'Pursue!':u.surrounded?'Surrounded!':u.commander?u.shout:u.order;
   if(!label||(!u.commander&&(u.id+Math.floor(b.tick/4))%4!==0))continue;
   const w=Math.max(35,label.length*5.3+10),x=Math.max(w/2+2,Math.min(798-w/2,u.x)),y=Math.max(16,u.y-(u.commander?48:30));
   const g=document.createElementNS(ns,'g'),rect=document.createElementNS(ns,'rect'),tail=document.createElementNS(ns,'path'),text=document.createElementNS(ns,'text');
   for(const [k,v] of Object.entries({x:x-w/2,y:y-12,width:w,height:15,rx:5,fill:u.commander?'#ffe4a0':'#fff4dc',stroke:u.side?'#a73e3e':'#285c98','stroke-width':1}))rect.setAttribute(k,v);
   tail.setAttribute('d','M'+(x-4)+' '+(y+3)+'l4 5 4 -5');tail.setAttribute('fill',u.commander?'#ffe4a0':'#fff4dc');
   text.setAttribute('x',x);text.setAttribute('y',y-1);text.setAttribute('text-anchor','middle');text.setAttribute('font-size','10');text.setAttribute('font-weight',u.commander?'bold':'normal');text.setAttribute('fill','#202924');text.textContent=label;
   g.append(tail,rect,text);bubbles.append(g);
  }
  showTacticalAlerts();
  const [a,c]=battleTestCounts(b),leaders=[0,1].map(side=>b.units.find(u=>u.commander&&u.side===side)?.hp>0?'standing':'fallen');
  const spirits=[0,1].map(side=>{const team=b.units.filter(u=>u.side===side&&u.hp>0);return team.length?Math.round(team.reduce((sum,u)=>sum+(u.spirit??100),0)/team.length):0});
  const encircled=[0,1].map(side=>b.units.filter(u=>u.side===side&&u.hp>0&&u.surrounded).length);
  status.textContent='Blue '+a+' / 100 · Red '+c+' / 100 · Morale '+spirits.join('% / ')+'% · Surrounded '+encircled.join(' / ')+' · Commanders: '+leaders.join(' / ')+' · '+(b.done?b.result:'Round '+b.tick);
 }
 function updateCountdown(now){
  const seconds=battlePreparationSeconds(prepUntil,now);
  if(seconds!==shownSeconds){shownSeconds=seconds;countdown.textContent=seconds?'Battle begins in '+seconds+'…':'';countdown.hidden=!seconds;step.disabled=!!seconds;}
  return seconds;
 }
 function loop(now){
  if(!d.open||!TEST_UNLIMITED)return;
  if(!updateCountdown(now)&&running&&!b.done&&now-last>=100){last=now;stepBattleTest(b);render()}
  raf=requestAnimationFrame(loop);
 }
 const pause=button(controls,'Pause',()=>{running=!running;pause.textContent=running?'Pause':'Resume'});
 const step=button(controls,'Step',()=>{if(updateCountdown(performance.now()))return;running=false;pause.textContent='Resume';stepBattleTest(b);render()});
 button(controls,'Retreat army',()=>{if(battleTestRetreatArmy(b))render()});
 button(controls,'Restart',reset);button(controls,'Close',()=>d.close());
 d.onclose=()=>{cancelAnimationFrame(raf);running=false;svg.replaceChildren();alertLayer.replaceChildren();actors=[]};
 reset();d.showModal();raf=requestAnimationFrame(loop);
}
