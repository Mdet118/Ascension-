const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','conquest.js'),'utf8');
const env=vm.createContext({});
vm.runInContext(source,env);
const score=env.conquestScore;
for(const count of [10,25,50,100]){
  for(const owner of [0,1,count-1]){
    const land=[...Array(79).fill(owner),...Array(20).fill(-1),owner===0?1:0,...Array(23).fill(-2)];
    assert.equal(score(land,count-1).total,100);
    assert.equal(score(land,count-1).winner,-1);
    land[79]=owner;
    assert.equal(score(land,count-1).winner,owner);
    land.push(-1);
    assert.equal(score(land,count-1).winner,-1);
    land[land.length-1]=owner;
    assert.equal(score(land,count-1).winner,owner);
    assert.equal(score(JSON.parse(JSON.stringify(land)),count-1).winner,owner);
  }
}
assert.equal(score([...Array(40).fill(1),...Array(40).fill(2),...Array(20).fill(-1)],9).winner,-1);
assert.equal(score([-2,-2],9).winner,-1);
console.log('World victory boundary: 74 assertions passed');
