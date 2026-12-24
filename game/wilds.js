// Life on the road: fishing, hunting, the collection book, what a market pays, people you meet, treasure maps, lookout towers and rumors.
// Pure rules: no screen, no clock and no dice of their own (time and rnd come from the caller). The screens are in wilds-ui.js. All numbers are GUESS.
(function(root){
'use strict';
const CASTS=3,REST=600,BAG=14,HUT={wood:120,gold:60},HUT_FOOD=30,HUT_AFTER=3,MAP_GOLD=60,MEET_FIRST=150,MEET_EVERY=[200,380],MEET_STAY=300,RUMOR_FIRST=420,RUMOR_EVERY=1500,RUMOR_STAY=1200;
// w: how often; hard: 0 easy to 1 a legend; good: what you sell
const FISH=[
 {id:'perch',name:'Perch',good:'Perch',gold:8,food:8,hard:.15,w:6,lb:[1,3]},
 {id:'trout',name:'Silver trout',good:'Silver trout',gold:12,food:10,hard:.3,w:5,lb:[2,6],part:{morning:3}},
 {id:'carp',name:'Golden carp',good:'Golden carp',gold:16,food:14,hard:.42,w:3,lb:[4,12],only:{still:1},season:{summer:2}},
 {id:'salmon',name:'Salmon',good:'Salmon',gold:19,food:16,hard:.52,w:3,lb:[6,18],not:{still:1},season:{autumn:2.5}},
 {id:'pike',name:'Pike',good:'Pike',gold:23,food:18,hard:.66,w:2,lb:[8,24]},
 {id:'char',name:'Ice char',good:'Ice char',gold:26,food:16,hard:.58,w:4,lb:[3,9],only:{cold:1}},
 {id:'catfish',name:'Catfish',good:'Catfish',gold:30,food:26,hard:.78,w:1.1,lb:[15,60],part:{night:4,evening:2}},
 {id:'king',name:'The Old King',good:'Scale of the Old King',gold:180,food:0,hard:1,w:0,lb:[90,130],legend:1}];
const BEASTS=[
 {id:'doe',name:'Doe',good:'Deer hide',gold:16,food:26,hard:.2,w:6,at:'forest plains hills swamp'},
 {id:'stag',name:'Stag',good:'Stag hide',gold:27,food:36,hard:.5,w:3,at:'forest hills',season:{autumn:2}},
 {id:'boar',name:'Boar',good:'Boar meat',gold:20,food:40,hard:.4,w:4,at:'forest swamp hills'},
 {id:'goat',name:'Mountain goat',good:'Goat horns',gold:24,food:24,hard:.55,w:5,at:'mountain hills badlands snow'},
 {id:'wolf',name:'Wolf',good:'Wolf pelt',gold:30,food:0,hard:.68,w:2,at:'forest mountain tundra',part:{night:3},season:{winter:2}},
 {id:'bear',name:'Bear',good:'Bear pelt',gold:44,food:44,hard:.8,w:1.1,at:'forest mountain',not:'winter'},
 {id:'snowwolf',name:'Snow wolf',good:'White pelt',gold:46,food:0,hard:.82,w:2.5,at:'snow tundra'},
 {id:'whitestag',name:'The White Stag',good:'Golden antlers',gold:210,food:0,hard:1,w:0,at:'forest',legend:1}];
const BIRDS=[
 {id:'duck',name:'Wild duck',good:'Ducks',gold:9,food:12,hard:.2,w:0},
 {id:'goldbird',name:'The golden bird',good:'Golden feather',gold:55,food:0,hard:.8,w:0,legend:1},
 {id:'beast',name:'The great beast',good:'Claws of the beast',gold:120,food:60,hard:1,w:0,legend:1}];
const ALL=FISH.concat(BEASTS,BIRDS),of=id=>ALL.find(a=>a.id===id),isFish=id=>FISH.some(f=>f.id===id);
const state=K=>{const s=K.wild=K.wild||{};s.bag=s.bag||{};s.book=s.book||{};s.rest=s.rest||{};s.huts=s.huts||[];s.towers=s.towers||[];s.prizes=s.prizes||0;return s};
// ---- time of day, the same clock that lights the map (look.js hour)
const phase=t=>((t/720)+.18)%1,part=t=>{const p=phase(t);return p>.95||p<.2?'morning':p<.55?'day':p<.72?'evening':'night'},dawn=t=>{const p=phase(t);return p>.95||p<.08};
const pick=(L,rnd)=>{const n=L.reduce((a,o)=>a+o[1],0);if(!(n>0))return null;let r=rnd()*n;for(const o of L){r-=o[1];if(r<=0)return o[0]}return L[L.length-1][0]};
const odds=(a,c)=>a.w*((a.part||{})[c.part]||1)*((a.season||{})[c.season]||1);
// c: {still, cold, part, season}
function fishHere(c,rnd){const L=FISH.filter(f=>f.w>0&&(!f.only||Object.keys(f.only).every(k=>c[k]))&&(!f.not||!Object.keys(f.not).some(k=>c[k]))).map(f=>[f,odds(f,c)]);return pick(L,rnd)}
// c: {biome, part, season, dawn}
function beastHere(c,rnd){if(c.biome==='forest'&&c.season==='autumn'&&c.dawn&&rnd()<.22)return of('whitestag');return pick(BEASTS.filter(b=>b.w>0&&b.at.split(' ').includes(c.biome)&&b.not!==c.season).map(b=>[b,odds(b,c)]),rnd)}
const huntable=b=>BEASTS.some(x=>x.at.split(' ').includes(b));
const weigh=(a,rnd)=>Math.round((a.lb[0]+(a.lb[1]-a.lb[0])*Math.pow(rnd(),1.7))*10)/10;
// ---- a spot gives a few tries, then it needs rest
const key=(kind,x,y)=>kind+Math.floor(x/9)+','+Math.floor(y/9);
function left(K,k,t){const r=state(K).rest[k];if(!r)return CASTS;if(t>=r.until||t<r.until-REST-1)return CASTS;return Math.max(0,CASTS-r.n)}
function use(K,k,t){const s=state(K),n=left(K,k,t);if(n<=0)return 0;s.rest[k]={n:CASTS-n+1,until:t+REST};for(const q in s.rest)if(s.rest[q].until<t)delete s.rest[q];return n-1}
const wait=(K,k,t)=>{const r=state(K).rest[k];return r&&left(K,k,t)<=0?Math.ceil(r.until-t):0};
// ---- what the three games of wild3d/ bring home. A round always gives something to your stores and a little for the market; a tired spot gives nothing more
const COMMON=['perch','trout','salmon','char'],PER_FISH=1,PER_BIRD=3,SHARE={fish:10,fishMost:3,birds:4,birdsMost:3},COST=[60,140,260,420],CLOAK=.93;
// c as in fishHere. Up to three shoals, and sometimes a rare pair
function waters(c,rnd){const L=FISH.filter(f=>COMMON.includes(f.id)&&(!f.only||Object.keys(f.only).every(k=>c[k]))&&(!f.not||!Object.keys(f.not).some(k=>c[k]))).map(f=>[f.id,odds(f,c)]),kinds=[];while(kinds.length<3&&L.length){const k=pick(L,rnd);kinds.push(k);L.splice(L.findIndex(o=>o[0]===k),1)}
  const cat=c.part==='night'?.75:c.part==='evening'?.5:.18,rare=rnd()<cat?'catfish':c.still?'carp':null;return{kinds,rare,pike:1}}
// into the bag while there is room; what does not fit becomes food
const stow=(K,L)=>{const out={};let food=0;for(const[id,q]of L){if(keep(K,id,q))out[id]=(out[id]||0)+1;else food+=Math.round(of(id).food/2)}return{out,food}};
const feed=(K,n,cap)=>{const a=K.res.food;K.res.food=Math.max(a,Math.min(cap,a+n));return Math.round(K.res.food-a)};
// kept: {kind: how many}. paid: false when the water is tired
function bringFish(K,kept,cap,rnd,paid){const s=state(K),ids=Object.keys(kept).filter(k=>kept[k]>0&&of(k)),n=ids.reduce((a,k)=>a+kept[k],0),news=[];s.fished=(s.fished||0)+n;
  for(const id of ids){let lb=0;for(let i=0;i<Math.min(6,kept[id]);i++)lb=Math.max(lb,weigh(of(id),rnd));const b=s.book[id],f=found(K,id,lb);s.book[id].n=(b?b.n:0)+kept[id];if(f.first)news.push(id)}if(kept.king)s.rumor=null;
  if(!paid||!n)return{n,news,bag:{},food:0};
  const all=[];for(const id of ids)for(let i=0;i<kept[id];i++)all.push(id);all.sort((a,b)=>of(b).gold-of(a).gold);const m=Math.min(SHARE.fishMost,Math.max(1,Math.floor(n/SHARE.fish)))+(kept.king?1:0),b=stow(K,all.slice(0,m).map(id=>[id,1]));return{n,news,bag:b.out,food:feed(K,(n-m)*PER_FISH+b.food,cap)}}
// your hounds follow the falcon: the better the flight, the surer they bring down something bigger. c as in beastHere; legend: the White Stag was followed
function bringBirds(K,n,rare,c,cap,rnd,paid,legend,chain){const s=state(K),news=[],see=(id,k)=>{const b=s.book[id];if(found(K,id,0).first)news.push(id);s.book[id].n=(b?b.n:0)+(k||1)};if(n)s.hunted=(s.hunted||0)+1;const ducks=n-(rare?1:0);if(ducks>0)see('duck',ducks);if(rare)see('goldbird');
  let big=null;if(paid&&n)big=legend?(n>=9?of('whitestag'):null):rnd()<(n>=9?1:n>=5?.85:.45)?beastHere(Object.assign({},c,{dawn:false}),rnd):null;if(big){see(big.id);if(big.legend)s.rumor=null}
  if(!paid||!n)return{n,news,big:null,bag:{},food:0};const m=ducks>0?Math.min(SHARE.birdsMost,Math.max(1,Math.floor(ducks/SHARE.birds))):0,L=[];if(big)L.push([big.id,n>=9?1.3:1]);if(rare)L.push(['goldbird',1]);for(let i=0;i<m;i++)L.push(['duck',1]);const b=stow(K,L);return{n,news,big:big&&big.id,bag:b.out,food:feed(K,(ducks-m)*PER_BIRD+Math.min(10,chain||0)*2+b.food,cap)}}
// ---- the great beast: it comes now and then, eats from your stores while it lives, and leaves after a while
const BEAST_FIRST=600,BEAST_EVERY=[2400,3600],BEAST_STAY=1800,BEAST_EATS=20,BEAST_MEAL=300;
function slay(K,hearts){const s=state(K),first=!s.cloak,gold=60+hearts*20;s.cloak=1;s.slain=(s.slain||0)+1;s.beast=null;K.res.gold+=gold;const f=found(K,'beast',0).first,b=stow(K,[['beast',1]]);return{gold,first,news:f?['beast']:[],bag:b.out}}
const levels=K=>{const s=state(K);s.gear=s.gear||{net:0,falcon:0,beast:0};return s.gear};
// ---- the bag and the book. q: 1 is ordinary, 1.3 a clean shot or a big fish
const count=K=>Object.values(state(K).bag).reduce((n,b)=>n+b.n,0),full=K=>count(K)>=BAG;
function found(K,id,size){const b=state(K).book,o=b[id],first=!o,best=!first&&size>(o.best||0);b[id]={n:(o?o.n:0)+1,best:Math.max(o?o.best||0:0,size||0)};return{first,best}}
function keep(K,id,q){if(full(K))return false;const b=state(K).bag,o=b[id]||{n:0,q:0};b[id]={n:o.n+1,q:Math.round((o.q+(q||1))*100)/100};return true}
const stars=K=>id=>{const o=state(K).book[id];return !o?0:o.n>=6?3:o.n>=3?2:1},known=K=>ALL.filter(a=>state(K).book[a.id]).length;
const PRIZES=[[3,{gold:60}],[6,{gold:120}],[10,{gold:250}],[ALL.length,{gold:800}]];
function prize(K){const s=state(K),p=PRIZES[s.prizes];if(!p||known(K)<p[0])return null;s.prizes++;return{need:p[0],pay:p[1]}}
const nextPrize=K=>PRIZES[state(K).prizes]||null;
// ---- what a market pays. A town far from water pays more for fish, a town far from the forest more for hides; it changes a little from day to day
const KIND={hub:1.25,town:1.12,castle:1,fort:.95,village:.88,merchant:1.2},noise=(x,y,d)=>{let h=(x*374761+y*668265+d*97561)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))&1023)/1023};
// p: {kind,x,y,water,wood}: water and wood are the distance in cells, capped by the caller
function rate(p,fish,t){const far=fish?p.water:p.wood,f=far==null?1:far>9?1.22:far>4?1.05:.86;return Math.round((KIND[p.kind]||.9)*f*(.92+.16*noise(Math.round(p.x||0),Math.round(p.y||0),Math.floor(t/720)+(fish?0:7)))*100)/100}
const price=(K,id,r)=>{const b=state(K).bag[id];return b?Math.max(1,Math.round(of(id).gold*b.q*r)):0},meal=(K,id)=>{const b=state(K).bag[id];return b?of(id).food*b.n:0};
function sell(K,id,r){const g=price(K,id,r);if(!g)return 0;delete state(K).bag[id];K.res.gold+=g;const s=state(K);s.sold=(s.sold||0)+1;s.earned=(s.earned||0)+g;return g}
function eat(K,id,cap){const n=meal(K,id);if(!n)return 0;delete state(K).bag[id];K.res.food=Math.max(K.res.food,Math.min(cap,K.res.food+n));return n}
// ---- huts
const hutMost=held=>Math.min(4,1+Math.floor(held/3));
function hut(K,x,y,held){const s=state(K);if((s.fished||0)<HUT_AFTER)return'Catch '+HUT_AFTER+' fish first';if(s.huts.length>=hutMost(held))return'Hold more places for another hut';if(s.huts.some(h=>Math.hypot(h.x-x,h.y-y)<9))return'You already have a hut here';if(K.res.wood<HUT.wood||K.res.gold<HUT.gold)return'You need '+HUT.wood+' wood and '+HUT.gold+' gold';K.res.wood-=HUT.wood;K.res.gold-=HUT.gold;s.huts.push({x,y});return null}
const hutRates=K=>K.wild&&K.wild.huts&&K.wild.huts.length?{food:K.wild.huts.length*HUT_FOOD}:{};
// ---- people on the road. cost and pay are goods; mood is the mood at home; news and map are a rumor and a treasure map
const O=(t,s,outs,cost)=>({t,s,outs,cost}),R=(w,text,o)=>Object.assign({w,text},o);
const MEET=[
 {id:'wagon',model:'wagon',call:'Help! Our wheel!',title:'A broken wagon',text:'A family is stuck beside the road, and it will be dark soon.',o:[
  O('Mend the wheel','20 wood and a little time',[R(3,'They give you what they can spare.',{pay:{gold:45},mood:2}),R(2,'The grandmother tells you what she has heard on the road.',{mood:2,news:1})],{wood:20}),
  O('Share your food','30 food',[R(1,'The children wave until you are out of sight.',{mood:4})],{food:30}),
  O('Ride on','Nothing lost. People do talk.',[R(2,'You hear them calling for a while.',{mood:-2}),R(1,'Nobody saw you.')])]},
 {id:'child',model:'child',call:'Have you seen my mother?',title:'A lost child',text:'A boy sits on a milestone. He only knows that his village has a red roof.',o:[
  O('Take him home','A little time',[R(3,'The whole village comes out to thank you.',{mood:4,pay:{food:60}}),R(1,'His father is the miller. He pays you in flour and coin.',{mood:3,pay:{food:80,gold:30}})]),
  O('Give him a coin and point the way','5 gold',[R(2,'You hope he finds it.',{mood:1}),R(1,'He was a clever boy. Your purse feels light.',{pay:{gold:-20}})],{gold:5}),
  O('Ride on','',[R(1,'It stays with your men all day.',{mood:-3})])]},
 {id:'beggar',model:'beggar',call:'A coin, good lord?',title:'An old beggar',text:'He has very clean hands for a beggar, and he counts your men while he talks.',o:[
  O('Give him 15 gold','',[R(2,'He leans close and tells you a secret.',{news:1}),R(2,'He bows and is gone.',{mood:1}),R(1,'He presses a torn map into your hand.',{map:1})],{gold:15}),
  O('Search him','He may be a spy',[R(1,'Letters from a rival are sewn into his coat, and a purse with them.',{pay:{gold:70}}),R(1,'He is only old and hungry. Your men look at the ground.',{mood:-3})]),
  O('Ride on','',[R(1,'He whistles a song you almost know.')])]},
 {id:'shrine',model:'shrine',call:'An old shrine',title:'A shrine under the trees',text:'Someone still brings flowers here. Your men slow down without an order.',o:[
  O('Leave an offering','25 food',[R(1,'Your men walk lighter after this.',{mood:4,fresh:1})],{food:25}),
  O('Rest here for a moment','',[R(1,'The tired ones sleep for an hour.',{fresh:1})]),
  O('Take the silver bowl','',[R(1,'It is worth something. Nobody in the column speaks.',{pay:{gold:80},mood:-6})])]},
 {id:'hunter',model:'hunter',call:'Quiet! Listen.',title:'A hunter in the ferns',text:'He knows every path here and has not spoken to anyone for a month.',o:[
  O('Trade 15 gold for his knowledge','',[R(1,'He tells you where the big ones hide.',{news:1})],{gold:15}),
  O('Eat with him','20 food',[R(1,'He gives you a hide as a thank you.',{item:'doe'}),R(1,'He draws you a map in the dust, then on bark.',{map:1})],{food:20}),
  O('Ride on','',[R(1,'When you look back he is gone.')])]},
 {id:'merchant',model:'merchant',call:'Fine goods, fair prices!',title:'A traveling merchant',text:'His cart is gone by nightfall. He buys fish and hides, and sells what others lost.',market:1,o:[
  O('Buy a torn map',MAP_GOLD+' gold',[R(1,'\u201cBelonged to a sailor,\u201d he says. \u201cHe will not miss it.\u201d',{map:1})],{gold:MAP_GOLD}),
  O('Ask for news','5 gold',[R(1,'He has come a long way and heard a lot.',{news:1})],{gold:5}),
  O('Ride on','',[R(1,'He waves and packs his cart.')])]}];
