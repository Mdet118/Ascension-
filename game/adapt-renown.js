(function(Renown){
  "use strict";
  function battle(id,b){
    const winner=b.over?.winner;
    if(!['you','foe'].includes(winner)||b.me?.owner!=='you'||!b.foe) return null;
    const won=winner==='you';
    return {id,kind:'battle',confirmed:true,won,lost:won?b.foe:b.me,
      army:b.me,place:b.foe.place,foe:b.foe};
  }
  function award(K,event){
    if(!event?.confirmed||typeof event.id!=='string'||!event.id) return null;
    const ledger=K.renownLedger||{points:0,ids:[]};
    if(ledger.ids.includes(event.id)) return null;
    const won=event.kind==='battle'&&event.won===true&&event.army?.owner==='you'&&
      event.army.id&&event.foe&&event.lost&&(event.lost===event.foe||
        (event.foe.id&&event.foe.id===event.lost.id));
    const council=event.kind==='council'&&event.resolved===true&&event.passed===true&&
      K.playerLordId&&event.proposer===K.playerLordId;
    if(!won&&!council) return null;
    const result=Renown.earn(ledger.points,won?'victory':'councilWin');
    return {id:event.id,renownLedger:{points:result.points,ids:[...ledger.ids,event.id]},
      promotions:result.events,title:result.rank.title};
  }
  const api={battle,award};
  if(typeof window!=="undefined") window.AdaptRenown=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./renown"):window.Renown);
