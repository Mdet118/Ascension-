const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {empires}=require('../game/lore');
const images=new Set();
for(const {id} of empires){
  const image=fs.readFileSync(path.join(__dirname,'..','game','look','realms',id+'.webp'));
  assert.equal(image.toString('ascii',8,12),'WEBP');
  assert(image.length<230*1024,id);
  images.add(image.toString('base64'));
  const pen=fs.readFileSync(path.join(__dirname,'..','game','look','realms',id+'pen.webp'));   // the pencil drawing shown first
  assert(pen.length<160*1024,id+' pencil');
}
assert.equal(images.size,empires.length);
console.log('Distinct, size-checked kingdom loading paintings:',images.size);
