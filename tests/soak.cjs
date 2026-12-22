const assert=require('node:assert/strict');
const fs=require('fs'),s=fs.readFileSync(require.resolve('./soak.py'),'utf8');
for(const marker of ['86400','speed=8','Number.isFinite','saveGame','reload','p95','pageerror']) assert.ok(s.includes(marker));
require('child_process').execFileSync('python3',['-c','import ast,sys;ast.parse(sys.stdin.read())'],{input:s});
