'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../classic.html'),'utf8');
const world=fs.readFileSync(path.join(__dirname,'../world-view.js'),'utf8');
const section=(source,start,end)=>{
 const i=source.indexOf(start),j=source.indexOf(end,i+1);
 assert.ok(i>=0&&j>i,'source section present');return source.slice(i,j);
};
const citizen=new Function('document',section(html,'function citizenFigure(','function crewPosition(')+'return citizenFigure;')({createElement:()=>({dataset:{}})});
let figures=0,formations=0;
for(const job of ['Builder','Farmer','Miner','Woodcutter','Trader','Innkeeper','Gatherer','Guard','Other'])for(let id=0;id<8;id++){
 const x=citizen(job==='Builder',id,job);
 assert.equal(x.dataset.job,job);assert.ok(x.innerHTML.includes('citizen-leg left')&&x.innerHTML.includes('citizen-leg right'));assert.ok(!x.innerHTML.includes('undefined'));assert.equal(x.innerHTML.match(/<svg/g).length,1);assert.ok(x.innerHTML.endsWith('</svg>'));figures++;
}
const rank=new Function(section(world,'function campaignRanks(','function drawCampaignSoldier(')+'return campaignRanks;')();
for(let g=0;g<=4;g++)for(let a=0;a<=4;a++)for(let m=0;m<=4;m++)for(let c=0;c<=4;c++){
 const models=[...Array(g).fill('Guard'),...Array(a).fill('Archer'),...Array(m).fill('Mage'),...Array(c).fill('Cavalry')];if(models.length>12)continue;
 const p=rank(models);
 assert.equal(p.length,models.length);assert.equal(p.map(q=>q.type).sort().join(),models.sort().join());assert.equal(new Set(p.map(q=>q.x+','+q.y)).size,p.length);assert.ok(p.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)));
 const guard=p.filter(q=>q.type==='Guard'),back=p.filter(q=>q.type==='Archer'||q.type==='Mage');
 if(guard.length&&back.length)assert.ok(Math.max(...guard.map(q=>q.y))<Math.min(...back.map(q=>q.y)));
 formations++;
}
for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(match[1].trim())new Function(match[1]);
new Function(world);
console.log('Reborn presentation: '+figures+' citizen variants, '+formations+' formation cases, script syntax passed.');

const castle=new Function('realmFlag','campaignModel',section(world,'function artPoly(','function artPine(')+section(world,'function drawCampaignCastle(','// Routes are presentation-only')+'return drawCampaignCastle;')(()=>({}),()=>false);
let castles=0;
for(const zoom of [12,27,36,54,90])for(const capital of [false,true]){
 let stack=0;
 const ctx=new Proxy({}, {get:(o,p)=>p in o?o[p]:(...args)=>{
  if(p==='save')stack++;if(p==='restore')stack--;
  assert.ok(args.every(a=>typeof a!=='number'||Number.isFinite(a)));
 },set:(o,p,v)=>(o[p]=v,true)});
 castle(ctx,0,0,zoom,'#7d483c',capital);assert.equal(stack,0);castles++;
}
console.log('Campaign castle drawing: '+castles+' zoom/capital cases passed.');
