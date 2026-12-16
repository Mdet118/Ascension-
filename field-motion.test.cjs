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
assert(images.slice(-3).every(i=>i[0]==='units/raider.webp'));
assert.equal(images.at(-4)[0],'units/guard.webp');
assert(!livingAnimationAllowed(true,false,true,1));
assert(!livingAnimationAllowed(true,false,false,0));
assert(!livingAnimationAllowed(true,true,false,1));
`,env);
console.log('Field motion checks passed');

const conquest=read('conquest.js');
vm.runInContext(conquest.slice(conquest.indexOf('function drawRivalMarches(')),env);
vm.runInContext(`
const realmFlag=()=>null,factionColor=()=>'red';
s.factions=[{power:20,fieldAt:1}];
s.conquest={marches:[{key:1,from:1,id:2,eta:15,duration:12}]};
const translations=[];
ctx.translate=(x,y)=>translations.push(x);
function position(f,visible=new Set([1,2])){
  translations.length=0;
  drawRivalMarches(ctx,visible,id=>[id*54,20],54,f,.2);
  return translations[0];
}
const state=JSON.stringify(s);
assert(position(0)<position(.5));
assert.equal(position(.5,new Set([1])),undefined);
assert.equal(JSON.stringify(s),state);
const end=position(1);
s.tick++;
assert.equal(position(0),end);
`,env);
console.log('Rival interpolation checks passed');

vm.runInContext(`
const activeBattles=w=>w.assaults;
s.conquest.assaults=[{id:2,aid:[{key:1,from:1,eta:s.tick+6}]}];
scene.visible=new Set([1,2]);
function reliefX(f){
  translations.length=0;
  drawReinforcements(ctx,scene,.2,f);
  return translations[0];
}
assert(reliefX(.5)>reliefX(0));
s.tick+=6;
assert.equal(reliefX(0),reliefX(.8));
scene.visible.delete(1);
assert.equal(reliefX(0),undefined);
`,env);
console.log('Relief checks passed');

const names=Array.from(world.matchAll(/^function (\w+)\(/gm),m=>m[1]);
assert.equal(new Set(names).size,names.length);
vm.runInContext(`
const livingMotion={matches:false};
const st={phase:0};
scene.world=s;scene.visible.add(1);scene.columns=[];
s.conquest.land=[0,1,0];s.conquest.marches[0].def=0;
trackRetreats(st,scene);st.scene=scene;
s.conquest.marches=[];
const nextScene={...scene};
trackRetreats(st,nextScene);
assert.equal(nextScene.retreats.length,1);
function retreatX(time){
  translations.length=0;drawRetreats(ctx,nextScene,time);return translations[0];
}
assert(retreatX(.8)<retreatX(0));
assert.equal(retreatX(1.6),undefined);
scene.visible.delete(2);
assert.equal(retreatX(.8),undefined);
const capitalIndex=()=>0,marchPath=(goal,a)=>a.armyAt===2?[1,0]:null;
army.armyAt=0;
scene.fronts=[];scene.columns=[{army,at:2,fight:{end:5}}];
scene.visible.add(2);
trackRetreats(st,nextScene);
assert.equal(nextScene.retreats[0].to,1);
assert.equal(army.armyAt,0);
livingMotion.matches=true;trackRetreats(st,nextScene);
assert.equal(nextScene.retreats.length,0);
`,env);
console.log('Retreat and terrain checks passed');

vm.runInContext(`
s.factions[0].reserve={at:1,to:2,eta:s.tick+6,troops:6};
assert(position(.5)>position(0));
assert.equal(position(.5,new Set([1])),undefined);
`,env);
console.log('Second army movement and fog checks passed');
