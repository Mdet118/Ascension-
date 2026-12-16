const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8'),world=read('world-view.js');
const block=(a,b)=>world.slice(world.indexOf('function '+a+'('),world.indexOf('function '+b+'('));
const env=vm.createContext({assert});
vm.runInContext(read('graphics-preview-unit-manifest.js'),env);
const adapter=read('graphics-preview-adapter.js');
vm.runInContext(adapter.slice(adapter.indexOf('function campaignUnit(')),env);
vm.runInContext(block('columnPose','drawLivingMap')+block('campaignFormation','commandedArmy')+block('livingAnimationAllowed','startLivingMap'),env);
vm.runInContext(`
const s={tick:5},strategic={},fieldHours=12,siegeHours=18;
const artShadow=()=>{},artPoly=()=>{},campaignTexture=k=>k,marchHours=()=>6,
      commandedArmy=()=>null,forceSize=()=>5,armyHP=()=>500,fortifiedSite=()=>false;
const army={id:1,units:{Guard:5},level:1,travel:2,goal:14};
const column={army,at:13,next:14},scene={columns:[column],n:5,k:54,left:0,top:0,w:300,h:300};
const images=[],labels=[];
const ctx=new Proxy({drawImage:(...args)=>images.push(args),fillText:t=>labels.push(t),measureText:()=>({width:70})},
  {get:(o,k)=>o[k]||(()=>{})});
const initial=JSON.stringify(column);
drawColumns(ctx,scene,0,0);
const x=strategic.paintedArmies.get(army).x;
drawColumns(ctx,scene,.2,.5);
assert(strategic.paintedArmies.get(army).x>x);
assert.notEqual(images[0][1],images[1][1]);
assert.equal(JSON.stringify(column),initial);
assert.equal(columnPose({...column,next:12},5,.2).direction,'SW');
assert.equal(columnPose({...column,next:8},5,.2).direction,'NE');
delete army.goal;column.next=null;column.fight={end:12,round:1};
drawColumns(ctx,scene,.5,0);
assert(labels.includes('Round 2 · 7h'));
assert.equal(images.at(-1)[0],'units/raider.webp');
assert.equal(images.at(-2)[0],'units/guard.webp');
assert(!livingAnimationAllowed(true,false,true,1));
assert(!livingAnimationAllowed(true,false,false,0));
assert(!livingAnimationAllowed(true,true,false,1));
`,env);
console.log('Field motion checks passed');
