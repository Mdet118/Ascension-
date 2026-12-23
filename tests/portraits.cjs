const assert=require('node:assert/strict'),l=require('../game/lore'),P=require('../game/portraits');
const seen=new Set(),art=new Set();
for(const person of l.lords.concat(l.freeLeaders)){
  const id=person.id,svg=P.portraitSVG(id);
  assert.equal(svg,P.portraitSVG(id));
  assert.match(svg,/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg".*<\/svg>$/);
  assert(!/undefined|NaN|<script/.test(svg));
  const pic=/href="(look\/lords\/[a-z0-9-]+\.webp)"/.exec(svg);assert(pic&&require('node:fs').existsSync(require('node:path').join(__dirname,'../game',pic[1])),'no picture of '+id);
  const stack=[];
  for(const [,close,tag,attrs] of svg.matchAll(/<(\/?)(\w+)([^>]*)>/g)){
    if(close) assert.equal(stack.pop(),tag);
    else if(!attrs.endsWith('/')) stack.push(tag);
  }
  assert(!stack.length);
  seen.add(JSON.stringify(P.features(id)));
  art.add(pic[1]);
}
assert.equal(seen.size,209);
assert.equal(art.size,209);
