// Fishing, hunting, the book, prices and people on the road (rules only).
const A=require('node:assert/strict'),W=require('../game/wilds'),C=require('../game/court');
let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},K=()=>({res:{food:100,wood:300,gold:300,iron:0}});
// the line: a good hand lands every fish, a hand that does nothing or pulls the wrong way loses it
const play=(id,f)=>{const s=W.fight(W.of(id));for(let i=0;i<60*90&&!s.end;i++)W.reel(s,1/60,f(s),rnd);return s};
for(const f of W.FISH){let slow=0;for(let i=0;i<20;i++){const g=play(f.id,s=>s.t>.74?null:-s.dir);A.equal(g.end,'caught',f.id);slow=Math.max(slow,g.time)}A(slow>4&&slow<25,f.id+' '+slow);A.equal(play(f.id,()=>null).end,'lost');A.equal(play(f.id,s=>s.dir).end,'snap')}
// a slow hand (it notices a turn after .45 s) lands the easy ones nearly always and the hard ones often
const lazy=id=>{let n=0;for(let i=0;i<300;i++){let see=1,late=0,hot=0,slow=.35;const s=play(id,s=>{if(s.dir!==see&&(late+=1/60)>slow){see=s.dir;late=0;slow=.25+rnd()*.35}hot=s.t>.76?hot+1/60:0;return hot>.3?null:-see});n+=s.end==='caught'}return n/300};
const easy=lazy('perch'),hard=lazy('catfish'),king=lazy('king');console.log('a slow hand lands perch',easy,'catfish',hard,'the Old King',king);A(easy>.93&&hard>.5&&hard<=easy&&king>.25&&king<.95);
// where and when
const c={still:1,part:'morning',season:'spring'},n={};for(let i=0;i<4000;i++){const f=W.fishHere(c,rnd).id;n[f]=(n[f]||0)+1}A(n.trout>n.perch&&!n.salmon&&!n.char&&!n.king);A.equal(W.fishHere({cold:1,part:'day',season:'winter'},()=>.999).id!=='king',true);
const b={};for(let i=0;i<4000;i++){const x=W.beastHere({biome:'forest',part:'day',season:'autumn',dawn:true},rnd).id;b[x]=(b[x]||0)+1}A(b.whitestag>600&&b.stag&&!b.goat);A.equal(W.beastHere({biome:'desert',part:'day',season:'summer'},rnd),null);
for(const x of W.BEASTS)for(const t of x.at.split(' '))A(W.huntable(t));
A.equal(W.part(0),'morning');A(C.season(0).id==='spring');
// a spot rests after three tries
{const k=K(),q=W.key('f',10,10);A.equal(W.left(k,q,0),3);W.use(k,q,0);W.use(k,q,5);W.use(k,q,9);A.equal(W.left(k,q,10),0);A(W.wait(k,q,10)>500);A.equal(W.use(k,q,10),0);A.equal(W.left(k,q,9+W.REST),3)}
// the hunt
{let L=0;for(let i=0;i<200;i++){const t=W.trail(rnd);A(t.left&&t.right&&t.left!==t.right);L+=t.good==='left'}A(L>60&&L<140)}A(W.sway(0,.2)>.5&&W.sway(2,.2)<.12&&W.sway(7,.2)>W.sway(2,.2));A.equal(W.shot(0,.1),'clean');A.equal(W.shot(.4,.1),'hit');A.equal(W.shot(1,0),'miss');
// bag, book, market
{const k=K();for(let i=0;i<W.BAG;i++)A(W.keep(k,'trout',1));A(!W.keep(k,'trout',1));const far={kind:'hub',x:5,y:5,water:20,wood:2},near={kind:'village',x:5,y:5,water:1,wood:2};A(W.rate(far,true,0)>W.rate(near,true,0)*1.4);const g=W.price(k,'trout',1);A.equal(g,12*W.BAG);A.equal(W.sell(k,'trout',1),g);A.equal(k.res.gold,300+g);A.equal(W.count(k),0);W.keep(k,'boar');A.equal(W.eat(k,'boar',120),40);A.equal(k.res.food,120);
 A(W.found(k,'trout',3).first);A(W.found(k,'trout',5).best);A(!W.found(k,'trout',4).best);A.equal(W.prize(k),null);W.found(k,'pike',9);W.found(k,'doe',1);A.equal(W.prize(k).need,3);A.equal(W.prize(k),null);A.equal(W.PRIZES.at(-1)[0],W.ALL.length)}
{const k=K();A(W.hut(k,3,3,1));k.wild.fished=3;A.equal(W.hut(k,3,3,1),null);A.equal(k.res.wood,180);A(W.hut(k,40,40,1));A.equal(W.hutRates(k).food,W.HUT_FOOD);A.deepEqual(W.hutRates(K()),{})}
// people: every choice can be made by someone, and nothing costs more than you have
for(const m of W.MEET){A(m.o.some(o=>!o.cost),m.id+' has a free way out');for(const[i,o]of m.o.entries()){const k=K();A(W.choose(k,m,i,rnd));for(const r in k.res)A(k.res[r]>=0);A.equal(!!W.choose({res:{food:0,wood:0,gold:0,iron:0}},m,i,rnd),!o.cost);for(const x of o.outs)A(!x.item||W.of(x.item))}}
{const k=K(),ev=[];let t=0;for(;t<6000;t+=5)ev.push(...W.tick({time:t,rnd,ahead:()=>({x:1,y:1})},k).map(e=>[t,e.type]));const m=ev.filter(e=>e[1]==='met');console.log('meetings in 100 minutes',m.length);A(m.length>=8&&m.length<=16);A(ev.some(e=>e[1]==='rumor'));for(let i=1;i<m.length;i++)A(m[i][0]-m[i-1][0]>=200)}
// a full trip is worth it, but does not replace farms and taxes: what three casts bring
{let g=0;for(let i=0;i<3000;i++)g+=W.fishHere(c,rnd).gold;console.log('three casts are worth',(g/1000).toFixed(0),'gold');A(g/1000>25&&g/1000<60)}
console.log('wilds OK');
