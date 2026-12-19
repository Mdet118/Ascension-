(function(Terrain,Opinions,Lore,Squads){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  function run(seed,clock){
    const rows=[];
    function measure(name,fn){
      const t=clock();
      fn();
      rows.push({name,ms:clock()-t});
    }
    for(const n of [192,384]) measure('Terrain '+n+' × '+n,()=>Terrain.generate(seed,n));
    const s=Opinions.create(Lore);
    measure('10,000 opinion updates',()=>{
      for(let i=0;i<10000;i++) Opinions.event(s,Lore.lords[i%192].id,Lore.lords[(i+1)%192].id,'gift');
    });
    const team=[{type:'infantry',count:100}];
    measure('2,000 squad ticks',()=>{
      let b;
      for(let i=0;i<2000;i++){
        if(!b||b.over){b=Squads.create(team,team);b.setup=0;}
        Squads.step(b,0.05);
      }
    });
    return rows;
  }
  const api={run};
  if(typeof window!=='undefined') window.PerfBudget=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./../slice/terrain'):window.Terrain, typeof module!=='undefined'?require('./opinions'):window.Opinions, typeof module!=='undefined'?require('./lore'):window.Lore, typeof module!=='undefined'?require('./../slice/squads'):window.Squads);

