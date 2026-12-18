'use strict';
// Group fights in the real city. This connects the rules in group-battle.js to the game:
// it builds the two sides from your armies and the raiders, runs one step per second,
// draws the groups on the city map, takes orders, and writes the result back.
//
// A drill (the Simulate Battle button) is the same fight with the same defenders, but it can
// never cost anything: no soldiers lost, no food, no XP, no wrecked gates.

let fightRate=1;              // 0 pauses a fight, .5 slows it, 2 speeds it up. Only fights use it.
let fightShots=[];            // tower shots waiting to be drawn
let fightAttack={};            // group id -> the fight step it last struck at
let fightHits=[];             // who hit whom this second, for arrows and sparks
let fightFires=[];            // burning spots: {at, until} in fight steps
let fightFloats=[];           // damage numbers waiting to be drawn
let fightPick=null;           // the ally group you are about to give orders to
const fightMuster=20;         // seconds the raiders spend forming up while you place your groups
const fightLimit=1200;        // a fight that drags on this long is called off
const raiderGroupSize=30;

function fightAllies(){
  const out=[],link={},spots=fightSpots(hallSite(),24,true);
  let n=0;
  const place=()=>spots[n++%Math.max(1,spots.length)]??hallSite();
  for(const a of fieldArmies()){
    if(forcePosition(a)!==capitalIndex()||a.goal!=null)continue;
    if(typeof reconcileGroups==='function')reconcileGroups(a);
    const groups=a.groups?.length?a.groups:[{id:1,units:a.units}];
    groups.forEach((g,gi)=>{
      const units={};let total=0;
      for(const k of classes){units[k]=g.units[k]||0;total+=units[k]}
      if(!total)return;
      const id=100+a.id*10+gi;
      out.push({id,name:(typeof armyDisplayName==='function'?armyDisplayName(a):'Army '+a.id)+' · Group '+(g.id||gi+1),units,at:place()});
      link[id]={army:a.id,gi};
    });
  }
  // Soldiers not placed in an army stand watch as one garrison group.
  const reserve=typeof reserveUnits==='function'?reserveUnits():{};
  const units={};let total=0;
  for(const k of classes){units[k]=Math.max(0,reserve[k]||0);total+=units[k]}
  // With other groups already on the field, the garrison is the reserve: it comes in when the line is hurt.
  if(total){out.push({id:190,name:'Garrison',units,at:place(),...(out.length?{pending:true,auto:true}:{})});link[190]={army:0,gi:-1}}
  return {out,link};
}
// Walls and towers hold soldiers: a group standing on one cannot be reached by melee.
function rampartCapacity(i){
  const t=s.tiles[i];if(!t||t.remaining)return 0;
  return t.building==='Wall'?15*tier(t):t.building==='Watchtower'?25*tier(t):0;
}
function fightRamparts(){
  // Only walls and towers a ramp opens up can be manned.
  return [...climbable()].filter(i=>rampartCapacity(i)>0);
}
function fightTowers(){
  const out=[];
  s.tiles.forEach((t,i)=>{if(t.building==='Watchtower'&&!t.remaining)out.push({at:i,range:5,damage:14*(1+.4*(tier(t)-1))})});
  return out;
}
// Can this group stand on that wall or tower tile? (soldiers already there count against it)
function rampartHolds(f,i,g){
  const used=f.groups.filter(x=>x.id!==g.id&&x.side==='ally'&&x.at===i).reduce((n,x)=>n+GroupBattle.groupCount(x),0);
  return GroupBattle.groupCount(g)+used<=rampartCapacity(i);
}
// Open tiles near a point, nearest first.
function fightSpots(from,count,friendly){
  const seen=new Set([from]),queue=[from],spots=[];
  for(const i of queue){
    if(spots.length>=count)break;
    if(i!==from&&raidPassable(i,friendly)&&!s.tiles[i].building)spots.push(i);
    for(const j of neighbors(i))if(!seen.has(j)&&raidPassable(j,friendly)){seen.add(j);queue.push(j)}
  }
  if(!spots.length)spots.push(from);
  return spots;
}
// Who is attacking: a rival kingdom raids with its own kind of army, or bandits if there are none.
function raidSponsor(raidNo){
  const w=typeof world==='function'?world():[];
  if(!w?.length)return {faction:'Bandit',style:'Aggressive',seed:raidNo};
  const f=w[raidNo%w.length];
  return {faction:f.name,style:rulerStyle(f),seed:f.id+raidNo,id:f.id};
}
function fightFoes(count,entry,opts={}){
  const raidNo=opts.raidNo??Math.floor(s.tick/48),sp=raidSponsor(raidNo);
  const plan=AiArmies.planArmy({count,style:sp.style,day:Math.floor(s.tick/24),seed:sp.seed,faction:sp.faction,stats:unitStats,headcount:!!opts.headcount});
  const spots=fightSpots(entry,14,false);
  const pick={reserve:0,ranged:1,flank:2},out=[];
  plan.groups.forEach((g,i)=>{
    const at=g.role==='line'?spots[(4+i)%spots.length]:spots[((pick[g.role]??0)+i)%spots.length];
    out.push({id:200+i,name:g.name,role:g.role,units:g.units,at:at??entry,...(g.role==='reserve'?{pending:true,auto:true,releaseAt:30}:{})});
  });
  fightFoes.last={faction:plan.faction,style:plan.style,commander:plan.commander,mods:plan.mods,total:plan.total};
  return out;
}
function nextRaidCount(){
  const q=realm(),hp=5+s.tick/48*(q.hard?5:raidDifficulty(q)==='Easy'?1:2);
  return Math.max(1,Math.ceil(hp/4));
}

