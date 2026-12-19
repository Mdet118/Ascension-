// node tools/battle-bench.js [trials] [seed] [optional JSON scenario]
// Example scenario: {"a":{"infantry":100},"b":{"archers":60},"highGround":"a"}
// Length excludes setup. Survivors include routed troops. Routs count squads.
(function(S){
  const types=Object.keys(S.TYPES);
  function army(counts){
    if(!counts||!Object.keys(counts).length||Object.entries(counts).some(([type,n])=>
      !types.includes(type)||!Number.isSafeInteger(n)||n<0)) throw new Error('Invalid army');
    const rows=types.filter(t=>counts[t]).map(type=>({type,count:counts[type]}));
    if(!rows.length) throw new Error('Empty army');
    return rows;
  }
  function run({a,b,highGround=null},trials=10,seed=7){
    if(!Number.isSafeInteger(trials)||trials<1||!['a','b',null].includes(highGround)) throw new RangeError('Invalid scenario');
    const left=army(a),right=army(b);
    const totals={winRateA:0,winRateB:0,timeoutRate:0,seconds:0,survivorsA:0,survivorsB:0,routsA:0,routsB:0};
    for(let i=0;i<trials;i++){
      let state=(seed+i)>>>0;
      const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
      // Mirror alternate trials to expose side bias. Vary deployment, never engine internals.
      const flip=i%2===1,sideA=flip?'foe':'you',sideB=flip?'you':'foe';
      const battle=S.create(flip?right:left,flip?left:right,{w:48,h:32},[],{
        mode:'engage',youX:5+rng()*4,foeX:43-rng()*4,gap:4+rng()*5
      });
      S.setMode(battle,'foe','engage');
      if(highGround){
        const leftHigh=(highGround==='a')!==flip;
        battle.hfn=x=>(x<24)===leftHigh?0.4:0;
      }
      for(let step=0;!battle.over&&step<6240;step++) S.step(battle,0.05);
      if(!battle.over) totals.timeoutRate++;
      else totals[battle.over.winner===sideA?'winRateA':'winRateB']++;
      totals.seconds+=battle.t;
      totals.survivorsA+=S.total(battle,sideA);
      totals.survivorsB+=S.total(battle,sideB);
      for(const q of battle.squads) if(q.routed) totals[q.side===sideA?'routsA':'routsB']++;
    }
    for(const k in totals) totals[k]/=trials;
    return totals;
  }
  function matrix(trials=10,seed=7){
    const mix={infantry:40,archers:30,cavalry:30};
    const cases=[{name:'Equal mixed',a:mix,b:mix}];
    for(const a of types) for(const b of types) cases.push({name:a+' vs '+b,a:{[a]:100},b:{[b]:100}});
    cases.push({name:'2 to 1',a:{infantry:80,archers:60,cavalry:60},b:mix},
      {name:'A on heights',a:mix,b:mix,highGround:'a'});
    return cases.map(c=>({name:c.name,...run(c,trials,seed)}));
  }
  const api={run,matrix};
  if(typeof window!=='undefined') window.BattleBench=api;
  if(typeof module!=='undefined'){
    module.exports=api;
    if(require.main===module){
      const [n='10',seed='7',scenario]=process.argv.slice(2);
      console.table(scenario?[run(JSON.parse(scenario),+n,+seed)]:matrix(+n,+seed));
    }
  }
})(typeof module!=='undefined'?require('../slice/squads'):window.Squads);
