// Endless Waves: the rules only. No drawing, no clock; chance is handed in. A world is made with make(), moved on with step(dt), and tells what happened in ev.
// Distances are cells: the land is N x N cells, a man is about one cell wide. The keep stands in the middle.
(function(root){
'use strict';
const N=64,C=32,HALF=14,BUDGET=150,MAXED=260;                     // GUESS: every number in this file waits for the owner's feel
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;
// ---- what a castle is made of. s: cells wide, cost: stones in the designer
const KIND={
 wall:{s:1,cost:1,hp:140,solid:1},gate:{s:1,cost:3,hp:170,solid:1,gate:1},archer:{s:1,cost:4,hp:150,solid:1,bow:1,range:7.5},
 tower:{s:2,cost:12,hp:300,solid:1,bow:2,range:9.5},guard:{s:2,cost:10,hp:240,solid:1,men:2},spikes:{s:1,cost:1,hp:70},
 ballista:{s:2,hp:320,solid:1,range:12},mage:{s:2,hp:300,solid:1,range:9},catapult:{s:2,hp:300,solid:1,range:15},fire:{s:1,hp:200,solid:1,range:2.6},
 keep:{s:4,hp:1500,solid:1,bow:2,range:9.5}};
const TOOLS=['wall','gate','archer','tower','guard','spikes'];
// ---- the dead. xp: gems, pts: score, from: the first night they come
const DEAD={
 walker:{hp:18,sp:1.55,dmg:6,r:.34,xp:1,pts:10,from:1,w:10},
 runner:{hp:12,sp:3.3,dmg:5,r:.3,xp:1,pts:14,from:3,w:4},
 brute:{hp:150,sp:1.05,dmg:24,r:.7,xp:6,pts:60,from:4,w:.9,wall:2,dull:1},
 bloater:{hp:40,sp:1.3,dmg:6,r:.48,xp:2,pts:25,from:5,w:1.3,dull:1,boom:2.1},
 spitter:{hp:28,sp:1.5,dmg:9,r:.34,xp:2,pts:25,from:6,w:1.6,range:5.5},
 knight:{hp:75,sp:1.4,dmg:13,r:.4,xp:4,pts:45,from:8,w:1.7,mail:.45},
 priest:{hp:95,sp:1.2,dmg:8,r:.38,xp:7,pts:80,from:10,w:.45,range:6.5,raise:6},
 ghoul:{hp:24,sp:2.5,dmg:8,r:.32,xp:3,pts:30,from:7,w:1.5,dull:1,climb:1},
 torch:{hp:36,sp:1.7,dmg:8,r:.34,xp:2,pts:30,from:8,w:1.3,wall:2.2,dull:1,cool:1},
 ghost:{hp:30,sp:1.3,dmg:8,r:.34,xp:3,pts:35,from:9,w:1.2,thru:1,mail:.55,cool:1},
 howler:{hp:52,sp:1.5,dmg:6,r:.36,xp:4,pts:50,from:11,w:.6,howl:5},
 frost:{hp:58,sp:1.3,dmg:9,r:.38,xp:3,pts:40,from:12,w:1.2,chill:1.5},
 giant:{hp:900,sp:.95,dmg:30,r:1.15,xp:45,pts:600,boss:1,wall:2.4,dull:1,slam:2.4,cd:1.7,name:'The Grave Giant'},
 bones:{hp:950,sp:1.15,dmg:20,r:.8,xp:45,pts:700,boss:1,range:7,raise:4,cd:1.5,name:'The Bone King'},
 plague:{hp:1250,sp:.85,dmg:20,r:1.15,xp:55,pts:900,boss:1,wall:2,dull:1,cd:1.6,brood:5.5,name:'The Plague Mother'},
 rider:{hp:1000,sp:1.9,dmg:20,r:.8,xp:55,pts:1000,boss:1,wall:2,dull:1,cd:1.3,dash:5.5,name:'The Pale Rider'},
 witch:{hp:1150,sp:1.15,dmg:15,r:.62,xp:60,pts:1100,boss:1,range:7,cd:1.6,freeze:6.5,name:'The Winter Witch'},
 dragon:{hp:1350,sp:2.4,dmg:20,r:1.2,xp:70,pts:1500,boss:1,fly:1,thru:1,breath:3.6,name:'The Bone Dragon'}};
// one boss every fifth night: the giant first, then the others in a new order each game, the dragon never before night 15
const BOSSES=['giant','bones','plague','rider','witch','dragon'];
function bossOrder(rnd){const L=BOSSES.slice(1);for(let i=4;i>0;i--){const j=Math.floor(rnd()*(i+1));[L[i],L[j]]=[L[j],L[i]]}if(L[0]==='dragon')L.push(L.shift());return['giant',...L]}
// the company of the lord: how many at first, one more every so many nights, never more than max
const HOST={first:4,every:3,max:10,dmg:6};
const NOBLE={hp:130,sp:4.8,regen:.5,pick:2.3,cry:{cd:16,r:4.2,dmg:22}};
// ultimates: one for each noble, chosen in the Lord Hall (names and prices: purse.js). The number: seconds until it is ready again
const ULT={cry:16,quake:22,rain:24,rally:26,bless:30,frost:28,pack:32,star:34};
// what a noble does by himself when his own weapon does not strike what stands before him: axe and crook swing, mages throw a spell. [kind, reach, seconds, harm]
const BASIC={axes:['swing',1.75,.72,11],hounds:['swing',1.7,.8,9],light:['holy',6.2,.85,9],storm:['spark',6.8,.95,10],trail:['ember',5.8,.8,8.5]};
const need=l=>Math.round(5+l*4.4+l*l*.42);                       // gems for the next level
const hpUp=n=>1.09*(1+.085*(n-1))*Math.pow(1.04,n-1),dmgUp=n=>.72+.06*(n-1);
const many=n=>Math.round(Math.min(700,17+13*n+.75*n*n)),nightLong=n=>Math.min(72,38+2*n);
// ---- cards. t(l): what level l gives, in the player's words. w: how often it comes; rare ones get a purple edge
const NC={
 sword:{n:'Sword',max:6,w:9,arm:1,t:l=>l===1?'Swings at everything near you':l===4?'Swings all the way round you':'+25% sword damage and a longer reach'},
 bow:{n:'Longbow',max:6,w:8,arm:1,t:l=>l===1?'Shoots the nearest zombie by itself':l%2?'One more arrow each time':'+30% arrow damage, and faster'},
 axes:{n:'Flying axes',max:6,w:8,arm:1,t:l=>l===1?'Two axes circle around you':'One more axe, and they hit harder'},
 trail:{n:'Burning steps',max:6,w:7,arm:1,t:l=>l===1?'You leave fire where you walk':'Hotter fire that burns longer'},
 light:{n:'Holy light',max:6,w:7,arm:1,t:l=>l===1?'A ring of light burns the dead around you':'Bigger light, more often, and it heals you a little'},
 hammer:{n:'War hammer',max:6,w:6,arm:1,t:l=>l===1?'Slams the ground and stuns the dead':'Hits harder, and stuns for longer'},
 spear:{n:'Long spear',max:6,w:6,arm:1,t:l=>l===1?'Goes through a whole row of the dead':l===4?'Now it also strikes behind you':'+26% spear damage, and longer'},
 storm:{n:'Storm call',max:6,w:7,arm:1,t:l=>l===1?'Lightning strikes a zombie near you':'One more bolt, and stronger'},
 hounds:{n:'War hounds',max:6,w:7,arm:1,t:l=>l===1?'A hound hunts at your side':l%2?'One more hound':'Your hounds bite harder'},
 might:{n:'Might',max:7,w:9,t:()=>'+15% damage with everything you carry'},
 haste:{n:'Quick hands',max:6,w:8,t:()=>'All your weapons work 9% faster'},
 swift:{n:'Swift boots',max:4,w:7,t:()=>'You run 10% faster'},
 vigor:{n:'Stout heart',max:8,w:8,t:()=>'+25 health, and heals 25'},
 armor:{n:'Better armor',max:5,w:7,t:()=>'Every hit hurts you less'},
 regrow:{n:'Healing herbs',max:5,w:6,t:()=>'Your health comes back faster'},
 magnet:{n:'Lucky charm',max:3,w:6,t:()=>'Gems fly to you from further away'},
 reach:{n:'Long arm',max:5,w:6,t:()=>'All your weapons reach 12% further'},
 luck:{n:'Sharp eye',max:5,w:6,t:()=>'+8% chance to hit for more than double'},
 cry:{n:'Battle voice',max:5,w:6,t:()=>'Your ultimate is stronger and ready sooner'},
 leech:{n:'Blood oath',max:4,w:4,rare:1,t:l=>'Every '+[14,10,7,5][l-1]+' zombies you slay heal you a little'},
 banner:{n:'Your banner',max:4,w:5,rare:1,t:()=>'Archers near you shoot 25% faster'},
 mason:{n:'Mason\u2019s hammer',max:3,w:4,rare:1,t:()=>'Walls near you mend by themselves'},
 life:{n:'Second life',max:1,w:1.6,rare:1,t:()=>'The first time you fall, you stand up again'},
 feast:{n:'A good meal',max:999,w:0,t:()=>'Heals half of your health'}};
const BC={
 walls:{n:'Stronger walls',max:9,w:9,t:()=>'+30% health for every wall, gate and tower'},
 sharp:{n:'Sharper arrows',max:12,w:10,t:()=>'+22% damage for every archer and engine'},
 quick:{n:'Drilled archers',max:8,w:8,t:()=>'Archers and engines shoot 14% faster'},
 far:{n:'Higher platforms',max:4,w:6,t:()=>'Everyone on the walls shoots 10% further'},
 pitch:{n:'Burning pitch',max:6,w:7,t:()=>'Fire arrows burn longer and hotter'},
 oil:{n:'Boiling oil',max:5,w:7,need:'gate',t:l=>l===1?'Gates pour oil on the dead below':'More oil, and hotter'},
 thorns:{n:'Iron thorns',max:5,w:6,t:()=>'Zombies hurt themselves on your walls'},
 keep:{n:'Greater keep',max:10,w:7,t:()=>'+25% health for the keep, and mends 40% of it'},
 keepbow:{n:'Archers on the keep',max:4,w:6,t:()=>'Two more archers shoot from the keep'},
 masons:{n:'Night masons',max:5,w:6,t:()=>'Walls and towers slowly mend during the fight'},
 mud:{n:'Deep mud',max:4,w:6,t:()=>'Zombies near your walls walk 12% slower'},
 guards:{n:'More guards',max:8,w:7,t:()=>'Two more guards fight for you'},
 drill:{n:'Veteran guards',max:6,w:5,need:'men',t:()=>'Guards are 35% stronger'},
 shrine:{n:'Healing spring',max:4,w:5,t:()=>'You heal quickly beside the keep'},
 tower:{n:'New archer tower',max:12,w:7,put:['tower',1],t:()=>'Place one tower with two archers'},
 archers:{n:'Three wall archers',max:10,w:7,put:['archer',3],t:()=>'Put them on your walls, or on new ground'},
 spikes:{n:'Eight spike traps',max:6,w:5,put:['spikes',8],t:()=>'Place them where the dead walk'},
 stones:{n:'Fresh stones',max:8,w:5,put:['wall',14],t:()=>'Place 14 more pieces of wall'},
 ballista:{n:'Great ballista',max:8,w:4,rare:1,put:['ballista',1],t:()=>'Its bolt goes through a whole row'},
 mage:{n:'Storm mage',max:8,w:4,rare:1,put:['mage',1],t:()=>'A tower whose lightning jumps from zombie to zombie'},
 catapult:{n:'Fire catapult',max:8,w:4,rare:1,put:['catapult',1],t:()=>'Throws burning stones far beyond the wall'},
 fire:{n:'Two holy fires',max:6,w:5,put:['fire',2],t:()=>'Zombies burn when they come close'},
 mend:{n:'All hands to the keep',max:999,w:0,t:()=>'Mends the keep completely'}};
// ---- castles
const T0=C-2;                                                      // the keep fills cells T0..T0+3
const inside=(x,z,s=1)=>x>=C-HALF&&z>=C-HALF&&x+s<=C+HALF&&z+s<=C+HALF;
const hits=(a,b)=>a.x<b.x+b.s&&b.x<a.x+a.s&&a.z<b.z+b.s&&b.z<a.z+a.s;
const KEEPBOX={x:T0,z:T0,s:4};
const costOf=items=>items.reduce((n,i)=>n+(KIND[i[0]]?KIND[i[0]].cost||0:0),0);
// why a piece cannot stand here: '' when it can. An archer may stand on a wall that is already there
function why(items,k,x,z){const K=KIND[k];if(!K)return'?';const b={x,z,s:K.s};if(!inside(x,z,K.s))return'Too far from the keep';if(hits(b,{x:T0-1,z:T0-1,s:6}))return'Leave room around the keep';for(const i of items)if(hits(b,{x:i[1],z:i[2],s:KIND[i[0]].s})&&!(k==='archer'&&i[0]==='wall'))return'Something stands here';return''}
// a design read from a store or made by a stranger: only what may stand there is kept
function clean(items){const out=[];let cost=0;for(const i of Array.isArray(items)?items:[]){if(!Array.isArray(i)||!TOOLS.includes(i[0]))continue;const x=Math.round(i[1]),z=Math.round(i[2]);if(!Number.isFinite(x+z)||why(out,i[0],x,z)||cost+KIND[i[0]].cost>BUDGET)continue;cost+=KIND[i[0]].cost;out.push([i[0],x,z])}return out}
// cells of a line, joined at the corners at least, so nothing slips through
function line(x0,z0,x1,z1){const L=[],n=Math.max(Math.abs(x1-x0),Math.abs(z1-z0));for(let i=0;i<=n;i++)L.push([Math.round(x0+(x1-x0)*i/(n||1)),Math.round(z0+(z1-z0)*i/(n||1))]);return L}
function build(paths,marks){const m=new Map(),put=(k,x,z)=>{const s=KIND[k].s;for(let j=0;j<s;j++)for(let i=0;i<s;i++)m.delete((x+i)+','+(z+j));for(const[q,v]of m){if(KIND[v[0]].s>1&&hits({x,z,s},{x:v[1],z:v[2],s:KIND[v[0]].s}))return}m.set(x+','+z,[k,x,z])};for(const p of paths)for(const[x,z]of p)put('wall',x,z);for(const[k,x,z]of marks)put(k,x,z);return clean([...m.values()].filter(v=>v[0]))}
// ready-made castles are drawn as one quarter and mirrored: [kind, cells to the east, cells to the south] from the middle
const four=L=>{const O=[];for(const[k,x,z]of L){const s=KIND[k].s;for(const u of[C+x,C-s-x])for(const v of[C+z,C-s-z])O.push([k,u,v])}return O};
const wallOf=P=>P.slice(1).flatMap((p,i)=>line(...P[i],...p)).map(([x,z])=>['wall',x,z]);
const arc=(r,n=7)=>Array.from({length:n+1},(_,i)=>[Math.round(Math.sin(i/n*Math.PI/2)*r),Math.round(Math.cos(i/n*Math.PI/2)*r)]);
const flat=L=>build([],L);
const READY=[
 {id:'round',name:'The round castle',text:'No weak corner. A good first castle.',items:flat(four([...wallOf(arc(8)),['gate',0,8],['archer',3,8],['archer',6,5],['archer',8,3],['spikes',0,10],['spikes',1,10]]).concat([['tower',C+7,C-1],['tower',C-9,C-1]]))},
 {id:'towers',name:'Four towers',text:'A square wall with a strong tower in every corner.',items:flat(four([...wallOf([[0,7],[7,7],[7,0]]),['tower',7,7],['gate',0,7],['archer',3,7],['archer',7,2]]))},
 {id:'star',name:'The star fort',text:'Long points, so archers hit from two sides.',items:flat(four([...wallOf([[0,6],[4,7],[11,11],[7,4],[6,0]]),['gate',0,6],['archer',11,11],['archer',7,8],['archer',8,7],['archer',4,7]]))},
 {id:'long',name:'The long way in',text:'One open door. The dead walk past your archers to reach it.',items:build([line(C-8,C-8,C+7,C-8),line(C-8,C-8,C-8,C+6),line(C-8,C+6,C+3,C+6),line(C+7,C-8,C+7,C+10),line(C+7,C+10,C-4,C+10)],[...[-5,-3,-1,1,3].map(i=>['archer',C+i,C+6]),['tower',C+4,C+1],['tower',C+4,C-3],...[-2,-1,0,1,2,3,4,5].map(i=>['spikes',C+i,C+8]),['gate',C-1,C-8],['gate',C,C-8]])},
 {id:'rings',name:'Two rings',text:'When the outer wall falls, a second one waits.',items:flat(four([...wallOf(arc(5,4)),...wallOf(arc(9)),['gate',0,9],['gate',0,5],['archer',4,3],['archer',6,6]]).concat([['tower',C+8,C-1],['tower',C-10,C-1]]))},
 {id:'brave',name:'Swords and towers',text:'Hardly a wall. Guards, towers and a brave noble.',items:flat([...four([['tower',5,5],['archer',3,8],['archer',8,3]]),['guard',C-1,C+5],['guard',C-1,C-7],['guard',C+5,C-1],['guard',C-7,C-1],...four([['spikes',0,10],['spikes',1,10],['spikes',2,10],['spikes',10,0],['spikes',10,1],['spikes',10,2]])])}];
// ---- the world
function make(o){
 const rnd=o.rnd||Math.random,W={phase:'day',night:0,t:0,left:0,time:0,score:0,kills:0,ev:[],zs:[],shots:[],gems:[],flames:[],pools:[],guards:[],men:[],hounds:[],pieces:[],castle:o.castle||'',noble:o.noble||'gareth',arm:(o.snap||o).arm||'',boon:(o.snap||o).boon||null,look:(o.snap||o).look||null,ult:ULT[(o.snap||o).ult]?(o.snap||o).ult:'cry',fair:o.snap?o.snap.fair!==false:!!o.fair,cards:{},base:{},picks:0,basePick:0,over:null,rerolls:o.rerolls===undefined?3:o.rerolls,slain:{}};
 const cell=new Int16Array(N*N).fill(-1),idx=(x,z)=>z*N+x,at=(x,z)=>x<0||z<0||x>=N||z>=N?-1:cell[idx(x|0,z|0)];
 const solidAt=(x,z)=>{const p=at(x,z);return p>=0&&W.pieces[p].solid?W.pieces[p]:null},shut=(x,z)=>{const p=solidAt(x,z);return p&&!p.gate?p:null};
 const ev=(t,q)=>{if(W.ev.length<400)W.ev.push(Object.assign({t},q))};
 const C_=k=>W.cards[k]||0,B_=k=>W.base[k]||0,Q_=k=>W.boon&&W.boon[k]||0;   // Q_: what the noble, his gear and his skills bring (purse.js)
 const sturdy=k=>Math.round(KIND[k].hp*(k==='keep'?(1+.25*B_('keep'))*(1+Q_('keep')):(1+.3*B_('walls'))*(1+Q_('wall'))));
 let dirty=true;const mul={wall:1};
 // ---- pieces
 function piece(k,x,z){const K=KIND[k],p={k,x,z,s:K.s,cx:x+K.s/2,cz:z+K.s/2,solid:!!K.solid,gate:!!K.gate,bow:K.bow||0,range:K.range||0,cd:rnd()*1.2,hp:0,max:0,up:true,hit:0};p.id=W.pieces.length;p.max=p.hp=sturdy(k);W.pieces.push(p);stand(p);return p}
 function stand(p){p.up=true;for(let j=0;j<p.s;j++)for(let i=0;i<p.s;i++)cell[idx(p.x+i,p.z+j)]=p.id;dirty=true}
 function fall(p){p.up=false;p.hp=0;for(let j=0;j<p.s;j++)for(let i=0;i<p.s;i++)if(cell[idx(p.x+i,p.z+j)]===p.id)cell[idx(p.x+i,p.z+j)]=-1;dirty=true;ev('fall',{x:p.cx,z:p.cz,k:p.k,id:p.id})}
 const items=()=>W.pieces.filter(p=>p.k!=='keep').map(p=>[p.k,p.x,p.z]);
 function put(k,x,z){const y=why(items(),k,x,z);if(y)return y;if(k==='archer'){const p=W.pieces.find(p=>p.k==='wall'&&p.x===x&&p.z===z);if(p){p.k='archer';p.bow=1;p.range=KIND.archer.range;p.max=p.hp=sturdy('archer');stand(p);ev('put',{id:p.id});return''}}ev('put',{id:piece(k,x,z).id});men();return''}
 // ---- the ways of the dead: how far every cell is from the keep. near=0: they look for a way round; near=1: straight on, through the wall
 const far=[new Float32Array(N*N),new Float32Array(N*N)],prices=[new Float32Array(N*N),new Float32Array(N*N)],hd=new Float32Array(N*N*8),hi=new Int16Array(N*N*8);let hn=0,late=0,turn=0;
 const push=(d,i)=>{let n=hn++;while(n){const p=(n-1)>>1;if(hd[p]<=d)break;hd[n]=hd[p];hi[n]=hi[p];n=p}hd[n]=d;hi[n]=i};
 const pop=()=>{const d=hd[--hn],i=hi[hn];let n=0;for(;;){let l=2*n+1;if(l>=hn)break;if(l+1<hn&&hd[l+1]<hd[l])l++;if(d<=hd[l])break;hd[n]=hd[l];hi[n]=hi[l];n=l}hd[n]=d;hi[n]=i};
 function flow(f){const D=far[f],price=prices[f];D.fill(1e9);hn=0;for(let c=0;c<N*N;c++){const p=cell[c];price[c]=0;if(p<0)continue;const q=W.pieces[p];if(!q.solid||q.k==='keep')continue;const h=q.hp/9;price[c]=(f?1.5+h*.1:5+h)*(q.gate?.45:1)}
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const c=idx(T0+i,T0+j);D[c]=0;push(0,c)}
  while(hn){const d=hd[0],c=hi[0];pop();if(d>D[c])continue;const x=c%N,z=(c/N)|0,here=price[c];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const u=x+i,v=z+j;if(u<0||v<0||u>=N||v>=N)continue;const e=idx(u,v);if(i&&j&&(here||price[e]||price[idx(u,z)]||price[idx(x,v)]))continue;const n=d+(i&&j?1.414:1)+here;if(n<D[e]){D[e]=n;push(n,e)}}}}
 function ways(){dirty=false;flow(0);flow(1)}
 // in a fight walls fall all the time: one map is made anew at a time, a few times a second
 function waysSoon(dt){late-=dt;if(dirty&&late<=0&&!turn){dirty=false;turn=2}if(turn&&late<=0){flow(--turn);late=.12}}
 // ---- where the noble (or a guard) can walk: gates open for them. Gives a list of points
 const from=new Int16Array(N*N),mark=new Uint16Array(N*N),que=new Int16Array(N*N);let tick=0;
 const clear=(ax,az,bx,bz)=>{const d=hyp(bx-ax,bz-az),n=Math.ceil(d/.3),px=d?-(bz-az)/d*.3:0,pz=d?(bx-ax)/d*.3:0;for(let i=1;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;if(shut(x+px,z+pz)||shut(x-px,z-pz))return false}return true};
 function route(ax,az,bx,bz){if(!shut(bx,bz)&&clear(ax,az,bx,bz))return[{x:bx,z:bz}];tick=tick%65000+1;const s=idx(clamp(ax|0,0,N-1),clamp(az|0,0,N-1));let h=0,t=0,best=s,bd=1e9;que[t++]=s;mark[s]=tick;from[s]=-1;while(h<t){const c=que[h++],x=c%N,z=(c/N)|0,d=hyp(x+.5-bx,z+.5-bz);if(d<bd){bd=d;best=c;if(d<.75)break}for(let k=0;k<8;k++){const i=[1,-1,0,0,1,1,-1,-1][k],j=[0,0,1,-1,1,-1,1,-1][k],u=x+i,v=z+j;if(u<0||v<0||u>=N||v>=N)continue;const e=idx(u,v);if(mark[e]===tick||shut(u,v))continue;if(i&&j&&(shut(u,z)||shut(x,v)))continue;mark[e]=tick;from[e]=c;que[t++]=e}}
  const P=[];for(let c=best;c>=0&&c!==s;c=from[c])P.push({x:c%N+.5,z:((c/N)|0)+.5});P.reverse();if(!shut(bx,bz)&&bd<.75&&P.length)P[P.length-1]={x:bx,z:bz};
  const out=[];let a={x:ax,z:az},i=0;while(i<P.length){let j=Math.min(P.length-1,i+14);while(j>i&&!clear(a.x,a.z,P[j].x,P[j].z))j--;out.push(P[j]);a=P[j];i=j+1}return out}
 // ---- who is near
 const head=new Int16Array(N*N),next=[];
 function sort(){head.fill(-1);const L=W.zs;for(let i=0;i<L.length;i++){const z=L[i],c=idx(clamp(z.x|0,0,N-1),clamp(z.z|0,0,N-1));next[i]=head[c];head[c]=i}}
 function near(x,z,r,f){const a=clamp((x-r)|0,0,N-1),b=clamp((x+r)|0,0,N-1),c=clamp((z-r)|0,0,N-1),d=clamp((z+r)|0,0,N-1);for(let v=c;v<=d;v++)for(let u=a;u<=b;u++)for(let i=head[idx(u,v)];i>=0;i=next[i]){const q=W.zs[i];if(q&&q.hp>0){const e=hyp(q.x-x,q.z-z);if(e<=r+q.r)f(q,e)}}}
 function nearest(x,z,r,ok){let b=null,bd=1e9;near(x,z,r,(q,d)=>{if(d<bd&&(!ok||ok(q))){bd=d;b=q}});return b}
 // ---- harm to the dead. by: 'n' the noble, 'a' arrows, 'b' the castle
 const FULL=Math.round(NOBLE.hp*(1+Q_('hp'))),H=W.hero={x:C+.0,z:C+3.6,dir:Math.PI/2,hp:FULL,max:FULL,lv:1,xp:0,next:need(1),path:[],inv:0,cry:0,cds:{},spin:0,drop:0,moving:0,life:0,slain:0,hurt:0,swing:0};
 const power=()=>(1+.15*C_('might'))*(1+Q_('dmg'))*(H.wolf>0?2:1),area=()=>(1+.12*C_('reach'))*(1+Q_('area')),fast=()=>1/((1+.09*C_('haste'))*(1+Q_('haste')));
 function harm(q,d,by,o={}){if(q.hp<=0)return;const kind=DEAD[q.k];let crit=false;if(by==='n'){d*=power();const lk=.08*C_('luck')+Q_('crit');if(lk&&rnd()<lk){d*=2.4;crit=true}if(Q_('burn')&&!kind.cool){q.burn=Math.max(q.burn||0,1.4);q.heat=Math.max(q.heat||0,3+.4*W.night);q.by=by}if(Q_('cold')&&!kind.boss)q.slow=Math.max(q.slow||0,.9)}if(by==='a'&&kind.mail)d*=kind.mail;q.hp-=d;q.flash=.12;if(o.burn&&!kind.cool){q.burn=Math.max(q.burn||0,o.burn);q.heat=Math.max(q.heat||0,o.heat||3);q.by=by}if(o.push&&!kind.boss){const m=o.push/(.6+q.r*1.4);q.kx+=(o.px||0)*m;q.kz+=(o.pz||0)*m}if(o.stun&&!kind.boss)q.stun=Math.max(q.stun||0,o.stun);if(o.show||crit)ev('num',{x:q.x,z:q.z,n:Math.round(d),crit});if(q.hp<=0)die(q,by)}
 const booms=[];
 function die(q,by){const k=DEAD[q.k];W.kills++;W.slain[q.k]=(W.slain[q.k]||0)+1;W.score+=Math.round(k.pts*(q.elite?6:1)*(1+.04*(W.night-1)));ev('die',{x:q.x,z:q.z,k:q.k,r:q.r,by,a:q.dir,elite:q.elite,look:q.sort});if(by!=='sun'){gem(q.x,q.z,k.xp*(q.elite?8:1));if(q.elite||k.boss)W.gems.push({x:q.x+.6,z:q.z,n:0,heart:1,v:0,id:W.gid=(W.gid||0)+1})}if(q.k==='plague'&&!W.sun)for(let i=0;i<9;i++){const a=i*.7;spawn('runner',clamp(q.x+Math.cos(a)*1.2,1,N-1.01),clamp(q.z+Math.sin(a)*1.2,1,N-1.01)).rise=.3}if(by==='n'){H.slain++;const l=C_('leech');if(l&&H.slain%[14,10,7,5][l-1]===0)heal(3)}if(by==='n'&&Q_('ember')&&W.flames.length<60){W.flames.push({x:q.x,z:q.z,r:1.15,t:.8,T:.8,d:16+3*W.night,by:'b'});ev('ember',{x:q.x,z:q.z})}if(k.boom)booms.push({x:q.x,z:q.z,r:k.boom,d:48*dmgUp(W.night)})}
 function gem(x,z,n){if(W.gems.length>150){let b=null,bd=1e9;for(const g of W.gems){if(g.heart)continue;const d=hyp(g.x-x,g.z-z);if(d<bd){bd=d;b=g}}b.n+=n;return}while(n>0){const v=n>=20?20:n>=5?5:1;n-=v;W.gems.push({x:x+(rnd()-.5)*.6,z:z+(rnd()-.5)*.6,n:v,v:0,id:W.gid=(W.gid||0)+1})}}
 const heal=n=>{const a=H.hp;H.hp=Math.min(H.max,H.hp+n);if(H.hp-a>2)ev('heal',{x:H.x,z:H.z,n:Math.round(H.hp-a)})};
 function wound(d,x,z){if(H.inv>0||W.over)return;d=Math.max(1,d*Math.pow(.86,C_('armor'))*(1-Math.min(.6,Q_('armor'))));H.hp-=d;H.inv=.22;H.hurt=.25;ev('hurt',{x:H.x,z:H.z,n:Math.round(d)});if(H.hp>0&&Q_('wind')&&!H.wind&&H.hp<H.max*.3){H.wind=1;heal(H.max*Q_('wind'));ev('wind',{x:H.x,z:H.z})}if(H.hp<=0){const un=Q_('unbeaten')&&!H.proud;if(un||C_('life')&&!H.life){if(un)H.proud=1;else H.life=1;H.hp=H.max*(un?.5:.6);H.inv=2;ev('life',{x:H.x,z:H.z});near(H.x,H.z,6,(q,e)=>harm(q,60,'n',{push:9,px:(q.x-H.x)/(e||1),pz:(q.z-H.z)/(e||1),stun:1.5}))}else{H.hp=0;end('noble')}}}
 function batter(p,d,q){if(!p.up)return;p.hp-=d;p.hit=.15;if(p.k==='keep')ev('keep',{n:d});if(q&&B_('thorns')&&p.k!=='keep')harm(q,4+3*B_('thorns'),'b');if(p.hp<=0){if(p.k==='keep'){p.hp=0;ev('fall',{x:p.cx,z:p.cz,k:'keep',id:p.id});end('keep')}else fall(p)}}
 function end(how){if(W.over)return;W.over=how;W.phase='over';ev('over',{how})}
 const all=()=>W.men.length?W.guards.concat(W.men):W.guards;
 // ---- the company: men who go where their lord goes. More of them follow him as the nights pass; the fallen are back at sunset
 const host=()=>o.host===0?0:Math.min(HOST.max,HOST.first+Math.floor(Math.max(0,W.night-1)/HOST.every));
 function company(){while(W.men.length<host())W.men.push({x:0,z:0,hp:0,max:1,cd:0,path:[],think:0,dir:0,go:0,ph:rnd()*6,id:W.men.length});for(const g of W.men){g.max=55*(1+.35*B_('drill'));if(g.hp<=0||W.phase==='day'){const p=slot(g);if(g.hp<=0||hyp(p.x-g.x,p.z-g.z)>9){g.x=p.x;g.z=p.z;g.path=[]}g.hp=g.max}}}
 // his place in the company: two curved rows behind the lord
 function slot(g){const i=g.id,row=i<5?0:1,k=row?i-5:i,a=H.dir+Math.PI+(k%2?1:-1)*Math.ceil(k/2)*.52+(row?.26:0),r=1.55+row*.95;let x=H.x+Math.cos(a)*r,z=H.z+Math.sin(a)*r;if(shut(x,z)){x=H.x;z=H.z}return{x,z}}
 function manStep(g,dt){if(g.hp<=0)return;g.cd-=dt;g.think-=dt;g.hit=Math.max(0,(g.hit||0)-dt);const far=hyp(H.x-g.x,H.z-g.z),q=far<6.5&&nearest(g.x,g.z,1.25);if(q){g.path=[];g.go=0;g.dir=Math.atan2(q.z-g.z,q.x-g.x);if(g.cd<=0){g.cd=.85;g.hit=.2;harm(q,HOST.dmg*(1+.35*B_('drill'))*(1+.05*(W.night-1)),'b',{push:1,px:Math.cos(g.dir),pz:Math.sin(g.dir)})}return}
  if(g.think<=0){g.think=.22+rnd()*.16;const t=far<5?nearest(H.x,H.z,4.2):null,p=t||slot(g);if(t||hyp(p.x-g.x,p.z-g.z)>.35)g.path=route(g.x,g.z,p.x,p.z);else{g.path=[];if(!H.moving)g.dir+=Math.atan2(Math.sin(H.dir-g.dir),Math.cos(H.dir-g.dir))*.4}}
  g.go=walk(g,(far>4?6.2:4.9)*dt)?1:0}
 // ---- guards
 function men(){company();const L=W.pieces.filter(p=>p.k==='guard'),n=L.length*2+B_('guards')*2+Q_('guards'),K=W.pieces[0];while(W.guards.length<n){const i=W.guards.length,h=i<L.length*2?L[i>>1]:K,a=i*2.4,r=h.s/2+.9;W.guards.push({hx:h.cx+Math.cos(a)*r,hz:h.cz+Math.sin(a)*r,x:0,z:0,hp:0,max:1,cd:0,path:[],think:0,dir:0,go:0,ph:rnd()*6,id:i})}for(const g of W.guards){g.max=60*(1+.35*B_('drill'));if(g.hp<=0||W.phase==='day'){g.x=g.hx;g.z=g.hz;g.hp=g.max;g.path=[]}}}
 function guardStep(g,dt){if(g.hp<=0)return;g.cd-=dt;g.think-=dt;g.hit=Math.max(0,(g.hit||0)-dt);const q=nearest(g.x,g.z,1.25);if(q){g.path=[];g.go=0;g.dir=Math.atan2(q.z-g.z,q.x-g.x);if(g.cd<=0){g.cd=.75;g.hit=.2;harm(q,10*(1+.35*B_('drill')),'b',{push:1.2,px:Math.cos(g.dir),pz:Math.sin(g.dir)})}return}
  if(g.think<=0){g.think=.5+rnd()*.3;const t=nearest(g.hx,g.hz,7.5,z=>!DEAD[z.k].range||rnd()<.5);if(t)g.path=route(g.x,g.z,t.x,t.z);else if(hyp(g.x-g.hx,g.z-g.hz)>.5)g.path=route(g.x,g.z,g.hx,g.hz);else g.path=[]}
  g.go=walk(g,3.4*dt)?1:0}
 function walk(m,d){let any=false;while(m.path.length&&d>0){const p=m.path[0],dx=p.x-m.x,dz=p.z-m.z,l=hyp(dx,dz);if(l<=d+.02){m.x=p.x;m.z=p.z;d-=l;m.path.shift();any=true;continue}const u=m.x+dx/l*d,v=m.z+dz/l*d;if(shut(u,v)&&!shut(m.x,m.z)){m.path=[];return any}m.x=u;m.z=v;const a=Math.atan2(dz,dx);m.dir+=Math.atan2(Math.sin(a-m.dir),Math.cos(a-m.dir))*.4;any=true;d=0}return any}
 // ---- the noble
 function move(x,z){if(W.over)return;const far=hyp(x-C,z-C);if(far>28){x=C+(x-C)/far*28;z=C+(z-C)/far*28}W.goal={x,z};H.path=route(H.x,H.z,x,z)}
 const cryTime=()=>Math.max(5,Math.max(6,ULT[W.ult]*(1-.12*C_('cry')))*(1-Math.min(.5,Q_('cry'))));
 function cry(){if(W.over||H.cry>0||W.phase!=='night')return false;const l=C_('cry'),r=NOBLE.cry.r+l*.55,m=(1+.3*l)*(1+Q_('roar'))*(1+.05*(W.night-1)),u=W.ult,all=(r,d,o)=>near(H.x,H.z,r,(q,e)=>harm(q,d*m,'n',Object.assign({px:(q.x-H.x)/(e||1),pz:(q.z-H.z)/(e||1)},o)));H.cry=cryTime();if(Q_('wolf'))H.wolf=6;
  if(u!=='cry'){let x=H.x,z=H.z,R=6;
   if(u==='quake'){R=6.2+l*.4;all(R,34,{push:5,stun:2.2+.2*l})}
   else if(u==='frost'){R=8.5+l*.5;near(H.x,H.z,R,q=>{harm(q,12*m,'n',{stun:3.2+.3*l});q.slow=Math.max(q.slow||0,5)})}
   else if(u==='bless'){heal(H.max*(.45+.05*l));H.inv=3.2+.3*l}
   else if(u==='rally'){W.rally=8+l;for(const p of W.pieces)if(p.up&&p.hp<p.max)p.hp=Math.min(p.max,p.hp+p.max*(p.k==='keep'?.12:.35))}
   else if(u==='pack')H.pack=11+l*1.5;
   else{let b=null,bn=0;near(H.x,H.z,9,q=>{let n=0;near(q.x,q.z,2.6,()=>n++);if(DEAD[q.k].boss)n+=8;if(n>bn){bn=n;b=q}});if(b){x=b.x;z=b.z}else{x=clamp(H.x+Math.cos(H.dir)*3,1,N-1);z=clamp(H.z+Math.sin(H.dir)*3,1,N-1)}if(u==='rain'){R=3.8+.25*l;W.rain={x,z,r:R,t:3.4,cd:0,d:15*m}}else{R=3.4+.25*l;W.star={x,z,r:R,t:.75,d:150*m}}}
   ev('ult',{k:u,x,z,r:R});return true}
  near(H.x,H.z,r,(q,d)=>harm(q,NOBLE.cry.dmg*(1+.4*l)*(1+Q_('roar')),'n',{push:11,px:(q.x-H.x)/(d||1),pz:(q.z-H.z)/(d||1),stun:1+.15*l}));ev('cry',{x:H.x,z:H.z,r});return true}
 const ready=(k,cd,dt)=>{H.cds[k]=(H.cds[k]||0)-dt;if(H.cds[k]>0)return false;H.cds[k]=cd*fast();return true},wait=(k,t)=>{H.cds[k]=t};
 function heroStep(dt){H.inv-=dt;H.wolf=Math.max(0,(H.wolf||0)-dt);H.hurt-=dt;H.cry=Math.max(0,H.cry-dt);H.swing=Math.max(0,H.swing-dt);let crowd=0;near(H.x,H.z,.75,()=>crowd++);H.chill=Math.max(0,(H.chill||0)-dt);const sp=NOBLE.sp*(H.chill>0?.55:1)*(1+.1*C_('swift'))*(1+Q_('sp'))*(crowd>2?.72:crowd?.88:1);H.moving=walk(H,sp*dt)?1:0;
  let rg=NOBLE.regen+.6*C_('regrow')+Q_('regen');if(B_('shrine')&&hyp(H.x-C,H.z-C)<5.5)rg+=2.2*B_('shrine');H.hp=Math.min(H.max,H.hp+rg*dt);
  if(H.pack>0)H.pack-=dt;if(W.rally>0)W.rally-=dt;
  // gems
  const pick=NOBLE.pick*(1+.45*C_('magnet'))*(1+Q_('pick'));for(const g of W.gems){const dx=H.x-g.x,dz=H.z-g.z,d=hyp(dx,dz);if(d<pick||g.v>0||W.phase==='day'){g.v=Math.min(W.phase==='day'?70:26,g.v+dt*(W.phase==='day'?110:34));const m=Math.min(d,g.v*dt);if(d>.01){g.x+=dx/d*m;g.z+=dz/d*m}if(d<.45){g.got=1;if(g.heart){heal(H.max*.25);ev('feast',{})}else gain(g.n)}}}if(W.gems.some(g=>g.got))W.gems=W.gems.filter(g=>!g.got);
  if(W.phase!=='night')return;
  const Ba=BASIC[W.arm];if(Ba){H.cds.basic=(H.cds.basic||0)-dt;if(H.cds.basic<=0){const r=Ba[1]*area(),t=nearest(H.x,H.z,r);if(t){H.cds.basic=Ba[2]*fast();const a=Math.atan2(t.z-H.z,t.x-H.x),d=Ba[3]*(1+.05*(H.lv-1));if(!H.moving)H.dir=a;H.swing=.22;H.aim=a;if(Ba[0]==='swing'){ev('swing',{x:H.x,z:H.z,a,r});near(H.x,H.z,r,(q,e)=>{const b=Math.atan2(q.z-H.z,q.x-H.x)-a;if(Math.abs(Math.atan2(Math.sin(b),Math.cos(b)))<=1.05||e<.7)harm(q,d,'n',{push:2,px:(q.x-H.x)/(e||1),pz:(q.z-H.z)/(e||1)})})}else{shoot({x:H.x+Math.cos(a)*.4,z:H.z+Math.sin(a)*.4,y:1.2,a,sp:13,d,by:'n',life:.7,pierce:0,look:Ba[0]});ev('spell',{x:H.x,z:H.z,k:Ba[0]})}}}}
  if(W.rain){const q=W.rain;q.t-=dt;q.cd-=dt;while(q.cd<=0){q.cd+=.07;const a=rnd()*6.283,m=Math.sqrt(rnd())*q.r,x=q.x+Math.cos(a)*m,z=q.z+Math.sin(a)*m;ev('drop',{x,z});near(x,z,.95,e=>harm(e,q.d,'n',{burn:1.6,heat:4+.4*W.night}))}if(q.t<=0)W.rain=null}
  if(W.star){const q=W.star;q.t-=dt;if(q.t<=0){W.star=null;ev('starfall',q);near(q.x,q.z,q.r,(e,d)=>harm(e,q.d*(d<1.4?1:.7),'n',{push:7,px:(e.x-q.x)/(d||1),pz:(e.z-q.z)/(d||1),stun:1,burn:2,heat:6}))}}
  const S=C_('sword');if(S){const r=(1.75+.14*S)*area();H.cds.sword=(H.cds.sword||0)-dt;if(H.cds.sword<=0){const t=nearest(H.x,H.z,r);if(t){H.cds.sword=.6*fast();const a=Math.atan2(t.z-H.z,t.x-H.x),half=S>=4?4:1.15;if(!H.moving)H.dir=a;H.swing=.22;H.side=-(H.side||1);H.aim=a;ev('swing',{x:H.x,z:H.z,a,r,full:S>=4});near(H.x,H.z,r,(q,d)=>{const b=Math.atan2(q.z-H.z,q.x-H.x)-a;if(Math.abs(Math.atan2(Math.sin(b),Math.cos(b)))<=half||d<.7)harm(q,15*Math.pow(1.25,S-1),'n',{push:2.4,px:(q.x-H.x)/(d||1),pz:(q.z-H.z)/(d||1)})})}}}
  const Bw=C_('bow');if(Bw){H.cds.bow=(H.cds.bow||0)-dt;if(H.cds.bow<=0){const t=nearest(H.x,H.z,8.5*area());if(t){H.cds.bow=(1.05-.05*Bw)*fast();H.swing=.18;H.aim=Math.atan2(t.z-H.z,t.x-H.x);const n=1+Math.floor((Bw-1)/2),a=Math.atan2(t.z-H.z,t.x-H.x);if(!H.moving)H.dir=a;for(let i=0;i<n;i++)shoot({x:H.x,z:H.z,y:1.1,a:a+(i-(n-1)/2)*.16,sp:17,d:(13+4.5*Bw),by:'n',life:.75,pierce:Bw>=5?1:0,look:'arrow'});ev('bow',{x:H.x,z:H.z})}}}
  const Ax=C_('axes');if(Ax){const n=1+Ax,r=2.05*area();H.spin+=dt*3.4/fast();for(let i=0;i<n;i++){const a=H.spin+i/n*6.2832;near(H.x+Math.cos(a)*r,H.z+Math.sin(a)*r,.5,q=>{if((q.ax||0)<W.time){q.ax=W.time+.42;harm(q,10+3.6*Ax,'n',{push:1.6,px:Math.cos(a),pz:Math.sin(a)})}})}}
  const Tr=C_('trail');if(Tr&&H.moving){H.drop-=dt;if(H.drop<=0){H.drop=.24;W.flames.push({x:H.x,z:H.z,r:.8*area(),t:2+.35*Tr,T:2+.35*Tr,d:9+6*Tr,by:'n'})}}
  const Li=C_('light');if(Li&&ready('light',4.4-.35*Li,dt)){const r=(2.6+.35*Li)*area();near(H.x,H.z,r,(q,d)=>harm(q,15+9*Li,'n',{push:1.5,px:(q.x-H.x)/(d||1),pz:(q.z-H.z)/(d||1),stun:Q_('sun')?.9:0,burn:Q_('sun')?2.2:0,heat:4+W.night*.5}));H.hp=Math.min(H.max,H.hp+Li*.5);ev('light',{x:H.x,z:H.z,r})}
  // the hammer strikes the ground before him; the spear goes through a row
  const Hm=C_('hammer');if(Hm){H.cds.hammer=(H.cds.hammer||0)-dt;if(H.cds.hammer<=0){const r=(1.75+.13*Hm)*area(),t=nearest(H.x,H.z,r+.9);if(t){H.cds.hammer=1.35*fast();const a=Math.atan2(t.z-H.z,t.x-H.x),x=H.x+Math.cos(a)*.9,z=H.z+Math.sin(a)*.9;if(!H.moving)H.dir=a;H.swing=.22;H.aim=a;ev('hammer',{x,z,r});near(x,z,r,(q,d)=>harm(q,30*Math.pow(1.27,Hm-1),'n',{push:3.4,px:(q.x-H.x)/(d||1),pz:(q.z-H.z)/(d||1),stun:.45+.07*Hm}))}}}
  const Sp=C_('spear');if(Sp){H.cds.spear=(H.cds.spear||0)-dt;if(H.cds.spear<=0){const l=(3.1+.16*Sp)*area(),t=nearest(H.x,H.z,l);if(t){H.cds.spear=.78*fast();const a=Math.atan2(t.z-H.z,t.x-H.x);if(!H.moving)H.dir=a;H.swing=.22;H.aim=a;for(const b of Sp>=4?[a,a+Math.PI]:[a]){const c=Math.cos(b),i=Math.sin(b);ev('thrust',{x:H.x,z:H.z,a:b,l});near(H.x+c*l/2,H.z+i*l/2,l/2+.4,q=>{const dx=q.x-H.x,dz=q.z-H.z,u=dx*c+dz*i;if(u>-.2&&u<l+q.r&&Math.abs(dx*i-dz*c)<.42+q.r)harm(q,17*Math.pow(1.26,Sp-1),'n',{push:2,px:c,pz:i})})}}}}
  const St=C_('storm');if(St&&ready('storm',2.5,dt)){const L=[];near(H.x,H.z,8*area(),q=>L.push(q));if(!L.length)wait('storm',.3);for(let i=0;i<St&&L.length;i++){const q=L.splice(Math.floor(rnd()*L.length),1)[0];ev('bolt',{x:q.x,z:q.z});near(q.x,q.z,1*area(),e=>harm(e,26+9*St,'n'))}}
  const Ho=C_('hounds'),nh=(Ho?1+Math.floor(Ho/2):0)+(H.pack>0?4:0);if(W.hounds.length>nh)W.hounds.length=nh;while(W.hounds.length<nh)W.hounds.push({x:H.x-1,z:H.z,cd:0,path:[],think:0,dir:0,go:0,id:W.hounds.length});for(const h of W.hounds){h.cd-=dt;h.think-=dt;const q=nearest(h.x,h.z,.95);if(q&&hyp(h.x-H.x,h.z-H.z)<9){h.go=0;h.dir=Math.atan2(q.z-h.z,q.x-h.x);if(h.cd<=0){h.cd=.5*fast();h.bite=.2;harm(q,(H.pack>0?16+2*W.night:9)+5*Ho,'n',{push:.8,px:Math.cos(h.dir),pz:Math.sin(h.dir)})}}else{if(h.think<=0){h.think=.3+rnd()*.2;const t=nearest(H.x,H.z,6.5),a=h.id*2.2+H.dir;h.path=t?route(h.x,h.z,t.x,t.z):route(h.x,h.z,H.x-Math.cos(a)*1.3,H.z-Math.sin(a)*1.3)}h.go=walk(h,7*dt)?1:0}h.bite=Math.max(0,(h.bite||0)-dt)}}
 function gain(n){H.xp+=n*(1+Q_('xp'));while(H.xp>=H.next){H.xp-=H.next;H.lv++;H.next=need(H.lv);W.picks++;ev('level',{l:H.lv})}}
 // ---- things that fly
 function shoot(s){s.vx=Math.cos(s.a)*s.sp;s.vz=Math.sin(s.a)*s.sp;s.id=W.sid=(W.sid||0)+1;s.y0=s.y||1;s.t=0;W.shots.push(s)}
 function shotStep(s,dt){s.t+=dt;
  if(s.look==='stone'){const k=Math.min(1,s.t/s.life);s.x=s.x0+(s.tx-s.x0)*k;s.z=s.z0+(s.tz-s.z0)*k;s.y=s.y0*(1-k)+Math.sin(k*Math.PI)*5;if(k>=1){s.dead=1;ev('boom',{x:s.x,z:s.z,r:2.1});near(s.x,s.z,2.1,(q,d)=>harm(q,s.d*(d<1?1:.65),'b',{push:5,px:(q.x-s.x)/(d||1),pz:(q.z-s.z)/(d||1),burn:2,heat:4+2*B_('pitch')}));W.flames.push({x:s.x,z:s.z,r:1.3,t:2.2,T:2.2,d:9*(1+.22*B_('sharp')),by:'b'})}return}
  if(s.look==='spit'||s.look==='ice'){const k=Math.min(1,s.t/s.life);s.x=s.x0+(s.tx-s.x0)*k;s.z=s.z0+(s.tz-s.z0)*k;s.y=1+Math.sin(k*Math.PI)*1.6;if(k>=1){s.dead=1;ev('splat',{x:s.x,z:s.z,ice:s.look==='ice'});if(hyp(H.x-s.x,H.z-s.z)<.95){wound(s.d);if(s.look==='ice')H.chill=1.4}for(const g of all())if(g.hp>0&&hyp(g.x-s.x,g.z-s.z)<.9)strike(g,s.d);const p=solidAt(s.tx,s.tz);if(p)batter(p,s.d*1.3)}return}
  if(s.q){const q=s.q;if(q.hp>0){const a=Math.atan2(q.z-s.z,q.x-s.x);s.vx=Math.cos(a)*s.sp;s.vz=Math.sin(a)*s.sp;s.a=a;if(hyp(q.x-s.x,q.z-s.z)<=s.sp*dt+.25){s.dead=1;harm(q,s.d,s.by,{burn:1.6+.5*B_('pitch'),heat:3+2.2*B_('pitch')});return}}else if(s.y<.3){s.dead=1;return}}
  s.x+=s.vx*dt;s.z+=s.vz*dt;s.y=s.y0+(.8-s.y0)*Math.min(1,s.t/Math.max(.2,s.life*.6));
  if(!s.q){near(s.x,s.z,.28,q=>{if(s.dead||s.hit&&s.hit.includes(q.id))return;harm(q,s.d,s.by,{push:s.look==='bolt'?3:1.4,px:Math.cos(s.a),pz:Math.sin(s.a),burn:1.2,heat:3});if(s.pierce>0){s.pierce--;(s.hit=s.hit||[]).push(q.id)}else s.dead=1})}
  if(s.t>s.life)s.dead=1}
 // ---- the castle fights by itself
 function castleStep(dt){const dmg=(1+.22*B_('sharp'))*(1+Q_('arrow')),rate=(W.rally>0?.5:1)/(1+.14*B_('quick')),rng=1+.1*B_('far');for(const p of W.pieces){if(p.hit>0)p.hit-=dt;if(!p.up)continue;if(p.k!=='keep'&&(B_('masons')||Q_('mend'))&&p.hp<p.max)p.hp=Math.min(p.max,p.hp+p.max*(.012*B_('masons')+(Q_('mend')?.008:0))*dt);if(C_('mason')&&p.k!=='keep'&&p.hp<p.max&&hyp(p.cx-H.x,p.cz-H.z)<4)p.hp=Math.min(p.max,p.hp+p.max*.025*C_('mason')*dt);
   if(p.k==='spikes'){near(p.cx,p.cz,.35,q=>{if((q.sp0||0)<W.time&&p.up){q.sp0=W.time+.55;harm(q,11*(1+.3*B_('walls')),'b');q.slow=.4;p.hp-=DEAD[q.k].boss?9:2;if(p.hp<=0)fall(p)}});continue}
   if(p.k==='fire'){p.cd-=dt;if(p.cd<=0){p.cd=.4;near(p.cx,p.cz,p.range*rng,q=>harm(q,5*dmg,'b',{burn:.8,heat:4}))}continue}
   if(p.ice>0){p.ice-=dt;continue}if(p.gate&&B_('oil')){p.oil=(p.oil||0)-dt;if(p.oil<=0){let any=false;near(p.cx,p.cz,1.7,()=>any=true);if(any){p.oil=4.2;ev('oil',{x:p.cx,z:p.cz});near(p.cx,p.cz,1.9,q=>harm(q,18+14*B_('oil'),'b',{burn:2,heat:5}))}else p.oil=.3}}
   if(p.bow){p.cd-=dt;if(p.cd>0)continue;const n=p.bow+(p.k==='keep'?2*B_('keepbow'):0),r=p.range*rng,fl=C_('banner')&&hyp(p.cx-H.x,p.cz-H.z)<7?1/(1+.25*C_('banner')):1;let any=false;for(let i=0;i<n;i++){let b=null,bd=1e9;near(p.cx,p.cz,r,(q,d)=>{const e=d+(q.aimed||0)*1.6;if(e<bd){bd=e;b=q}});if(!b)break;any=true;b.aimed=(b.aimed||0)+1;if(!i)p.aim=Math.atan2(b.z-p.cz,b.x-p.cx);const o=n>1?.45:0,a=i*2.1;shoot({x:p.cx+Math.cos(a)*o,z:p.cz+Math.sin(a)*o,y:p.k==='keep'?4.7:p.k==='tower'?3.7:1.9,q:b,a:0,sp:15,d:8.5*dmg,by:'a',life:2,look:'fire'})}p.cd=any?1.25*rate*fl*(.9+rnd()*.2):.2;if(any)p.shot=W.time;if(any)ev('loose',{x:p.cx,z:p.cz});continue}
   if(p.k==='ballista'){p.cd-=dt;if(p.cd>0)continue;const t=nearest(p.cx,p.cz,p.range*rng);if(!t){p.cd=.25;continue}p.cd=2.5*rate;p.dir=Math.atan2(t.z-p.cz,t.x-p.cx);p.shot=W.time;shoot({x:p.cx,z:p.cz,y:2.6,a:p.dir,sp:21,d:44*dmg,by:'b',life:.75,pierce:9,look:'bolt'});ev('twang',{x:p.cx,z:p.cz});continue}
   if(p.k==='mage'){p.cd-=dt;if(p.cd>0)continue;let q=nearest(p.cx,p.cz,p.range*rng);if(!q){p.cd=.25;continue}p.cd=2.1*rate;const P=[{x:p.cx,z:p.cz,y:4}],seen=new Set();for(let i=0;i<5&&q;i++){seen.add(q);P.push({x:q.x,z:q.z,y:.9});harm(q,19*dmg*Math.pow(.88,i),'b',{stun:.25});q=nearest(q.x,q.z,3.2,e=>!seen.has(e))}ev('chain',{P});continue}
   if(p.k==='catapult'){p.cd-=dt;if(p.cd>0)continue;let b=null,bn=0;near(p.cx,p.cz,p.range*rng,(q,d)=>{if(d<3.5||rnd()<.5)return;let n=0;near(q.x,q.z,1.8,()=>n++);if(n>bn){bn=n;b=q}});if(!b){p.cd=.4;continue}p.cd=3.8*rate;p.shot=W.time;p.dir=Math.atan2(b.z-p.cz,b.x-p.cx);const fl=1.15,v=b.vx||0,w=b.vz||0;shoot({x:p.cx,z:p.cz,x0:p.cx,z0:p.cz,tx:b.x+v*fl*.8,tz:b.z+w*fl*.8,y:3,a:0,sp:0,d:38*dmg,by:'b',life:fl,look:'stone'});ev('throw',{x:p.cx,z:p.cz})}}}
 function strike(g,d){g.hp-=d;ev('ghit',{x:g.x,z:g.z});if(g.hp<=0)ev('gdie',{x:g.x,z:g.z})}
 // ---- the dead walk
 function spawn(k,x,z,elite){const D=DEAD[k],u=(elite?6:1)*hpUp(W.night)*(D.boss?W.night<8?.55:W.night<13?.85:1:1),q={k,x,z,elite:elite?1:0,sort:Math.floor(rnd()*4),y:0,hp:D.hp*u,max:D.hp*u,r:D.r*(elite?1.25:1),sp:D.sp*(.88+rnd()*.24),cd:rnd()*.6,f:D.dull||rnd()<.35?1:0,kx:0,kz:0,vx:0,vz:0,dir:0,ph:rnd()*6.28,look:rnd()*.4,see:0,id:W.zid=(W.zid||0)+1,ox:(rnd()-.5)*.55,oz:(rnd()-.5)*.55,cast:2+rnd()*3,rise:W.phase==='night'?.5:0};W.zs.push(q);return q}
 function zStep(q,dt){const D=DEAD[q.k];if(q.flash>0)q.flash-=dt;q.aimed=0;if(q.burn>0){q.burn-=dt;q.hp-=q.heat*dt;if(q.hp<=0){die(q,q.by||'a');return}}
  if(W.sun){q.hp-=(D.boss?q.max*.05:q.max*.9)*dt;if(rnd()<dt*4)ev('ash',{x:q.x,z:q.z});if(q.hp<=0){die(q,'sun');return}}
  if(q.rise>0){q.rise-=dt;return}q.cd-=dt;if(q.atk>0)q.atk-=dt;
  if(q.kx||q.kz){const u=q.x+q.kx*dt,v=q.z+q.kz*dt;if(!solidAt(u,q.z))q.x=clamp(u,.5,N-.5);if(!solidAt(q.x,v))q.z=clamp(v,.5,N-.5);const f=Math.max(0,1-dt*7);q.kx*=f;q.kz*=f;if(Math.abs(q.kx)+Math.abs(q.kz)<.05)q.kx=q.kz=0}
  if(q.stun>0){q.stun-=dt;q.vx=q.vz=0;return}
  let sp=q.sp*(1+Math.min(.35,.012*W.night));if(q.haste>0){q.haste-=dt;sp*=1.5}if(q.slow>0){q.slow-=dt;sp*=.6}if(B_('mud')&&muddy(q.x,q.z))sp*=1-.12*B_('mud');
  // the noble draws them when he is close and nothing stands between
  const dx=H.x-q.x,dz=H.z-q.z,dh=hyp(dx,dz);q.look-=dt;if(q.look<=0){q.look=.35+rnd()*.2;q.see=dh<(D.boss?4:5.5)&&clear2(q.x,q.z,H.x,H.z)?1:0}
  if(special(q,D,dt,dx,dz,dh,sp))return;
  if(D.raise){q.cast-=dt;if(q.cast<=0&&W.zs.length<MAXED){q.cast=D.raise;const n=D.boss?5:2;for(let i=0;i<n;i++){const a=rnd()*6.28,r=1+rnd()*1.2,x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r;if(x>1&&z>1&&x<N-1&&z<N-1&&!solidAt(x,z)){const e=spawn(D.boss&&rnd()<.3?'runner':'walker',x,z);e.raised=1}}ev('raise',{x:q.x,z:q.z})}}
  if(D.howl){q.cast-=dt;if(q.cast<=0){q.cast=D.howl;ev('howl',{x:q.x,z:q.z});near(q.x,q.z,4.5,e=>{if(!DEAD[e.k].boss)e.haste=3})}}
  const reach=q.r+.62,mul_=q.elite?1.4:1;
  if(q.see&&dh<(D.range||reach)){q.vx*=.8;q.vz*=.8;q.dir=Math.atan2(dz,dx);if(q.cd<=0){if(D.range&&dh>1.3)spit(q,H.x,H.z);else{q.cd=D.cd||.95;q.atk=.3;hitHero(q,D)}}return}
  let g=null;if(!q.see)for(const e of all())if(e.hp>0&&hyp(e.x-q.x,e.z-q.z)<reach+.1){g=e;break}
  if(g){q.vx=q.vz=0;q.dir=Math.atan2(g.z-q.z,g.x-q.x);if(q.cd<=0){q.cd=D.cd||.95;q.atk=.3;strike(g,D.dmg*dmgUp(W.night))}return}
  let tx,tz,block=null;const cx=clamp(q.x|0,0,N-1),cz=clamp(q.z|0,0,N-1);
  if(q.see){tx=H.x;tz=H.z}else{const F=far[q.f],cost=prices[q.f];let b=1e9,u=cx,v=cz;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const x=cx+i,z=cz+j;if(x<0||z<0||x>=N||z>=N)continue;if(i&&j&&(solidAt(x,cz)||solidAt(cx,z)||solidAt(x,z)))continue;const e=idx(x,z),d=F[e]+cost[e]+(i&&j?1.414:1);if(d<b){b=d;u=x;v=z}}block=solidAt(u,v);tx=u+.5+(block?0:q.ox);tz=v+.5+(block?0:q.oz);
   if(D.range&&!block){const p=target(q,D.range);if(p)block=p}}
  if(block&&D.climb&&block.k!=='keep'&&leap(q,block))return;
  if(block){const px=clamp(q.x,block.x,block.x+block.s),pz=clamp(q.z,block.z,block.z+block.s),d=hyp(px-q.x,pz-q.z);if(d<(D.range||q.r+.32)){q.vx*=.7;q.vz*=.7;q.dir=Math.atan2(block.cz-q.z,block.cx-q.x);if(q.cd<=0){if(D.range&&d>1)spit(q,block.cx,block.cz);else if(D.boom){q.hp=0;die(q,'b')}else{q.cd=D.cd||.95;q.atk=.3;const n=D.dmg*mul_*dmgUp(W.night)*(D.wall||1);batter(block,n,q);if(q.k==='torch')ev('burnwall',{x:px,z:pz});if(D.slam)slam(q,D);if(rnd()<.35||D.wall)ev('thud',{x:px,z:pz,big:!!D.wall})}}if(!D.range||d<=1)return;if(d<D.range*.9)return}}
  const ux=tx-q.x,uz=tz-q.z,l=hyp(ux,uz)||1,k=Math.min(1,dt*7);q.vx+=(ux/l*sp-q.vx)*k;q.vz+=(uz/l*sp-q.vz)*k;const nx=q.x+q.vx*dt,nz=q.z+q.vz*dt;if(!solidAt(nx,q.z))q.x=nx;else q.vx=0;if(!solidAt(q.x,nz))q.z=nz;else q.vz=0;const a=Math.atan2(q.vz,q.vx);q.dir+=Math.atan2(Math.sin(a-q.dir),Math.cos(a-q.dir))*Math.min(1,dt*9)}
 const hitHero=(q,D)=>{wound(D.dmg*(q.elite?1.4:1)*dmgUp(W.night));if(D.chill)H.chill=D.chill;if(D.slam)slam(q,D)};
 function slam(q,D){ev('slam',{x:q.x,z:q.z,r:D.slam});if(hyp(H.x-q.x,H.z-q.z)<D.slam+.3)wound(D.dmg*.4*dmgUp(W.night));for(const g of all())if(g.hp>0&&hyp(g.x-q.x,g.z-q.z)<D.slam)strike(g,D.dmg*.7)}
 function spit(q,x,z){const D=DEAD[q.k];q.cd=2.1;q.atk=.35;shoot({x:q.x,z:q.z,x0:q.x,z0:q.z,tx:x,tz:z,y:1,a:0,sp:0,d:D.dmg*dmgUp(W.night),life:.55+hyp(x-q.x,z-q.z)*.06,look:q.k==='witch'?'ice':'spit',by:'z'})}
 const target=(q,r)=>{let b=null,bd=r;for(const p of W.pieces)if(p.up&&p.solid&&(p.bow||p.k==='mage'||p.k==='ballista'||p.k==='catapult')){const d=hyp(p.cx-q.x,p.cz-q.z);if(d<bd){bd=d;b=p}}return b};
 const clear2=(ax,az,bx,bz)=>{const d=hyp(bx-ax,bz-az),n=Math.ceil(d/.4);for(let i=1;i<n;i++)if(solidAt(ax+(bx-ax)*i/n,az+(bz-az)*i/n))return false;return true};
 // ---- what only some of them can do. true: this step is done
 const pool=(x,z,r,t,d,kind)=>{if(W.pools.length<40)W.pools.push({x,z,r,t,T:t,d:d*dmgUp(W.night),kind})};
 // a ghoul goes over a wall when there is room behind it
 function leap(q,b){const dx=C-q.x,dz=C-q.z,l=hyp(dx,dz)||1,px=clamp(q.x,b.x,b.x+b.s),pz=clamp(q.z,b.z,b.z+b.s);if(hyp(px-q.x,pz-q.z)>q.r+.45)return false;for(const m of[2.1,2.8,3.6]){const x=q.x+dx/l*m,z=q.z+dz/l*m;if(!solidAt(x,z)){q.leap={x0:q.x,z0:q.z,x1:x,z1:z,t:0,T:.55+m*.2};q.dir=Math.atan2(dz,dx);return true}}return false}
 const to=(q,x,z,sp,dt)=>{const dx=x-q.x,dz=z-q.z,l=hyp(dx,dz)||1,k=Math.min(1,dt*5);q.vx+=(dx/l*sp-q.vx)*k;q.vz+=(dz/l*sp-q.vz)*k;q.x=clamp(q.x+q.vx*dt,.5,N-.5);q.z=clamp(q.z+q.vz*dt,.5,N-.5);const a=Math.atan2(q.vz,q.vx);q.dir+=Math.atan2(Math.sin(a-q.dir),Math.cos(a-q.dir))*Math.min(1,dt*6);return l};
 function special(q,D,dt,dx,dz,dh,sp){
  if(q.leap){const j=q.leap;j.t+=dt;const k=Math.min(1,j.t/j.T);q.x=j.x0+(j.x1-j.x0)*k;q.z=j.z0+(j.z1-j.z0)*k;q.y=Math.sin(k*Math.PI)*1.9;if(k>=1){q.leap=null;q.y=0;if(solidAt(q.x,q.z)){q.x=j.x0;q.z=j.z0}}return true}
  if(D.brood){q.cast-=dt;if(q.cast<=0){q.cast=D.brood;pool(q.x,q.z,1.7,7,7,'toxic');if(W.zs.length<MAXED)for(let i=0;i<2;i++){const a=rnd()*6.28,x=q.x+Math.cos(a)*1.6,z=q.z+Math.sin(a)*1.6;if(x>1&&z>1&&x<N-1&&z<N-1&&!solidAt(x,z))spawn('bloater',x,z).rise=.4}ev('raise',{x:q.x,z:q.z,foul:1})}}
  if(D.freeze){q.cast-=dt;if(q.cast<=0){q.cast=D.freeze;ev('ice',{x:q.x,z:q.z,r:6.5});for(const p of W.pieces)if(p.up&&(p.bow||p.k==='mage'||p.k==='ballista'||p.k==='catapult')&&p.k!=='keep'&&hyp(p.cx-q.x,p.cz-q.z)<6.5)p.ice=2.6;if(dh<3.4){H.chill=2;wound(10*dmgUp(W.night))}}}
  if(D.dash){q.cast-=dt;if(q.run>0){q.run-=dt;const u=q.x+Math.cos(q.ra)*10.5*dt,v=q.z+Math.sin(q.ra)*10.5*dt,b=solidAt(u,v);q.vx=Math.cos(q.ra)*6;q.vz=Math.sin(q.ra)*6;q.dir=q.ra;if(b){batter(b,150*dmgUp(W.night),q);ev('slam',{x:u,z:v,r:1.6});q.run=0;q.stun=.6}else if(u<1||v<1||u>N-1||v>N-1)q.run=0;else{q.x=u;q.z=v}if(dh<q.r+.75&&!q.rh){q.rh=1;wound(D.dmg*1.3*dmgUp(W.night))}return true}
   if(q.aimT>0){q.aimT-=dt;q.vx=q.vz=0;q.dir=q.ra;if(q.aimT<=0){q.run=.95;q.rh=0;ev('gallop',{x:q.x,z:q.z})}return true}
   if(q.cast<=0&&dh<13){q.cast=D.dash;q.aimT=.85;q.ra=Math.atan2(dz,dx);ev('aim',{x:q.x,z:q.z,a:q.ra,l:10});return true}}
  if(D.fly){q.cast-=dt;q.y=2.3+Math.sin(W.time*2)*.25;const a=(q.ph+=dt*.32),r=7.5;to(q,C+Math.cos(a)*r,C+Math.sin(a)*r,sp*1.15,dt);if(q.cast<=0){const t=dh<9?H:target(q,9);if(t){q.cast=D.breath;const tx=t===H?H.x+(H.moving?Math.cos(H.dir)*1.2:0):t.cx,tz=t===H?H.z+(H.moving?Math.sin(H.dir)*1.2:0):t.cz;q.atk=.5;ev('breath',{x:q.x,z:q.z,tx,tz});pool(tx,tz,1.5,3.2,D.dmg*.55,'fire');W.pools[W.pools.length-1].cd=.55;for(const p of W.pieces)if(p.up&&p.solid&&hyp(p.cx-tx,p.cz-tz)<1.9)batter(p,60*dmgUp(W.night))}else q.cast=.5}return true}
  if(D.thru){// a ghost knows no walls
   const near_=dh<6.5,tx=near_?H.x:C,tz=near_?H.z:C,l=near_?dh:hyp(C-q.x,C-q.z),stop=near_?q.r+.55:2.35;q.y=.12+Math.sin(W.time*3+q.ph)*.1;if(l<stop){q.vx*=.8;q.vz*=.8;q.dir=Math.atan2(tz-q.z,tx-q.x);if(q.cd<=0){q.cd=1;q.atk=.3;if(near_)hitHero(q,D);else batter(W.pieces[0],D.dmg*dmgUp(W.night),q)}}else to(q,tx,tz,sp,dt);return true}
  return false}
 let mudMap=null;function muddy(x,z){if(!mudMap){mudMap=new Uint8Array(N*N);for(const p of W.pieces)if(p.solid&&p.k!=='keep')for(let j=-3;j<p.s+3;j++)for(let i=-3;i<p.s+3;i++){const u=p.x+i,v=p.z+j;if(u>=0&&v>=0&&u<N&&v<N)mudMap[idx(u,v)]=1}}return mudMap[idx(clamp(x|0,0,N-1),clamp(z|0,0,N-1))]}
 function apart(dt){const L=W.zs;for(let i=0;i<L.length;i++){const a=L[i];if(a.hp<=0||a.leap||DEAD[a.k].thru)continue;const cx=a.x|0,cz=a.z|0;for(let v=Math.max(0,cz-1);v<=Math.min(N-1,cz+1);v++)for(let u=Math.max(0,cx-1);u<=Math.min(N-1,cx+1);u++)for(let j=head[idx(u,v)];j>=0;j=next[j]){if(j<=i)continue;const b=L[j];if(b.leap||DEAD[b.k].thru)continue;const dx=b.x-a.x,dz=b.z-a.z,r=(a.r+b.r)*.86,d2=dx*dx+dz*dz;if(d2>=r*r||d2<1e-7)continue;const d=Math.sqrt(d2),m=(r-d)*.5*Math.min(1,dt*14),wa=b.r/(a.r+b.r),ux=dx/d*m*2,uz=dz/d*m*2;if(!solidAt(a.x-ux*wa,a.z-uz*wa)){a.x-=ux*wa;a.z-=uz*wa}if(!solidAt(b.x+ux*(1-wa),b.z+uz*(1-wa))){b.x+=ux*(1-wa);b.z+=uz*(1-wa)}}const dx=a.x-H.x,dz=a.z-H.z,r=a.r+.36,d=hyp(dx,dz);if(d<r&&d>1e-4){const m=(r-d)*Math.min(1,dt*12),u=a.x+dx/d*m,w=a.z+dz/d*m;if(!solidAt(u,w)){a.x=u;a.z=w}}}}
 // ---- the night: groups come from a few sides, in surges
 function plan(n){const total=many(n),L=[],kinds=Object.keys(DEAD).filter(k=>DEAD[k].w&&DEAD[k].from<=n),sides=n<2?1:n<5?2:n<9?3:4,a0=rnd()*6.28,A=Array.from({length:sides},(_,i)=>a0+i*6.283/sides+(rnd()-.5)*.8),len=nightLong(n),surge=3+Math.min(3,Math.floor(n/4));
  for(let i=0;i<total;i++){const s=Math.min(surge-1,Math.floor(i/total*surge)),t=.4+s*(len*.72/surge)+Math.pow(rnd(),1.4)*(len*.62/surge);let r=rnd()*kinds.reduce((a,k)=>a+DEAD[k].w,0),k=kinds[0];for(const q of kinds){r-=DEAD[q].w;if(r<=0){k=q;break}}L.push({t,k,a:A[(s+Math.floor(rnd()*(1+s*.6)))%sides]+(rnd()-.5)*.7})}
  // a night has a face of its own: now and then one kind comes in numbers
  const mood=W.bossOf(n)?'boss':n>=4&&rnd()<.45?(L=>L[Math.floor(rnd()*L.length)])(['runner','brute','bloater','knight','ghoul','torch','ghost'].filter(k=>DEAD[k].from<=n)):'';
  if(mood&&mood!=='boss')for(const e of L)if(rnd()<(mood==='brute'?.12:.4))e.k=mood;
  if(mood==='boss'){const b=W.bossOf(n),c=1+Math.floor((n-1)/30);for(let i=0;i<c;i++)L.push({t:len*.3+i*4,k:b,a:A[i%sides]})}
  // cursed champions: a few of the ordinary dead, much bigger, with a reward
  if(n>=3)for(let i=0,c=Math.min(6,Math.floor(n/4)+(rnd()<.6?1:0));i<c;i++){const O=L.filter(e=>!e.elite&&!DEAD[e.k].boss&&e.k!=='brute'&&e.t>len*.2);if(O.length)O[Math.floor(rnd()*O.length)].elite=1}
  L.sort((a,b)=>a.t-b.t);W.sides=A;W.mood=mood;return L}
 function nightfall(){if(W.phase!=='day'||W.over)return;W.rain=W.star=null;W.rally=H.pack=0;W.night++;W.phase='night';W.t=0;W.sun=false;W.long=nightLong(W.night);W.left=W.long;W.queue=plan(W.night);W.total=W.queue.length;W.early=0;mudMap=null;H.wind=0;H.proud=0;ways();men();ev('night',{n:W.night,mood:W.mood})}
 function dawn(){W.phase='day';W.sun=false;W.zs.length=0;W.shots.length=0;W.flames.length=0;W.pools.length=0;for(const p of W.pieces)p.ice=0;const pts=100*W.night+W.early;W.score+=pts;for(const p of W.pieces){if(p.k==='keep')p.hp=Math.min(p.max,p.hp+p.max*.25);else{p.hp=p.max;if(!p.up)stand(p)}}H.hp=Math.min(H.max,H.hp+H.max*.35*(1+Q_('dawn')));W.basePick=1;men();ev('dawn',{n:W.night,pts,early:W.early})}
 function step(dt){W.time+=dt;if(W.over)return;if(W.phase==='night')waysSoon(dt);else if(dirty)ways();
  if(W.phase==='night'){W.t+=dt;W.left=Math.max(0,W.long-W.t);while(W.queue.length&&W.queue[0].t<=W.t&&W.zs.length<MAXED){const e=W.queue.shift(),r=27+rnd()*3.5;spawn(e.k,clamp(C+Math.cos(e.a)*r,1,N-1.01),clamp(C+Math.sin(e.a)*r,1,N-1.01),e.elite)}
   sort();heroStep(dt);if(W.over)return;for(const g of W.guards)guardStep(g,dt);for(const g of W.men)manStep(g,dt);castleStep(dt);for(const s of W.shots)if(!s.dead)shotStep(s,dt);W.shots=W.shots.filter(s=>!s.dead);
   for(const f of W.flames){f.t-=dt;near(f.x,f.z,f.r,q=>{if((q.fl||0)<W.time){q.fl=W.time+.25;harm(q,f.d*.25,f.by)}})}W.flames=W.flames.filter(f=>f.t>0);for(const f of W.pools){f.t-=dt;f.cd=(f.cd||0)-dt;if(f.cd<=0&&hyp(H.x-f.x,H.z-f.z)<f.r+.15){f.cd=.5;wound(f.d)}}if(W.pools.length)W.pools=W.pools.filter(f=>f.t>0);if(W.over)return;
   for(const q of W.zs)if(q.hp>0)zStep(q,dt);while(booms.length){const b=booms.shift();ev('boom',{x:b.x,z:b.z,r:b.r,foul:1});near(b.x,b.z,b.r,(q,d)=>harm(q,b.d*.8,'b',{push:5,px:(q.x-b.x)/(d||1),pz:(q.z-b.z)/(d||1)}));if(hyp(H.x-b.x,H.z-b.z)<b.r)wound(b.d*.3);for(const p of W.pieces)if(p.up&&p.solid&&hyp(clamp(b.x,p.x,p.x+p.s)-b.x,clamp(b.z,p.z,p.z+p.s)-b.z)<b.r*.7)batter(p,b.d);if(W.over)return}
   apart(dt);W.zs=W.zs.filter(q=>q.hp>0);
   if(!W.sun&&W.left<=0&&(!W.queue.length||W.t>W.long+1)){W.sun=true;W.queue.length=0;ev('sun',{})}
   if(!W.zs.length&&!W.queue.length){if(!W.sun)W.early=Math.round(W.left)*(4+W.night);dawn()}}
  else{sort();heroStep(dt);for(const g of W.men)manStep(g,dt)}}
 // ---- cards
 function deal(set,have,ok){const L=Object.keys(set).filter(k=>set[k].w>0&&(have[k]||0)<set[k].max&&(!ok||ok(k))),out=[];while(out.length<3&&L.length){let r=rnd()*L.reduce((a,k)=>a+set[k].w,0),i=0;for(;i<L.length-1;i++){r-=set[L[i]].w;if(r<=0)break}out.push(L.splice(i,1)[0])}return out}
 function offer(who){if(who==='noble'){const arms=Object.keys(NC).filter(k=>NC[k].arm&&C_(k)),L=deal(NC,W.cards,k=>!NC[k].arm||C_(k)||arms.length<4);if(H.lv<=4&&!L.some(k=>NC[k].arm)){const A=deal(NC,W.cards,k=>NC[k].arm&&(C_(k)||arms.length<4)&&!L.includes(k));if(A.length)L[2]=A[0]}while(L.length<3)L.push('feast');return[...new Set(L)]}
  const L=deal(BC,W.base,k=>!BC[k].need||(BC[k].need==='gate'?W.pieces.some(p=>p.gate):W.guards.length>0));while(L.length<3)L.push('mend');return[...new Set(L)]}
 function take(who,k){if(who==='noble'){if(W.picks<=0)return false;W.picks--;W.cards[k]=C_(k)+1;if(k==='vigor'){H.max+=25;heal(25)}if(k==='feast')heal(H.max/2);return true}
  if(!W.basePick)return false;W.basePick=0;W.base[k]=B_(k)+1;const K=W.pieces[0];if(k==='walls')for(const p of W.pieces)if(p.k!=='keep')p.max=p.hp=sturdy(p.k);if(k==='keep'){const m=K.max;K.max=sturdy('keep');K.hp=Math.min(K.max,K.hp+(K.max-m)+K.max*.4)}if(k==='mend')K.hp=K.max;if(k==='guards'||k==='drill')men();const P=BC[k].put;W.toPlace=P?{k:P[0],n:P[1]}:null;return true}
 function place(x,z){const P=W.toPlace;if(!P)return'Nothing to place';const y=put(P.k,x,z);if(y)return y;if(--P.n<=0)W.toPlace=null;return''}
 // where a new piece helps most: towers fill the biggest gap between the shooters, archers go on the wall, spikes and stones before the gates
 function suggest(k){const I=items(),bows=W.pieces.filter(p=>p.bow&&p.k!=='keep'||p.range>5&&p.k!=='keep'),gates=W.pieces.filter(p=>p.gate),same=W.pieces.filter(p=>p.k===k);let b=null,bs=-1e9;for(let z=C-HALF;z<C+HALF;z++)for(let x=C-HALF;x<C+HALF;x++){if(why(I,k,x,z))continue;const s=KIND[k].s,cx=x+s/2,cz=z+s/2,d=hyp(cx-C,cz-C),gap=(L,m)=>Math.min(m,...L.map(p=>hyp(p.cx-cx,p.cz-cz)));let v=-Math.abs(d-6)*.5-Math.max(0,d-9)*2+(cz>C?.8:0);if(k==='archer'){const w=W.pieces.some(p=>p.k==='wall'&&p.x===x&&p.z===z);v+=gap(bows,7)*1.5+(w?6:0)}else if(k==='spikes')v=gates.length?-Math.abs(gap(gates,30)-2.2)*2+(d>gapR(cx,cz)?3:-3)+gap(same,1.2):-Math.abs(d-10)+gap(same,3);else if(k==='wall')v=(gates.length?-Math.abs(gap(gates,30)-3)*1.5:-Math.abs(d-8))+(d>gapR(cx,cz)?3:-3)+(x+z&1?.3:0);else if(k==='fire')v=(gates.length?-Math.abs(gap(gates,30)-1.6)*2:-Math.abs(d-7))+gap(same,6);else v+=gap(bows,9)*1.4;if(v>bs){bs=v;b={x,z}}}return b}
 // how far out the wall stands in this direction
 const gapR=(x,z)=>{const a=Math.atan2(z-C,x-C);for(let r=HALF;r>3;r-=.5)if(solidAt(C+Math.cos(a)*r,C+Math.sin(a)*r))return r;return 4};
 // ---- a run is kept at dawn, so a call or a full battery does not end it
 const snap=()=>({v:1,items:items(),night:W.night,score:W.score,kills:W.kills,time:W.time,castle:W.castle,noble:W.noble,arm:W.arm,boon:W.boon,look:W.look,ult:W.ult,fair:W.fair,order:W.order,cards:W.cards,base:W.base,rerolls:W.rerolls,keep:W.pieces[0].hp,slain:W.slain,picks:W.picks,basePick:W.basePick,toPlace:W.toPlace||null,hero:{hp:H.hp,max:H.max,lv:H.lv,xp:H.xp,life:H.life,proud:H.proud||0,wind:H.wind||0}});
 // ---- begin
 const s=o.snap;if(s){W.cards=Object.assign({},s.cards);W.base=Object.assign({},s.base)}else {if(!W.arm)W.arm=({bryony:'bow',agatha:'light'})[W.noble]||'sword';W.cards={[NC[W.arm]&&NC[W.arm].arm?W.arm:'sword']:1};W.rerolls+=Q_('cards');W.picks=Q_('start')}
 piece('keep',T0,T0);for(const i of s?s.items:clean(o.items||READY[0].items))if(KIND[i[0]])piece(i[0],i[1],i[2]);
 if(s){for(const k of['night','score','kills','time','castle','noble','rerolls','picks','basePick','toPlace'])W[k]=s[k];W.slain=Object.assign({},s.slain);W.pieces[0].hp=s.keep;Object.assign(H,s.hero);H.next=need(H.lv)}
 W.order=s&&Array.isArray(s.order)&&s.order.length===6?s.order:bossOrder(rnd);W.bossOf=n=>n>0&&n%5===0?W.order[(n/5-1)%6]:'';
 men();ways();sort();
 return Object.assign(W,{step,cryTime,move,cry,offer,take,place,put,suggest,nightfall,snap,route,solidAt,items,why:(k,x,z)=>why(items(),k,x,z),near,spawn,harm,wound,batter,far,H})}
// ---- scores: more points first; points are earned by slain zombies, nights and early dawns
const better=(a,b)=>b.score-a.score||b.nights-a.nights||a.at-b.at;
const NAME=t=>String(t||'').replace(/[^\p{L}\p{N} '.\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,16);
// what a score can be at most for a night: a door against made-up numbers, on the device and online
const believable=e=>Number.isInteger(e.score)&&Number.isInteger(e.nights)&&e.nights>=0&&e.nights<=500&&e.score>=0&&e.score<=(e.nights+1)*(e.nights+1)*900+4000&&e.secs>=(e.nights-1)*15;
const API={HOST,ULT,BASIC,N,C,HALF,BUDGET,KIND,TOOLS,DEAD,BOSSES,bossOrder,NOBLE,NC,BC,READY,need,many,nightLong,hpUp,dmgUp,inside,why,clean,costOf,line,make,better,NAME,believable};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.WavesRules=API;
})(typeof window!=='undefined'?window:globalThis);
