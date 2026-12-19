(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const ranks=['green','trained','veteran','elite'];
  const thresholds=[0,30,90,180];
  function stats(value){
    if(!Number.isFinite(value)) throw Error('Invalid XP');
    const xp=Math.min(180,Math.max(0,Math.floor(value)));
    const i=thresholds.filter(t=>xp>=t).length-1;
    return {xp,rank:ranks[i],attack:1+i*0.05,defence:1+i*0.04,morale:1+i*0.08,upkeep:1+i*0.15};
  }
  function award(squad,{victory=false,objectives=0}={}){
    const living=squad.filter(u=>u.hp>0);
    const pool=living.reduce((sum,u)=>sum+Math.max(0,u.kills||0)*4,Math.max(0,objectives)*10);
    const share=Math.floor(pool/Math.max(1,living.length));
    return squad.map(u=>u.hp>0?{...u,xp:stats((u.xp||0)+share+(victory?8:2)).xp}:u);
  }
  const api={stats,award,ranks,thresholds};
  if(typeof window!=='undefined') window.Veterancy=api;
  if(typeof module!=='undefined') module.exports=api;
})();

