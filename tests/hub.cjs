// What the hub reads from a saved game, and the record that outlives a campaign
const A=require('node:assert/strict'),mem={};globalThis.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)}};globalThis.window=globalThis;globalThis.Wilds=require('../game/wilds');globalThis.Economy={soldierCount:k=>k.fielded};
const H=require('../game/hub');
const d=(t,n)=>({K:{fielded:240,led:4,honours:{farm:1},res:{gold:99.6},renownLedger:{points:12,ids:[]},commanders:[{},{guest:1}],wild:{slain:1,book:{perch:{n,best:2},duck:{n:3,best:0},beast:{n:1,best:0},doe:{n:2,best:0}}}},S:{time:t,places:[{owner:'you'},{owner:'you'},{owner:'x'}]}});
const f=H.facts(d(1500,9));A.deepEqual([f.day,f.lands,f.men,f.led,f.renown,f.gold,f.lords,f.fish,f.birds,f.game,f.slain],[3,2,240,4,12,100,1,9,3,2,1]);A.equal(f.best.name,'Perch');A.equal(H.facts(null),null);A.equal(H.facts({K:{},S:{}}).lands,0);
A.equal(H.span(59),'0 min');A.equal(H.span(3720),'1 h 2 min');
H.retire(d(1500,9),'Aveline');let r=H.load();A.equal(r.past.length,1);A.equal(r.past[0].name,'Aveline');A(r.honours.farm&&r.book.perch.n===9);
r=H.merge(r,{K:{honours:{wall:1},wild:{book:{perch:{n:2,best:5}}}}});A(r.honours.farm&&r.honours.wall&&r.book.perch.n===9&&r.book.perch.best===5&&r.book.doe,'a new campaign takes nothing away');
for(let i=0;i<40;i++)H.retire(d(10,1),'x');A(H.load().past.length<=30);mem['ascension-record']='{bad';A.equal(H.load().past.length,0);
for(const[t,,L]of H.TIPS){A(t.length<24&&L.length>=3);for(const x of L)A(x.length<100&&/[.]$/.test(x),x)}mem['ascension-waves-sum']=JSON.stringify({games:4,far:2,kills:5000,own:'9<b>'});A.deepEqual(H.won().map(a=>a.done),[true,false,false,false,false,true,false],'one night held, 5,000 slain');delete mem['ascension-waves-sum'];A(H.won().every(a=>!a.done));console.log('hub OK');
