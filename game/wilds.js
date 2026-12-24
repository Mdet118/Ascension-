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
const ALL=FISH.concat(BEASTS),of=id=>ALL.find(a=>a.id===id),isFish=id=>FISH.some(f=>f.id===id);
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
// ---- the fish on the line. drag: null when the finger is up, else -1 (left) to 1 (right). Pull against the fish: it comes nearer. Pull with it, or too hard: the line snaps
const fight=a=>({id:a.id,hard:a.hard,d:1,t:.42,dir:1,turn:1.2,loose:0,time:0,end:null});
function reel(f,dt,drag,rnd){if(f.end)return f.end;f.time+=dt;f.turn-=dt;if(f.turn<=0){f.dir=rnd()<.75?-f.dir:f.dir;f.turn=1.1+rnd()*1.7*(1.25-f.hard*.7)}
  if(drag==null){f.t-=.40*dt;f.d+=.05*(.4+f.hard)*dt}
  else{const c=Math.max(-1,Math.min(1,-drag*f.dir));if(c>.12){f.t+=(.45+.18*f.hard-f.t)*2.4*dt;f.d-=(.17-.075*f.hard)*(.45+.55*c)*(f.t>.72?.5:1)*dt}else f.t+=(.25+.36*f.hard)*(1+Math.max(0,-c)*.25)*dt}
  f.d=Math.min(1.15,f.d);if(f.t<=0){f.t=0;f.loose+=dt}else f.loose=0;
  if(f.t>=1)f.end='snap';else if(f.loose>1.1)f.end='lost';else if(f.d<=0)f.end='caught';return f.end}
// ---- the hunt: two times a choice of trail, then one arrow
const FRESH=['Wet mud','Warm grass','Fresh bite marks','Still filling with water','Birds fly up'],OLD=['Dry and old','Cobwebs across them','Leaves on top','Washed out by rain','Dust in the prints'];
const trail=rnd=>{const right=rnd()<.5,a=FRESH[Math.floor(rnd()*FRESH.length)],b=OLD[Math.floor(rnd()*OLD.length)];return{good:right?'right':'left',left:right?b:a,right:right?a:b}};
// how far the hand sways after holding for t seconds (in body lengths): it calms down, then the arm gets tired
const sway=(t,hard)=>{const calm=Math.min(1,t/1.5),tired=Math.max(0,t-3.6);return(.62+.18*hard)*(1-calm)+.07+.09*hard+tired*.14};
const alertRate=hard=>1/(15-6*hard);
const shot=(dx,dy)=>{const r=Math.hypot(dx,dy);return r<.24?'clean':r<.62?'hit':'miss'};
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
  if(!s.rumor&&t>=s.talk){s.talk=t+RUMOR_EVERY;out.push({type:'rumor'})}
  return out}
const dig=rnd=>({gold:Math.round((170+rnd()*130)/10)*10,iron:Math.round((40+rnd()*60)/5)*5});
const API={CASTS,REST,BAG,HUT,HUT_FOOD,HUT_AFTER,MAP_GOLD,RUMOR_STAY,FISH,BEASTS,ALL,MEET,PRIZES,of,isFish,state,part,dawn,fishHere,beastHere,huntable,weigh,key,left,use,wait,fight,reel,trail,sway,alertRate,shot,count,full,found,keep,stars,known,prize,nextPrize,rate,price,meal,sell,eat,hut,hutMost,hutRates,meet,can,choose,tick,dig};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Wilds=API;
})(typeof globalThis!=='undefined'?globalThis:this);