function startGroupFight(b,drill,count){
  const {out:allies,link}=fightAllies();
  const entry=Number.isInteger(b.at)&&b.at>=0?b.at:battlefieldEntry(s.tiles,cityWidth,Math.floor(s.tick/48));
  const foes=fightFoes(count??Math.max(1,Math.ceil(b.hp/unitStats.Raider.hp)),entry,{headcount:!!b.headcount});
  const foeArmy=fightFoes.last;
  b.fight=GroupBattle.createBattle({allies,foes,stats:unitStats,width:cityWidth,hall:hallSite()});
  b.fight.link=link;b.fight.muster=fightMuster;b.fight.linger=0;b.fight.zone=fightSpots(hallSite(),40,true);b.fight.walls=fightRamparts();climbCache=new Set(b.fight.walls);b.fight.towers=fightTowers();b.fight.foeArmy=foeArmy;
  b.fight.startUnits={};for(const g of b.fight.groups)b.fight.startUnits[g.id]={...g.units};
  if(drill)b.drill=true;
  b.statVersion=1;
  const foeHP=b.fight.groups.filter(g=>g.side==='foe').reduce((n,g)=>n+Object.values(g.pool).reduce((x,y)=>x+y,0),0);
  b.fight.foeHP0=foeHP;b.maxHp=b.maxHp||b.hp;b.musterUntil=fightMuster;b.round=0;b.at=foes[0]?.at??entry;b.home=allies[0]?.at??hallSite();
  fightRate=1;fightPick=null;fightWait=0;
  return b;
}

// Bonuses from the Forge and research.
// A commander's passive: the class that makes up most of the army hits harder, 2% a level (up to 20%).
function topClass(groups){
  const n={};for(const g of groups)for(const k of Object.keys(g.units))n[k]=(n[k]||0)+g.units[k];
  return Object.keys(n).sort((a,b)=>n[b]-n[a])[0];
}
function fightMods(foe,f){
  const rally=f?.rally&&f.step<f.rally.until?f.rally.bonus:0,foeRally=f?.foeRally&&f.step<f.foeRally.until?f.foeRally.bonus:0;
  const lvl=Math.max(1,...fieldArmies().filter(a=>forcePosition(a)===capitalIndex()).map(a=>a.level||1));
  const mine=f?.groups?topClass(f.groups.filter(g=>g.side==='ally')):null,theirs=f?.groups&&foe?.commander?topClass(f.groups.filter(g=>g.side==='foe')):null;
  return {ally:{damage:rally+.05*levels('Forge')+(techBoost('Weaponry')-1),armor:levels('Forge')*2+(techBoost('Reinforced Armor')-1)*100,classDamage:mine?{[mine]:Math.min(.2,.02*lvl)}:{}},
    foe:{damage:foeRally+(foe?.mods?.damage||0),armor:foe?.mods?.armor||0,classDamage:theirs?{[theirs]:Math.min(.2,.02*foe.commander.level)}:{}}};
}
function fightContext(b){
  const f=b.fight;
  f.opened??=[];f.gates??={};
  return {
    stats:unitStats,mods:fightMods(f.foeArmy,f),
    route:(from,to,friendly)=>route(from,to,friendly,true),
    rampart:i=>!!f.walls?.includes(i),
    passable:(i,side)=>side==='ally'?raidPassable(i,true):(raidPassable(i,false)||f.opened.includes(i)),
    breach:(i,dmg)=>{
      const t=s.tiles[i];if(t?.building!=='Gate'||t.remaining)return false;
      if(b.drill){
        // A drill wrecks a pretend gate: the real one is untouched.
        f.gates[i]??=gateHP(t);f.gates[i]-=dmg;
        if(f.gates[i]>0)return false;
        if(!f.opened.includes(i))f.opened.push(i);return true;
      }
      const hit=strikeGate(i,dmg);
      if(hit.destroyed){draw();return true}
      return false;
    }
  };
}

