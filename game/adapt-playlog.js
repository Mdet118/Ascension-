(function(Playlog){
  "use strict";
  const stages=['start','order','move','contact','win','capture','build','hire','end'];
  const codes=['start','move','move','rival','win','capture','build','hire','exit'];
  function create(optIn=false){
    const log=Playlog.create(),seen=new Map();
    function record(S,event){
      const i=stages.indexOf(event?.kind);
      if(optIn!==true||i<0||seen.has(event.kind)||seen.has('end')||!event.confirmed) return false;
      if(i&&!seen.has('start')) return false;
      const tick=Math.floor(S.time);
      log.record(tick,codes[i],i);
      seen.set(event.kind,tick);
      return true;
    }
    function summary(){
      return {first:Object.fromEntries(seen),reached:stages.slice(1,-1).filter(k=>seen.has(k)),
        missing:stages.slice(1,-1).filter(k=>!seen.has(k))};
    }
    function exportText(){
      return log.exportText().trimEnd().split('\n').map((row,i)=>{
        if(!i) return 'second\tmilestone';
        const [tick,,index]=row.split('\t');
        return tick+'\t'+stages[index];
      }).join('\n')+'\n';
    }
    return {record,summary,exportText,clear(){seen.clear();log.clear();}};
  }
  const api={stages,create};
  if(typeof window!=="undefined") window.AdaptPlaylog=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./playlog"):window.Playlog);
