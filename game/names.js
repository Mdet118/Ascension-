(function(Lore){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const roots={
   aldmere:'Ash Alder Crown Kings Holly Grey Gold Mill West Brook Red Oak White Hart Elder Mead',
   vellmark:'Frost Snow Iron Ice Wolf Rune Bear Storm Winter Pine Raven Seal North Oar Whale Axe',
   highcairn:'Glen Cairn Craig High Ben Moss Crag Heath Black Stone Wind Peak Tarn Eagle Cloud Heather',
   thornwood:'Thorn Birch Willow Hazel Yew Bark Briar Leaf Green Fern Moss Stag Root Elm Fox Bramble',
   emberfell:'Ember Coal Fire Ash Cinder Forge Copper Iron Smoke Flint Bronze Red Soot Anvil Spark Glass',
   kharaz:'Sun Sand Dune Dust Horse Copper Salt Brass Palm Amber Star Silk Moon Spice Gold Reed',
   fenmoor:'Fen Mire Bog Marsh Mud Sedge Stilt Peat Reed Eel Fog Pool Rain Heron Rush Moss',
   saltreach:'Salt Wave Tide Gull Sea Foam Sail Keel Pearl Reef Net Rope Spray Shell Deep Drift'
  };
  const tails='watch ward rest well stone mark crown spire light fall mouth run cross bank haven point ridge hollow gate bridge field ford hall wick vale rock side pool walk end hill bend path way'.split(' ');
  const kinds={village:'Village',farm:'Farm',camp:'Camp',den:'Den',ruin:'Ruins',river:'River',mountain:'Peak',forest:'Wood'};
  const reserved=new Set(Lore.places.map(x=>x.name.toLowerCase()));
  function generator(empire,seed){
    const starts=roots[empire].split(' ');
    const used=new Set(reserved);
    const size=starts.length*tails.length;
    let cursor=(seed>>>0)%size;
    return kind=>{
      if(!Object.hasOwn(kinds,kind)) throw Error('Unknown kind');
      for(let i=0;i<size;i++){
        cursor=(cursor+137)%size;
        const name=starts[cursor%starts.length]+tails[Math.floor(cursor/starts.length)]+' '+kinds[kind];
        if(!used.has(name.toLowerCase())){
          used.add(name.toLowerCase());
          return name;
        }
      }
      throw Error('Name pool exhausted');
    };
  }
  const api={roots,tails,kinds,generator};
  if(typeof window!=='undefined') window.Names=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./lore'):window.Lore);