function groupFightTick(q,b){
  const f=b.fight;
  // A fight loaded from a damaged save is dropped rather than trusted.
  {let bad=false;try{GroupBattle.validateBattle(f,x=>{if(!x)bad=true},unitStats)}catch{bad=true}if(bad){q.battle=null;return}}
  if(b.done){if(++f.linger>=90)q.battle=null;return}
  climbCache=new Set(f.walls||[]);
  b.round++;
  if(f.muster>0){
    f.muster--;
    q.last='Enemy forming up · '+f.muster+'s to place your groups.';
    b.hit=0;b.incoming=0;return;
  }
  // The raiders' commander rallies once, when his army first starts to lose.
  if(f.foeArmy&&!f.foeRally&&f.step>=20){
    const foes=f.groups.filter(g=>g.side==='foe'),now=foes.reduce((n,g)=>n+GroupBattle.groupCount(g),0),was=foes.reduce((n,g)=>n+g.start,0);
    if(now<was*.8)f.foeRally={until:f.step+15,bonus:.15+.02*f.foeArmy.commander.level};
  }
  const ctx=fightContext(b),events=GroupBattle.stepBattle(f,ctx);
  let hit=0,incoming=0;
  for(const e of events)if(e.t==='hit'){
    const from=f.groups.find(g=>g.id===e.from);
    if(from?.side==='ally'||e.from<0)hit+=e.dmg;else incoming+=e.dmg;
  }
  for(const e of events){if(e.t==='hit'&&e.from>0&&e.dmg>=1){fightHits.push(e);fightAttack[e.from]=f.step}if(fightHits.length>30)fightHits.splice(0,fightHits.length-30);if(e.t==='shot')fightShots.push(e);if(e.t==='arrive'){const g=f.groups.find(x=>x.id===e.group);if(g)q.last=(g.side==='ally'?'Your reserve joins the fight: ':'Enemy reinforcements arrive: ')+g.name}}
  b.hit=hit;b.incoming=incoming;
  {const per={};for(const e of events)if(e.t==='hit'&&e.dmg>=1)per[e.to]=(per[e.to]||0)+e.dmg;
   for(const id of Object.keys(per)){const g=f.groups.find(x=>x.id===Number(id));if(g){fightFloats.push({at:g.at,side:g.side,n:Math.round(per[id])});
     // A hard-hit group leaves a fire behind, as in a siege replay.
     const hp0=Object.keys(f.startUnits[g.id]||g.units).reduce((n,k)=>n+((f.startUnits[g.id]||g.units)[k]||0)*unitStats[k].hp,0)||1;
     if(per[id]>=hp0*.06&&!fightFires.some(x=>x.at===g.at)){fightFires.push({at:g.at,until:f.step+45});if(fightFires.length>14)fightFires.shift()}}}
   if(fightFloats.length>40)fightFloats.splice(0,fightFloats.length-40)}
  const foeGroups=f.groups.filter(g=>g.side==='foe'&&GroupBattle.alive(g)),allyGroups=f.groups.filter(g=>g.side==='ally'&&GroupBattle.alive(g));
  // `hp` stays on the scale of the raid's strength (a plain raider levy) however the army is built.
  b.hp=b.maxHp*f.groups.filter(g=>g.side==='foe').reduce((n,g)=>n+Object.values(g.pool).reduce((x,y)=>x+y,0),0)/Math.max(1,f.foeHP0||1);
  const lead=gs=>[...gs].sort((x,y)=>GroupBattle.groupCount(y)-GroupBattle.groupCount(x))[0];
  if(lead(foeGroups))b.at=lead(foeGroups).at;
  if(lead(allyGroups))b.home=lead(allyGroups).at;
  if(!f.result&&f.step>=fightLimit)f.result=allyGroups.length?'victory':'defeat';
  if(f.result)finishGroupFight(q,b,f.result);
}

