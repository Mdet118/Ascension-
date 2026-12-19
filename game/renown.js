(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const ranks=[
    [0,'Knight',1,0],[60,'Baron',2,1],[180,'Count',3,2],
    [400,'Duke',4,3],[800,'King',5,5]
  ].map(([threshold,title,retinueSlots,influence])=>({threshold,title,retinueSlots,influence}));
  const awards={victory:12,heldPlaceDay:2,councilWin:8,quest:15};
  function rank(points){
    return ranks.filter(r=>points>=r.threshold).pop()||ranks[0];
  }
  function earn(points,kind,count=1){
    if(!Number.isSafeInteger(points)||!Number.isSafeInteger(count)||!Object.hasOwn(awards,kind)) throw Error('Invalid award');
    const start=Math.max(points,0);
    const total=Math.min(Number.MAX_SAFE_INTEGER,start+awards[kind]*Math.max(0,count));
    return {points:total,rank:rank(total),events:ranks.filter(r=>r.threshold>start&&r.threshold<=total)
      .map(r=>({kind:'rank-up',title:r.title}))};
  }
  const api={ranks,awards,rank,earn};
  if(typeof window!=='undefined') window.Renown=api;
  if(typeof module!=='undefined') module.exports=api;
})();

