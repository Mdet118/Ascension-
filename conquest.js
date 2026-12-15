'use strict';
// -1 is neutral. Realm zero is the player. Rival keys match heraldry.
function conquestScore(land,count){
  const totals=Array(count+1).fill(0);
  let total=0;
  for(const owner of land){
    if(owner===-2)continue; // inaccessible
    total++;
    if(owner>=0)totals[owner]++;
  }
  const winner=total?totals.findIndex(n=>5*n>=4*total):-1;
  return {total,totals,winner};
}

const siegeHours=18;
function fortifiedSite(v,id){
  const n=v.generation.size;
  return id===(n+1)*n/2||v.generation.homes[id]!=null||
    v.frontier?.towns?.some(t=>t.id===id);
}

function validateConquest(v,check){
  const war=v.conquest;
  if(war==null)return;
  const g=v.generation;
  check(g&&Array.isArray(war.land)&&war.land.length===g.size**2);
  const keys=new Set([0,-1,...Object.values(g.homes).map(i=>i+1)]);
  war.land.forEach((key,id)=>check(worldPassable(id,g)?keys.has(key):key===-2));
  if(war.assaults!==undefined){
    check(Array.isArray(war.assaults)&&war.assaults.length<=3);
    const targets=new Set();
    for(const a of war.assaults){
      check(a&&worldPassable(a.id,g)&&fortifiedSite(v,a.id)&&!targets.has(a.id));
      check(a.def>0&&war.land[a.id]===a.def&&Number.isSafeInteger(a.end)&&a.end>v.tick&&a.end<=v.tick+siegeHours);
      targets.add(a.id);
    }
  }
  if(war.marches!==undefined){
    check(Array.isArray(war.marches)&&war.marches.length<=v.factions.length);
    const seen=new Set();
    for(const m of war.marches){
      check(m&&keys.has(m.key)&&m.key>0&&!seen.has(m.key));
      seen.add(m.key);
      const {from,id,eta}=m,n=g.size;
      check(worldPassable(from,g)&&worldPassable(id,g)&&war.land[from]===m.key);
      check(Math.abs(from%n-id%n)+Math.abs(Math.floor(from/n)-Math.floor(id/n))===1);
      check(Number.isSafeInteger(eta)&&eta>v.tick&&eta<=v.tick+m.duration);
      if(m.def!==undefined)check(m.duration===siegeHours&&fortifiedSite(v,id)&&m.def>=0&&m.def!==m.key&&war.land[id]===m.def);
      else check([6,12].includes(m.duration));
    }
  }
  check(war.winner===conquestScore(war.land,v.factions.length).winner);
}

function startConquest(){
  const g=s.generation;
  if(!g?.cells||!g?.homes||!Object.keys(g.homes).length)return;
  const land=g.cells.map((_,i)=>worldPassable(i)?-1:-2);
  for(const [id,i] of Object.entries(g.homes))if(land[id]===-1)land[id]=i+1;
  for(const id of [capitalIndex(),...(s.frontier?.towns||[]).map(t=>t.id),...(s.frontier?.hubs||[])])
    if(land[id]>=-1)land[id]=0;
  s.conquest={land,winner:-1};
  return s.conquest;
}

function conquestName(key){
  return key===0?s.kingdom?.name||'Your kingdom':s.factions[key-1].name;
}
function conquestStatus(){
  const war=s.conquest;
  if(!war)return '';
  if(war.winner>=0)return (war.winner?'Defeat — ':'Victory — ')+conquestName(war.winner)+' controls at least 80%';
  const {total,totals}=conquestScore(war.land,s.factions.length);
  const leader=totals.indexOf(Math.max(...totals));
  const threats=(war.marches||[]).filter(m=>m.def===0);
  const timers=[...threats.map(m=>'Defend '+m.id+' · '+(m.eta-s.tick)+'h'),
    ...(war.assaults||[]).map(a=>'Besieging '+a.id+' · '+(a.end-s.tick)+'h')];
  return (timers.length?timers.join(' | ')+' | ':'')+'You '+totals[0]+' / '+Math.ceil(total*.8)+' to win (80%) · '+conquestName(leader)+' leads with '+totals[leader];
}

