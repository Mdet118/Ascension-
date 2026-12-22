const assert=require('node:assert/strict');
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..');
const report=fs.readFileSync(path.join(root,'docs/redesign/research/batch3-report.md'),'utf8');
for(let n=17;n<=56;n++) assert.ok(report.includes('|'+n+'|'));
const context=vm.createContext({});
context.window=context;
for(const file of ['sim-core','slice/terrain','slice/places','slice/squads','slice/city','game/kingdoms',
 'game/economy','game/commanders','tools/battle-bench','tools/pacing-bench']){
 vm.runInContext(fs.readFileSync(path.join(root,file+'.js'),'utf8'),context);
}
const browser=context.PacingBench.run();
assert.deepEqual(JSON.parse(JSON.stringify(browser)),require('../tools/pacing-bench').run());

