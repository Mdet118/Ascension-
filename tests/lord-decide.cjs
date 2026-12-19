const assert=require('node:assert/strict');
const X=require('../game/lord-decide');
const lord=require('../game/lore').lords[0];
const pick=(personality,kind,more={})=>X.decide({...lord,personality},{kind,goals:[],...more})[0].kind;
assert.equal(pick({G:5},'raid-chance'),'raid');
assert.equal(pick({G:5},'peace-offer'),'tribute');
assert.equal(pick({M:5},'peace-offer'),'make-peace');
assert.equal(pick({L:5},'war',{allied:true}),'keep-alliance');
assert.equal(pick({G:5},'council-vote',{proposal:{kind:'raid'}}),'support');
assert.equal(pick({},'raid-chance',{goals:[{type:'wealth',priority:3,target:null}]}),'raid');
const opinions=require('../game/opinions'),state=opinions.create(require('../game/lore'));
const target=require('../game/lore').lords.find(p=>opinions.opinion(state,lord.id,p.id)>0).id;
assert.equal(pick({},'raid-chance',{opinions:state,target}),'pass');
assert.ok(X.decide(lord,{kind:'war'}).every(o=>o.reason&&Number.isFinite(o.score)));
assert.equal(X.decide({...lord,personality:{}},{kind:'raid-chance',goals:[]},()=>0)[0].kind,'pass');

