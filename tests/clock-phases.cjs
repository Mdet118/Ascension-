// step() is a fixed sequence of named phases; later clock work depends on this order.
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const start=html.indexOf('function clockStep(){'),body=html.slice(start,html.indexOf('\n}',start));
const order=['s.tick++','advanceJobs()','realmTick();livingTick()','accrueEconomy()','advanceConstruction()','districtGrowthTick();dailyEvents()','stats()'];
let at=-1;
for(const call of order){const i=body.indexOf(call,at+1);assert(i>at,'clockStep() must run '+call+' after the previous phase');at=i}
for(const phase of ['advanceJobs','accrueEconomy','advanceConstruction','dailyEvents'])
  assert(new RegExp('function '+phase+'\\(\\)').test(html),phase+' must exist');
// Phases do no rendering of their own; stats() is the only place step() redraws.
for(const phase of ['advanceJobs','accrueEconomy','advanceConstruction','dailyEvents']){
  const s=html.indexOf('function '+phase+'()'),e=html.indexOf('\nfunction ',s+1),code=html.slice(s,e<0?undefined:e);
  assert(!/\bstats\(\)/.test(code),phase+' must not call stats()');
}
// The rule for old/new timing: nothing else may advance the tick.
assert.equal((html.match(/\bs\.tick\+\+/g)||[]).length,1,'only clockStep() advances the tick');
console.log('clock phase order checks passed');
