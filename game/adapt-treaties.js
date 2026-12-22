(function(Kingdoms,Treaties){
  "use strict";
  function propose(k,kind,day){
    if(k.fallen) throw Error('Fallen realm');
    return Treaties.propose(kind,{id:'you',clan:'you',isRuler:true},{id:k.id,clan:k.id},day);
  }
  function partner(k,other){
    return other?Kingdoms.relBetween(k,other):k.relation;
  }
  function step(k,day,event,actor=k.id){
    const old=k.pact;
    const patch={};
    const before=partner(k);
    let relation=before;
    if(event==='envoy') relation=Kingdoms.sendEnvoy({...k});
    if(event==='war') relation=Kingdoms.declareWar({...k});
    if(old){
      const pact=Treaties.step(old,day,event==='refuse'?'reject':event==='war'?'declare-war':event,actor);
      patch.pact=pact;
      if(pact.status==='active'&&old.status==='pending'){
        const floor={alliance:Kingdoms.ALLY_AT,'trade-pact':Kingdoms.TRADE_AT};
        relation=Math.max(relation,floor[pact.kind]??0);
      }
      if(pact.status==='active'&&event==='war'){
        patch.pact=Treaties.step(pact,day,'attack',actor);
      }
      if(patch.pact.status==='broken'&&old.status==='active')
        relation=Math.max(-100,relation+patch.pact.opinionDelta);
      if(old.status==='active'&&patch.pact.status==='expired'&&old.kind==='alliance')
        relation=Math.min(relation,Kingdoms.ALLY_AT-1);
      patch.truces=(k.truces||[]).filter(id=>id!=='you');
      if(patch.pact.status==='active'&&['truce','peace','alliance'].includes(old.kind)) patch.truces.push('you');
    }
    patch.relation=relation;
    const after={...k,...patch};
    return {patch,status:Kingdoms.statusOf(after),canTrade:Kingdoms.canTrade(after),delta:relation-before};
  }
  const api={propose,partner,step};
  if(typeof window!=="undefined") window.AdaptTreaties=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./kingdoms"):window.Kingdoms, typeof module!=="undefined"?require("./treaties"):window.Treaties);
