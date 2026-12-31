// The Store for your own Lord: prices, sets, what the purse keeps, and that a saved Lord can wear what is sold
const A=require('node:assert/strict'),W=require('../game/look/wardrobe.js'),M=require('../game/look/lord-looks.js'),P=require('../game/purse.js');
A.equal(new Set(W.ITEMS.map(x=>x.id)).size,W.ITEMS.length);
for(const x of W.ITEMS){A(x.price>0&&x.name&&x.say);const p=P.fresh();A.equal(W.buy(p,x.id),'Not enough crowns');A.deepEqual(p.wear,{});p.crowns=x.price+3;A.equal(W.buy(p,x.id),'');A.equal(p.crowns,3);A(W.buy(p,x.id),'nobody pays twice');A.equal(p.crowns,3);A(W.has(P.read(JSON.parse(JSON.stringify(p))),x.id),'the purse keeps it');A(W.has(P.join(P.fresh(),p),x.id));
 for(const base of[M.MADE[0],M.HERS[0]]){if(x.kind&&x.kind!==base.kind)continue;const L=M.read(JSON.parse(JSON.stringify(W.wear(base,[x]))));A(W.wears(L,[x]),x.id+' stays on after saving, '+base.kind);const b=M.read(W.bare(L,[x]));A(!W.wears(b,[x]));for(const k in base)if(k!==x.k)A.equal(L[k],base[k],k)}}
for(const s of W.SETS)for(const kind of['lord','lady']){const p=P.fresh(),all=W.list(s,kind),one=all.reduce((a,x)=>a+x.price,0),c=W.cost(p,s,kind);A(all.length>1&&c<one&&c>one*.7,s.id);p.crowns=c;A.equal(W.buySet(p,s.id,kind),'');A.equal(p.crowns,0);A(all.every(x=>W.has(p,x.id)));A(W.buySet(p,s.id,kind));
 const q=P.fresh();q.crowns=9999;W.buy(q,all[0].id);A(W.cost(q,s,kind)<=c,'who has a piece pays less')}
A.equal(W.buy(P.fresh(),'no'),'?');A.deepEqual(P.read({wear:{'<b>':1,axe:1}}).wear,{axe:1});
// the dice and the ready-made Lords never wear what is sold; nonsense in a save becomes the usual look
const sold=L=>W.ITEMS.some(x=>L[x.k]===x.v);for(let i=0;i<300;i++)A(!sold(M.chance(i%2?'lady':'lord')));A(![...M.MADE,...M.HERS].some(sold));A.equal(M.read({hat:'pot',extra:'zz',weapon:'spoon'}).hat,'none');A.equal(M.read({extra:'zz'}).extra,'none');
console.log('store OK');
