const assert=require('node:assert/strict');
const {empires,clans,freeClans}=require('../game/lore');
const {bannerSVG}=require('../game/banners');
const all=empires.concat(clans,freeClans);
assert.equal(all.length,64);
const designs=new Set(),clanArms=new Set();
for(const entry of all){
  const svg=bannerSVG(entry.id,64);
  assert.match(svg,/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" .*width="64" height="64".*<\/svg>$/);
  assert(!/undefined|NaN|script|href|<image/.test(svg));
  assert(svg.includes(entry.banner));
  const stack=[];
  for(const [,close,tag,attrs] of svg.matchAll(/<(\/?)(\w+)([^>]*)>/g)){
    assert(['svg','path','g','circle'].includes(tag));
    if(close) assert.equal(stack.pop(),tag);
    else if(!attrs.endsWith('/')) stack.push(tag);
  }
  assert.equal(stack.length,0);
  const design=svg.replace(/aria-label="[^"]*"/,'');
  assert(!designs.has(design),entry.id);
  designs.add(design);
  if(!entry.zone){
    assert(!clanArms.has(entry.banner));
    clanArms.add(entry.banner);
  }
}
assert.throws(()=>bannerSVG(''),RangeError);
assert.throws(()=>bannerSVG('aldmere',-1),RangeError);
