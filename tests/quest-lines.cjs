const assert=require('node:assert/strict');
const lore=require('../game/lore');
const rows=require('fs').readFileSync(require.resolve('../docs/lore/quest-lines.md'),'utf8').split('\n').filter(x=>x.startsWith('|side-'));
assert.equal(rows.length,40);
const ids=new Set();
for(const row of rows){
 const [,id,kind,place,hook,gold,loss]=row.split('|');
 assert.ok(!ids.has(id)&&lore.places.some(x=>x.id===place));
 assert.ok(hook&&loss&&Number(gold)>0&&['escort','den','ruin','message','feud','fetch'].includes(kind));
 ids.add(id);
}

