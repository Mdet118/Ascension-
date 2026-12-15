const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const field=vm.runInNewContext(fs.readFileSync('provinces.js','utf8')+';provinceField');
const plain=()=>true;
const sites=[{id:10,own:true},{id:14,own:false}];
const split=field(5,sites,plain);
assert.deepEqual([...split].slice(10,15),[0,0,-2,1,1]);
assert.equal(split[2],-2);
assert.equal(field(5,sites,id=>id!==11)[12],1);
assert.equal(field(5,sites,id=>id%5!==2)[12],-1);
assert.equal(field(5,[...sites,{id:12,own:true}],plain)[11],0);
assert.equal(field(5,[...sites,{id:12,own:true}],plain)[13],-2);
assert.equal(field(5,[{id:4},{id:7}],plain)[5],1);
console.log('Influence, barriers, equal paths, friendly claims and edges passed');
const project=vm.runInNewContext(fs.readFileSync('atlas-art.js','utf8')+';atlasPoint',
  {fixedWorldId:'test',s:{generation:{mapId:'test'}}});
for(let i=0;i<48*48;i++){
  const x=i%48+.5,y=Math.floor(i/48)+.5;
  const [a,b]=project(x,y,48),[u,v]=project(a,b,48,true);
  assert.ok(a>0&&a<48&&b>0&&b<48);
  assert.ok(Math.abs(x-u)+Math.abs(y-v)<1e-8);
}
console.log('All 2304 projected region centers round-trip');
