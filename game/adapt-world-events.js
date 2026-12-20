(function(Economy,Events,Seasons){
  "use strict";
  function offer(place,day,rng,lastDay){
    return Events.draw(lastDay,place,day,Seasons.climate(day).season,rng);
  }
  // After Economy.tick. Change only seasonal production, never debit upkeep twice.
  function adjust(K,day,seconds,kind,choice=0){
    const climate=Seasons.climate(day),cap=Economy.storage(K);
    if(!Number.isFinite(seconds)||seconds<0||seconds>86400) throw Error('Invalid interval');
    const res={...K.res},mods=K.moraleMods.filter(x=>x.until>K.t);
    const gross=Economy.rates({...K,fielded:0,soldiers:0,reserve:{}}).food;
    const change=(key,amount)=>{
      const top=key==='gold'?Infinity:Math.max(res[key],cap);
      res[key]=Math.min(top,Math.max(0,res[key]+amount));
    };
    change('food',gross*(climate.harvest-1)*seconds/3600);
    const hungry=!res.food&&Economy.rates(K).food+gross*(climate.harvest-1)<0;
    const event=kind==='festival'?[{effects:{gold:-10,morale:5}},{effects:{}}]:
      Events.catalogue.find(e=>e.kind===(kind==='bandit raid'?'bandit uprising':kind))?.choices;
    const effects=event?.[choice]?.effects||{};
    const invalid=!!kind&&!event?.[choice];
    const affordable=!invalid&&Object.entries(effects).every(([key,v])=>!(key in res)||res[key]+v>=0);
    const pending={};
    if(affordable) for(const [key,v] of Object.entries(effects)){
      if(Object.hasOwn(res,key)) change(key,v);
      else if(key!=='morale') pending[key]=v;
    }
    // GUESS hunger and festival modifiers. No permanent losses.
    if(hungry&&!mods.some(m=>m.source==='hunger'))
      mods.push({source:'hunger',amount:-0.05,span:28800,until:K.t+28800});
    if(affordable&&effects.morale) mods.push({amount:effects.morale/100,span:28800,until:K.t+28800});
    return {patch:{res,moraleMods:mods},pending,hungry,affordable,season:climate.season};
  }
  const api={adjust,offer};
  if(typeof window!=="undefined") window.AdaptWorldEvents=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./economy"):window.Economy, typeof module!=="undefined"?require("./events"):window.Events, typeof module!=="undefined"?require("./seasons"):window.Seasons);
