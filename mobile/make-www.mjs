// Gathers the game into mobile/www, the folder that goes into the apps: node make-www.mjs [--walk]
// Left out: the galleries and test pages, the owner's page, the offline worker (an app is always offline-ready). --walk adds a robot that plays through the screens (walk.js), for tests only.
import fs from 'node:fs';import path from 'node:path';
const here=path.dirname(new URL(import.meta.url).pathname),root=path.join(here,'..'),www=path.join(here,'www'),walk=process.argv.includes('--walk');
fs.rmSync(www,{recursive:true,force:true});fs.mkdirSync(www+'/native',{recursive:true});
const skip=/(^|\/)(owner|lab3d)(\/|$)|(gallery|-lab|-test)\.html$|(^|\/)sw\.js$|\.md$|\.DS_Store$/;
fs.cpSync(root+'/game',www+'/game',{recursive:true,filter:s=>!skip.test(path.relative(root+'/game',s))});
fs.cpSync(root+'/slice',www+'/slice',{recursive:true,filter:s=>!/\.(md|html)$/.test(s)});fs.copyFileSync(root+'/sim-core.js',www+'/sim-core.js');
fs.copyFileSync(here+'/node_modules/@capacitor/core/dist/capacitor.js',www+'/native/capacitor.js');fs.copyFileSync(here+'/native.js',www+'/native/native.js');if(walk)fs.copyFileSync(here+'/walk.js',www+'/native/walk.js');
fs.writeFileSync(www+'/index.html','<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Ascension</title><style>html{background:#0b0f1d}</style></head><body><script>location.replace("game/index.html#choose")</script></body></html>');
for(const[f,up]of[['game/index.html','../'],['game/waves/index.html','../../']]){const p=www+'/'+f,s=fs.readFileSync(p,'utf8'),t='<script src="'+up+'native/capacitor.js"></script><script src="'+up+'native/native.js"></script>'+(walk?'<script src="'+up+'native/walk.js" defer></script>':'');if(!/<head>/.test(s))throw Error('no head in '+f);fs.writeFileSync(p,s.replace('<head>','<head>'+t))}
const size=d=>fs.readdirSync(d,{withFileTypes:true}).reduce((a,e)=>a+(e.isDirectory()?size(d+'/'+e.name):fs.statSync(d+'/'+e.name).size),0);console.log('www:',(size(www)/1048576).toFixed(1),'MB'+(walk?', with the walking robot':''));
