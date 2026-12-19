'use strict';
const fs=require('node:fs'),path=require('node:path'),nodeAssert=require('node:assert/strict');
const files=Object.fromEntries(["classic.html","districts.js","city-art.js","conquest.js","orders.js","interface.js"].map(name=>[name,fs.readFileSync(path.join(__dirname,'..',name),'utf8')]));
const assert=(value,message)=>nodeAssert.ok(value,message);

const section=(src,a,b)=>{const start=src.indexOf(a),end=src.indexOf(b,start);if(start<0||end<0)throw Error('Missing source '+a);return src.slice(start,end)};
const html=files['classic.html'],districts=files['districts.js'],art=files['city-art.js'],conquest=files['conquest.js'];
const source=[
 section(districts,'const cityWidth=','function districtTiles('),
 section(art,'function districtPlotCells(','function validateDistrictPlot('),
 section(html,'const fixedStructures=','function connectedLine('),
 section(html,'function relocationBlocked(','function beginRelocation('),
 section(conquest,'function hallApproach(','function siegeLabel(')
].join('\n');
const run=new Function('assert',source+`
const districtNames={House:'Housing district',Farm:'Food district',Barracks:'Military district'};
const make=()=>Array.from({length:144},()=>({terrain:'grass',building:null}));
const check=x=>{if(!x)throw Error('Invalid capital')};
let s={tiles:make()};s.tiles[78]={terrain:'grass',building:'Hall',level:3};validateCapital(s,check);
const original=s.tiles;
const moved=relocationTiles(original,78,80,null,12);
assert(moved&&hallSite({tiles:moved})===80,'hall moved');
assert(moved[80].level===3,'hall upgrade retained');
assert(original[78].building==='Hall'&&!original[80].building,'preview immutable');
assert(!moved[78].building,'old site vacated');
s={tiles:JSON.parse(JSON.stringify(moved))};validateCapital(s,check);
assert(hallSite(s)===80,'serialized hall');
const expanded={tiles:[...s.tiles,...make().slice(0,24)],capitalGrid:{version:1,id:'capital',width:12,height:14,hall:80}};
validateCapital(expanded,check);
assert(hallSite(expanded)===80,'expanded hall');
let rejected=false;try{validateCapital({...expanded,capitalGrid:{...expanded.capitalGrid,hall:78}},check)}catch{rejected=true}assert(rejected,'stale metadata rejected');
const dup={tiles:s.tiles.map(t=>({...t}))};dup.tiles[79].building='Hall';rejected=false;try{validateCapital(dup,check)}catch{rejected=true}assert(rejected,'duplicate hall rejected');
s.tiles[79].building='Gate';assert(relocationTiles(s.tiles,80,79,null,12)===null,'occupied');
s.tiles[81].terrain='water';assert(relocationTiles(s.tiles,80,81,null,12)===null,'water');
assert(relocationTiles(s.tiles,80,83,null,12)===null,'boundary');
s.tiles[50]={terrain:'grass',building:'Forge',remaining:3,level:2,workFraction:.5};
const forge=relocationTiles(s.tiles,50,52,{x:.1,y:.1,angle:90},12);
assert(forge&&forge[52].remaining===3&&forge[52].level===2&&forge[52].workFraction===.5&&forge[52].placement.angle===90,'forge progress');
const gate=relocationTiles(s.tiles,79,77,null,12);assert(gate&&gate[77].building==='Gate','gate moved');
s.tiles[38]={terrain:'grass',building:'Farm',level:2,districtWork:3};reserveDistrictPlot(s.tiles,38,12);
const farm=relocationTiles(s.tiles,38,40,null,12);
assert(farm&&farm[40].districtWork===3&&farm[41].districtOwner===40&&farm[53].districtOwner===40,'district moved');
assert(farm[39].districtOwner==null&&s.tiles[39].districtOwner===38,'district release and immutability');
let target=-1;function route(from,to){target=to;return [from,to]}
assert(hallApproach(1)===-1&&target===80,'siege follows hall');
function capitalIndex(){return 50}
assert(relocationBlocked({realm:{battle:{done:false}}}),'active raid blocked');
assert(relocationBlocked({conquest:{assaults:[{id:50}]}}),'capital siege blocked');
assert(relocationBlocked({conquest:{marches:[{id:50,def:0}]}}),'incoming capital siege blocked');
assert(!relocationBlocked({}),'peace permits relocation');
`);
run(assert);

console.log('Capital relocation checks passed');
