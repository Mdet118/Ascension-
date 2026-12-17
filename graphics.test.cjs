const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8');
const html=read('index.html');
const noop=()=>{};
const brush=new Proxy({},{get:(o,k)=>o[k]||noop});
let touchedStorage=false;
const ctx=vm.createContext({assert,URL,URLSearchParams,atob,Blob,location:{pathname:'/index.html',search:'?cityArt=1'},
 document:{addEventListener:noop,documentElement:{classList:{add:noop}},createElement:()=>({getContext:()=>brush,toDataURL:()=>'data:image/png;base64,TEST'})},
 window:{addEventListener:noop,get localStorage(){touchedStorage=true;throw Error('Game storage must stay untouched')}},
 MutationObserver:class{observe(){}},Image:class{set src(url){this.naturalWidth=192;this.naturalHeight=224;this.onload?.()}},
 tier:t=>t.level||1,gateMaxHP:()=>240,gateHP:()=>110,brush});
for(const m of html.matchAll(/<script(?: src="\.\/([^"?]+)[^"]*")?>([\s\S]*?)<\/script>/g)){
 if(!m[1]){new vm.Script(m[2]);continue}
 if(m[1]==='city-art.js'||m[1].startsWith('graphics-preview-'))vm.runInContext(read(m[1]),ctx);
}
assert.equal(touchedStorage,false);
for(const file of ['city-art.js','world-view.js','graphics-preview-terrain.css'])assert(html.includes('./'+file));
new vm.Script(read('world-view.js'));
setImmediate(()=>vm.runInContext(`
assert.equal(ascensionWallSources.size,16);
assert(ascensionWallReady);
const s={tiles:[{building:'Wall'},{building:'Gate'}]},walls=['Wall','Gate','Watchtower'];
const neighbors=i=>[1-i],wallCenter=()=>({x:32,y:32}),tileColumn=i=>i,tileRow=()=>0;
assert.match(ascensionPreviewWall(s.tiles[0],0,'old'),/wall-sprite/);
assert.match(ascensionStagedGateBody(s.tiles[1],'old'),/staged-image/);
for(const building of [...Object.keys(ascensionStagedModels),'House']){
 if(walls.includes(building))continue;
 for(const level of [1,2,3])assert.match(ascensionStagedBuilding({building,level},'old'),/staged-image/,building);
}
for(const b of ['Inn','Academy','Temple','Mage Tower','Garden','Well'])assert(rebornArchitecture(b,1,0));
for(const type of ['Farm','House','Barracks'])assert.match(districtArt({type,count:2,quality:2},1),/staged-image/);
for(const type of ['Guard','Cavalry','Archer','Mage','Raider']){
 assert.match(ascensionPreviewUnitBody(type,'ally',24,1,{}),/preview-unit-frame/);
 assert(campaignUnit(brush,type,1));
}
assert(campaignModel(brush,'keep',40));
assert.match(ascensionPreviewEnvironment({terrain:'forest'},'',0),/forest-sprite/);
for(const biome of ['Forest','Plains','Mountains'])assert(ascensionWorldEnvironment(brush,biome,1,54));
assert.equal(ascensionStagedImage('missing',100,0,0,0,'legacy'),'legacy');
`,ctx));
