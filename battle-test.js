'use strict';
// Developer-only sandbox. No campaign state or resources are touched.
const battleTestMix=Object.freeze({Guard:40,Archer:25,Cavalry:20,Mage:15});
function createBattleTest(stats){
 const units=[];
 for(const side of [0,1])for(const [type,n] of Object.entries(battleTestMix)){
  const p=stats[type];
  for(let j=0;j<n;j++){
   const row=Math.floor(j/10),col=j%10;
   const x=type==='Guard'?260-row*23:type==='Archer'?166-row*23:type==='Mage'?108-row*23:230-row*24;
   const y=type==='Cavalry'?(j<10?24+j*10:376+(j-10)*10):134+col*26;
   units.push({id:units.length,side,type,x:side?800-x:x,y,hp:p.hp,maxHP:p.hp,damage:p.damage,armor:p.armor,range:p.range*24,pace:type==='Cavalry'?8:4,cooldown:j%5,attack:-1});
  }
 }
 return {units,tick:0,done:false,result:''};
}
function battleTestCounts(b){
 return [0,1].map(side=>b.units.filter(u=>u.side===side&&u.hp>0).length);
}
// The sandbox experiments with class-specific tactics without changing campaign balance.
const battleTestRanged=u=>u.type==='Archer'||u.type==='Mage';
const battleTestDist=(u,v)=>Math.hypot(v.x-u.x,v.y-u.y);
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
function battleTestMove(u,x,y,allies){
 // Friendly spacing reduces clumping; each move is bounded by class speed.
 let dx=x-u.x,dy=y-u.y;
 for(const a of allies){
  if(a===u)continue;
  const d=battleTestDist(u,a);
  if(d>1e-6&&d<15){dx+=(u.x-a.x)/d*(15-d)*.24;dy+=(u.y-a.y)/d*(15-d)*.24}
  else if(d<=1e-6){dy+=u.id<a.id?-2:2}
 }
 const length=Math.hypot(dx,dy),scale=length>u.pace?u.pace/length:1;
 return [u,Math.max(12,Math.min(788,u.x+dx*scale)),Math.max(12,Math.min(488,u.y+dy*scale))];
}
function stepBattleTest(b){
 if(b.done)return;
 b.tick++;
 const living=b.units.filter(u=>u.hp>0),teams=[living.filter(u=>u.side===0),living.filter(u=>u.side===1)],damage=new Map(),moves=[];
 for(const u of b.units)u.attack=-1;
 for(const u of living){
  if(u.cooldown>0)u.cooldown--;
  const allies=teams[u.side],enemies=teams[1-u.side],target=battleTestTarget(u,enemies,allies);
  if(!target)continue;
  const dist=battleTestDist(u,target),ranged=battleTestRanged(u);
  let nearest=target;
  for(const v of enemies)if(battleTestDist(u,v)<battleTestDist(u,nearest)-1e-7)nearest=v;
  const danger=battleTestDist(u,nearest);
  // Cavalry take the outer lanes before turning into the enemy back line.
  if(u.type==='Cavalry'&&b.tick<=20&&danger>u.range){
   const edge=u.y<250?45:455;
   moves.push(battleTestMove(u,u.side?320:480,edge,allies));continue;
  }
  if(dist<=u.range&&u.cooldown===0){
   u.attack=target.id;
   damage.set(target.id,(damage.get(target.id)||0)+u.damage*(1-target.armor/100));
   u.cooldown=6;
  }
  if(ranged&&danger<u.range*.45&&danger>1e-6){
   // Fire when ready, then use the reload window to stay out of melee.
   moves.push(battleTestMove(u,u.x+(u.x-nearest.x)/danger*u.pace,u.y+(u.y-nearest.y)/danger*u.pace,allies));
  }else if(dist>u.range){
   const d=Math.min(u.pace,dist-u.range*.85);
   moves.push(battleTestMove(u,u.x+(target.x-u.x)*d/dist,u.y+(target.y-u.y)*d/dist,allies));
  }
 }
 // Apply damage simultaneously so array order cannot decide who fires first.
 for(const [u,x,y] of moves){u.x=x;u.y=y}
 for(const [id,n] of damage)b.units[id].hp=Math.max(0,b.units[id].hp-n);
 const [a,c]=battleTestCounts(b);
 if(!a||!c||b.tick>=1800){b.done=true;b.result=a===c?'Draw':!a?'Red wins':!c?'Blue wins':'Time limit · '+(a>c?'Blue leads':'Red leads')}
}
function syncBattleTestButton(){
 const b=document.getElementById('simulateBattle');
 if(b)b.hidden=!TEST_UNLIMITED;
 if(!TEST_UNLIMITED){const d=document.getElementById('battleTestDialog');if(d?.open)d.close()}
}
function openBattleTest(){
 if(!TEST_UNLIMITED)return;
 let d=document.getElementById('battleTestDialog');
 if(!d){d=document.createElement('dialog');d.id='battleTestDialog';d.style.cssText='width:min(96vw,850px);max-height:92vh;background:#20352b;color:#f3e6c9;border:1px solid #87946d;border-radius:12px;padding:10px';document.body.append(d)}
 if(d.open)return;
 d.replaceChildren();
 const heading=document.createElement('h2');heading.textContent='Simulate battle · 100 vs 100';heading.style.margin='4px 0';
 const info=document.createElement('p');info.textContent='Each side: 40 infantry · 25 archers · 20 cavalry · 15 mages. Test only — no campaign casualties.';info.style.fontSize='13px';
 const status=document.createElement('p');status.setAttribute('role','status');
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 800 500');svg.style.cssText='display:block;width:100%;background:#758d58;border:1px solid #b8b18c;border-radius:8px';
 const controls=document.createElement('div');d.append(heading,info,status,svg,controls);
 let b,actors=[],effects,running=true,raf=0,last=0;
 function reset(){
  b=createBattleTest(unitStats);actors=[];svg.replaceChildren();
  effects=document.createElementNS(ns,'g');effects.setAttribute('pointer-events','none');svg.append(effects);
  for(const u of b.units){
   const g=document.createElementNS(ns,'g'),ring=document.createElementNS(ns,'ellipse'),body=document.createElementNS(ns,'use'),bar=document.createElementNS(ns,'rect'),back=document.createElementNS(ns,'rect');
   ring.setAttribute('cy','9');ring.setAttribute('rx','9');ring.setAttribute('ry','3');ring.setAttribute('fill',u.side?'#9a3332':'#2c6099');
   body.setAttribute('href','#unit-'+u.type);body.setAttribute('x','-11');body.setAttribute('y','-14');body.setAttribute('width','22');body.setAttribute('height','22');if(u.side)body.setAttribute('transform','scale(-1 1)');
   for(const el of [back,bar]){el.setAttribute('x','-9');el.setAttribute('y','-18');el.setAttribute('height','3')}
   back.setAttribute('width','18');back.setAttribute('fill','#243027');bar.setAttribute('fill',u.side?'#ef7b65':'#80c9fa');
   g.append(ring,body,back,bar);svg.append(g);actors.push({g,bar,ring});
  }
  running=true;last=0;pause.textContent='Pause';render();
 }
 function render(){
  effects.replaceChildren();
  for(const u of b.units){
   if(u.attack<0)continue;
   const v=b.units[u.attack],line=document.createElementNS(ns,'line');
   for(const [key,value] of Object.entries({x1:u.x,y1:u.y,x2:v.x,y2:v.y,stroke:u.type==='Mage'?'#cda2ff':u.type==='Archer'?'#f3df9c':'#fff1b0','stroke-width':u.type==='Mage'?3:1.5,'stroke-linecap':'round',opacity:.85}))line.setAttribute(key,value);
   effects.append(line);
  }
  for(const u of b.units){
   const {g,bar,ring}=actors[u.id];g.style.display=u.hp>0?'':'none';
   if(u.hp<=0)continue;
   g.setAttribute('transform','translate('+u.x.toFixed(1)+' '+u.y.toFixed(1)+')');
   bar.setAttribute('width',18*u.hp/u.maxHP);ring.setAttribute('stroke',u.attack>=0?'#fff1b0':'none');
  }
  const [a,c]=battleTestCounts(b);status.textContent='Blue '+a+' / 100 · Red '+c+' / 100 · '+(b.done?b.result:'Round '+b.tick);
 }
 function loop(now){
  if(!d.open||!TEST_UNLIMITED)return;
  if(running&&!b.done&&now-last>=100){last=now;stepBattleTest(b);render()}
  raf=requestAnimationFrame(loop);
 }
 const pause=button(controls,'Pause',()=>{running=!running;pause.textContent=running?'Pause':'Resume'});
 button(controls,'Step',()=>{running=false;pause.textContent='Resume';stepBattleTest(b);render()});
 button(controls,'Restart',reset);button(controls,'Close',()=>d.close());
 d.onclose=()=>{cancelAnimationFrame(raf);running=false;svg.replaceChildren();actors=[]};
 reset();d.showModal();raf=requestAnimationFrame(loop);
}
