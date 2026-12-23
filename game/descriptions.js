(function(Units,Commanders,Gear){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const buildings={
   Hall:'Every order starts beneath these rafters.',House:'Another hearth for a growing household.',
   Farm:'The army eats what these fields yield.',Lumbermill:'Logs become beams before the sawdust settles.',
   Quarry:'Each block brings the walls a little higher.',Mine:'Iron comes up black before it shines.',
   Warehouse:'A dry roof between the harvest and hunger.',Well:'Cool water even at high noon.',
   Garden:'A quiet patch behind the busy streets.',Barracks:'Recruits learn to hold a line here.',Workshop:'Sawdust, tar and the smell of trouble for somebody\u2019s wall.',
   Academy:'A few hours at a desk can spare a season in the field.',Tavern:'Listen for a captain between songs.',
   Platform:'Bolts and boulders wait here for company.',
   Watchtower:'A lantern here buys warning below.',Wall:'Stone takes the blow meant for the town.',
   Gate:'A narrow welcome for an unwelcome army.'
  };
  const resources={food:'Bread for the road.',wood:'From roof beams to spear shafts.',
   stone:'A slow load and a lasting wall.',iron:'The weight behind a sharp edge.',gold:'A promise a captain will trust.'};
  const biomes={
   ocean:'No road crosses this blue.',coast:'Salt wind along the tide line.',plains:'Room to spread the ranks.',
   forest:'The trees break a steady march.',desert:'Every water skin counts.',snow:'Tracks linger in the white.',
   hills:'One rise hides the next.',mountain:'The slow road above the clouds.',river:'Look for a crossing.',
   swamp:'The mud keeps a toll in boots.',badlands:'Bare ridges under a hard sky.',tundra:'Short grass and a long winter.'
  };
  const troops={infantry:'Shields forward, feet planted.',archers:'Leave room to draw and friends in front.',
   cavalry:'Give them open ground for the charge.'};
  for(const u of Units.units) troops[u.id]=u.name+' — '+u.card;
  const skills={
   'Guard Master':'Knows where a guard should strike.',Bowmaster:'Finds another yard in every bow.',
   'Horse Lord':'Times a charge to the last stride.','Shieldwall Captain':'Closes the gaps between shields.',
   'Siege Engineer':'Reads a wall by its cracks.',Pathfinder:'Finds the firmer trail.',
   Quartermaster:'Makes a small purse last.','Field Surgeon':'Keeps a clean needle ready.',
   Inspiring:'A familiar voice above the din.',Plunderer:'Knows where spoils lie hidden.',Scout:'Spots dust before riders.'
  };
  const commanders={};
  for(const entry of Commanders.POOL){
    const c=Commanders.make(entry);
    commanders[c.id]=c.name+' · '+c.skills[0]+'. '+skills[c.skills[0]];
  }
  const items={};
  const flavour={weapon:'A blade balanced at the guard.',armour:'Linked rings turn a glancing cut.',
   mount:'Sure feet for a long road.',trinket:'A seal the ranks recognise.'};
  for(const i of Gear.items) items[i.id]=i.rarity+' '+i.name+'. '+flavour[i.slot];
  const api={buildings,resources,biomes,troops,skills,commanders,items};
  if(typeof window!=='undefined') window.Descriptions=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./units'):window.Units, typeof module!=='undefined'?require('./commanders'):window.Commanders, typeof module!=='undefined'?require('./gear'):window.Gear);

