'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'..','world-data.js'),'utf8');
vm.runInNewContext(src+`
const n=fixedWorldSize, sites=fixedStartSites(), cap=(n+1)*n/2;
assert.equal(sites.length,100);
const all=fixedWorld(100),g={...all,size:n};
assert.equal(Object.keys(all.homes).length,99);
const profile=id=>JSON.stringify({
 terrain:[-n-1,-n,-n+1,-1,0,1,n-1,n,n+1].map(d=>g.cells[id+d]),
 deposits:[1,n].map(d=>g.deposits[id+d]),
 access:[-n,-1,1,n].map(d=>worldPassable(id+d,g))
});
for(const id of sites)assert.equal(profile(id),profile(cap));
for(const count of [10,25,50,100]){
 const map=fixedWorld(count);
 assert.equal(Object.keys(map.homes).length,count-1);
 assert.equal(JSON.stringify(map.cells),JSON.stringify(all.cells));
 assert.equal(JSON.stringify(map.deposits),JSON.stringify(all.deposits));
}
const queue=[cap],seen=new Set(queue);
for(const id of queue){
 const next=[id-n,id+n,...(id%n?[id-1]:[]),...(id%n<n-1?[id+1]:[])];
 for(const j of next)if(!seen.has(j)&&worldPassable(j,g)){seen.add(j);queue.push(j)}
}
for(const id of sites)assert.ok(seen.has(id));
for(const [id,name] of Object.entries(g.landmarks)){assert.ok(worldPassable(+id,g));assert.ok(seen.has(+id))}
assert.ok(!worldPassable(10*n+18,g)); // actually a bridge? checked below
`.replace("assert.ok(!worldPassable(10*n+18,g)); // actually a bridge? checked below","assert.ok(!worldPassable(10*n+18,g)); assert.ok(worldPassable(12*n+18,g)); assert.ok(!worldPassable(14*n+10,g)); assert.ok(worldPassable(14*n+12,g)); assert.ok(worldPassable(10*n+18,{size:n,cells:g.cells}));"),{assert});
console.log('Fixed world: equal starts, all kingdom counts, connected routes and legacy passability passed.');
