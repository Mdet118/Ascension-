// Honours, spies and mysteries: rules only.
const A=require('assert'),D=require('../game/deeds.js'),Q=require('../game/quests.js').chains,Lore=require('../game/lore.js');
// honours: each is given once, and never on an empty save
const S={time:0,places:[{id:'h',kind:'castle',owner:'you'}],armies:[],cities:{},kingdoms:{kingdoms:[]}},K={res:{gold:1000}};
A.deepEqual(D.earned({S,K,points:0,soldiers:0,realms:0}),[]);K.reports=[{title:'Victory at Ashford'}];S.places.push({kind:'village',owner:'you'});
A.deepEqual(D.earned({S,K,points:0,soldiers:0,realms:0}).map(a=>a.id),['first-fight','village']);A.equal(D.earned({S,K,points:0,soldiers:0,realms:0}).length,0);A.equal(new Set(D.HONOURS.map(a=>a.id)).size,D.HONOURS.length);
// spies
const a={id:'a',name:'A',style:'Aggressive',relation:0,rel:{b:0}},b={id:'b',name:'B',relation:0,rel:{a:0}};S.kingdoms.kingdoms=[a,b];S.places.push({id:'p',name:'P',owner:'a',garrison:90},{id:'q',name:'Q',owner:'a',garrison:30});S.armies=[{kid:'a',lordName:'Ulf',count:80,target:S.places[0]}];S.places[0].name='Home';
const env=r=>({S,far:40,tier:1,r,relBetween:(x,y)=>x.rel[y.id]||0,addRel:(x,y,n)=>{x.rel[y.id]+=n;y.rel[x.id]+=n}});let t=0,go=(id,r)=>{t+=1000;return D.spy(K,a,id,t,env(r))};
let o=go('listen',.99);A.match(o.say,/Ulf \(80 men\) marches on Home/);A.match(o.say,/weakest place is Q, 30 men/);A.equal(K.res.gold,880);A.equal(D.spy(K,a,'listen',t+10,env(.9)),null,'he rests');A.equal(K.res.gold,880);
go('gate',.99);A.equal(S.places[3].garrison,20);go('rumour',.99);A.equal(a.rel.b,-35);const g=K.res.gold;o=go('steal',.99);A.equal(K.res.gold,g-120+o.gold);o=go('steal',0);A(o.caught);A.equal(a.relation,-20);K.res.gold=10;A.equal(go('steal',.9),null);
for(const j of D.JOBS){const r=D.spyRisk(a,j,40);A(r>0&&r<=.9)}
// mysteries: every path through every chain reaches an ending, every place and lord is real
let paths=0;for(const c of Q){for(const s of c.steps){if(s.trigger.place)A(Lore.places.some(p=>p.id===s.trigger.place),s.trigger.place);if(s.trigger.lord)A(Lore.lords.concat(Lore.freeLeaders).some(l=>l.id===s.trigger.lord),s.trigger.lord)}
 for(let m=0;m<16;m++){const k={};D.begin(k,c);let e=null,n=0;while(!e){A(n<8);e=D.answer(k,Q,Math.min(m>>n++&1,D.stepOf(Q,k.tales.now).choices.length-1),100)}A.equal(k.tales.now,null);A.deepEqual(k.tales.done,[c.id]);A.equal(k.tales.next,1000);paths++}}
const k={};A.equal(D.nextTale(k,Q,10,()=>1),null);A.equal(D.nextTale(k,Q,900,c=>c.id==='mist'?0:9).id,'mist');D.refuse(k,D.chainOf(Q,'mist'),900);A.equal(D.nextTale(k,Q,1900,c=>c.id==='mist'?0:9).id!=='mist',true);
console.log('deeds OK, '+paths+' paths');