// Each army fights on arrival. Defeated forces fall back and lose their orders.
function conquestTick(){
  const war=s.conquest||startConquest();
  if(!war||war.winner>=0)return;
  const {land}=war,capital=capitalIndex(),forces=fieldArmies().filter(a=>forceSize(a)>0);
  const groups=new Map();
  for(const army of forces){
    const id=forcePosition(army);
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(army);
  }
  const strength=id=>(groups.get(id)||[]).reduce((n,a)=>n+forceSize(a)+a.level-1,0);
  const guard=id=>(id===capital?8:0)+(hasWarCamp(id)&&campStaffed(id)?3:0);
  const retreat=id=>{
    for(const a of groups.get(id)||[]){
      clearMarch(a);delete a.blockade;a.armyAt=capital;
    }
    groups.delete(id);
  };
  const score=conquestScore(land,s.factions.length);
  if(score.winner>=0){war.winner=score.winner;speed=0;return}
  function capture(id,key){
    const prior=land[id];
    if(prior>=0)score.totals[prior]--;
    land[id]=key;
    if(++score.totals[key]*5>=4*score.total)war.winner=key;
  }
  const assaults=[];
  for(const [id,party] of groups){
    if(land[id]===0||land[id]===-2||s.frontier.band?.id===id)continue;
    if(s.realm?.expedition||s.realm?.battle&&!s.realm.battle.done)continue;
    if(land[id]>0){
      if(fortifiedSite(s,id)){
        const active=war.assaults?.find(a=>a.id===id&&a.def===land[id]);
        if(!active){
          party.forEach(clearMarch);
          assaults.push({id,def:land[id],end:s.tick+siegeHours});
          note('Raids','Siege at '+id+' · Hold position for '+siegeHours+' hours');
          continue;
        }
        if(active.end>s.tick){assaults.push(active);continue}
      }
      const enemy=s.factions[land[id]-1];
      const militia=2+Math.floor(enemy.power/10)+(fortifiedSite(s,id)?3:0);
      const won=strength(id)>=militia;
      enemy.power=Math.max(0,enemy.power-Math.min(strength(id),won?6:2));
      note('Raids',(won?'Captured ':'Repelled at ')+id+' against '+enemy.name+' · '+strength(id)+' vs '+militia);
      if(!won){retreat(id);continue}
      party.forEach(a=>commanderVictory(a));
    }
    capture(id,0);
    if(war.winner>=0)break;
  }
  // Player moves resolve first so relief arriving this hour counts.
  const pending=[];
  for(const move of war.marches||[]){
    const {key,from,id,eta}=move,ai=s.factions[key-1];
    if(war.winner>=0)break;
    if(land[from]!==key||land[id]===key||ai.power<2)continue;
    if(move.def!==undefined&&move.def!==land[id])continue;
    if(eta>s.tick){pending.push(move);continue}
    const def=land[id];

    if(def>=0){
      if(fortifiedSite(s,id)&&move.def===undefined){
        pending.push({...move,def,duration:siegeHours,eta:s.tick+siegeHours});
        if(def===0)note('Raids',ai.name+' besieges '+id+' · Reinforce within '+siegeHours+' hours');
        continue;
      }
      const rival=s.factions[def-1];
      const attack=3+Math.floor(ai.power/8)+Math.min(4,Math.floor(score.totals[key]/80));
      const defense=(rival?1+Math.floor(rival.power/10):2+guard(id)+strength(id))+(move.def!==undefined?2:0);
      ai.power=Math.max(0,ai.power-(attack>defense?0:2));
      if(rival)rival.power=Math.max(0,rival.power-2);
      else note('Raids',ai.name+(attack>defense?' took ':' was stopped at ')+id+' · '+attack+' vs '+defense);
      if(attack<=defense)continue;
      if(!rival)retreat(id);
    }
    capture(id,key);

  }
  war.assaults=assaults.filter(a=>land[a.id]===a.def);
  war.marches=pending.filter(m=>(m.def===undefined||land[m.id]===m.def)&&land[m.from]===m.key&&land[m.id]!==m.key);
  // Resolve one adjacent frontier advance per realm every six game hours.
  if(war.winner<0&&s.tick%6===0){
    const fronts=score.totals.map(()=>new Set());
    land.forEach((key,id)=>{
      if(key<0)return;
      for(const next of adjacentRegions(id))
        if(land[next]>=-1&&land[next]!==key)fronts[key].add(next);
    });
    for(let j=0;j<fronts.length&&war.winner<0;j++){
      const key=(j+s.tick/6)%fronts.length,ai=s.factions[key-1];
      if(!score.totals[key]||ai&&(ai.power<2||ai.wealth<1))continue;
      const options=[...fronts[key]].filter(id=>land[id]!==key&&adjacentRegions(id).some(i=>land[i]===key));
      const free=options.filter(id=>land[id]===-1);
      const pool=free.length?free:ai?options:[];
      if(!pool.length)continue;
      let id=pool[(s.tick/6+key*13)%pool.length];
      // Concentrate on the weakest neighboring realm instead of trading tiles.
      if(!free.length)for(const candidate of pool)
        if(score.totals[land[candidate]]<score.totals[land[id]])id=candidate;
      if(!ai){capture(id,key);continue}
      if(war.marches.some(m=>m.key===key))continue;
      const from=adjacentRegions(id).find(i=>land[i]===key);
      const duration=land[id]<0?6:12,eta=s.tick+duration;
      ai.wealth--;
      war.marches.push({key,from,id,eta,duration});
      if(land[id]===0){
        const warning=ai.name+' marching on region '+id+' · 12 hours to reinforce';
        note('Raids',warning);say(warning);
      }
    }
  }
  s.factions.forEach((a,i)=>a.land=score.totals[i+1]);
  if(war.winner>=0){
    speed=0;
    note('Raids',conquestStatus());
    say(conquestStatus());
  }
}

