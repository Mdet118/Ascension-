// The pacing promises: five soldiers a minute, and an endgame (all research) of about two weeks.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('classic.html','utf8'),training=fs.readFileSync('training.js','utf8');
const line=(src,start)=>{const i=src.indexOf(start);assert(i>=0,start);return src.slice(i,src.indexOf('\n',i))};
const ctx={};vm.createContext(ctx);
vm.runInContext([
  line(html,'const CLOCK='),
  line(html,'const technologies='),
  'let s={};let levelOf={};const techLevel=(n,v)=>levelOf[n]||0;',
  line(html,'function techQuote('),
  line(training,'const trainingHours=')
].join('\n'),ctx);
vm.runInContext('globalThis.out={CLOCK,technologies,techQuote,trainingHours,setLevel:(n,l)=>{levelOf[n]=l}}',ctx);
const {CLOCK,technologies,techQuote,trainingHours,setLevel}=ctx.out;
const seconds=ticks=>ticks*CLOCK.workMs/1000;

// Training: five soldiers per real minute, whatever the class.
for(const [type,ticks] of Object.entries(trainingHours))assert.equal(seconds(ticks),12,type+' must take 12 s');
assert.equal(60/seconds(trainingHours.Guard),5,'five soldiers a minute');
assert.equal(100*seconds(trainingHours.Guard)/60,20,'a group of 100 takes 20 minutes');

// Research: one project at a time, every tier of every technology back to back.
let total=0;
for(const name of Object.keys(technologies)){
  for(let level=0;level<3;level++){setLevel(name,level);total+=seconds(techQuote(name).ticks)}
  setLevel(name,0);
}
const days=total/86400;
assert(days>=13.5&&days<=14.5,'the full tech tree should take about 14 days, not '+days.toFixed(2));

// No single building should take longer than an hour to raise.
const defs=vm.runInContext('('+line(html,'const defs=').replace(/^const defs=/,'').replace(/;$/,'')+')',ctx);
const duration=name=>Math.max(2,Math.ceil(Object.values(defs[name].cost).reduce((a,b)=>a+b,0)/10))*CLOCK.workPerHour;
let longest=0;for(const name of Object.keys(defs))if(!['Road','Wall','Gate'].includes(name))longest=Math.max(longest,seconds(duration(name)));
assert(longest<=3600,'the longest building takes '+Math.round(longest/60)+' minutes');
console.log('pacing: 5 soldiers/min, 100 in 20 min, tech tree '+days.toFixed(2)+' days, longest building '+Math.round(longest/60)+' min');
