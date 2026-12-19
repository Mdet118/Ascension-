(function(Commanders){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const slots={
    weapon:['sword','attack','loot'],armour:['mail','armour','ruins'],
    mount:['courser','speed','dens'],trinket:['seal','morale','quests']
  };
  const items=Object.entries(slots).flatMap(([slot,[name,stat,source]])=>
    Commanders.ORDER.map((rarity,i)=>({id:name+'-'+i,slot,name,stat,source,rarity,bonus:0.03*(i+1)})));
  function drop(source,rng){
    let roll=rng()*100;
    return items.find(x=>x.source===source&&(roll-=Commanders.RARITY[x.rarity].odds)<0)?.id;
  }
  function equip(loadout,id){
    const item=items.find(x=>x.id===id);
    if(!item) throw Error('Unknown item');
    return {...loadout,[item.slot]:id};
  }
  function bonuses(loadout,skillBonus={}){
    const out={};
    for(const [slot,[,stat]] of Object.entries(slots)){
      const item=items.find(x=>x.id===loadout[slot]&&x.slot===slot);
      out[stat]=Math.min(0.25,Math.max(0,(skillBonus[stat]||0)+(item?.bonus||0)));
    }
    return out;
  }
  const api={items,slots,drop,equip,bonuses};
  if(typeof window!=='undefined') window.Gear=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./commanders'):window.Commanders);

