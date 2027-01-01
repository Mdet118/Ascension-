// tasks of the day: three, the same for everybody, never two that count the same; what is done pays once; a new day starts anew
const ok=require('node:assert/strict'),D=require('../game/daily.js');const seen=new Set();
for(let i=0;i<800;i++){const d=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10),L=D.list(d);ok.deepEqual(L,D.list(d));ok.equal(L.length,3);ok.equal(new Set(L.map(t=>t.what)).size,3,d);ok.equal(L[0].where,'waves');ok.equal(L[1].where,'campaign');L.forEach(t=>seen.add(t.id))}
ok.equal(seen.size,D.TASKS.length,'every task comes up');
const d='2027-01-02';let s=D.read(null,d);ok.equal(D.claim(s),0);const L=D.list(d);D.did(s,L[0].what,L[0].n);ok.equal(D.claim(s),D.PAY);ok.equal(D.claim(s),0,'only once');for(const t of L.slice(1))D.did(s,t.what,t.n);ok.equal(D.claim(s),2*D.PAY+D.ALL);ok.equal(D.claim(s),0);
s=D.read(JSON.parse(JSON.stringify(s)),d);ok.equal(D.claim(s),0,'kept');ok.equal(Object.keys(D.read(s,'2027-01-03').n).length,0,'a new day');ok.deepEqual(D.read({d,n:{'<b>':5,kill:-4,night:'x'},paid:3},d).n,{kill:0,night:0});
s=D.read(null,d);D.did(s,'deep',3);D.did(s,'deep',2);ok.equal(s.n.deep,3);ok(3*D.PAY+D.ALL<=40,'a small pay');console.log('daily OK');
