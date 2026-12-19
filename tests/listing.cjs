const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const d0=fs.readFileSync(path.join(__dirname,'../docs/redesign/store/listing.md'),'utf8');
assert.ok(d0.startsWith('# ')&&d0.length>350);
for(const [label,max] of Object.entries({Title:30,Short:80,Name:30,Subtitle:30,Keywords:100})){
 const field=d0.split(label+' — ')[1].split('\n')[0];
 assert.ok(Buffer.byteLength(field)<=max&&field.length);
}
assert.match(d0,/violence/);
assert.match(d0,/gambling/);

