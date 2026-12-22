const assert=require('node:assert/strict');
const X=require('../game/banner-maker');
const colours=Object.keys(X.colours),seen=new Set();
for(const field of colours) for(const ink of colours) for(const second of [null,...colours])
 for(const division in X.divisions) for(const charge in X.shapes){
  const c={field,ink,second,division,charge};
  if(!X.valid(c)) continue;
  const svg=X.svg(c);
  assert.match(svg,/^<svg.*<\/svg>$/);
  assert.ok(!seen.has(svg));
  seen.add(svg);
 }
assert.equal(seen.size,6*5*4-1+2*6*5*4*4);
assert.throws(()=>X.svg({field:'green',ink:'gold',charge:'anchor',division:'plain'}));

