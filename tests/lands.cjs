const A=require('assert'),L=require('../game/lands.js'),Lore=require('../game/lore.js'),E=require('../game/economy.js');
for(const c of Lore.clans){const t=L.traits(c);A(t.good&&t.bad,c.id+' '+c.strength+' '+c.flaw)}
const m=L.apply({food:1,gold:1,train:1,happy:0},{strength:'Food',flaw:'Infantry'},[{kind:'village'},{kind:'town'},{kind:'fort'},{kind:'village',unrest:5}],()=>'mountain');
A.equal(m.food,1.15);A.equal(m.unit.infantry,.96);A.deepEqual(m.plus,{iron:330});A.equal(m.train,1.06);
// what the land gives reaches the real income
const k={cities:[],res:{},tech:{},moraleMods:[],researching:[],reserve:{},tax:0,pop:10,mods:{}};const a=E.rates(k).iron;k.mods={plus:{iron:330}};A.equal(E.rates(k).iron-a,330);
// favours: helping twice earns help
const K={res:{food:500,gold:500,wood:500},reserve:{infantry:100}};A.equal(L.nextFavour(K,0,[{id:'x'}],0),null);let t=1200;for(let i=0;i<5;i++){const f=L.nextFavour(K,t,[{id:'x'}],0);A(f&&!L.cannot(K,f.ask));L.reply(K,'x',f.ask,true);t+=1200}
A.equal(K.reserve.infantry,60);A.equal(K.res.food,320);A.equal(L.callIn(K),'x');A.equal(L.callIn(K),'x');A.equal(L.callIn(K),null);A.equal(L.cannot({res:{food:1}},L.FAVOURS[0]),'not enough food');
console.log('lands OK');
