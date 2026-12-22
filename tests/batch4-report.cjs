const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../docs/redesign/research');
const report=fs.readFileSync(path.join(root,'batch4-report.md'),'utf8');
for(let i=57;i<=79;i++) assert.equal(report.split('\n').filter(s=>s.startsWith('|'+i+'|')).length,1);
for(const [,file] of report.matchAll(/\]\(([^)]+)\)/g)) assert.ok(fs.existsSync(path.resolve(root,file)));
assert.match(report,/No listening test/);
assert.match(report,/Wiring order/);
