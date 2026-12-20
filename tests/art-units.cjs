const assert=require('node:assert/strict');
const X=require('../game/art-units');
const U=require('../game/units');
assert.equal(X.commanders.length,12);
for(const size of [24,48,96]){
 for(const u of U.units) assert.ok(X.draw(u.id,size).includes('<title>'+u.name));
 for(const c of X.commanders) assert.match(require('../game/portraits').portraitSVG(c.id,size),/^<svg/);
}
