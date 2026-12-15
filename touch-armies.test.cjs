const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const env=vm.createContext({assert});
const world=fs.readFileSync('world-view.js','utf8');
vm.runInContext(fs.readFileSync('march.js','utf8'),env);
vm.runInContext(world.slice(world.indexOf('function commandedArmy()')),env);
vm.runInContext(`
let timer,menu,inspected=0;
const politicalFit=()=>({scale:4}),chart={};
const setTimeout=f=>timer=f,clearTimeout=()=>timer=null;
const noop=()=>{},setupFog=noop,setupPolitical=noop,requestWorldPaint=noop,
 livingMotion={},mapFirst=()=>false,politicalLimit=14,atlasPoint=(x,y)=>[x,y],
 setupFieldOrders=()=>({open:id=>menu=id,close:noop}),pickPolitical=()=>inspected++;
class ResizeObserver{observe(){}}
class Element{
 constructor(){this.children=[];this.dataset={};this.style={};this.clientWidth=this.clientHeight=200}
 append(...items){this.children.push(...items)}
 get firstChild(){return this.children[0]}
 get lastChild(){return this.children.at(-1)}
 querySelectorAll(){return this.children.filter(c=>c.dataset.force)}
 getBoundingClientRect(){return {left:0,top:0,width:200,height:200}}
 setPointerCapture(){} addEventListener(){} insertAdjacentHTML(){} prepend(){} setAttribute(){}
}
const document=new Element(),nodes={},$=id=>nodes[id]??=new Element();
document.createElement=()=>new Element();
function button(parent,label,fn){const b=new Element();b.onclick=fn;parent.append(b);return b}
const strategic={scale:10,x:4.5,y:4.5,open:true},unitStats={Guard:{hp:100}},
 worldWidth=()=>9,capitalIndex=()=>40,worldPassable=id=>id!==13,fogEnabled=true,
 a={id:1,armyAt:40,units:{Guard:5}},b={id:2,armyAt:40,units:{Guard:2}},
 s={realm:{army:7},frontier:{armies:[a,b],known:Array.from({length:81},(_,i)=>i)}},
 frontier=()=>s.frontier,updateWorldView=syncForceDock;
setupWorldView();
const canvas=$('strategicMap'),dock=nodes.forceDock=$('worldLayer').firstChild;
syncForceDock();
function tap(x,y,hold=false){
 const e={pointerId:1,button:0,clientX:x,clientY:y,type:'pointerup'};
 canvas.onpointerdown(e);if(hold)timer();canvas.onpointerup(e);
}
const drag={button:0,pointerId:2,clientX:100,clientY:100,type:'pointerup'};
canvas.onpointerdown(drag);drag.clientX+=30;canvas.onpointerup(drag);
assert.equal(inspected,0);assert.equal(timer,null);strategic.x=4.5;
assert(!armyVisible(a));tap(120,100);assert.equal(inspected,1);
dock.firstChild.onclick();assert(armyVisible(a));tap(120,100);
assert.equal(a.goal,42);assert.equal(b.goal,undefined);
tap(100,120);assert.equal(a.goal,58);
tap(130,100,true);assert.equal(menu,43);assert.equal(a.goal,58);
tap(100,70);assert.equal(menu,13);assert.equal(a.goal,58);
for(let i=0;i<12;i++)advanceArmy();
assert.equal(a.armyAt,58);assert(armyVisible(a));
a.units.Guard--;syncForceDock();
const bar=dock.firstChild.children[1];assert.equal(bar.value,400);assert.equal(bar.max,500);
dock.firstChild.onclick();assert(!commandedArmy());tap(100,120);assert.equal(commandedArmy(),a);
tap(100,100);for(let i=0;i<12;i++)advanceArmy();
syncForceDock();assert(!armyVisible(a));assert(!commandedArmy());
`,env);
console.log('Touch army controls passed');
