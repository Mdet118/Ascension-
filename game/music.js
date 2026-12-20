(function(SoundMap){
  "use strict";
  const patterns={
    map:[.62,146.83,[0,7,10,12,7,5,3,7,0,3,5,10,7,3,2,0]],
    city:[.43,196,[0,4,7,9,7,4,2,7,5,9,12,7,4,2,0,7]],
    battle:[.25,110,[0,0,7,0,3,0,7,10,0,0,5,0,7,8,7,3]],
    victory:[.34,220,[0,4,7,12,11,7,9,12,14,16,14,12,7,4,7,0]]
  };
  function score(kind){
    if(!Object.hasOwn(patterns,kind)) throw Error('Unknown score');
    const [beat,root,steps]=patterns[kind];
    return {duration:beat*steps.length,notes:steps.map((step,i)=>({
      at:i*beat,hz:root*2**(step/12),length:beat*0.96,drone:root/2,accent:i%4===0
    }))};
  }
  function start(ctx,kind,settings={}){
    const {duration,notes}=score(kind);
    const buffer=ctx.createBuffer(1,Math.round(duration*ctx.sampleRate),ctx.sampleRate);
    const data=buffer.getChannelData(0);
    for(const n of notes){
      const offset=Math.round(n.at*ctx.sampleRate);
      for(let j=0;j<n.length*ctx.sampleRate;j++){
        const t=j/ctx.sampleRate,u=t/n.length,phase=2*Math.PI*t;
        const pluck=Math.sin(phase*n.hz)+0.24*Math.sin(phase*n.hz*2);
        const bed=Math.sin(phase*n.drone);
        const drum=kind==='battle'&&n.accent?Math.sin(phase*(90-120*t))*Math.exp(-15*t):0;
        data[offset+j]=Math.min(1,t*110)*(1-u)*(0.35*pluck+0.18*bed+0.32*drum);
      }
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    function mix(prefs){
      const m={...SoundMap.mix,...prefs};
      gain.gain.value=m.muted?0:Math.min(1,Math.max(0,m.master*m.music));
    }
    mix(settings);
    source.buffer=buffer;
    source.loop=true;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    return {mix,stop(){source.stop();source.disconnect();gain.disconnect();}};
  }
  const api={score,start};
  if(typeof window!=="undefined") window.Music=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./sound-map"):window.SoundMap);