function finishGroupFight(q,b,result){
  const f=b.fight,drill=!!b.drill;
  const tag=drill?'Drill · ':'';
  if(!drill){
    // Write what each ally group lost back to the army, the totals and the groups.
    const left=GroupBattle.survivors(f),lost={};let woundedSaved=0;const kept={};
    // Not everyone who falls dies: the Clinic gets some of them back on their feet.
    const heal=Math.min(.8,.3+.1*levels('Clinic'));
    for(const id of Object.keys(left)){
      const was=f.startUnits[id],link=f.link[id];if(!was)continue;
      const army=link?.army?fieldArmies().find(a=>a.id===link.army):null;
      for(const k of classes){
        const fell=Math.max(0,(was[k]||0)-(left[id][k]||0)),saved=Math.floor(fell*heal),gone=fell-saved;
        woundedSaved+=saved;(kept[id]??={})[k]=(was[k]||0)-gone;
        if(!fell)continue;
        lost[k]=(lost[k]||0)+gone;
        troops()[k]=Math.max(0,troops()[k]-gone);
        if(army)army.units[k]=Math.max(0,army.units[k]-gone);
      }
      if(army?.groups&&link.gi>=0&&army.groups[link.gi]){
        for(const k of classes)army.groups[link.gi].units[k]=Math.min(army.groups[link.gi].units[k],kept[id]?.[k]??0);
      }
    }
    const total=classes.reduce((n,k)=>n+(lost[k]||0),0);
    q.army=Math.max(0,q.army-total);b.losses=total;b.wounded=woundedSaved;
    if(typeof reconcileForces==='function')reconcileForces();
  }
  if(result==='victory'){
    b.done='Fallen';
    if(!drill){q.wins++;q.xp+=20;for(const a of fieldArmies())if(forcePosition(a)===capitalIndex()&&forceSize(a)>0)commanderVictory(a)}
    q.last=tag+'Raid repelled.';
  }else{
    b.done='Breach';
    let loss=0;
    if(!drill&&!TEST_UNLIMITED){loss=Math.min(s.r.food,Math.ceil(b.hp/20));s.r.food-=loss}
    q.last=tag+(drill?'The raiders broke through. Nothing was lost.':'Defenses breached. Lost '+loss+' food.');
  }
  fightRate=1;fightPick=null;
  if(!drill)q.ward=0;
  note('Raids',tag+q.last+' · '+Math.ceil(b.round)+' seconds'+(drill?'':' · '+(b.losses||0)+' soldiers lost'));
}

// A drill: a raid of the size you choose, against the defenders you actually have.
function startDrill(size='real'){
  const q=realm();
  if(q.battle)return say(q.battle.drill?'A drill is already running.':'A raid is under way.');
  const {out}=fightAllies();
  if(!out.length)return say('No defenders to test with. Train some soldiers first.');
  const mine=out.reduce((n,g)=>n+classes.reduce((m,k)=>m+g.units[k],0),0);
  const count=size==='real'?nextRaidCount():size==='even'?mine:mine*2;
  const entry=battlefieldEntry(s.tiles,cityWidth,Math.floor(s.tick/48));
  if(entry<0)return say('The city has no open approach for a drill.');
  const b={headcount:size!=='real',hp:count*unitStats.Raider.hp,maxHp:count*unitStats.Raider.hp,at:entry,home:hallSite(),round:0,wounds:{},losses:0,musterUntil:fightMuster,statVersion:1};
  q.battle=b;
  startGroupFight(b,true,Math.max(1,count));
  fightCenter();
  q.last='Drill started · '+count+' raiders. Nothing in it can cost you anything.';
  note('Raids','Drill started with '+count+' raiders.');
  stats();
}
function drillDialog(){
  let d=document.getElementById('drillDialog');
  if(!d){
    d=document.createElement('dialog');d.id='drillDialog';d.setAttribute('aria-labelledby','drillTitle');
    d.innerHTML='<strong id="drillTitle">Test your city defense</strong><p>Raiders attack your city and your real defenders fight back. It is only a drill: no soldiers are lost, no supplies, no XP, and your buildings are not damaged.</p><div id="drillChoices"></div>';
    document.body.append(d);
    d.style.cssText='background:#1c2c25;color:#f4efdf;border:1px solid #b49a65;border-radius:12px;max-width:360px';
    for(const [label,size] of [['Next real raid','real'],['Even match','even'],['Heavy raid (twice your size)','heavy']]){
      const b=button($('drillChoices'),label,()=>{d.close();startDrill(size)});b.style.display='block';b.style.width='100%';
    }
    const c=button($('drillChoices'),'Cancel',()=>d.close());c.style.display='block';c.style.width='100%';
  }
  if(!d.open)d.showModal();
}

