const assert=require('node:assert/strict');
const X=require('../game/market');
const a={id:1,stock:{wood:50},demand:{wood:5},gold:1000};
const b={id:2,stock:{wood:1},demand:{wood:50},gold:1000};
for(const k of Object.keys(X.base)) for(const p of [a,b]){
  const v=X.price(p,k);
  assert.ok(v>=X.base[k]/2&&v<=3*X.base[k]);
}
assert.ok(X.price(b,'wood',[{to:2,cargo:{wood:80}}])<X.price(b,'wood'));
const trade=opts=>X.route(a,b,'wood',10,opts),r=trade();
assert.deepEqual(r,trade());
assert.ok(r.profit>0&&trade({tax:0.1,tariff:0.1}).profit<r.profit);
assert.equal(trade({embargo:true}),null);
assert.ok(X.route(r.destination,r.source,'wood',10).profit+r.profit<0);
assert.equal(r.source.gold+r.destination.gold+r.profit,2000);
assert.equal(X.route(a,{...b,gold:0},'wood',10),null);

