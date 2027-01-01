// letters from other rulers: every reason and every kind of writer has words, with no holes; who writes; how often; what an answer does
const ok=require('node:assert/strict'),L=require('../game/letters.js'),{lords}=require('../game/rival-lore.js');
const o={p:'Varnholt',x:'Vellmark',n:5,c:'Elin'},kinds=['bold','kind','greedy','sly'],P={bold:{B:5,A:5},kind:{H:5,M:5},greedy:{G:5,C:4},sly:{C:5,A:5,B:1}};
for(const why in L.TEXT)for(const k of kinds){const w=L.write({...o,why},{personality:P[k]});ok.equal(w.kind,k);ok(!/[{}]/.test(w.text+w.answers.map(a=>a.text).join()),w.text);ok(w.text.length<190);ok.equal(w.answers.length,2);ok.equal(w.answers.filter(a=>a.likes).length,1);for(const a of w.answers)ok.equal(L.answer(k,a.style).change,a.likes?L.LIKE:L.DISLIKE)}
const count={};for(const l of lords.filter(l=>l.isHead)){const k=L.kindOf(l.personality);count[k]=(count[k]||0)+1}for(const k of kinds)ok(count[k]>=3,'every kind of writer exists: '+JSON.stringify(count));
const k=(id,x,war,rel={})=>({id,war,places:[{x,y:0}],rel:q=>rel[q]||0}),at={x:0,y:0};
ok.deepEqual([L.about({type:'won',at,from:null},[k('a',10),k('b',5)])].map(r=>[r.k.id,r.why])[0],['b','near']);ok.equal(L.about({type:'won',at,from:null},[k('a',90)]),null,'nobody far away cares');ok.equal(L.about({type:'won',at,from:null},[k('a',5,true)]),null,'an enemy does not write');
ok.equal(L.about({type:'won',at,from:'z'},[k('a',50,false,{z:-60}),k('b',5)]).why,'foe');ok.equal(L.about({type:'won',at,from:'z'},[k('a',50,false,{z:70})]).why,'friend');ok.equal(L.about({type:'lost',at,from:'z'},[k('z',1),k('a',20)]).k.id,'a','not the one who took it');
ok(L.may({at:0,sent:[]},'a','near',L.PAUSE));ok(!L.may({at:0,sent:[]},'a','near',L.PAUSE-1));ok(!L.may({at:0,sent:['a:near']},'a','near',1e6));console.log('letters OK',count);
