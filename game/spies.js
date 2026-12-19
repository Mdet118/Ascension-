(function(Dialogue){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const risk={reveal:0.1,steal:0.25,sabotage:0.35,rumour:0.15};
  function odds(kind,skill,security){
    if(!Object.hasOwn(risk,kind)||![skill,security].every(Number.isFinite)) throw Error('Invalid mission');
    return Math.min(0.95,Math.max(0.05,risk[kind]+(security-skill)*0.05));
  }
  function send({kind,skill,target,topic},rng){
    const chance=odds(kind,skill,target.security);
    if(!target.id||!['lord','place'].includes(target.type)||typeof rng!=='function'||
      (kind==='rumour'&&!Object.hasOwn(Dialogue.gossip,topic))) throw Error('Invalid target or topic');
    if(rng()<chance) return {target:target.id,captured:true,opinionDelta:-25};
    const effects={reveal:()=>({garrison:target.garrison}),
      steal:()=>({transferGold:Math.max(0,Math.min(30,target.gold||0))}),
      sabotage:()=>({supplyDelayDays:2}),
      rumour:()=>({line:Dialogue.pick('gossip',null,{topic},rng),reputation:-5})};
    return {target:target.id,captured:false,opinionDelta:0,effect:effects[kind]()};
  }
  const api={risk,odds,send};
  if(typeof window!=='undefined') window.Spies=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./dialogue'):window.Dialogue);

