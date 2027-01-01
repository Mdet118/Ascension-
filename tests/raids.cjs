// raids: only from rulers who dislike you, never hopeless, never too soon
const ok=require('node:assert/strict'),R=require('../game/raids.js');const k=(id,style,rel,d=80)=>({id,style,rel,d});
ok.equal(R.who([k('a','Aggressive',25),k('b','Economic',60)]),null,'friends stay at home');ok.equal(R.who([k('a','Defensive',0),k('b','Economic',5)]),null,'peaceful rulers too');
ok.equal(R.who([k('a','Aggressive',0),k('b','Economic',-60)]).id,'b','whoever hates you most');ok.equal(R.who([k('a','Aggressive',0,150)]).id,'a','distance does not save you from a fighter');ok.equal(R.who([]),null);
ok.equal(R.who([{...k('a','Aggressive',0),again:true},k('b','Aggressive',5)]).id,'b','not always the same one');
const K=require('../game/kingdoms.js');let last=0;for(let n=0;n<12;n++){const m=R.men(300,n,false);ok(m>=last&&m<300,'more every time, never more than the walls can take');last=m;ok(!K.resolve(m,300).attWins);ok(R.men(300,n,true)<=240)}
ok.equal(R.men(0,0),R.MIN);ok.equal(R.men(9999,9),R.MAX);
const P=[{castle:true,def:500},{castle:false,def:90,id:1},{castle:false,def:40,id:2}];ok.equal(R.where(P,0).id,2);ok(R.where(P,3).castle);ok(R.where([P[0]],0).castle);ok.equal(R.where([],0),null);
ok(R.gap(0)>R.gap(5)&&R.gap(99)===R.GAP[1]);ok(R.price(100)>R.spoils(100).gold,'paying costs more than fighting brings');for(const p of[{C:5},{H:5},{M:4},{B:5},{},null])ok(require('../game/dialogue.js').tones.includes(R.toneOf(p)));ok(R.gap(0,'easy')>R.gap(0)&&R.gap(0,'hard')<R.gap(0));ok(R.men(300,2,false,'easy')<R.men(300,2)&&R.men(300,2)<R.men(300,2,false,'hard'));console.log('raids OK');
