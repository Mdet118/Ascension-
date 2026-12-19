'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const districts=read('districts.js'),art=read('city-art.js'),html=read('classic.html');
const section=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i);return s.slice(i,j)};
const model=new Function('cityWidth',section(districts,'function battlefieldEdge(','function onBoundary(')+art.slice(art.indexOf('let localRoads=new Map();'))+section(html,'function validPlacement(','function connectedLine(')+'return {deriveLocalRoads,battlefieldEdge,battlefieldEntry,placementAllowed,localRoadWidth}')(12);
let cases=0;
for(const h of [12,24,44]){
 const t=Array.from({length:12*h},()=>({terrain:'grass',building:null}));t[78].building='Hall';t[26].building='House';t[38].building='Trade Post';t[29].building='Wall';
 const ring=t.map((x,i)=>i).filter(i=>model.battlefieldEdge(i,t.length,12));
 assert.equal(ring.length,2*12+2*(h-2));
 for(const i of ring){assert.equal(model.placementAllowed(t,i,null,12),false);cases++}
 assert.equal(model.placementAllowed(t,13,{x:-.4,y:0,angle:0},12),false);assert.equal(model.placementAllowed(t,13,null,12),true);
 const entries=[1,2,3,4].map(n=>model.battlefieldEntry(t,12,n));assert.equal(new Set(entries).size,4);assert.ok(entries.every(i=>ring.includes(i)));
 const roads=model.deriveLocalRoads(t,12,78);assert.ok(roads.has(26));assert.ok([...roads.keys()].every(i=>!ring.includes(i)));assert.ok(!roads.has(29));
 for(const [i,links] of roads)for(const [j,v] of links)assert.equal(roads.get(j).get(i),v);
 t[entries[0]].building='Wall';assert.notEqual(model.battlefieldEntry(t,12,1),entries[0]);
}
assert.deepEqual([1,3,6].map(model.localRoadWidth),[7,13,20]);
const t=Array.from({length:144},()=>({terrain:'rock',building:null}));for(let x=2;x<=8;x++)t[6*12+x]={terrain:'grass',building:null};
t[74].building='Hall';for(const [i,b] of [[67,'Warehouse'],[91,'Trade Post'],[68,'House']])t[i]={terrain:'grass',building:b};
assert.ok([...model.deriveLocalRoads(t,12,74).values()].some(x=>[...x.values()].some(n=>n>=6)));
console.log('Reborn roads and battlefield: '+cases+' protected perimeter cells plus entry, route and width checks passed.');
