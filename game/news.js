(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const phrases={
   raid:'Raiders strike|Smoke rises over',siege:'A siege begins at|The gates slam shut at',
   relief:'Relief reaches|Fresh banners fly over',fall:'New rulers enter|The old guard leaves',
   fire:'Fire spreads in|Bells warn of fire in',flood:'Water rises in|Boats fill the streets of',
   plague:'Disease reaches|Healers hurry to',drought:'Drought grips|Wells run low in',
   harvest:'Harvest begins in|Grain fills the barns of',bard:'A bard visits|New songs ring through',
   comet:'A comet passes over|A bright tail crosses the sky above',bandits:'Bandits gather near|Outlaws stalk the roads to',
   trade:'Trade opens in|Merchants return to',embargo:'An embargo closes|Trade wagons turn away from',
   tax:'Taxes rise in|Collectors ask for more in',peace:'Peace returns to|Swords are sheathed in',
   truce:'A truce begins in|Fighting pauses near',alliance:'Allies meet in|Two banners stand together in',
   wedding:'A wedding is held in|Wedding bells ring in',council:'The council meets in|Delegates assemble in',
   vote:'Voting begins in|The first votes are cast in',coronation:'A ruler is crowned in|A new reign begins in',
   revolt:'Rebels gather in|Dissent spills onto the streets of',famine:'Famine grips|Bread runs out in',
   thaw:'Winter ends in|Snow melts around',winter:'Winter reaches|Frost settles over',
   caravan:'A caravan arrives in|Loaded carts roll into',spy:'A spy is caught in|A hidden agent is exposed in',
   bridge:'A crossing opens near|Travellers cross the new bridge at',muster:'Troops muster near|War horns call soldiers to',
   retreat:'Troops withdraw from|The rear guard leaves',battle:'Armies clash near|Blades meet outside',
   victory:'Defenders win at|The garrison holds',gate:'The gate breaks at|Attackers breach the gate at',
   tower:'A tower opens in|A new lookout watches over',tavern:'A tavern opens in|A fresh sign swings in',
   scout:'Scouts return to|Riders bring word to',tribute:'Tribute arrives in|Tribute chests reach',
   ruin:'A ruin is cleared near|Explorers secure the ruins at',den:'A den is cleared near|Hunters empty a lair near'
  };
  const templates=Object.fromEntries(Object.entries(phrases).map(([kind,pair])=>
    [kind,{fields:['place'],lines:pair.split('|').map(x=>x+' {place}.')}]));
  function pick(kind,ctx,previous='',tone='plain'){
    if(!Object.hasOwn(templates,kind)||!ctx.place) throw Error('Missing news data');
    const lines=templates[kind].lines.map(x=>x.replace('{place}',()=>ctx.place));
    const i=Number(tone==='colourful');
    return lines[i]===previous?lines[1-i]:lines[i];
  }
  const api={templates,pick};
  if(typeof window!=='undefined') window.News=api;
  if(typeof module!=='undefined') module.exports=api;
})();

