(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const voices={
   H:['My word stands.|We fight clean.|No tricks.|Keep faith.','Hide the terms.|Promises bend.|Spare me the rules.|Say nothing.'],
   B:['I lead.|Forward!|No waiting.|With me!','Keep back.|Check the odds.|Steady now.|Give me cover.'],
   G:['Count the coin.|Save my share.|What will it pay?|Mind the purse.','Share it out.|Keep your gold.|Pay the ranks first.|I need little.'],
   L:['For our own.|Stand together.|Guard our kin.|I stay with you.','I choose my side.|My road is mine.|I owe them little.|I stand alone.'],
   M:['Spare the young.|Tend the wounded.|Stay your hand.|Offer mercy.','No pardon.|Let them fear.|Show no softness.|Steel settles it.'],
   A:['Higher yet.|Mark my name.|A crown awaits.|I want more.','This is enough.|Let others lead.|No glory needed.|Home will do.'],
   C:['Watch the shadows.|Leave a false trail.|Keep them guessing.|Hold one card.','Speak plainly.|No riddles.|Take the straight road.|Say it outright.']
  };
  const moments={
   sighted:['Banners ahead.','Riders in sight.'],
   siege:['The siege begins.','Their gates are shut.'],
   broken:['The pact is broken.','The seal lies torn.'],
   level:['I have learnt much.','My skill grows.']
  };
  const lines={};
  for(const [key,pair] of Object.entries(voices)){
    lines[key]={};
    for(const [i,band] of ['high','low'].entries()){
      lines[key][band]={};
      for(const [moment,openers] of Object.entries(moments))
        lines[key][band][moment]=openers.flatMap(x=>pair[i].split('|').map(y=>x+' '+y));
    }
  }
  function pick(letter,value,moment,rng){
    const pool=lines[letter][value>=4?'high':'low'][moment];
    return pool[Math.floor(rng()*pool.length)];
  }
  const api={lines,pick};
  if(typeof window!=='undefined') window.Barks=api;
  if(typeof module!=='undefined') module.exports=api;
})();