// Bring the camera to the fight: halfway between your groups and the raiders.
function fightCenter(){
  const f=realm().battle?.fight;if(!f)return;
  const mid=gs=>gs.length?gs.reduce((n,g)=>n+g.at,0)/gs.length:hallSite();
  const a=mid(f.groups.filter(g=>g.side==='ally')),r=mid(f.groups.filter(g=>g.side==='foe'));
  const col=((a%cityWidth)+(r%cityWidth))/2,row=(Math.floor(a/cityWidth)+Math.floor(r/cityWidth))/2;
  setWorldView(false);
  const v=$('viewport'),m=$('map');
  // Keep the fight clear of the HUD: the top bar and banner above, the group cards below.
  const top=Math.min(150,v.clientHeight*.22),bottom=Math.min(170,v.clientHeight*.24),usable=Math.max(120,v.clientHeight-top-bottom);
  const size=m.offsetWidth/cityWidth,dx=Math.abs((a%cityWidth)-(r%cityWidth))+3,dy=Math.abs(Math.floor(a/cityWidth)-Math.floor(r/cityWidth))+3;
  camera.z=Math.max(.45,Math.min(1.6,v.clientWidth/(dx*size),usable/(dy*size)));
  camera.x=v.clientWidth/2-(col+.5)*m.offsetWidth*camera.z/cityWidth;
  camera.y=top+usable/2-(row+.5)*m.offsetHeight*camera.z/cityRows();
  cameraApply();
}

