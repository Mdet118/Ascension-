'use strict';

// A single roaming encounter. Fog and undiscovered terrain never leak through
// a marker. Spawning and movement happen exclusively on the simulation clock.
function banditLand(id){
  return id!==capitalIndex()&&s.frontier.known.includes(id)&&
    !['Ocean','Lake'].includes(s.generation?.cells[id])&&
    !s.frontier.towns.some(t=>t.id===id);
}
function banditBlock(){
  const q=realm();
  if(!q.army)return 'Recruit troops first';
  if(q.expedition||q.battle&&!q.battle.done)return 'Army busy';
  if(!TEST_UNLIMITED&&s.r.food<3)return 'Need 3 food';
  return '';
}
function engageBandits(id){
  const band=s.frontier?.band;
  if(!band||band.id!==id||!banditLand(id))return;
  if(band.round){
    band.round=0;
    note('Raids','Army withdrew from region '+id+'.');
  }else{
    if(banditBlock()||!spend({food:3}))return;
    band.round=1;
    note('Raids','Engaged bandits in region '+id+'.');
  }
  stats();
}
function roamBandits(){
  const f=s.frontier;
  if(!f||f.known.length<2)return;
  const b=f.band;
  if(!b){
    if(s.tick%24!==6)return;
    const land=f.known.filter(banditLand);
    if(!land.length)return;
    const id=land[Math.floor(s.tick/24)%land.length];
    f.band={id,hp:6+Math.floor(s.tick/24)%5,round:0};
    note('Raids','Bandits sighted in region '+id+'.');
    return;
  }
  if(!banditLand(b.id)){delete f.band;return}
  if(b.round){
    const q=realm();
    if(!q.army||q.expedition||q.battle&&!q.battle.done){
      b.round=0;note('Raids','Bandit pursuit interrupted.');return;
    }
    b.hp-=Math.min(8,q.army*2);
    if(b.hp<=0){
      delete f.band;
      q.xp+=10;s.r.gold+=8;
      note('Raids','Bandits defeated in region '+b.id+'. Gained 8 gold and 10 XP.');
    }else if(b.round===3){
      b.round=0;note('Raids','Bandits escaped wounded in region '+b.id+'.');
    }else b.round++;
    return;
  }
  if(s.tick%6)return;
  const id=b.id,n=worldWidth(),next=[id-n,id+n];
  if(id%n)next.push(id-1);
  if(id%n<n-1)next.push(id+1);
  const choices=next.filter(banditLand);
  if(choices.length)b.id=choices[Math.floor(s.tick/6)%choices.length];
}

function banditInfo(id){
  const b=s.frontier?.band,button=$('fightBand');
  button.hidden=!b||b.id!==id;
  if(button.hidden)return '';
  const block=b.round?'':banditBlock();
  button.disabled=!!block;
  button.textContent=b.round?'Withdraw':TEST_UNLIMITED?'Attack':'Attack · 3 food';
  return 'Bandits · '+b.hp+' HP'+(b.round?' · Round '+b.round+'/3':block?' · '+block:'');
}
function drawBand(ctx,x,y,k){
  ctx.save();ctx.translate(x,y);ctx.scale(k/54,k/54);
  ctx.beginPath();ctx.arc(0,0,19,0,2*Math.PI);
  ctx.fillStyle='#842837';ctx.fill();ctx.strokeStyle='#ffbd86';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#281c29';
  ctx.fill(new Path2D('M-14 10Q-12-15 0-15Q12-15 14 10L0 15Z'));
  ctx.fillStyle='#ffde87';ctx.fill(new Path2D('M-9-4L-2-2L-3 1L-8 0ZM9-4L2-2L3 1L8 0Z'));
  ctx.restore();
}
