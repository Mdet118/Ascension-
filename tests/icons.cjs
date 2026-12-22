const assert=require('node:assert/strict');
const X=require('../game/icons');
assert.equal(Object.keys(X.shapes).length,60);
assert.equal(new Set(Object.values(X.shapes)).size,60);
for(const id in X.shapes) for(const size of [24,48]){
 const svg=X.svg(id,size);
 assert.match(svg,/^<svg [^>]+><title>\w+<\/title>(<path [^>]+\/>){2}<\/svg>$/);
 assert.ok(svg.includes('width="'+size+'"')&&svg.includes('<title>'+id+'</title>'));
}
assert.throws(()=>X.svg('bad'));