function drawRivalMarches(c,visible,point,k){
  if(!s.conquest?.marches?.length)return;
  c.save();
  for(const {from,id,key,eta,duration,def} of s.conquest.marches){
    if(!visible.has(from)||!visible.has(id))continue;
    const [x,y]=point(from),[u,v]=point(id);
    const remaining=eta-s.tick;
    const t=def!==undefined?1:Math.max(0,Math.min(1,1-remaining/duration));
    const a=x+(u-x)*t,b=y+(v-y)*t,r=Math.min(10,Math.max(3,k*.17));
    if(def!==undefined){c.beginPath();c.arc(u,v,r+5,0,Math.PI*2);c.strokeStyle="#f54";c.lineWidth=2;c.stroke()}
    c.beginPath();c.moveTo(a,b);c.lineTo(u,v);
    c.strokeStyle='#491d19';c.lineWidth=3;c.stroke();
    c.strokeStyle='#ffc394';c.lineWidth=1;c.stroke();
    c.save();c.translate(a,b);c.rotate(Math.atan2(v-y,u-x));
    artPoly(c,[[r,0],[-r,-r*.8],[-r*.5,0],[-r,r*.8]],factionColor(key-1),'#311914',1.5);
    c.restore();
    if(k>=38){
      c.drawImage(realmFlag(key),a-10,b-23,20,13);
      c.font='bold 11px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='#391f19';c.fillRect(a-13,b+10,26,14);
      c.fillStyle='#fff1c7';c.fillText(remaining+'h',a,b+17);
    }
  }
  c.restore();
}
