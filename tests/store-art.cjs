const assert=require('node:assert/strict');
const fs=require('node:fs'),root=require('node:path').join(__dirname,'../docs/redesign/store/');
const read=n=>fs.readFileSync(root+n+'.svg','utf8');
assert.match(read('icon'),/width="1024" height="1024"/);
assert.match(read('feature'),/width="1024" height="500"/);
for(const p of ['ios','android']){
 const seen=new Set();
 for(let i=1;i<=5;i++){
  const svg=read(p+'-'+i);
  assert.match(svg,/MOCK-UP/);
  assert.doesNotMatch(svg,/<script|href=/);
  seen.add(svg);
 }
 assert.equal(seen.size,5);
}

