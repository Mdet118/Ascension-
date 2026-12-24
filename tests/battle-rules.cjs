// Campaign battle rules (game/siege/rules.js): fair sides, a counter triangle, facing, morale, one lord order, good orders pay, and fights
// nobody watches use the same battle.
const assert=require('assert'),S=require('../game/siege/siege'),C=require('../game/siege/campaign'),L=require('../game/siege/settlement'),Q=require('../slice/squads'),City=require('../slice/city'),R=S.Rules;
const T=['infantry','archers','cavalry'];let z=5;const J=n=>{z=z*16807%2147483647;return Math.round(n*(.94+.12*z/2147483647))};
function mk(a,b,o={}){let i=0;const groups=[];for(const [team,l] of [[0,a],[1,b]])T.forEach((type,k)=>groups.push({index:i++,team,type,count:l[k],damage:1,armor:1,range:1,siege:1,morale:o.morale&&!team?o.morale:1,charge:1}));
  return C.populate(S.field({x:1,y:1,biome:'plains',seed:1}),{groups,support:[],style:o.style,ability:o.ability},S)}
function run(s,f){let k=0;while(!s.winner&&s.time<400){if(f&&k++%15===0)f(s);S.tick(s,1/30)}return s}
function wins(a,b,o,f,n=8){let w=0,left=0;for(let i=0;i<n;i++){const s=run(mk(a.map(J),b.map(J),o),f);if(s.winner==='Merrow wins')w++;left+=s.score[0]-s.score[1]}return{w,left:Math.round(left/n)}}
const inf=[200,0,0],arc=[0,200,0],cav=[0,0,200],mix=[84,66,50];
for(const [n,x,y] of [['infantry beat cavalry',inf,cav],['cavalry beat archers',cav,arc],['archers beat infantry',arc,inf]]){
  const a=wins(x,y),b=wins(y,x);console.log(n,a.w+'/8 attacking,',8-b.w+'/8 defending');assert(a.w>=5&&b.w<=3&&a.w+8-b.w>=12,n)}
{const m=wins(mix,mix,{},null,80);console.log('mirror: attacker wins',m.w+'/80');assert(m.w>=28&&m.w<=52,'neither side of a mirror is favoured')}
// facing
{const b={x:0,z:0,angle:0};assert.equal(R.facing({x:0,z:5},b),1);assert.equal(R.facing({x:5,z:0},b),R.FLANK);assert.equal(R.facing({x:0,z:-5},b),R.REAR)}
// morale: squads break with men left, a braver army holds longer, a rally brings them back
{const s=run(mk(mix,[126,99,75]));assert(s.breaks.length>0&&s.winner==='Ravenhost wins');
  const plain=wins(mix,mix,{},null,12),brave=wins(mix,mix,{morale:1.3},null,12);console.log('morale skill: wins',plain.w+' ->',brave.w,'of 12');assert(brave.w>plain.w,'a commander who lifts morale matters in 3D');
  const r=mk(mix,mix,{ability:'rally'});assert(!S.power(r,0),'no order before the fight');while(!Object.keys(r.rout).some(q=>q<6)&&!r.winner)S.tick(r,1/30);if(S.rallyIdle(r,0))assert(!S.power(r,0)&&!r.spent[0],'a rally too early is kept, not wasted');while(S.rallyIdle(r,0)&&!r.winner)S.tick(r,1/30);assert(!r.winner,'there is a moment for it');
  const q=Object.keys(r.rout).find(q=>q<6),before=r.morale[q];assert(S.power(r,0)&&r.morale[q]>before&&!r.rout[q]);assert(!S.power(r,0),'one order per battle')}
// your men have good sense: without an order they do better than men who only run forward; an order of yours is never touched
{const f={style:'bold',ability:'rally'},go=s=>{s.sense=true},plain=wins(mix,mix,f,null,16),sense=wins(mix,mix,f,go,16);console.log('good sense: wins',plain.w+' ->',sense.w,'of 16');assert(sense.w>plain.w);
  const s=mk(mix,mix,f);s.sense=true;for(let i=0;i<30;i++)S.tick(s,1/30);const bow=S.formations(s).find(g=>g&&g.team&&S.kind(g.q)===3).q;assert(S.attack(s,2,bow)&&S.stance(s,0,true));for(let i=0;i<90;i++)S.tick(s,1/30);assert.equal(s.focus[2],bow,'your order stands');assert.equal(s.held[0],true,'who holds, holds')}