// Orders
function fightGroups(side){const b=realm().battle;return b?.fight?b.fight.groups.filter(g=>g.side===side&&GroupBattle.alive(g)):[]}
function pickGroup(id){fightPick=id;groupFightPanel();groupFightRender()}
function fightOrder(order){
  const b=realm().battle;if(!b?.fight||fightPick==null)return false;
  const ok=GroupBattle.setOrder(b.fight,fightPick,order);
  groupFightPanel();groupFightRender();return ok;
}
// A tap on the city while a fight is on: pick a group, or send the picked group there.
function fightTap(i){
  const b=realm().battle;if(!b?.fight||b.done||typeof placing!=='undefined'&&placing)return false;
  const near=fightGroups('ally').find(g=>distanceTiles(g.at,i)<=0)||fightGroups('ally').find(g=>distanceTiles(g.at,i)<=1);
  if(near){pickGroup(near.id);return true}
  if(fightPick!=null&&b.fight.muster>0){
    // While the raiders form up you place groups straight onto the green deployment tiles.
    const g=b.fight.groups.find(x=>x.id===fightPick);
    const wall=b.fight.walls?.includes(i);
    if(g&&wall){
      if(!rampartHolds(b.fight,i,g)){say('That '+(s.tiles[i].building==='Wall'?'wall':'tower')+' holds only '+rampartCapacity(i)+' soldiers.');return true}
      g.at=i;g.path=[];g.prog=0;g.order={kind:'hold'};say('Group is manning the '+(s.tiles[i].building==='Wall'?'wall':'tower')+'.');groupFightRender();return true;
    }
    if(g&&b.fight.zone?.includes(i)){g.at=i;g.path=[];g.prog=0;g.order={kind:'hold'};say('Group placed.');groupFightRender();return true}
    say(s.tiles[i]&&['Wall','Watchtower'].includes(s.tiles[i].building)?'Build a ramp beside that wall so soldiers can climb it.':'Place groups on the green tiles, or on a wall or tower with a ramp.');return true;
  }
  if(fightPick!=null&&raidPassable(i,true)){
    if(fightOrder({kind:'move',to:i})){say('Group ordered to move.');return true}
  }
  return false;
}
function fightCommand(key){
  const b=realm().battle,f=b?.fight,g=f?.groups.find(x=>x.id===fightPick);if(!g)return;
  if(key==='release'){GroupBattle.releaseGroup(f,g.id);groupFightPanel();groupFightRender();return}
  if(g.pending)return;
  if(key.startsWith('form:')){if(GroupBattle.setFormation(f,g.id,key.slice(5)))groupFightPanel();return}
  if(key==='hold')fightOrder({kind:'hold'});
  else if(key==='advance'){
    const foe=fightGroups('foe').sort((x,y)=>distanceTiles(g.at,x.at)-distanceTiles(g.at,y.at))[0];
    if(foe)fightOrder({kind:'attack',target:foe.id});
  }else if(key==='back'){
    const to=(f.zone||[]).slice().sort((x,y)=>distanceTiles(x,hallSite())-distanceTiles(y,hallSite()))[0]??hallSite();
    if(f.muster>0){g.at=to;g.path=[];g.prog=0;g.order={kind:'hold'};groupFightRender()}else fightOrder({kind:'move',to});
  }
}
// Army-wide orders (Kingdom Maker's torch): every group at once.
function fightCommandAll(key){
  const f=realm().battle?.fight;if(!f)return;
  const keep=fightPick;
  for(const g of fightGroups('ally')){fightPick=g.id;fightCommand(key)}
  fightPick=keep;groupFightPanel();groupFightRender();
}
// The commander's rally: a short damage boost for every group, then a cooldown.
function rallyReady(f){return f.muster<=0&&!f.result&&(f.rallyAt==null||f.step>=f.rallyAt)}
function fightRally(){
  const b=realm().battle,f=b?.fight;if(!f||!rallyReady(f))return false;
  const lvl=Math.max(1,...fieldArmies().filter(a=>forcePosition(a)===capitalIndex()).map(a=>a.level||1));
  f.rally={until:f.step+15,bonus:.2+.02*lvl};f.rallyAt=f.step+60;
  for(const g of f.groups)if(g.side==='ally'&&!g.routed&&!g.pending)g.morale=Math.min(100,GroupBattle.moraleOf(g)+30);
  say('Rally! Your soldiers fight harder for 15 seconds and take heart.');groupFightPanel();return true;
}
function distanceTiles(a,b){return Math.abs(tileColumn(a)-tileColumn(b))+Math.abs(tileRow(a)-tileRow(b))}

// The panel is now the battle HUD (battle-hud.js).
function groupFightPanel(){battleHud()}

