const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {lords,freeLeaders,freeClans}=require('../game/lore');
const master=fs.readFileSync(path.join(__dirname,'../docs/lore/biographies.md'),'utf8');
const profiles=lords.concat(freeLeaders);
const heads=profiles.filter(p=>p.isHead&&(lords.includes(p)||freeClans.some(c=>c.id===p.clan)));
assert.equal(heads.length,56);
assert.equal(profiles.filter(p=>p.biography).length,56);
assert.equal(new Set(heads.map(p=>p.biography)).size,56);
for(const p of heads){
  const paragraphs=p.biography.split('\n\n');
  assert(paragraphs.length>=3&&paragraphs.length<=5);
  assert(master.includes('## '+p.name+'\n\n'+p.biography),p.id);
  assert.match(p.biography,/winter|famine|ash years|three lost summers|Three Crowns/i,p.name);
}
