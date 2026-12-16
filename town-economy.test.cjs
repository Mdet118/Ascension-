const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const day=html.slice(html.indexOf('function townDay()')).split('\n}')[0]+'\n}';
const ctx=vm.createContext({assert});
vm.runInContext(fs.readFileSync('towns.js','utf8'),ctx);
vm.runInContext(day,ctx);
vm.runInContext(`
const t={id:1,pop:2,farms:1,stock:{wood:0,stone:0,gold:0,food:5}};
const s={tick:0,generation:{cells:['','Plains']},conquest:{land:[0,0]},r:{food:0,wood:0,stone:0,gold:0}};
const landscapes={Plains:['','food']},frontier=()=>({towns:[t]}),capacity=()=>250,note=()=>{};
for(let i=0;i<20;i++)townDay();
assert.equal(t.pop,4);assert.equal(s.r.gold,0);
t.farms=4;t.road=true;
for(let i=0;i<100;i++)townDay();
assert.equal(t.pop,12);
assert(s.r.gold>0&&s.r.wood>0&&s.r.stone>0);
t.layout={plots:['Quarry','Lumbermill','Lumbermill']};
for(let n=1;n<=12;n++){
 t.pop=n;
 const w=townWork(t);
 assert.equal(w.farmers+w.loggers+w.miners+w.gatherers,n);
 assert(w.miners<=1&&w.loggers<=2);
}
t.stock={wood:20,stone:10,gold:5,food:25};
s.r={wood:249,food:0,stone:0,gold:250};
townTrade(t);
assert.equal(t.stock.wood,19);assert.equal(s.r.wood,250);
assert.equal(t.stock.stone,8);assert.equal(t.stock.food,24);
s.conquest.land[1]=2;
const before=JSON.stringify([t,s.r]);townDay();townTrade(t);
assert.equal(JSON.stringify([t,s.r]),before);
s.conquest.land[1]=0;t.farms=0;t.stock.food=0;townDay();
assert.equal(t.pop,11);
`,ctx);
console.log('Town economy checks passed');