// Drawing: each group is a small cluster of soldiers with a count and a health bar.
function groupFightRender(){
  const el=$('battleoverlay'),q=realm(),b=q.battle,m=$('map');
  if(!b?.fight)return false;
  groupFightPanel();
  el.style.cssText='transform-origin:0 0;width:'+m.offsetWidth+'px;height:'+m.offsetHeight+'px;transform:'+m.style.transform;
  $('raidView').hidden=false;
  const f=b.fight;
  $('raidReport').textContent=(b.drill?'Drill · ':'Raid · ')+(f.muster>0?'Enemy forming up · '+f.muster+'s':'Round '+f.step)+' · '+fightGroups('ally').reduce((n,g)=>n+GroupBattle.groupCount(g),0)+' defenders vs '+fightGroups('foe').reduce((n,g)=>n+GroupBattle.groupCount(g),0)+' raiders';
  $('raidDamage').textContent='';
  let svg=el.querySelector('svg.groupfight');
  if(!svg||el.fightRef!==f){
    el.replaceChildren();el.fightRef=f;
    svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','groupfight');
    svg.setAttribute('viewBox','0 0 600 '+cityRows()*50);svg.setAttribute('width','100%');svg.setAttribute('height','100%');
    el.append(svg);
  }
  const x=i=>tileColumn(i)*50+25,y=i=>tileRow(i)*50+25;
  svg.querySelector('g.zones')?.remove();
  {const z=document.createElementNS('http://www.w3.org/2000/svg','g');z.setAttribute('class','zones');
   let h='';
   if(f.muster>0&&!b.done){
     for(const i of f.walls||[])h+='<rect class="zone wall" x="'+(x(i)-24)+'" y="'+(y(i)-24)+'" width="48" height="48" rx="6"/>';
     for(const i of f.zone||[])h+='<rect class="zone" x="'+(x(i)-24)+'" y="'+(y(i)-24)+'" width="48" height="48" rx="6"/>';
     for(const g of f.groups)if(g.side==='foe')h+='<circle class="entry" cx="'+x(g.at)+'" cy="'+y(g.at)+'" r="28"/>';
   }
   z.innerHTML=h;svg.prepend(z)}
  for(const sh of fightShots.splice(0)){
    const tg=f.groups.find(x=>x.id===sh.to);if(!tg)continue;
    const ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('class','shot');
    ln.setAttribute('x1',x(sh.from));ln.setAttribute('y1',y(sh.from));ln.setAttribute('x2',x(tg.at));ln.setAttribute('y2',y(tg.at));
    svg.append(ln);setTimeout(()=>ln.remove(),700);
  }
  for(const e of fightHits.splice(0)){
    const a=f.groups.find(g=>g.id===e.from),d=f.groups.find(g=>g.id===e.to);if(!a||!d)continue;
    const ns='http://www.w3.org/2000/svg',ranged=e.kind==='Archer'||e.kind==='Mage';
    const jx=Math.random()*16-8,jy=Math.random()*16-8;
    if(ranged){
      const m=document.createElementNS(ns,'circle');m.setAttribute('r',e.kind==='Mage'?4:2.2);m.setAttribute('class','bolt '+(e.kind==='Mage'?'mage':'arrow'));
      m.setAttribute('cx',x(a.at));m.setAttribute('cy',y(a.at));
      m.style.setProperty('--dx',(x(d.at)-x(a.at)+jx)+'px');m.style.setProperty('--dy',(y(d.at)-y(a.at)+jy)+'px');
      svg.append(m);setTimeout(()=>m.remove(),650);
    }else{
      const sp=document.createElementNS(ns,'text');sp.setAttribute('class','spark'+(e.kind==='Cavalry'?' charge':''));
      sp.setAttribute('x',x(d.at)+jx);sp.setAttribute('y',y(d.at)+jy);sp.setAttribute('text-anchor','middle');sp.textContent=e.kind==='Cavalry'?'💥':'✦';
      svg.append(sp);setTimeout(()=>sp.remove(),500);
    }
  }
  for(const fl of fightFloats.splice(0)){
    const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('class','float '+fl.side);
    t.setAttribute('x',x(fl.at)+(Math.random()*20-10));t.setAttribute('y',y(fl.at)-20);t.setAttribute('text-anchor','middle');t.textContent='-'+fl.n;
    svg.append(t);setTimeout(()=>t.remove(),1200);
  }
  if(el.fireRef!==f){el.fireRef=f;fightFires=[];fightAttack={};if(typeof FightFigures!=='undefined')FightFigures.reset()}
  let corpses=svg.querySelector('g.corpses');if(!corpses){corpses=document.createElementNS('http://www.w3.org/2000/svg','g');corpses.setAttribute('class','corpses');svg.prepend(corpses)}
  svg.querySelector('g.fires')?.remove();
  {const fg=document.createElementNS('http://www.w3.org/2000/svg','g');fg.setAttribute('class','fires');
   fightFires=fightFires.filter(fr=>fr.until>f.step);
   fg.innerHTML=fightFires.map(fr=>'<g transform="translate('+x(fr.at)+' '+y(fr.at)+')"><circle class="smoke" cy="-14" r="7"/><circle class="smoke s2" cy="-14" r="5"/><text class="flame" y="6" text-anchor="middle" font-size="20">🔥</text></g>').join('');
   svg.prepend(fg)}
  const seen=new Set();
  for(const g of f.groups){
    const id='gf'+g.id;seen.add(id);
    let node=svg.querySelector('#'+id);
    const n=GroupBattle.groupCount(g);
    if(!node){
      node=document.createElementNS('http://www.w3.org/2000/svg','g');node.id=id;node.setAttribute('class','gf '+g.side);
      node.style.transition='transform 1s linear';svg.append(node);
    }
    node.style.transform='translate('+x(g.at)+'px,'+y(g.at)+'px)';
    node.style.opacity=g.pending?(g.side==='ally'?'.45':'0'):g.routed?'.45':n?'1':'0';
    const sig=Object.entries(g.units).map(([k,v])=>k+v).join()+'/'+(fightPick===g.id)+'/'+g.routed+'/'+g.side;
    const types=Object.keys(g.units).filter(k=>g.units[k]>0);
    const figures=typeof FightFigures!=='undefined'&&!g.pending&&(types.length>0&&types.every(k=>FightFigures.available(k))||types.length===0&&!!node.figList?.length);
    let ui=node.querySelector(':scope > g.gfui');if(!ui){ui=document.createElementNS('http://www.w3.org/2000/svg','g');ui.setAttribute('class','gfui');node.append(ui)}
    if(figures){
      // Which way are they looking, and what are they doing?
      const foes=f.groups.filter(o=>o.side!==g.side&&GroupBattle.alive(o)).sort((a,b)=>distanceTiles(g.at,a.at)-distanceTiles(g.at,b.at));
      const near=foes[0],gap=near?distanceTiles(g.at,near.at):99;
      let dx=g.side==='ally'?0:0,dy=g.side==='ally'?-1:1;
      if(near){dx=tileColumn(near.at)-tileColumn(g.at);dy=tileRow(near.at)-tileRow(g.at);if(!dx&&!dy)dy=g.side==='ally'?-1:1}
      else if(g.path?.length){dx=tileColumn(g.path[0])-tileColumn(g.at);dy=tileRow(g.path[0])-tileRow(g.at)}
      if(g.routed){dx=-dx;dy=-dy}
      const moved=node.lastAt!=null&&node.lastAt!==g.at||g.path?.length>0&&!g.routed;
      node.lastAt=g.at;
      const striking=(fightAttack[g.id]??-9)>=f.step-1&&!b.done;
      const action=g.routed?'run':striking?'attack':moved&&!b.done?(g.units.Cavalry||g.order?.kind==='attack'||g.side==='foe'?'run':'walk'):b.done?'idle':gap<=4?'defend':'idle';
      FightFigures.sync(node,corpses,{side:g.side,units:g.units,start:g.start,action,facing:{dx,dy},routed:g.routed});
    }
    if(node.sig!==sig||node.figMode!==figures){
      node.sig=sig;node.figMode=figures;
      const start=f.startUnits[g.id]||g.units,hp0=Object.keys(start).reduce((t,k)=>t+(start[k]||0)*unitStats[k].hp,0)||1;
      const hp=Object.values(g.pool).reduce((t,v)=>t+v,0)/hp0;
      const shown=Math.min(9,n);
      let body='';
      if(!figures){
        node.querySelector(':scope > g.figs')?.remove();node.figList=[];
        for(let j=0;j<shown;j++){
          const type=types[j%Math.max(1,types.length)]||'Raider',col=j%3,row=Math.floor(j/3);
          body+='<g transform="translate('+((col-1)*11)+' '+((row-1)*9)+')" class="'+(g.side==='ally'?'ally':'foe')+'" data-unit="'+type+'">'+(type==='Ram'?'<text y="5" text-anchor="middle" font-size="15">🐏</text>':ascensionPreviewUnitBody(type,g.side==='ally'?'ally':'foe',13,1,b))+'</g>';
        }
      }
      const color=g.side==='foe'?'#f46b58':hp<.3?'#f5a34b':'#83e472';
      const top=figures?-52:-14;
      const flag='<line x1="0" y1="'+top+'" x2="0" y2="'+(top-18)+'" stroke="#e8dcc0" stroke-width="1.5"/><path d="M0 '+(top-18)+' l15 4.5 l-15 4.5z" fill="'+(g.side==='foe'?'#c8372d':'#2f6fc0')+'" stroke="#e8c46a" stroke-width=".8"/>';
      const by=figures?26:19;
      ui.innerHTML=flag+(fightPick===g.id?'<circle r="28" cy="4" fill="none" stroke="#ffe087" stroke-width="3" stroke-dasharray="6 3"/>':'')+
        body+
        '<rect x="-17" y="'+by+'" width="34" height="5" rx="2" fill="#171b20" stroke="#eee6cf" stroke-width=".7"/><rect x="-16" y="'+(by+1)+'" width="'+(32*Math.max(0,Math.min(1,hp)))+'" height="3" rx="1" fill="'+color+'"/>'+
        '<text y="'+(by+16)+'" text-anchor="middle" font-size="11" fill="#fff" stroke="#17241f" paint-order="stroke" stroke-width="3">'+n+'</text>';
    }
  }
  for(const node of [...svg.querySelectorAll('g.gf')])if(!seen.has(node.id))node.remove();
  return true;
}

if(typeof module!=='undefined')module.exports={};
