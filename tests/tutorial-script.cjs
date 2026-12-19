const assert=require('node:assert/strict');
const X=require('../game/tutorial-script');
const done=[],available=new Set(['ready']);
const html=require('fs').readFileSync(require.resolve('../game/index.html'),'utf8');
for(const s of X.steps){
 assert.equal(X.next(done),s);
 assert.ok(available.has(s.requires)&&s.text.split(/\s+/).length<20);
 assert.ok(html.includes('id="'+s.highlight+'"'));
 available.add(s.unlocks);
 done.push(s.trigger);
}
assert.equal(X.next(done),null);
assert.equal(X.next([],true),null);

