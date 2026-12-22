// The lords (game/siege/hero.js) and the ground (game/siege/field.js): fair ground, what it does, heart, duels, and everybody a quarter slower.
const A=require('node:assert/strict'),S=require('../game/siege/siege'),C=require('../game/siege/campaign'),{Land:F,Hero:H,Rules:R}=S,T=['infantry','archers','cavalry'];
A.equal(R.STRIDE,.75);
const seen={};for(const b of['plains','forest','hills','desert','snow','river','swamp','mountain'])for(let i=1;i<60;i++){const g=F.make(b,i*7919);seen[g.sky]=1;if(g.river)seen.river=1;if(g.hills.length)seen.hills=1;if(g.woods.length)seen.woods=1;A.deepEqual(g,F.make(b,i*7919));
 for(const [x,z]of[[10,20],[30,12],[0,1],[22,3],[-14,25]]){A(Math.abs(F.rise(g,x,z)-F.rise(g,-x,-z))<1e-9,'fair hills');A.equal(F.wet(g,x,z),F.wet(g,-x,-z),'fair river');A.equal(F.wooded(g,x,z),F.wooded(g,-x,-z),'fair woods')}
 for(let x=-46;x<=46;x+=4)A(!F.wet(g,x,40)&&F.rise(g,x,45)<.01,'both armies start on dry, flat ground')}
for(const k of['clear','rain','fog','dusk','night','snow','sand','river','hills','woods'])A(seen[k],k+' happens');
const g={biome:'plains',hills:[{x:0,z:20,r:12,h:3}],woods:[{x:30,z:20,r:8}],river:{bend:0,ford:22,bridge:true},sky:'rain'},at=(x,z,a=0)=>({x,z,angle:a});
A.equal(F.wet(g,0,0),'bridge');A.equal(F.wet(g,22,0),'ford');A.equal(F.wet(g,10,0),'deep');A(F.pace(g,at(10,0))<F.pace(g,at(22,0))&&F.pace(g,at(22,0))<F.pace(g,at(0,0)));
A(F.blow(g,at(0,20),at(0,34),false,true)>F.blow(g,at(0,34),at(0,20),false,true),'a charge likes to go down');A(F.blow(g,at(0,40),at(30,20),true)<F.blow(g,at(0,40),at(40,40),true),'woods hide men');A(F.reach(g,at(0,20))>F.reach(g,at(0,40)));A(F.say(g).length>=3);
function mk(o={}){let i=0;const groups=[];for(const team of[0,1])T.forEach((type,k)=>groups.push({index:i++,team,type,count:[84,66,50][k],damage:1,armor:1,range:1,siege:1,morale:1,charge:1}));const h=[{name:'You',id:'a',might:3},{name:'He',id:'b',p:{B:o.B??4,C:3},might:3,bold:true}];h.seed=o.seed||1;return C.populate(S.field({x:1,y:1,biome:'plains'}),{groups,support:[],style:o.style||'bold',ground:o.ground||null,heroes:o.none?null:h},S)}
const go=(s,t)=>{const e=s.time+t;while(s.time<e&&!s.winner)S.tick(s,1/30)};
// he gives heart, and his fall is felt
{const s=mk();go(s,3);const q=Object.keys(s.inspired).find(q=>s.lines[q].team===0);A(q!=null,'squads near him take heart');A(H.zeal(s,q)>1);const m=s.morale[3];H.down(s,s.heroes[0],'cut down');A(s.morale[3]<m);A.equal(H.up(s.heroes[0]),false)}
{const s=mk();go(s,1);A(H.order(s,0,[{x:30,z:20}],null));const h=s.heroes[0],d=Math.hypot(h.x-30,h.z-20);go(s,4);A(Math.hypot(h.x-30,h.z-20)<d-8,'he rides where you send him')}
// the duel
{const s=mk({B:2});go(s,5);const m=s.morale[10];A.equal(H.call(s,0),'refused');A(s.morale[10]<m,'a coward costs his men their heart');A.equal(H.call(s,0),null,'one duel in a battle')}
{let won=0;for(let k=1;k<30;k++){const s=mk({seed:k});go(s,5);A.equal(H.call(s,0),'duel');let r,n=0;while(s.duel&&n++<40)r=H.play(s,{strike:'guard',guard:'feint',feint:'strike'}[s.duel.shown]);won+=r.end==='won'}console.log('reading him wins',won+'/29');A(won>=22,'who reads the signs wins')}
{let won=0;for(let k=1;k<60;k++){const s=mk({seed:k});go(s,5);H.call(s,0);let r,n=0;while(s.duel&&n++<60)r=H.play(s,H.MOVES[(k+n)%3]);won+=r.end==='won'}console.log('guessing wins',won+'/59');A(won>12&&won<47,'guessing is a coin')}
{const s=mk();go(s,5);H.call(s,0);A(H.yieldIt(s)&&!s.duel&&H.up(s.heroes[0]),'you can break it off alive')}
// ground and lords in whole battles
for(const k of[3,11,29]){const s=mk({ground:F.make('river',k),style:'careful'});s.deputy='careful';while(!s.winner&&s.time<400)S.tick(s,1/15);A(s.winner,'the battle ends');A(s.units.every(u=>Number.isFinite(u.x+u.z+u.y)))}
// two functions with one name in the battle picture: the later one silently wins (it broke defending a wall once)
{const names=require('node:fs').readFileSync(require('node:path').join(__dirname,'../game/siege/view.js'),'utf8').match(/^function (\w+)/gm);A.equal(new Set(names).size,names.length,'every function has its own name')}
console.log('lords-field: ok');
