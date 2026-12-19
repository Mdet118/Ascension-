(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const seasons=['spring','summer','autumn','winter'];
  function climate(day,north=false){
    if(!Number.isSafeInteger(day)||day<0) throw Error('Invalid sim day');
    const i=Math.floor(day/90)%4;
    return {season:seasons[i],harvest:[1,1.2,1.6,0.4][i],speed:north&&i===3?0.75:1};
  }
  function feed({food,yieldPerDay,need,hungryDays=0},day){
    const balance=food+yieldPerDay*climate(day).harvest-need;
    const streak=balance<0?hungryDays+1:0;
    const events=[];
    if(streak===3) events.push({kind:'famine',day});
    if(streak>=3) events.push({kind:'starvation',day,shortfall:-balance});
    return {food:Math.max(0,balance),need,yieldPerDay,hungryDays:streak,
      risk:balance<2*need,famine:streak>=3,events};
  }
  const api={seasons,climate,feed};
  if(typeof window!=='undefined') window.Seasons=api;
  if(typeof module!=='undefined') module.exports=api;
})();

