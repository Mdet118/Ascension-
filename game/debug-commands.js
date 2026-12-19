(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  function apply(state,command,enabled=false){
    if(enabled!==true) throw Error('Debug disabled');
    const {kind,value,id,x,y,from,to}=command;
    const valid=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
    switch(kind){
      case 'give-gold':
        if(valid(value,1,100000)&&Number.isSafeInteger(state.gold+value)) return {...state,gold:state.gold+value};
        break;
      case 'spawn-army':
        if(typeof id==='string'&&id.length&&!state.armies.some(a=>a.id===id)&&valid(x,0,state.N-1)&&
          valid(y,0,state.N-1)&&valid(value,1,10000))
          return {...state,armies:[...state.armies,{id,x,y,count:value}]};
        break;
      case 'jump-time':
        if(valid(value,1,86400)&&Number.isSafeInteger(state.tick+value)) return {...state,tick:state.tick+value};
        break;
      case 'reveal-map':
        return {...state,seen:Array(state.N*state.N).fill(1)};
      case 'set-opinion':
        if(from!==to&&state.lords.includes(from)&&state.lords.includes(to)&&valid(value,-100,100)){
          const opinions=state.opinions.filter(o=>o.from!==from||o.to!==to);
          return {...state,opinions:[...opinions,{from,to,value}]};
        }
    }
    throw Error('Invalid debug command');
  }
  const api={apply};
  if(typeof window!=='undefined') window.DebugCommands=api;
  if(typeof module!=='undefined') module.exports=api;
})();

