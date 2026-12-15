'use strict';

// A single roaming encounter. Fog and undiscovered terrain never leak through
// a marker. Spawning and movement happen exclusively on the simulation clock.
function banditLand(id){
  return id!==capitalIndex()&&s.frontier.known.includes(id)&&
    worldPassable(id)&&
    !s.frontier.towns.some(t=>t.id===id);
}
function banditOpenRoute(id){return banditLand(id)&&!isBlockaded(id)}
function banditBlock(){
  const q=realm();
  if(!forceSize(selectedArmy()))return 'Create and staff an army at the Town Hall first';
  if(q.expedition||q.battle&&!q.battle.done)return 'Army busy';
  if(!marchPath(s.frontier.band.id))return 'No land route';
  if(!TEST_UNLIMITED&&s.r.food<3)return 'Need 3 food';
  return '';
}
function surroundSupport(id,lead){
  const ring=adjacentRegions(id);
  return fieldArmies().some(a=>a!==lead&&forceSize(a)>0&&a.goal==null&&ring.includes(forcePosition(a)));
}
function withdrawBandits(band){
  clearMarch(engagedArmy());delete band.force;delete band.surround;
  band.round=0;
  note('Raids','Army withdrew from region '+band.id+'.');
}
function engageBandits(id,surround=false){
  const band=s.frontier?.band;
  if(!band||band.id!==id||!banditLand(id)||(fogEnabled&&!isRegionVisible(id)))return;
  if(band.round){
    if(selectedArmy()!==engagedArmy())return;
    withdrawBandits(band);
  }else{
    if(banditBlock()||(surround&&!surroundSupport(id,selectedArmy()))||!spend({food:3}))return false;
    if(surround)band.surround=true;
    clearMarch(selectedArmy());
    chartMarch(marchPath(id));
    band.force=selectedArmy().id;
    delete selectedArmy().blockade;selectedArmy().goal=id;delete selectedArmy().travel;
    band.round=1;
    note('Raids','Engaged bandits in region '+id+'.');
  }
  stats();return true;
}
function roamBandits(){
  const f=s.frontier;
  if(!f||f.known.length<2)return;
  const b=f.band;
  if(!b){
    if(s.tick%24!==6)return;
    const land=f.known.filter(banditOpenRoute);
    if(!land.length)return;
    const id=land[Math.floor(s.tick/24)%land.length];
    f.band={id,hp:6+Math.floor(s.tick/24)%5,round:0};
    if(isRegionVisible(id))note('Raids','Bandits sighted in region '+id+'.');
    return;
  }
  if(!banditLand(b.id)){delete f.band;return}
  if(b.round){
    const q=realm(),force=engagedArmy();
    if(!forceSize(force)||q.expedition||q.battle&&!q.battle.done){
      b.round=0;delete b.surround;delete b.force;note('Raids','Bandit pursuit interrupted.');return;
    }
    if(force.armyAt!==b.id){
      if(force.goal==null){b.round=0;delete b.surround;delete b.force}
      return;
    }
    const supported=b.surround&&surroundSupport(b.id,force);
    b.hp-=Math.min(8,forceSize(force)*2)+(supported?2:0);
    if(b.hp<=0){
      delete f.band;
      q.xp+=10;s.r.gold+=8;commanderVictory(force);
      note('Raids','Bandits defeated in region '+b.id+'. Gained 8 gold and 10 XP.');
    }else if(b.round===3){
      b.round=0;delete b.surround;delete b.force;note('Raids','Bandits escaped wounded in region '+b.id+'.');
    }else b.round++;
    return;
  }
  if(s.tick%6)return;
  if(repelBanditAtPosition(b))return;
  if(s.tick%24===0){
    const town=f.towns.find(t=>adjacentRegions(b.id).includes(t.id));
    if(town){
      const guards=town.layout?.plots.filter(k=>k==='Watchtower').length||0;
      const defense=town.pop+guards*5+stationed(town.id)*2;
      if(defense>=b.hp){
        for(const a of fieldArmies())if(forcePosition(a)===town.id&&forceSize(a)>0)commanderVictory(a);
        note('Raids','Town '+town.id+' repelled the bandits. Defense '+defense+' against '+b.hp+'.');
        delete f.band;return;
      }
      const lost=Math.min(3,town.stock.food);
      town.stock.food-=lost;
      note('Raids','Town '+town.id+' lost '+lost+' food. Defense '+defense+' against '+b.hp+'.');
    }
  }
  const id=b.id,n=worldWidth(),next=[id-n,id+n];
  if(id%n)next.push(id-1);
  if(id%n<n-1)next.push(id+1);
  const choices=next.filter(banditOpenRoute);
  if(choices.length){b.id=choices[Math.floor(s.tick/6)%choices.length];repelBanditAtPosition(b)}
}
function repelBanditAtPosition(b){
  const defenders=stationedForces(b.id);if(!defenders.length)return false;
  const defense=defenders.reduce((n,a)=>n+forceDefense(a),0);
  if(defense+1e-9<b.hp)return false;
  for(const a of defenders)commanderVictory(a);
  note('Raids','Stationed army repelled bandits in region '+b.id+(hasWarCamp(b.id)?' from a war camp':'')+' · defense '+defense.toFixed(1)+' vs '+b.hp+'.');
  delete s.frontier.band;return true;
}

function banditInfo(id){
  const b=s.frontier?.band,button=$('fightBand');
  button.hidden=!b||b.id!==id||(fogEnabled&&!isRegionVisible(id));
  if(button.hidden)return '';
  const block=b.round?'':banditBlock();
  button.disabled=!!block||(!!b.round&&selectedArmy()!==engagedArmy());
  button.textContent=b.round?(button.disabled?'Engaged':'Withdraw'):TEST_UNLIMITED?'Attack':'Attack · 3 food';
  return 'Bandits · '+b.hp+' HP'+(b.round?(engagedArmy().armyAt===id?' · Round '+b.round+'/3':' · Marching'):block?' · '+block:'');
}
function drawBand(ctx,x,y,k){
 ctx.save();ctx.translate(x,y);const scale=Math.max(.58,k/48);ctx.scale(scale,scale);
 ctx.shadowColor='#140d12';ctx.shadowBlur=5;ctx.fillStyle='#631e29';ctx.strokeStyle='#f4a16a';ctx.lineWidth=1.8;
 ctx.fill(new Path2D('M0-22L20-12 17 13 0 23-17 13-20-12Z'));ctx.stroke(new Path2D('M0-22L20-12 17 13 0 23-17 13-20-12Z'));ctx.shadowBlur=0;
 ctx.fillStyle='#d9b5a0';ctx.fill(new Path2D('M-10-7L-15-17-5-12 0-16 5-12 15-17 10-7 10 3 5 12-5 12-10 3Z'));
 ctx.fillStyle='#331d25';ctx.fill(new Path2D('M-8-3L-1-1-4 4-8 2ZM8-3L1-1 4 4 8 2ZM-2 6H2L0 9Z'));
 ctx.fillStyle='#ffcc80';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText('HOSTILE',0,20);ctx.restore()
}