// your word: a skill you order lasts longer than one they use themselves. Seen from behind: 1.5, beside 1.25, in front 1; a squad hit from behind panics
{const k=S.Skills,a=mk(mix,mix),q=Object.keys(a.skill).map(Number).find(q=>q<6&&a.skill[q].kind!=='volley'),span=w=>{const s=mk(mix,mix);S.tick(s,1/30);s.skill[q].fill=1;assert(k.use(s,q,null,w));for(let i=0;i<40&&!(s.skill[q].until>s.time);i++)S.tick(s,1/30);return s.skill[q].until-s.time};assert(span(0)>span(.5)*1.3,'your word counts for more')}
{const s=mk([120,0,60],arc);for(let i=0;i<3;i++)S.tick(s,1/30);const g=S.formations(s).find(g=>g&&g.team),f=S.faces(s,g.q),at=(u,k)=>{const n=k*(1.6+u.id%2*.9),w=(u.id%9-4)*.9;u.x=f.x+Math.sin(f.angle)*n+Math.cos(f.angle)*w;u.z=f.z+Math.cos(f.angle)*n-Math.sin(f.angle)*w};assert.equal(S.cameFrom(s,g.q,{x:f.x-Math.sin(f.angle)*20,z:f.z-Math.cos(f.angle)*20}),R.REAR);assert.equal(S.cameFrom(s,g.q,{x:f.x+Math.sin(f.angle)*20,z:f.z+Math.cos(f.angle)*20}),1);
  // guards hold them in front, the horses come from behind
  for(const u of s.units)if(!u.team)at(u,S.kind(u.squad)===2?-3.2:1);const before=s.morale[g.q];let said=null;for(let i=0;i<150&&!said;i++){S.tick(s,1/30);said=s.fx.find(x=>x.kind==='behind'&&!x.team)}assert(said&&said.on===g.q&&S.kind(said.q)===2&&s.morale[g.q]<before-15,'a hit from behind is said, and they panic')}
// orders: ride round for the archers, let the foot come to you, keep the lord's order for the break
const good=s=>{const f=S.formations(s).filter(g=>g&&g.alive),foe=f.filter(g=>g.team),me=f.filter(g=>!g.team),up=foe.filter(g=>!s.rout[g.q]),d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);if(!foe.length)return;const pool=up.length?up:foe;
  for(const m of me){if(s.rout[m.q])continue;const k=S.kind(m.q),near=pool.slice().sort((a,b)=>d(m,a)-d(m,b))[0];if(k===3)continue;
    if(k===2){const bow=pool.find(g=>S.kind(g.q)===3);if(s.time<17)S.stance(s,2,true);else if(bow&&!s.rode){if(!s.wide){s.wide=1;S.direct(s,2,50,-20)}if(m.x>44||s.time>30)s.rode=1}else S.attack(s,2,(bow||near).q);continue}
    if(s.time<11){S.stance(s,m.q,true);continue}
    const horse=pool.find(g=>S.kind(g.q)===2&&d(m,g)<26);S.attack(s,m.q,(horse||near).q)}
  if(s.time>14&&me.some(m=>s.rout[m.q]))S.power(s,0)};
{let g=0,n=0,gl=0,nl=0;for(const style of ['bold','careful','cunning']){const a=wins(mix,mix,{style,ability:'rally'},good),b=wins(mix,mix,{style,ability:'rally'});g+=a.w;n+=b.w;gl+=a.left;nl+=b.left;console.log(style,'good orders',a,'no orders',b)}
  assert(gl>nl&&g>=n,'good orders beat no orders')}
// a fight you skip: same rules, casualties counted, no soldiers invented
const roster=l=>T.map((type,i)=>({type,count:l[i]})).filter(q=>q.count);
for(const kind of [null,'camp','village','town','fort','castle'])for(const defend of kind&&kind!=='camp'?[false,true]:[false]){
  const siege=!!kind&&kind!=='camp',pl=kind?{id:'a',kind,x:40,y:30}:null,city=City.create(kind||'village',1),b=Q.create(roster([84,66,50]),roster(defend?[60,50,40]:[30,20,10]),undefined,siege?City.toLayout(city):[],{siege,attacker:defend?'foe':'you'});
  Object.assign(b,{me:{x:40,y:35},foe:{x:40,y:30,place:defend?null:pl},defend:defend?pl:null,biome:'forest'});const t=Date.now(),r=C.resolve({cityOf:()=>city},b,{S,L});
  assert(r&&b.over,kind+' resolves');assert(b.squads.every(q=>q.count>=0&&q.count<=q.start));assert.equal(b.over.winner,'you',kind+' '+defend);console.log('skipped fight',kind,defend?'defending':'attacking',Math.round(r.time)+'s,',Q.total(b,'you'),'left,',Date.now()-t,'ms')}
// infantry against archers: watched and skipped now agree
{const b=Q.create(roster([200]),roster([0,200]),undefined,[],{});Object.assign(b,{me:{x:4,y:5},foe:{x:4,y:3},biome:'plains'});const r=C.resolve({cityOf:()=>null},b,{S,L}),s=run(C.populate(S.field({biome:'plains'}),C.encounter({cityOf:()=>null},b),S));
  assert.equal(r.won,s.winner==='Merrow wins')}
console.log('battle-rules: ok');
