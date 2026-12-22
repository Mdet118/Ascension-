(function(T,Places,Kingdoms,BattleBench,E,C,City,Sim){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  function run(seed=7){
    const N=192,w=T.generate(seed,N);
  function find(biome,near,rad){let best=null,bd=1e9;
    for(let i=0;i<N*N;i++)if(T.NAMES[w.biome[i]]===biome){const x=i%N,y=(i/N)|0,d=Math.hypot(x-near.x,y-near.y);if(d>=rad&&d<bd){bd=d;best={x,y}}}
    return best}
  // find a spot near a target that keeps its distance from the places already chosen (a camp keeps further away)
  function findSpaced(biome,near,rad,kind,chosen){let best=null,bd=1e9;
    for(let i=0;i<N*N;i++)if(T.NAMES[w.biome[i]]===biome){const x=i%N,y=(i/N)|0,d=Math.hypot(x-near.x,y-near.y);if(d>=rad&&d<bd&&!Places.tooClose(chosen,x,y,kind)){bd=d;best={x,y}}}
    return best||find(biome,near,rad)}
  const chosen=[];const pick=(biome,near,rad,kind)=>{const p=findSpaced(biome,near,rad,kind,chosen);chosen.push({x:p.x,y:p.y,kind});return p};
  const castle=pick('plains',{x:N*.35,y:N*.55},0,'castle'),village=pick('plains',{x:N*.6,y:N*.48},10,'village'),hub=pick('plains',{x:N*.2,y:N*.32},0,'hub'),
    town=pick('plains',{x:N*.76,y:N*.3},0,'town'),village2=pick('plains',{x:N*.58,y:N*.7},0,'village'),camp=pick('forest',{x:N*.42,y:N*.8},0,'camp');
  T.connect(w,castle,village);T.connect(w,castle,camp);T.connect(w,castle,hub);T.connect(w,castle,town);T.connect(w,castle,village2);
    const rivals=Kingdoms.generate(w,T,castle,chosen,seed).places;
    const start={x:castle.x+4,y:castle.y+3};
    function march(a,b){
      const path=T.findPath(w,a,b);
      return path?.length?T.travelTime(w,path,0.9).seconds:Infinity;
    }
    const fight=march(start,town);
    const battle=BattleBench.run({a:{infantry:84,archers:66,cavalry:50},
      b:{infantry:Places.init({kind:'town'}).garrison}},1,seed);
    const captured=battle.winRateA?fight+battle.seconds:Infinity;
    const contact=captured+Math.min(...rivals.map(p=>march(town,p)));
    const k=E.newKingdom(),city=City.create('castle',castle.x*31+castle.y*17);
    k.seed=seed;
    k.fielded=200;
    k.hired=[C.POOL[0][0]];
    city.id='home';
    k.cities.push(city);
    const cmds=Sim.createCommands(()=>k);
    E.install(cmds);
    C.install(cmds);
    const tile=city.tiles.findIndex(t=>!t.building&&t.terrain==='grass');
    if(!cmds.dispatch({type:'build',name:'Tavern',city:'home',tile}).ok) throw Error('Tavern blocked');
    let hire=null;
    for(let t=10;t<=7200;t+=10){
      E.tick(k,10);
      if(hire===null&&C.offers(k).some(set=>set.names.some(name=>cmds.dispatch({type:'hire',name}).ok))) hire=t;
    }
    const times={firstCommander:0,firstHire:hire,firstFight:fight,firstTown:captured,firstRival:contact};
    for(const key in times) if(times[key]>7200) times[key]=null;
    const slow=Object.keys(times).filter(k=>times[k]===null||times[k]>(k==='firstFight'?600:3600));
    return {seconds:times,slow};
  }
  const api={run};
  if(typeof window!=='undefined') window.PacingBench=api;
  if(typeof module!=='undefined') module.exports=api;
  if(typeof require!=='undefined'&&require.main===module) console.log(JSON.stringify(run()));
})(typeof module!=='undefined'?require('./../slice/terrain'):window.Terrain, typeof module!=='undefined'?require('./../slice/places'):window.Places, typeof module!=='undefined'?require('./../game/kingdoms'):window.Kingdoms, typeof module!=='undefined'?require('./battle-bench'):window.BattleBench, typeof module!=='undefined'?require('./../game/economy'):window.Economy, typeof module!=='undefined'?require('./../game/commanders'):window.Commanders, typeof module!=='undefined'?require('./../slice/city'):window.City, typeof module!=='undefined'?require('./../sim-core'):window.Sim);
