const assert=require('node:assert/strict');
const {scene,soundtrack}=require('../game/sfx');
const fs=require('node:fs'),path=require('node:path');
assert.equal(scene(),'menu');
assert.equal(scene({}),'map');
assert.equal(scene({inside:{}}),'city');
assert.equal(scene({inside:{},battle:{}}),'battle');
for(const name of ['menu','map','city','battle','victory','defeat']){
  const bytes=fs.readFileSync(path.join(__dirname,'../game/audio',name+'.mp3'));
  assert.equal(bytes.toString('ascii',0,3),'ID3');
  assert(bytes.length>300000&&bytes.length<1300000);
}
const sources=[],pending={};
const audio={
  currentTime:10,
  createGain:()=>({gain:{setValueAtTime(){},setValueCurveAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}},connect(){},disconnect(){}}),
  createBufferSource(){
    const s={connect(){},start(){sources.push(this)},stop(t){this.end=t},disconnect(){}};
    return s;
  }
};
const player=soundtrack(audio,{},k=>new Promise((resolve,reject)=>pending[k]={resolve:()=>resolve({duration:60}),reject}));
(async()=>{
  await assert.rejects(player.select('invalid'));
  const menu=player.select('menu');
  pending.menu.resolve('menu');await menu;
  assert.equal(player.playing(),'menu');
  assert(sources[0].loop);
  const map=player.select('map'),city=player.select('city');
  pending.city.resolve('city');await city;
  pending.map.resolve('map');await map;
  assert.equal(player.playing(),'city');
  assert(sources[0].end>11.8&&sources[0].end<12.7);   // next beat of the title, then a 1.8 s fade
  await player.select('city');
  assert.equal(sources.length,2);
  const miss=player.select('battle');
  pending.battle.reject(Error('offline'));await miss;
  assert.equal(player.playing(),'city');
  const late=player.select('map');
  player.stop();pending.map.resolve('map');await late;
  assert.equal(player.playing(),null);
  assert(sources[1].end>10&&sources[1].end<10.1);
  assert.equal(sources.length,2);
  // a win is heard first, even when the map is asked for in the same moment; then the map follows
  audio.currentTime=20;
  const fight=player.select('battle');pending.battle.resolve();await fight;
  const win=player.select('victory');player.select('map');pending.victory.resolve();await win;
  assert.equal(player.playing(),'victory');assert.equal(sources[3].loop,false);
  player.tick();assert.equal(player.playing(),'victory');
  audio.currentTime=36;player.tick();pending.map.resolve();await null;await null;await null;await null;
  assert.equal(player.playing(),'map');
  console.log('PASS Crown scene precedence, assets, fades, race, cache miss and stop');
})().catch(e=>{console.error(e);process.exitCode=1});
