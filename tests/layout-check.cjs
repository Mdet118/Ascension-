const assert=require('node:assert/strict');
const fs=require('fs'),script=fs.readFileSync(require.resolve('../tools/layout-check.py'),'utf8');
for(const dims of ['360,640','390,844','412,915','844,390','915,412']) assert.ok(script.includes(dims));
const game=fs.readFileSync(require.resolve('../game/game.js'),'utf8');
for(const id of ['armiesbtn','cbtn','rbtn','gbtn','atlasUI']) assert.ok(script.includes(id)&&game.includes(id));
