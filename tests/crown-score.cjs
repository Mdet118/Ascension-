const assert=require('node:assert/strict');
const {scene,soundtrack}=require('../game/sfx');
const fs=require('node:fs'),path=require('node:path');
assert.equal(scene(),'menu');
assert.equal(scene({}),'map');
assert.equal(scene({inside:{}}),'city');
assert.equal(scene({inside:{},battle:{}}),'battle');
for(const name of ['menu','map','city','battle']){
  const bytes=fs.readFileSync(path.join(__dirname,'../game/audio',name+'.mp3'));
  assert.equal(bytes.toString('ascii',0,3),'ID3');
  assert(bytes.length>300000&&bytes.length<800000);
}
const sources=[],pending={};
const audio={
  currentTime:10,
  createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}},connect(){},disconnect(){}}),
  createBufferSource(){
    const s={connect(){},start(){sources.push(this)},stop(t){this.end=t},disconnect(){}};
    return s;
  }
};
const player=soundtrack(audio,{},k=>new Promise((resolve,reject)=>pending[k]={resolve,reject}));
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
  assert.equal(sources[0].end,10.7);
  await player.select('city');
  assert.equal(sources.length,2);
  const miss=player.select('battle');
  pending.battle.reject(Error('offline'));await miss;
  assert.equal(player.playing(),'city');
  const late=player.select('map');
  player.stop();pending.map.resolve('map');await late;
  assert.equal(player.playing(),null);
  assert.equal(sources[1].end,10.04);
  assert.equal(sources.length,2);
  console.log('PASS Crown scene precedence, assets, fades, race, cache miss and stop');
})().catch(e=>{console.error(e);process.exitCode=1});
