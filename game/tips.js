(function(Lore){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const hints={
   first:[
    'Tap a place twice to choose which army goes there.',
    'Tap a place you own to enter it.',
    'Your first army already has a commander.',
    'A Farm supplies food. Check your stores before recruiting.',
    'Save wood and stone for a Tavern if you need a captain.',
    'Try a short march before crossing the map.',
    'Look for a crossing before committing to a river route.',
    'A House gives your people room to grow.',
    'A Warehouse makes room for supplies.',
    'Read the cost before queuing another recruit.'
   ],
   mid:[
    'Check the Tavern again after two hours for new faces.',
    'Missed a candidate? The Tavern keeps three sets.',
    'Scout the approach before committing to a siege.',
    'Rough ground slows a march. Compare routes.',
    'A Pathfinder helps on difficult ground.',
    'A Quartermaster cuts army upkeep.',
    'Keep archers out of reach of cavalry.',
    'Check your garrison before marching away.',
    'An Academy opens a path to research.',
    'Build a Mine when iron limits recruitment.'
   ],
   late:[
    'A Siege Engineer helps break fortifications.',
    'Check the gate before sending in the rest of the line.',
    'Give cavalry room to build a charge.',
    'A Scout commander can see farther on the map.',
    'Compare the upkeep of armies before another campaign.',
    'Keep a reserve near the settlements you cannot afford to lose.',
    'A shield wall can buy time for archers.',
    'Read the ground between your army and its reinforcements.',
    'Look for an exposed flank before attacking uphill.',
    'Check the condition of your troops after a close victory.'
   ]
  };
  const tips={};
  for(const [index,phase] of Object.keys(hints).entries()){
    const pool=tips[phase]=[...hints[phase]];
    for(const e of Lore.empires){
      const places=Lore.places.filter(p=>p.empire===e.id);
      const towns=places.filter(p=>p.kind==='town');
      const keeps=places.filter(p=>p.kind==='castle');
      const villages=places.filter(p=>p.kind==='village');
      const clans=Lore.clans.filter(c=>c.empire===e.id);
      pool.push(
        e.name+' · '+towns[index].name+' is one of its three towns.',
        'Among the castles of '+e.name+' stands '+keeps[index].name+'.',
        'Look for two villages in '+e.name+' — '+villages[index*2].name+' and '+villages[index*2+1].name+'.',
        clans[index].name+' belongs to '+e.name+'.',
        e.name+' counts '+clans[index+3].name+' among its six clans.'
      );
    }
  }
  function pick(phase,rng){
    const pool=tips[phase];
    return pool[Math.floor(rng()*pool.length)];
  }
  const api={tips,pick};
  if(typeof window!=='undefined') window.Tips=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./lore'):window.Lore);

