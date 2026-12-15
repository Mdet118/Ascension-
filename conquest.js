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

function validateConquest(v,check){
  const war=v.conquest;
  if(war==null)return;
  const g=v.generation;
  check(g&&Array.isArray(war.land)&&war.land.length===g.size**2);
  const keys=new Set([0,-1,...Object.values(g.homes).map(i=>i+1)]);
  war.land.forEach((key,id)=>check(worldPassable(id,g)?keys.has(key):key===-2));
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
  return 'You '+totals[0]+' / '+Math.ceil(total*.8)+' to win (80%) · '+conquestName(leader)+' leads with '+totals[leader];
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
  for(const [id,party] of groups){
    if(land[id]===0||land[id]===-2||s.frontier.band?.id===id)continue;
    if(s.realm?.expedition||s.realm?.battle&&!s.realm.battle.done)continue;
    if(land[id]>0){
      const enemy=s.factions[land[id]-1];
      const militia=2+Math.floor(enemy.power/10)+(s.generation.homes[id]!=null?3:0);
      const won=strength(id)>=militia;
      enemy.power=Math.max(0,enemy.power-Math.min(strength(id),won?6:2));
      note('Raids',(won?'Captured ':'Repelled at ')+id+' against '+enemy.name+' · '+strength(id)+' vs '+militia);
      if(!won){retreat(id);continue}
      party.forEach(a=>commanderVictory(a));
    }
    capture(id,0);
    if(war.winner>=0)break;
  }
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
      const def=land[id];
      if(ai)ai.wealth--;
      if(def>=0){
        const rival=s.factions[def-1];
        const attack=3+Math.floor(ai.power/8)+Math.min(4,Math.floor(score.totals[key]/80));
        const defense=rival?1+Math.floor(rival.power/10):2+guard(id)+strength(id);
        ai.power=Math.max(0,ai.power-(attack>defense?0:2));
        if(rival)rival.power=Math.max(0,rival.power-2);
        else note('Raids',ai.name+(attack>defense?' took ':' was stopped at ')+id+' · '+attack+' vs '+defense);
        if(attack<=defense)continue;
        if(!rival)retreat(id);
      }
      capture(id,key);
    }
  }
  s.factions.forEach((a,i)=>a.land=score.totals[i+1]);
  if(war.winner>=0){
    speed=0;
    note('Raids',conquestStatus());
    say(conquestStatus());
  }
}
