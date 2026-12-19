(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const kinds=['start','move','capture','build','fight','win','loss','hire','rival','save','exit'];
  function create(cap=256){
    if(!Number.isInteger(cap)||cap<1||cap>4096) throw Error('Invalid capacity');
    const ring=new Array(cap);
    let next=0,size=0;
    function record(tick,kind,value=0){
      if(!kinds.includes(kind)||!Number.isSafeInteger(tick)||tick<0||
         !Number.isInteger(value)||value<0||value>1000000) throw Error('Invalid event');
      ring[next]={tick,kind,value};
      next=(next+1)%cap;
      size=Math.min(size+1,cap);
    }
    function exportText(){
      const lines=['tick\tevent\tvalue'];
      for(let i=0;i<size;i++){
        const e=ring[(next-size+i+cap)%cap];
        lines.push([e.tick,e.kind,e.value].join('\t'));
      }
      return lines.join('\n')+'\n';
    }
    function download(doc){
      const url=URL.createObjectURL(new Blob([exportText()],{type:'text/plain'}));
      const link=doc.createElement('a');
      link.href=url;
      link.download='ascension-playtest.txt';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    return {record,exportText,download,clear(){ring.fill(undefined);size=next=0;}};
  }
  const api={kinds,create};
  if(typeof window!=='undefined') window.Playlog=api;
  if(typeof module!=='undefined') module.exports=api;
})();

