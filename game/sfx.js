// Call start() directly from a tap handler. No audio nodes are built at import.
// Pitch and timing are musical choices. All mix levels are GUESS values.
(function(root){
  const effects=['sword','arrows','charge','horn','march','impact','building','coin','tap','victory','defeat'];
  const key='ascension-sound';
  let ctx,master,music,timer,next,mode,step,random;
  const usual=0.85;                                             // GUESS: loud enough on a phone speaker
  let volume=usual,muted=false;
  try{
    const prefs=JSON.parse(root.localStorage.getItem(key));
    if(Number.isFinite(prefs?.volume)&&prefs.volume!==0.45) volume=Math.max(0,Math.min(1,prefs.volume));
    muted=prefs?.muted===true;
  }catch{}
  function apply(){
    if(master) master.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,0.015);
    try{root.localStorage.setItem(key,JSON.stringify({volume,muted}));}catch{}
  }
  function setVolume(n){if(Number.isFinite(n)){volume=Math.max(0,Math.min(1,n));apply();}}
  function mute(on=true){muted=!!on;apply();}
  async function start(){
    const Audio=root.AudioContext||root.webkitAudioContext;
    if(!Audio||!ctx&&root.navigator?.userActivation?.isActive===false) return false;
    try{
      if(!ctx){
        // iPhones treat game sound like a ringtone, so the silent switch mutes it. This plays it like music instead. Other browsers ignore it.
        try{if(root.navigator?.audioSession) root.navigator.audioSession.type='playback';}catch{}
        ctx=new Audio();
        master=ctx.createGain();
        master.gain.value=muted?0:volume;
        master.connect(ctx.destination);
      }
      if(ctx.state!=='running') await ctx.resume();
      return ctx.state==='running';
    }catch{return false;}
  }
  function seeded(seed){
    return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  }
  function note(bus,time,hz,duration,level,wave='triangle',end=hz,attack=0.006){
    const source=ctx.createOscillator(),gain=ctx.createGain();
    source.type=wave;
    source.frequency.setValueAtTime(hz,time);
    source.frequency.exponentialRampToValueAtTime(end,time+duration);
    gain.gain.setValueAtTime(0,time);
    gain.gain.linearRampToValueAtTime(level,time+attack);
    gain.gain.exponentialRampToValueAtTime(0.0001,time+duration);
    source.connect(gain).connect(bus);
    source.start(time);
    source.stop(time+duration);
  }
  function play(effect,seed=1){
    if(!ctx||muted||!effects.includes(effect)) return false;
    const rng=seeded(seed),t=ctx.currentTime;
    const hit=(offset,...args)=>note(master,t+offset,...args);
    const drum=at=>hit(at,145,0.32,0.38,'sine',42);
    switch(effect){
      case 'sword':
        for(const hz of [733,1411,2237,3457]) hit(0,hz,0.32+rng()*0.45,0.085,'sine');
        hit(0,320,0.07,0.17,'sawtooth',70);
        break;
      case 'arrows':
        for(let i=0;i<9;i++) hit(i*0.042,1300+rng()*800,0.3,0.045,'sawtooth',210);
        break;
      case 'charge':
        for(let i=0;i<5;i++) for(const offset of [0,0.07,0.14])
          hit(i*0.32+offset,125+rng()*45,0.12,0.10+i*0.04,'triangle',54);
        break;
      case 'horn':
        hit(0,139,1.2,0.28,'triangle',147,0.15);
        hit(0.55,218,1.4,0.26,'triangle',220,0.12);
        break;
      case 'march':for(const at of [0,0.35,0.525,0.7,1.05]) drum(at);break;
      case 'impact':
        drum(0);
        hit(0,90,1.1,0.26,'sawtooth',25);
        for(let i=0;i<15;i++) hit(rng()*0.45,220+rng()*400,0.14,0.055,'square',53);
        break;
      case 'building':drum(0);drum(0.18);hit(0.35,587,0.7,0.22);hit(0.46,880,0.8,0.18);break;
      case 'coin':hit(0,1319,0.24,0.14,'sine');hit(0.08,1976,0.55,0.16,'sine');break;
      case 'tap':hit(0,640,0.09,0.16,'sine',310);break;
      case 'victory':case 'defeat':
        (effect==='victory'?[294,370,440,587]:[294,261,220,147])
          .forEach((hz,i)=>hit(i*0.23,hz,i===3?1.4:0.52,0.23));
        break;
    }
    return true;
  }
  function schedule(){
    if(!music) return;
    const battle=mode==='battle',beat=battle?0.31:0.67;
    // Skip stale audio after a background tab is resumed.
    next=Math.max(next,ctx.currentTime);
    while(next<ctx.currentTime+0.8){
      if(step%8===0){
        note(music,next,73.42,beat*10,0.09,'sine',73.42,0.25);
        note(music,next,110,beat*10,0.055,'sine',110,0.25);
      }
      if(battle&&step%2===0) note(music,next,120,0.23,0.16,'sine',45);
      const scale=battle?[147,156,175,220,233]:[294,330,349,392,440,494,523,587];
      const pitch=scale[Math.floor(random()*scale.length)];
      if(step%4!==3||random()>0.5) note(music,next,pitch,beat*1.7,0.13);
      next+=beat;
      step++;
    }
  }
  function stop(){
    player?.stop();
    if(timer!==undefined) root.clearInterval(timer);
    timer=undefined;
    music?.disconnect();
    music=null;
    mode=null;
  }
  function loop(name,seed=1){
    if(!ctx||!['map','battle'].includes(name)) return false;
    stop();
    mode=name;
    random=seeded(seed);
    next=ctx.currentTime;
    step=0;
    music=ctx.createGain();
    music.connect(master);
    schedule();
    timer=root.setInterval(schedule,250);
    return true;
  }
  // Only the hall launch loads this soundtrack. Keep one shared master for mute.
  function scene(world){
    return !world?'menu':world.battle?'battle':world.inside?'city':'map';
  }
  function soundtrack(audio,bus,load){
    let current=null,generation=0,target=null;
    function retire(old,fade){
      if(!old) return;
      const now=audio.currentTime;
      const volume=old.gain.gain;
      if(volume.cancelAndHoldAtTime) volume.cancelAndHoldAtTime(now);
      else{
        const value=volume.value;
        volume.cancelScheduledValues(now);
        volume.setValueAtTime(value,now);
      }
      volume.linearRampToValueAtTime(0,now+fade);
      old.source.stop(now+fade);
    }
    function stop(){
      generation++;
      target=null;
      retire(current,.04);
      current=null;
    }
    async function select(name){
      if(!['menu','map','city','battle'].includes(name)) throw Error('Unknown scene');
      if(name===target) return;
      const id=++generation;
      target=name;
      if(current?.name===name) return;
      try{
        const buffer=await load(name);
        if(id!==generation) return;
        const source=audio.createBufferSource(),gain=audio.createGain();
        source.buffer=buffer;
        source.loop=true;
        source.connect(gain);
        gain.connect(bus);
        source.onended=()=>{source.disconnect();gain.disconnect();};
        const now=audio.currentTime;
        gain.gain.setValueAtTime(0,now);
        gain.gain.linearRampToValueAtTime(({menu:.6,map:.8,battle:.75,city:1})[name],now+.7);
        source.start(now);
        retire(current,.7);
        current={source,gain,name};
      }catch{
        // Keep an existing cue if a scene is not cached. The caller asks again.
        if(id===generation) target=current?.name||null;
      }
    }
    return {stop,select,playing:()=>current?.name||null};
  }
  let player;
  async function loadTrack(name){
    const url=new URL('audio/'+name+'.mp3?v=crown1',root.location.href).href;
    let cache,response;
    try{
      cache=await root.caches?.open('ascension-crown');
      response=await cache?.match(url);
    }catch{}
    if(!response){
      response=await root.fetch(url);
      if(!response.ok) throw Error('Music unavailable');
      if(cache) cache.put(url,response.clone()).catch(()=>{});
    }
    return ctx.decodeAudioData(await response.arrayBuffer());
  }
  function cue(name){
    if(!ctx||muted) return false;
    if(!player) player=soundtrack(ctx,master,loadTrack);
    player.select(name);
    return true;
  }
  const api={scene,soundtrack,cue,ready:()=>!!ctx,running:()=>ctx?.state==="running",effects,start,play,loop,stop,setVolume,mute,settings:()=>({volume,muted,mode,playing:player?.playing()||null})};
  if(typeof window!=='undefined') window.SFX=api;
  if(typeof module!=='undefined') module.exports=api;
})(globalThis);
