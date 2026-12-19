// Presentation-only rollback: classic city defaults, staged campaign and opt-in preview.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('graphics-preview-adapter.js','utf8');
let checks=0;
for(const [pathname,search,city,world,fort] of [
 ['/classic.html','',false,true,false],['/classic.html','?cityArt=1',true,true,true],
 ['/graphics-preview.html','',true,true,true],['/graphics-preview.html','?cityArt=0',false,true,false],
 ['/classic.html','?stagedArt=0&cityArt=1',false,false,false],['/classic.html','?cityArt=1&stagedFortifications=0',true,true,false]
]){
 const classes=new Set(),noop=()=>{};
 const env=vm.createContext({URLSearchParams,location:{pathname,search},document:{addEventListener:noop,documentElement:{classList:{add:k=>classes.add(k)}}},MutationObserver:class{observe(){}},Image:class{},window:{},assert,city,world,fort,classes});
 vm.runInContext(source,env);
 vm.runInContext(`
 assert.equal(ascensionCityStagedEnabled,city);
 assert.equal(ascensionStagedArtEnabled,world);
 assert.equal(ascensionStagedFortEnabled,fort);
 assert.equal(classes.has('staged-terrain'),city);
 if(!city){
  assert.equal(ascensionStagedBuilding({building:'Hall'},'classic'),'classic');
  assert.equal(ascensionHouseImage(1,0,100,32,57,57,'classic'),'classic');
  assert.equal(ascensionStagedDistrictHut('Farm',0,0,'classic'),'classic');
  assert.equal(ascensionStagedGateBody({building:'Gate'},'classic'),'classic');
  assert.equal(ascensionPreviewWall({building:'Wall'},0,'classic'),'classic');
  assert.equal(ascensionPreviewEnvironment({terrain:'forest'},'classic',0),'classic');
  assert(ascensionPreviewUnitBody('Guard','ally',24,1,{}).includes('<use'));
 }
 `,env);
 checks+=4+(city?0:7);
}
console.log(checks+' classic city graphics checks passed');
