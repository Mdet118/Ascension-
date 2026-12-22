const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const d0=fs.readFileSync(path.join(__dirname,'../docs/redesign/research/monetisation.md'),'utf8');
assert.ok(d0.startsWith('# ')&&d0.length>350);
assert.equal((d0.match(/apps.apple.com\/us/g)||[]).length,3);
assert.match(d0,/GUESS/);
assert.match(d0,/days 1 and 7/);

