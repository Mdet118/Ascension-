(function(Economy,Sim,City){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  function run(seed=7){
    const k=Economy.newKingdom(),city=City.create('castle',seed);
    city.id='home';
    k.cities.push(city);
    for(const t of city.tiles) if(t.building) t.level=1;
    const cmd=Sim.createCommands(()=>k);
    Economy.install(cmd);
    const order=['Farm','Lumbermill','Quarry','Mine','House','Warehouse','Tavern'];
    const builds=[],hours=[],flags=new Set();
    for(let h=0;h<720;h++){
      const name=order[h],before=Economy.rates(k);
      let cost=0;
      if(name){
        const tile=city.tiles.findIndex(t=>!t.building&&t.terrain==='grass');
        const result=cmd.dispatch({type:'build',city:'home',tile,name});
        if(!result.ok) throw Error(result.reason);
        cost=Object.values(Economy.BUILDINGS[name].cost).reduce((a,b)=>a+b);
      }
      for(let m=0;m<60;m++){
        const rates=Economy.rates(k);
        for(const key of Economy.RES){
          if(k.res[key]+rates[key]/60<0) flags.add(key+' deficit');
          if(k.res[key]>100000) flags.add(key+' runaway');
        }
        Economy.tick(k,60);
      }
      const rates=Economy.rates(k);
      hours.push({rates,stock:{...k.res}});
      if(name){
        const gain=Economy.RES.reduce((v,r)=>v+rates[r]-before[r],0);
        builds.push({name,cost,gain,paybackHours:gain>0?cost/gain:null});
      }
    }
    return {hours,builds,flags:[...flags]};
  }
  const api={run};
  if(typeof window!=='undefined') window.EconomySim=api;
  if(typeof module!=='undefined') module.exports=api;
  if(typeof require!=='undefined'&&require.main===module) console.log(JSON.stringify(run()));
})(typeof module!=='undefined'?require('./../game/economy'):window.Economy, typeof module!=='undefined'?require('./../sim-core'):window.Sim, typeof module!=='undefined'?require('./../slice/city'):window.City);

