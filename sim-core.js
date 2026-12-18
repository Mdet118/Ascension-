// Simulation core: the part of the game that must not know about screens.
// - ids: stable, never reused, safe to save. Every place, army, squad and commander gets one.
// - clock: one authoritative clock. Real time in, whole work ticks out. Screens only read it.
// - commands: everything the player (or the AI, or later a network player) does goes through
//   dispatch(). A command is plain data. It is checked, applied, and recorded in a log.
// No DOM, no rendering, no wall clock: time is always passed in, so it can run on a server later.
(function(root){
'use strict';

// ---- stable ids -----------------------------------------------------------------------------
// An id is a prefix and a counter: "army-12". Counters only go up, and are part of the saved state.
function createIds(saved){
  const next=Object.assign({},saved||{});
  return {
    make(kind){
      if(!/^[a-z]+$/.test(kind))throw new Error('id kind must be lowercase letters');
      next[kind]=(next[kind]||0)+1;return kind+'-'+next[kind];
    },
    // Make sure ids already in use (from an old save or a loaded world) are never handed out again.
    claim(id){
      const m=/^([a-z]+)-(\d+)$/.exec(String(id));
      if(!m)return false;
      next[m[1]]=Math.max(next[m[1]]||0,+m[2]);return true;
    },
    save(){return Object.assign({},next)},
  };
}

// ---- authoritative clock --------------------------------------------------------------------
// advance(dtMs) adds real time (times speed). It returns how many whole work ticks are now due.
// A single call never adds more than maxFrameMs, so a sleeping phone does not skip ahead;
// catching up after time away is a separate, capped step (catchUp).
function createClock(opts){
  const o=Object.assign({workMs:1000,maxFrameMs:1000,maxTicksPerFrame:12,maxCatchUpTicks:20000},opts||{});
  let acc=0,speed=0,ticks=0;
  return {
    get speed(){return speed},
    get ticks(){return ticks},
    setSpeed(n){speed=Math.max(0,+n||0)},
    advance(dtMs){
      if(!speed)return 0;
      acc+=Math.min(Math.max(0,dtMs),o.maxFrameMs)*speed;
      let due=0;
      while(acc>=o.workMs&&due<o.maxTicksPerFrame){acc-=o.workMs;due++}
      ticks+=due;return due;
    },
    // Time away: work out the ticks that would have happened, but never more than the cap.
    catchUp(awayMs){
      const due=Math.min(o.maxCatchUpTicks,Math.max(0,Math.floor(awayMs/o.workMs)));
      ticks+=due;return {ticks:due,capped:awayMs/o.workMs>o.maxCatchUpTicks};
    },
    reset(){acc=0;ticks=0},
    save(){return {ticks}},
  };
}

// ---- commands -------------------------------------------------------------------------------
// register(type, {check(state,cmd)->string|null, apply(state,cmd)->any}). check returns a reason
// when the command is refused, so the screen can always say why. Refused commands change nothing.
function createCommands(getState,opts){
  const o=Object.assign({logLimit:500},opts||{});
  const handlers=new Map(),log=[];
  const api={
    register(type,h){
      if(handlers.has(type))throw new Error('command already registered: '+type);
      if(typeof h.apply!=='function')throw new Error('command needs apply: '+type);
      handlers.set(type,h);
    },
    has(type){return handlers.has(type)},
    types(){return [...handlers.keys()]},
    // Ask without doing: lets a screen grey out a button and explain why.
    can(cmd){
      const h=handlers.get(cmd&&cmd.type);
      if(!h)return {ok:false,reason:'Unknown command'};
      const why=h.check?h.check(getState(),cmd):null;
      return why?{ok:false,reason:why}:{ok:true};
    },
    dispatch(cmd,meta){
      const verdict=api.can(cmd);
      const entry={type:cmd&&cmd.type,by:(meta&&meta.by)||'player',tick:meta&&meta.tick,ok:verdict.ok};
      if(!verdict.ok){entry.reason=verdict.reason;push(entry);return verdict}
      const result=handlers.get(cmd.type).apply(getState(),cmd);
      push(entry);return {ok:true,result};
    },
    log(){return log.slice()},
  };
  function push(e){log.push(e);if(log.length>o.logLimit)log.shift()}
  return api;
}

const Sim={createIds,createClock,createCommands};
if(typeof module!=='undefined'&&module.exports)module.exports=Sim;else root.Sim=Sim;
})(typeof globalThis!=='undefined'?globalThis:this);
