'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const section=(src,x,y)=>{const p=src.indexOf(x),q=src.indexOf(y,p);assert(p>=0&&q>p);return src.slice(p,q)};
const html=fs.readFileSync('classic.html','utf8'),districts=fs.readFileSync('districts.js','utf8'),art=fs.readFileSync('city-art.js','utf8');
const source=[section(districts,'const cityWidth=','function districtTiles('),section(art,'function districtPlotCells(','function validateDistrictPlot('),section(html,'const fixedStructures=','function connectedLine('),section(html,'function relocationTiles(','function beginRelocation(')].join('\n');
const checks=new Function('assert',source+`
const districtNames={House:'Housing district',Farm:'Food district',Barracks:'Military district'};
let checks=0;const eq=(a,b)=>{assert.equal(a,b);checks++};
const tiles=Array.from({length:528},()=>({terrain:'grass',building:null}));
tiles[78]={terrain:'grass',building:'Hall',level:3};
tiles[62]={terrain:'grass',building:'Forge',level:2,remaining:3,workFraction:.5};
tiles[38]={terrain:'grass',building:'Farm',level:2,districtWork:3};reserveDistrictPlot(tiles,38,12);
const snapshot=JSON.stringify(tiles);
for(const [from,to,p,valid] of [[78,80,null,true],[62,64,{x:.1,y:.1,angle:90},true],[38,40,null,true],[38,39,null,true],[38,38,null,true],[62,78,null,false],[78,83,null,false]]){
 const result=relocationTiles(tiles,from,to,p,12);
 eq(!!result,valid);eq(JSON.stringify(tiles),snapshot);
 if(result){const changed=result.filter((t,i)=>t!==tiles[i]).length;eq(changed<=(from===38?8:2),true);eq(result[500]===tiles[500],true);}
}
const moved=relocationTiles(tiles,62,64,{x:.1,y:.1,angle:90},12);eq(moved[64].remaining,3);eq(moved[64].workFraction,.5);eq(moved[64].level,2);eq(moved[64].placement.angle,90);
const district=relocationTiles(tiles,38,39,null,12);eq(district[40].districtOwner,39);eq(district[38].districtOwner,undefined);eq(tiles[39].districtOwner,38);
return checks;
`)(assert);
console.log(checks+' relocation allocation and state checks passed');