const meet=id=>MEET.find(m=>m.id===id);
const can=(K,o)=>!o.cost||Object.keys(o.cost).every(r=>K.res[r]>=o.cost[r]);
function choose(K,m,i,rnd){const o=m.o[i];if(!o||!can(K,o))return null;for(const r in o.cost||{})K.res[r]-=o.cost[r];return pick(o.outs.map(x=>[x,x.w]),rnd)}
// one meeting at a time, ahead of an army on the march. env: {time, rnd, ahead()} : ahead gives a spot on the road or null
function tick(env,K){const s=state(K),t=env.time,out=[];
  if(s.next==null||s.next>t+3000)s.next=t+MEET_FIRST;if(s.talk==null||s.talk>t+5000)s.talk=t+RUMOR_FIRST;
  if(s.met&&t>s.met.until){s.met=null;s.next=t+MEET_EVERY[0]}if(s.rumor&&t>s.rumor.until)s.rumor=null;
  if(!s.met&&t>=s.next){const p=env.ahead();if(p){const L=MEET.filter(m=>m.id!==s.last);const m=L[Math.floor(env.rnd()*L.length)];s.met={id:m.id,x:p.x,y:p.y,until:t+MEET_STAY};s.last=m.id;s.next=t+MEET_STAY+MEET_EVERY[0]+env.rnd()*(MEET_EVERY[1]-MEET_EVERY[0]);out.push({type:'met',meet:m})}else s.next=t+20}
  if(s.beastAt==null||s.beastAt>t+BEAST_EVERY[1]+BEAST_STAY)s.beastAt=t+BEAST_FIRST;
  if(s.beast&&t>s.beast.until){out.push({type:'beastGone',beast:s.beast});s.beast=null}
  if(s.beast&&t>=(s.beast.meal||0)){s.beast.meal=t+BEAST_MEAL;K.res.food=Math.max(0,K.res.food-BEAST_EATS)}
  if(!s.beast&&t>=s.beastAt&&env.lair){const p=env.lair();if(p){s.beast={x:p.x,y:p.y,town:p.town,until:t+BEAST_STAY,meal:t+BEAST_MEAL};s.beastAt=t+BEAST_STAY+BEAST_EVERY[0]+env.rnd()*(BEAST_EVERY[1]-BEAST_EVERY[0]);out.push({type:'beast',beast:s.beast})}else s.beastAt=t+60}
  if(!s.rumor&&t>=s.talk){s.talk=t+RUMOR_EVERY;out.push({type:'rumor'})}
  return out}
const dig=rnd=>({gold:Math.round((170+rnd()*130)/10)*10,iron:Math.round((40+rnd()*60)/5)*5});
const API={CASTS,REST,BAG,HUT,HUT_FOOD,HUT_AFTER,MAP_GOLD,RUMOR_STAY,FISH,BEASTS,BIRDS,ALL,MEET,PRIZES,of,isFish,state,part,dawn,fishHere,beastHere,huntable,weigh,key,left,use,wait,waters,bringFish,bringBirds,slay,levels,COST,CLOAK,BEAST_EATS,BEAST_STAY,count,full,found,keep,stars,known,prize,nextPrize,rate,price,meal,sell,eat,hut,hutMost,hutRates,meet,can,choose,tick,dig};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Wilds=API;
})(typeof globalThis!=='undefined'?globalThis:this);
