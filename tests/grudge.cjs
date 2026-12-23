// The rival remembers (game/grudge.js): events become letters, answers change how he comes, respect can end the feud. And a building being raised goes on working.
const A=require('node:assert/strict'),G=require('../game/grudge'),E=require('../game/economy');
const sly={C:5,H:2,M:2},fair={C:2,H:5,M:4},hard={C:2,H:2,M:2,B:4};
for(const k in G.HEAT){A(G.WEIGHT[k],k+' has a weight');for(const v of['sly','fair','hard'])A(G.SAY[k][v].length>30,k+' '+v)}
{const st={};G.add(st,'beat-wall',100,'Kingsward');A.equal(G.letter(st,sly,120),null,'he needs time to write');G.add(st,'duel-won',110,'Kingsward');const m=G.letter(st,sly,200);A.equal(m.kind,'duel-won','the heavier thing');A.equal(m.voice,'sly');G.sent(st,200);A.equal(G.letter(st,sly,9999),null,'nothing new, no letter');
 G.add(st,'beat-wall',250,'Kingsward');A.equal(G.letter(st,sly,400),null,'not twice in five minutes');const n=G.letter(st,fair,600);A(/Kingsward/.test(n.text[0]));A(/^Two times/.test(n.text[1]),n.text[1]);A(!/[{}]/.test(n.text.join('')))}
{const st={};G.of(st);const n=G.men(st,100);A.equal(n,100);for(let i=0;i<3;i++)G.answer(st,'mock');A(G.furious(st));A(G.men(st,100)>115);A.equal(G.raids(st,4),6);A.equal(G.answer(st,'pay').gold,G.PRICE)}
{const st={};G.add(st,'freed',0);for(let i=0;i<2;i++)G.answer(st,'civil');G.add(st,'beat-field',10,'Varnholt');const m=G.letter(st,fair,900);A(m.peace,'respect can end it');G.answer(st,'peace');A.equal(G.raids(st,4),0);A(!G.furious(st))}
A.throws(()=>G.add({},'nonsense',0));
{const k=E.newKingdom(),c={id:'c',w:12,h:12,tiles:Array.from({length:144},()=>({terrain:'grass'}))};k.cities=[c];Object.assign(c.tiles[0],{building:'Hall',level:2});Object.assign(c.tiles[1],{building:'Lumbermill',level:2});const wood=E.rates(k).wood;for(const t of[c.tiles[0],c.tiles[1]]){t.pending=3;t.remaining=500}A.equal(E.keepTier(k),2,'the keep counts while it is raised');A.equal(E.rates(k).wood,wood,'and the mill goes on sawing');c.tiles[2].building='Lumbermill';c.tiles[2].level=1;c.tiles[2].remaining=30;A.equal(E.rates(k).wood,wood,'a new one has to be finished first')}
console.log('grudge: ok');
