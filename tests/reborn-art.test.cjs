const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','city-art.js'),'utf8');
const context=vm.createContext({document:{addEventListener(){}},tier:t=>t.level||1});
const a=vm.runInContext(source+'\n;({villageArt,rebornModelCache})',context);
const types=['Inn','Clinic','Forge','Stable','Academy','Trade Post','Scout Post','Temple','Mage Tower','Watchtower','Mine','Quarry','Well','Garden'];
for(const type of types)for(let level=1;level<=3;level++){
 const t=Object.freeze({building:type,level});
 const html=a.villageArt(t,12);
 assert.ok(html.includes('reborn-model')&&html.endsWith('</g>'));
 assert.ok(!/NaN|undefined/.test(html));
 assert.equal(html,a.villageArt(t,49));
}
assert.equal(a.rebornModelCache.size,42);
assert.equal(a.villageArt({building:'Inn',remaining:2},12),'');
assert.ok(a.villageArt({building:'House',level:1},12).includes('.webp'));
assert.equal(a.villageArt({building:'Wall',level:1},12),'');
console.log('46 Reborn artwork assertions groups passed (42 building/tier combinations plus cache and fallbacks).');
