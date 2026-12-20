const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'../docs/redesign/store');
const s=fs.readFileSync(path.join(root,'checklist.md'),'utf8');
const items=s.split('\n').filter(x=>x.startsWith('- '));
assert.ok(items.length>=20);
for(const i of items) assert.match(i,/^- \[ \] (blocked-on-owner|blocked-on-Claude|blocked-on-device|free-to-do-now) /);
for(const [,file] of s.matchAll(/\]\(([^)]+\.md)\)/g)) assert.ok(fs.existsSync(path.resolve(root,file)));
for(const title of ['Google Play','App Store','Both platforms']) assert.ok(s.includes('## '+title));
