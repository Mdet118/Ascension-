(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const weather={
   clear:[1,1,1,0.02],rain:[0.78,0.87,0.98,0.2],storm:[0.61,0.68,0.83,0.38],
   snow:[0.94,0.98,1,0.3],fog:[0.88,0.92,0.92,0.62]
  };
  const anchors=[
   [0,0.34,0.41,0.63,0.15,8],[5,0.47,0.48,0.66,0.22,12],
   [7,1,0.73,0.54,0.15,25],[12,1,1,0.96,0.02,76],
   [17,1,0.88,0.71,0.06,32],[19,0.95,0.58,0.45,0.1,16],
   [22,0.42,0.44,0.68,0.14,9],[24,0.34,0.41,0.63,0.15,8]
  ];
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const tables={};
  for(const [kind,w] of Object.entries(weather)){
    tables[kind]=Array.from({length:24},(_,hour)=>{
      const i=anchors.findIndex(a=>a[0]>hour);
      const a=anchors[i-1],b=anchors[i];
      const [,r,g,blue,fog,angle]=mix(a,b,(hour-a[0])/(b[0]-a[0]));
      return [r*w[0],g*w[1],blue*w[2],fog+w[3],angle];
    });
  }
  function sample(kind,time){
    if(!Object.hasOwn(tables,kind)||!Number.isFinite(time)) throw Error('Invalid weather or hour');
    const rows=tables[kind],t=(time%24+24)%24,i=Math.floor(t);
    const [r,g,b,fog,angle]=mix(rows[i],rows[(i+1)%24],t-i);
    return {rgb:[r,g,b],fog,angle};
  }
  const api={tables,sample};
  if(typeof window!=='undefined') window.Atmosphere=api;
  if(typeof module!=='undefined') module.exports=api;
})();

