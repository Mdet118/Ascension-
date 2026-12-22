(function(Achievements){
  "use strict";
  function watch(S,K,e){
    const events=new Set();
    const emit=kind=>events.add(kind);
    if(!e?.confirmed) return {unlocked:[],patch:{}};
    if(e.kind==='battle'&&e.won&&e.army?.owner==='you'&&e.foe){
      emit('battle-won');
      if(e.siege||['town','castle'].includes(e.place?.kind)) emit('siege-won');
      if(e.place?.kind==='den') emit('den-cleared');
      if(e.place?.kind==='camp') emit('bandits-beaten');
    }
    if(e.kind==='capture'){
      const p=S.places.find(p=>p.id===e.place?.id&&p.owner==='you');
      if(p) emit(p.kind+'-taken');
    }
    if(e.kind==='council'&&e.resolved&&e.passed){
      if(e.proposer&&e.proposer===K.playerLordId) emit('motion-passed');
      if(e.votes?.length&&e.votes.every(v=>v.yes)) emit('unanimous-vote');
    }
    if(e.kind==='move') emit('army-moved');
    if(e.kind==='hire') emit('commander-hired');
    if(e.kind==='win') emit('battle-won');
    if(e.kind==='build'&&typeof e.building==='string') emit(e.building.toLowerCase()+'-built');
    if(e.kind==='milestone') emit(e.event);
    const earned=K.earned||[];
    const unlocked=Achievements.evaluate({events:[...events],earned});
    return {unlocked,patch:{earned:[...earned,...unlocked.map(a=>a.id)]}};
  }
  const api={watch};
  if(typeof window!=="undefined") window.AdaptAchievements=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./achievements"):window.Achievements);
