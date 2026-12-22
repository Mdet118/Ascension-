const assert=require('node:assert/strict');
const X=require('../game/descriptions');
const C=require('../game/commanders'),E=require('../game/economy');
function check(group,keys){
 for(const id of keys) assert.ok(group[id]&&!group[id].includes('undefined')&&group[id].split('\n').length<=2,id);
}
check(X.buildings,Object.keys(E.BUILDINGS));
check(X.resources,E.RES);
check(X.troops,[...Object.keys(E.TROOPS),...require('../game/units').units.map(x=>x.id)]);
check(X.skills,Object.keys(C.SKILLS));
check(X.commanders,C.POOL.map(x=>C.make(x).id));
check(X.biomes,require('../slice/terrain').NAMES);
check(X.items,require('../game/gear').items.map(x=>x.id));

