// Call start() directly from a tap handler. No audio nodes are built at import.
// Pitch and timing are musical choices. All mix levels are GUESS values.
(function(root){
  const effects=['sword','arrows','charge','horn','march','impact','building','coin','tap','victory','defeat','clash','hooves','thud','crash','patter','loose','shields','shout','flank','thunder','drizzle'];
  const key='ascension-sound';
  let ctx,master,musicBus,fxBus,music,timer,next,mode,step,random;
  const usual=0.85;                                             // GUESS: loud enough on a phone speaker
  let volume=usual,muted=false;const parts={music:1,effects:1};
  try{
    const prefs=JSON.parse(root.localStorage.getItem(key));
    if(Number.isFinite(prefs?.volume)&&prefs.volume!==0.45) volume=Math.max(0,Math.min(1,prefs.volume));
    muted=prefs?.muted===true;
    for(const k in parts) if(Number.isFinite(prefs?.[k])) parts[k]=Math.max(0,Math.min(1,prefs[k]));
  }catch{}
  function apply(){
    if(master) master.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,0.015);
    try{root.localStorage.setItem(key,JSON.stringify({volume,muted,...parts}));}catch{}
  }
  function setVolume(n){if(Number.isFinite(n)){volume=Math.max(0,Math.min(1,n));apply();}}
  // music and effects each have their own knob, under the one for everything
  function setPart(k,n){if(!(k in parts)||!Number.isFinite(n)) return;parts[k]=Math.max(0,Math.min(1,n));const b=k==='music'?musicBus:fxBus;if(b) b.gain.setTargetAtTime(k==='music'?bed():parts[k],ctx.currentTime,0.03);apply();}
  const bed=()=>parts.music*api.under;                            // a page with many small sounds keeps its music further back
  function mute(on=true){muted=!!on;apply();}
  async function start(){
    const Audio=root.AudioContext||root.webkitAudioContext;
    if(!Audio||!ctx&&root.navigator?.userActivation?.isActive===false) return false;
    try{
      if(ctx&&stuck) forget();
      if(!ctx){
        // iPhones treat game sound like a ringtone, so the silent switch mutes it. This plays it like music instead. Other browsers ignore it.
        try{if(root.navigator?.audioSession) root.navigator.audioSession.type='playback';}catch{}
        ctx=new Audio();
        master=ctx.createGain();
        master.gain.value=muted?0:volume;
        master.connect(ctx.destination);
        musicBus=ctx.createGain();musicBus.gain.value=bed();musicBus.connect(master);fxBus=ctx.createGain();fxBus.gain.value=parts.effects;fxBus.connect(master);
      }
      // after a call an iPhone may never answer this, so do not wait for ever: the next touch asks again
      if(ctx.state!=='running') await Promise.race([ctx.resume(),new Promise(ok=>root.setTimeout(ok,1200))]);
      watch();
      return ctx.state==='running';
    }catch{return false;}
  }
  // Now and then an iPhone says the sound runs after a call or the lock screen, but its clock stands still and nothing is heard.
  // Then the whole desk is thrown away, and the next touch builds a new one.
  let stuck=false,watching=false;
  function watch(){
    if(watching||!ctx||ctx.state!=='running') return;
    watching=true;const c=ctx,was=c.currentTime;
    root.setTimeout(()=>{watching=false;if(c===ctx&&c.state==='running'&&!root.document?.hidden&&c.currentTime===was) stuck=true;},700);
  }
  function forget(){
    const old=ctx;stuck=false;try{stop();}catch{}
    ctx=null;player=undefined;master=musicBus=fxBus=null;hiss=null;halls.clear();decoded=[];talk=null;
    try{old.close();}catch{}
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
  // Battle sounds are made of shaped noise: steel, hooves, wood, falling arrows. gain: how near and how many.
  let hiss;
  function burst(bus,time,hz,q,duration,level,type='bandpass',end=hz){
    if(!hiss){hiss=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=hiss.getChannelData(0),r=seeded(7);for(let i=0;i<d.length;i++) d[i]=r()*2-1;}
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=hiss;source.loop=true;filter.type=type;filter.Q.value=q;
    filter.frequency.setValueAtTime(hz,time);filter.frequency.exponentialRampToValueAtTime(end,time+duration);
    gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(level,time+Math.min(.012,duration/4));gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
    source.connect(filter).connect(gain).connect(bus);source.start(time,(hz*.0137)%.7);source.stop(time+duration+.02);
  }
  function battle(effect,rng,t,gain){
    const bus=ctx.createGain();bus.gain.value=Math.max(0,Math.min(1,gain));bus.connect(fxBus);root.setTimeout(()=>bus.disconnect(),3500);
    if(effect==='clash'){const f=1500+rng()*1900;burst(bus,t,f*1.4,3,.05,.32);for(const m of [1,1.47,2.09]) note(bus,t,f*m,.12+rng()*.2,.035,'sine');}
    else if(effect==='hooves') for(let i=0;i<3;i++){const at=t+i*.062+rng()*.015;burst(bus,at,190+rng()*90,1.4,.07,.5,'lowpass',80);note(bus,at,84+rng()*20,.06,.16,'sine',46);}
    else if(effect==='thud'){burst(bus,t,420,.8,.12,.5,'lowpass',90);note(bus,t,110,.16,.3,'sine',42);}
    else if(effect==='crash'){note(bus,t,95,.5,.55,'sine',28);burst(bus,t,900,.6,.35,.6,'lowpass',110);for(let i=0;i<7;i++){const at=t+rng()*.38;burst(bus,at,700+rng()*2600,4,.06,.28);note(bus,at,900+rng()*2200,.18,.03,'sine');}}
    else if(effect==='thunder'){burst(bus,t,240,.5,2.6,.8,'lowpass',46);note(bus,t,62,2.2,.4,'sine',26);for(let i=0;i<6;i++)burst(bus,t+.1+rng()*1.6,110+rng()*170,.8,.5,.4,'lowpass',50);}
    else if(effect==='drizzle'){burst(bus,t,5200+rng()*1400,.5,.62,.5,'bandpass',4200);burst(bus,t+.1,1900,.6,.6,.18,'bandpass',1500);}
    else if(effect==='loose'){for(let i=0;i<5;i++){const at=t+i*.035+rng()*.02;note(bus,at,210+rng()*60,.09,.09,'triangle',120);}burst(bus,t+.05,2600,1.2,.75,.16,'bandpass',900);}
    else if(effect==='patter') for(let i=0;i<14;i++) burst(bus,t+rng()*.42,500+rng()*900,2.2,.045,.32);
    else if(effect==='shields') for(let i=0;i<4;i++){const at=t+i*.05+rng()*.03;burst(bus,at,340+rng()*160,2,.09,.5);note(bus,at,170,.08,.15,'triangle',90);}
    else for(let i=0;i<5;i++){const at=t+rng()*.09,f=150+rng()*90;note(bus,at,f,.55,.05,'sawtooth',f*.72,.06);burst(bus,at,700+rng()*500,3,.5,.07);}
  }
  function play(effect,seed=1,gain=1){
    if(!ctx||muted||!effects.includes(effect)) return false;
    const rng=seeded(seed),t=ctx.currentTime;
    if(effects.indexOf(effect)>10){battle(effect,rng,t,gain);return true;}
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
      case 'flank':hit(0,96,0.24,0.34,'triangle',58);hit(0.05,294,0.18,0.17,'triangle');hit(0.18,392,0.42,0.20,'triangle');break;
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
  // Seconds per beat and per bar of each piece: a change of scene lands on a beat, and a piece you come back to goes on from the start of a bar.
  const TRACKS={
    menu:{beat:60/76,bar:240/76,gain:.8,length:24*240/76},
    map:{beat:60/92,bar:120/92,gain:.85,length:48*120/92},
    city:{beat:60/108,bar:180/108,gain:.9,length:40*180/108},
    battle:{beat:60/138,bar:240/138,gain:.85,length:44*240/138},
    victory:{beat:60/84,bar:240/84,gain:.8,once:13.4},              // once: seconds before the next scene may come in
    defeat:{beat:60/58,bar:240/58,gain:.9,once:15}
  };
  const KEEP=300;                                                  // GUESS: after five minutes away a piece starts again
  function soundtrack(audio,bus,load){
    let current=null,generation=0,target=null,after=null;
    const places={};                                               // where each piece was when you left it
    // Every voice has two volume knobs, one that only opens and one that only closes, so a change in the middle of a change cannot click.
    function curve(knob,from,at,seconds){
      const n=33,values=new Float32Array(n);
      for(let i=0;i<n;i++){const x=i/(n-1)*Math.PI/2;values[i]=from?Math.cos(x):Math.sin(x);}
      values[n-1]=from?0:1;
      knob.setValueAtTime(values[0],Math.max(audio.currentTime,at-.001));
      knob.setValueCurveAtTime(values,at,seconds);
    }
    function position(v,at){return v.length?(v.offset+Math.max(0,at-v.began))%v.length:0;}
    function retire(old,at,seconds){
      if(!old||old.leaving) return;
      old.leaving=true;
      if(!TRACKS[old.name].once) places[old.name]={at:position(old,at),left:at};
      curve(old.out.gain,true,at,seconds);
      old.source.stop(at+seconds+.02);
    }
    function stop(){
      generation++;
      target=after=null;
      retire(current,audio.currentTime+.005,.04);
      current=null;
    }
    // True while a win or a loss is still loading or still to be heard.
    function holding(){
      if(target&&TRACKS[target].once&&current?.name!==target) return true;
      return !!current&&!!TRACKS[current.name].once&&audio.currentTime<current.free;
    }
    async function select(name){
      const track=TRACKS[name];
      if(!track) throw Error('Unknown scene');
      // A win or a loss is heard first; the next scene waits for it. A new battle does not wait.
      if(holding()&&!track.once&&name!=='battle'){after=name;return;}
      after=null;
      if(name===target) return;
      const id=++generation;
      target=name;
      if(current?.name===name) return;
      try{
        const buffer=await load(name);
        if(id!==generation) return;
        const now=audio.currentTime+.03,old=current,was=old&&TRACKS[old.name];
        // Wait for the next beat of what is playing.
        const at=old?now+(was.beat-Math.max(0,position(old,now))%was.beat)%was.beat:now;
        const fight=name==='battle'||track.once,left=places[name];
        const offset=track.once||name==='battle'||name==='menu'||!left||at-left.left>KEEP?0:Math.floor(left.at/track.bar+.001)*track.bar%track.length;
        const source=audio.createBufferSource(),level=audio.createGain(),into=audio.createGain(),out=audio.createGain();
        source.buffer=buffer;
        // Some phones leave the silence an MP3 begins with (1105 samples). Loop around it.
        const pad=track.length&&buffer.duration>track.length+.01?.02506:0;
        source.loop=!track.once;
        if(pad){source.loopStart=pad;source.loopEnd=pad+track.length;}
        level.gain.setValueAtTime(track.gain,now);
        source.connect(into);into.connect(out);out.connect(level);level.connect(bus);
        source.onended=()=>{source.disconnect();into.disconnect();out.disconnect();level.disconnect();if(current?.source===source){current=null;target=null;}};
        curve(into.gain,false,at,fight?.03:old?1.8:.7);
        source.start(at,pad+offset);
        retire(old,at,fight?.7:1.8);
        current={source,out,name,began:at,offset,length:track.length||0,free:at+(track.once||0)};
      }catch{
        // Keep an existing cue if a scene is not cached. The caller asks again.
        if(id===generation) target=current?.name||null;
      }
    }
    // Call often: brings in the scene that waited for a win or a loss to be heard.
    function tick(){if(after&&!holding()){const name=after;select(name);}}
    return {stop,select,tick,playing:()=>current?.name||null};
  }
  let player;
  const HOME=root.document?.currentScript?.src||root.location?.href||'';     // the music lies beside this file, whichever page asks
  const NAMES=Object.keys(TRACKS),fileOf=name=>new URL('audio/'+name+'.mp3?v=road1',HOME).href;
  let decoded=[],fetched=false;                                    // only the last two pieces stay unpacked: each takes about 25 MB of memory
  async function fileBytes(name){
    const url=fileOf(name);
    let cache,response;
    try{
      cache=await root.caches?.open('ascension-road');
      response=await cache?.match(url);
    }catch{}
    if(!response){
      response=await root.fetch(url);
      if(!response.ok) throw Error('Music unavailable');
      if(cache) cache.put(url,response.clone()).catch(()=>{});
    }
    return response.arrayBuffer();
  }
  async function loadTrack(name){
    const known=decoded.find(d=>d.name===name);
    const buffer=known?known.buffer:await ctx.decodeAudioData(await fileBytes(name));
    decoded=[{name,buffer},...decoded.filter(d=>d.name!==name)].slice(0,2);
    return buffer;
  }
  // The nobles' own voices, recorded by tools/voice. One small file for each clan (lord-voices.js knows who speaks where in it). The music steps back while one speaks.
  const halls=new Map();let talk=null;
  function voiceFile(clan){
    if(!halls.has(clan)){
      const job=fileBytes('voice-'+clan).then(b=>ctx.decodeAudioData(b));
      halls.set(clan,job);
      job.catch(()=>halls.delete(clan));
      if(halls.size>3) halls.delete(halls.keys().next().value);
    }
    return halls.get(clan);
  }
  function duck(on){if(musicBus) musicBus.gain.setTargetAtTime(bed()*(on?.35:1),ctx.currentTime,on?.08:.5);}
  function hush(){
    if(!talk) return;
    const t=talk;talk=null;duck(false);
    try{t.gain.gain.setTargetAtTime(0,ctx.currentTime,.02);t.source.stop(ctx.currentTime+.12);}catch{}
  }
  // begins: called when the voice is really heard; ends: when it is over, not when it was cut off
  async function speak(clan,at,seconds,begins,ends){
    hush();
    const turn=speak.turn=(speak.turn||0)+1;
    if(muted||!await start()) return false;
    let buffer;
    try{buffer=await voiceFile(clan);}catch{return false;}
    if(turn!==speak.turn||muted||root.document?.hidden) return false;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;gain.gain.value=1.25;
    source.connect(gain);gain.connect(fxBus);
    const mine=talk={source,gain};
    source.onended=()=>{if(talk===mine){talk=null;duck(false);ends?.();}};
    duck(true);
    source.start(0,at,seconds);
    begins?.();
    return true;
  }
  const quiet=()=>{speak.turn=(speak.turn||0)+1;hush();};
  // Once the game itself plays, fetch the other pieces one by one, so a battle does not wait for a download.
  async function fetchAll(){
    if(fetched||!root.caches) return;
    fetched=true;
    try{root.caches.delete('ascension-crown');}catch{}
    for(const name of NAMES) try{await fileBytes(name);}catch{fetched=false;return;}
  }
  function cue(name){
    if(!ctx||muted) return false;
    if(!player) player=soundtrack(ctx,musicBus,loadTrack);
    player.select(name);
    if(name!=='menu'&&!api.lean) setTimeout(fetchAll,20000);                 // the map and the town come first
    return true;
  }
  const api={under:1,lean:false,desk:()=>ctx&&{ctx,out:fxBus},speak,quiet,scene,soundtrack,cue,tick:()=>player?.tick(),ready:()=>!!ctx,running:()=>ctx?.state==="running"&&!stuck,effects,start,play,loop,stop,setVolume,setPart,mute,settings:()=>({volume,muted,...parts,mode,playing:player?.playing()||null})};
  if(typeof window!=='undefined') window.SFX=api;
  if(typeof module!=='undefined') module.exports=api;
})(globalThis);
