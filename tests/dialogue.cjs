const assert=require('node:assert/strict');
const {tones,lines,gossip,pick}=require('../game/dialogue');
const ctx={name:'Tomas',clan:'House Merrow',place:'Kingsward',empire:'Aldmere',enemy:'the Ravenhost'};
function seeded(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const a=seeded(42),b=seeded(42);
function check(pool,min){
  assert(new Set(pool).size>=min);
  for(const line of pool){
    assert(line.trim());
    assert(!/[{}]/.test(line.replace(/\{(name|clan|place|empire|enemy)\}/g,'')));
  }
}
assert.equal(Object.keys(lines).length,14);
assert.equal(tones.length,6);
for(const scene of Object.keys(lines)) for(const tone of tones){
  check(lines[scene][tone],4);
  for(let i=0;i<12;i++){
    const result=pick(scene,tone,ctx,a);
    assert.equal(result,pick(scene,tone,ctx,b));
    assert(!result.includes('{'));
  }
}
for(const topic of ['sultan','ysmay','ragnvald','gullhaven','dryFord','saltDebt','threeCrowns','varnholt','iceMoot','hollowBrothers','thornPact','southpass','morra','ashenCompany','forestBorder','cinderKin','qasir','fogbridge']){
  check(gossip[topic],5);
  assert.equal(pick('gossip','warm',{topic},()=>0),gossip[topic][0]);
}
assert.equal(pick('greeting','formal',ctx,()=>0),'I bid you welcome, Tomas.');
assert.throws(()=>pick('missing','warm'),RangeError);
