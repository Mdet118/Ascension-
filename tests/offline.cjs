const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const manifest=read('docs/redesign/wiring/offline.md').split('~~~')[1].trim().split('\n');
const html=read('game/index.html');
const files=new Set(['index.html','game/index.html']);
for(const [,src] of html.matchAll(/(?:src|href)="([^"']+\.(?:js|css))"/g))
 files.add(path.join('game',src));
for(const name of html.match(/file of \[([^\]]+)/)[1].replaceAll("'","").split(',')) files.add('game/'+name+'.js');
for(const [,src] of read('game/lord-entry.css').matchAll(/url\(([^)]+)\)/g)) files.add('game/'+src);
for(const [,src] of read('game/lord-entry.js').matchAll(/\.src='([^']+\.\w+)'/g)) files.add('game/'+src);
files.add('game/lord-entry.css');files.add('game/lord/index.html');files.add('game/hub.css');files.add('game/hall.css');files.add('game/purse.js');files.add('game/hall.js');for(const n of ['opening.js','film-lines.js','film-3d.js','mouse.js','cloud.js','support.js','till.js','owner/index.html','owner/owner.js'])files.add('game/'+n);for(const n of ['index.html','rules.js','models.js','skins.js','icons.js','board.js','plan.js','view.js','play.js'])files.add('game/waves/'+n);files.add('game/siege/index.html');for(const n of ['index.html','models.js','play.js','rules.js'])files.add('game/wild3d/'+n);
for(const [,src] of read('game/storymap.js').matchAll(/new Worker\('([^']+)'/g)) files.add('game/'+src);
files.add('game/world3d-land.js');                                             // the map's worker reads it
const walk=dir=>{for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true}))e.isDirectory()?walk(dir+'/'+e.name):files.add(dir+'/'+e.name)};walk('game/look');
for(const name of read('game/lord-entry.js').match(/const file of \[('siege[^\]]+)/)[1].replaceAll("'",'').split(','))files.add('game/'+name+'.js');
for(const [,src] of read('game/siege/index.html').matchAll(/src="([^"?]+)(?:\?[^"]*)?"/g))
 files.add(path.join('game/siege',src));
for(const dir of ['game/art','slice/art']) for(const name of fs.readdirSync(path.join(root,dir))) files.add(dir+'/'+name);
for(const f of [...files].sort()){
 assert.ok(fs.statSync(path.join(root,f)).size>0,f);
 console.log('offline asset',f);
}
assert.deepEqual([...files].sort(),manifest);

