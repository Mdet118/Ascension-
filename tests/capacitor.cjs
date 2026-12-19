const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const d0=fs.readFileSync(path.join(__dirname,'../docs/redesign/research/capacitor.md'),'utf8');
assert.ok(d0.startsWith('# ')&&d0.length>350);
for(const part of ['8.7.1','www','backButton','NEEDS OWNER OK','airplane mode','Xcode','Android Studio']) assert.ok(d0.includes(part));

