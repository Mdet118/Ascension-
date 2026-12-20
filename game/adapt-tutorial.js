(function(Commanders){
  "use strict";
  function quote(K,name){
    const entry=Commanders.entryOf(name);
    if(!entry||entry[1]!=='Common'||K.tutorialHireUsed||K.hired?.length!==1||
      !Commanders.tavernTier(K)||!Commanders.offers(K).some(o=>o.names.includes(name))) return null;
    const price=Commanders.RARITY.Common.cost;
    const cost=Math.min(price,250); // GUESS
    return {cost,credit:price-cost};
  }
  function hire(K,cmds,name){
    const offer=quote(K,name);
    if(!offer||K.res.gold<offer.cost) return {ok:false};
    const before=K.res.gold;
    K.res.gold+=offer.credit;
    try{
      const r=cmds.dispatch({type:'hire',name});
      if(r.ok) K.tutorialHireUsed=true;
      return r;
    }finally{
      if(!K.tutorialHireUsed) K.res.gold=before;
    }
  }
  const api={quote,hire};
  if(typeof window!=="undefined") window.AdaptTutorial=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./commanders"):window.Commanders);
