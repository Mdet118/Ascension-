(function(E,City,Sim,Battle){
  // GUESS: equal resource weights, 200 troops and a 24-hour static castle.
  function fights(){
    const budget=Object.values(E.trainCost('infantry',100)).reduce((x,y)=>x+y);
    return [.5,1,2].map(cost=>{
      const unit=Object.values(E.trainCost('infantry',1)).reduce((x,y)=>x+y)*cost;
      const count=Math.floor(budget/unit);
      const r=Battle.run({a:{infantry:count},b:{infantry:100}},10,7);
      return {cost,count,wins:r.winRateA,seconds:+r.seconds.toFixed(2),timeouts:r.timeoutRate};
    });
  }
  function run(){
    const baseline=Sim.run(7).hours[23].stock;
    const economy=[];
    for(const tax of [.1,.3,.6]) for(const upkeep of [.5,1,2]){
      const k=E.newKingdom(),city=City.create('castle',7);
      k.cities.push(city);
      k.tax=tax;
      // Equivalent multiplier because rates charges linear upkeep per soldier.
      k.fielded=200*upkeep;
      const rates=E.rates(k);
      let deficit=null;
      for(let h=1;h<=24;h++){
        if(!deficit) deficit=E.RES.find(r=>k.res[r]+rates[r]<0)||null;
        E.tick(k,3600);
      }
      economy.push({tax,upkeep,food:+rates.food.toFixed(2),gold:+rates.gold.toFixed(2),deficit});
    }
    return {baseline,economy,fights:fights()};
  }
  if(typeof window!=='undefined') window.BalanceSweep={run,fights};
  if(typeof module!=='undefined'){
    module.exports={run,fights};
    if(require.main===module) console.log(JSON.stringify(run()));
  }
})(typeof module!=='undefined'?require('../game/economy'):window.Economy,
   typeof module!=='undefined'?require('../slice/city'):window.City,
   typeof module!=='undefined'?require('./economy-sim'):window.EconomySim,
   typeof module!=='undefined'?require('./battle-bench'):window.BattleBench);
