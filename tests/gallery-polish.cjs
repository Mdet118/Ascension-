const assert=require('node:assert/strict');
const l=require('../game/lore'),B=require('../game/banners');
const seen=new Set();
for(const x of [...l.empires,...l.clans,...l.freeClans]){
 const svg=B.bannerSVG(x.id);
 const field=svg.match(/<path fill="(#[\da-f]+)"/i)[1];
 const charge=x.banner.split(' on ')[0].replace(/^(Gold|Golden|Silver|Red|Green|White|Grey|Black|Yellow|Brown|Iron) /,'');
 const key=field+charge;
 assert.ok(!seen.has(key),key);
 seen.add(key);
}
assert.equal(seen.size,64);

