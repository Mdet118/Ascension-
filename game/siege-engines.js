(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const tools={
    ram:[70,40,180,2,36,0,'oil'],
    ladder:[15,10,35,0,0,0,'stakes'],
    catapult:[110,70,80,17,12,22,'sally'],
    trebuchet:[180,130,100,38,14,8,'sally'],
    tower:[140,90,240,0,0,7,'oil'],
    oil:[20,12,30,0,0,30,'catapult'],
    stakes:[25,20,60,0,0,12,'trebuchet'],
    sally:[50,25,90,0,0,17,'tower']
  };
  for(const [key,[cost,seconds,hp,wall,gate,troops,counter]] of Object.entries(tools)){
    tools[key]={cost,seconds,hp,wall,gate,troops,counter,
      access:key==='tower'?8:key==='ladder'?3:0};
  }
  function resolve(key,hp,opponent){
    const tool=tools[key];
    if(!Object.hasOwn(tools,key)||!Number.isFinite(hp)) throw Error('Invalid tool');
    const countered=opponent===tool.counter;
    const remaining=Math.max(0,Math.min(hp,tool.hp)-(countered?25:0));
    const factor=!remaining?0:countered?0.5:1;
    const result={hp:remaining};
    for(const field of ['wall','gate','troops','access']) result[field]=Math.floor(tool[field]*factor);
    return result;
  }
  const api={tools,resolve};
  if(typeof window!=='undefined') window.SiegeEngines=api;
  if(typeof module!=='undefined') module.exports=api;
})();

