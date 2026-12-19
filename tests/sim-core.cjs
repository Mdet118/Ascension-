// Simulation core: stable ids, one authoritative clock, commands that are checked and logged.
const assert=require('node:assert/strict');
const Sim=require('../sim-core.js');

// ---- ids
{
  const ids=Sim.createIds();
  assert.equal(ids.make('army'),'army-1');
  assert.equal(ids.make('army'),'army-2');
  assert.equal(ids.make('squad'),'squad-1');
  const saved=ids.save(),again=Sim.createIds(saved);
  assert.equal(again.make('army'),'army-3','a loaded save keeps counting where it stopped');
  again.claim('army-40');assert.equal(again.make('army'),'army-41','claimed ids are never reused');
  assert.equal(again.claim('not an id'),false);
  assert.throws(()=>ids.make('Bad Kind'));
  const seen=new Set();for(let i=0;i<500;i++){const id=ids.make('place');assert(!seen.has(id));seen.add(id)}
}

// ---- clock
{
  const c=Sim.createClock({workMs:1000});
  assert.equal(c.advance(5000),0,'paused clock never ticks');
  c.setSpeed(1);
  assert.equal(c.advance(400),0);assert.equal(c.advance(600),1,'time adds up across frames');
  assert.equal(c.advance(99999),1,'one frame never adds more than maxFrameMs (a sleeping phone does not skip ahead)');
  c.setSpeed(3);assert.equal(c.advance(1000),3,'speed multiplies real time');
  c.setSpeed(-4);assert.equal(c.speed,0,'speed never goes negative');
  const big=Sim.createClock({workMs:1000,maxFrameMs:1e9,maxTicksPerFrame:12});big.setSpeed(1);
  assert.equal(big.advance(1e6),12,'a frame never runs more than maxTicksPerFrame');
  const away=Sim.createClock({workMs:1000,maxCatchUpTicks:100});
  assert.deepEqual(away.catchUp(50*1000),{ticks:50,capped:false});
  assert.deepEqual(away.catchUp(10*3600*1000),{ticks:100,capped:true},'catch-up after time away is capped');
  assert.equal(away.ticks,150);
  assert.equal(away.catchUp(-5).ticks,0,'negative time away does nothing');
  const same1=Sim.createClock(),same2=Sim.createClock();same1.setSpeed(1);same2.setSpeed(1);
  let a=0,b=0;for(let i=0;i<100;i++){a+=same1.advance(130);b+=same2.advance(130)}
  assert.equal(a,b,'the same inputs always give the same ticks');
}

// ---- commands
{
  const state={gold:100,orders:[]};
  const cmds=Sim.createCommands(()=>state);
  cmds.register('spend',{
    check:(s,c)=>c.amount>s.gold?'Not enough gold':null,
    apply:(s,c)=>{s.gold-=c.amount;return s.gold},
  });
  cmds.register('order',{apply:(s,c)=>{s.orders.push(c.to);return s.orders.length}});
  assert.throws(()=>cmds.register('spend',{apply(){}}),/already registered/);
  assert.throws(()=>cmds.register('bad',{}),/needs apply/);
  assert.deepEqual(cmds.types().sort(),['order','spend']);

  assert.deepEqual(cmds.can({type:'spend',amount:30}),{ok:true});
  assert.equal(state.gold,100,'can() never changes the state');
  const ok=cmds.dispatch({type:'spend',amount:30},{tick:7});
  assert.deepEqual(ok,{ok:true,result:70});assert.equal(state.gold,70);
  const no=cmds.dispatch({type:'spend',amount:500},{by:'ai-2',tick:8});
  assert.deepEqual(no,{ok:false,reason:'Not enough gold'});assert.equal(state.gold,70,'a refused command changes nothing');
  assert.deepEqual(cmds.dispatch({type:'nope'}),{ok:false,reason:'Unknown command'});
  assert.deepEqual(cmds.dispatch(null),{ok:false,reason:'Unknown command'});
  cmds.dispatch({type:'order',to:'village-3'});
  const log=cmds.log();
  assert.equal(log.length,5);
  assert.deepEqual(log[0],{type:'spend',by:'player',tick:7,ok:true});
  assert.equal(log[1].by,'ai-2');assert.equal(log[1].reason,'Not enough gold');
  const small=Sim.createCommands(()=>state,{logLimit:3});small.register('order',{apply:()=>1});
  for(let i=0;i<10;i++)small.dispatch({type:'order'});
  assert.equal(small.log().length,3,'the log keeps only the newest entries');
}

// ---- no screens in the core
{
  const src=require('node:fs').readFileSync(__dirname+'/../sim-core.js','utf8');
  for(const banned of ['document.','window.','Date.now','performance.now','Math.random','localStorage'])
    assert(!src.includes(banned),'sim-core.js must not use '+banned);
}
console.log('sim-core tests passed');
