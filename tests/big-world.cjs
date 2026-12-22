// The 384 x 384 world (map expansion): terrain, the eight empires on it, and a long simulation of all of them. Pure node.
const assert=require('node:assert/strict'),T=require('../slice/terrain'),P=require('../slice/places'),K=require('../game/kingdoms'),RL=require('../game/rival-lords'),Slim=require('../game/rival-lore'),Lore=require('../game/lore'),WP=require('../game/world-plan'),AL=require('../game/adapt-lord-decide'),crypto=require('node:crypto');
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++};const sha=a=>crypto.createHash('sha1').update(Buffer.from(a.buffer)).digest('hex').slice(0,12);
// 1. small worlds are untouched by the big-world terrain (hashes taken from the generator before the change)
for(const[seed,N,h]of require('./small-worlds.json'))ok(sha(T.generate(seed,N).biome)===h,'world '+seed+'/'+N+' unchanged');
// 2. the big world: every biome, more water and mountains than one blob, land mostly in one piece, deterministic
const w=T.generate(7,384),N=384;{const c={};for(const b of w.biome)c[T.NAMES[b]]=(c[T.NAMES[b]]||0)+1;for(const nm of T.NAMES)ok(c[nm]>300,'biome present: '+nm+' '+c[nm]);ok(c.ocean/N/N<.2,'mostly land');
  ok(w.lakes.length>=12,'lakes '+w.lakes.length);ok(w.riverChains.length>=8,'rivers '+w.riverChains.length);ok(sha(T.generate(7,384).biome)===sha(w.biome),'deterministic');
  let straight=0;for(let y=1;y<N;y++){let run=0;for(let x=0;x<N;x++){if(w.biome[y*N+x]!==w.biome[(y-1)*N+x]){run++;straight=Math.max(straight,run)}else run=0}}ok(straight<60,'no ruler-straight climate border ('+straight+' cells)')}
// 3. the plan: 152 lore settlements less none, spaced, reachable, clear of the start
const home={x:138,y:192};{const h=T.nearestWalkable(w,home);home.x=h.x;home.y=h.y}
const taken=[home,{x:home.x+48,y:home.y-13}],opt={w,taken,home,minHome:46,gap:11,step:2},plan=WP.layout(7,N,opt).places;
ok(plan.length===Lore.places.filter(p=>p.kind!=='ruin').length,'every lore settlement is on the map: '+plan.length);ok(new Set(plan.map(p=>p.name)).size===plan.length,'no two share a name');
ok(JSON.stringify(plan)===JSON.stringify(WP.layout(7,N,opt).places),'same world, same plan');
{const lab=T.regions(w);for(const[i,p]of plan.entries()){ok(T.cellSpeed(w,p.x,p.y)>0&&lab[p.y*N+p.x]===lab[home.y*N+home.x],p.name+' can be walked to');for(const t of taken)ok(Math.hypot(t.x-p.x,t.y-p.y)>=10.9,p.name+' keeps clear of the start');for(const q of plan.slice(0,i))ok(Math.hypot(p.x-q.x,p.y-q.y)>=10.9,p.name+' keeps clear of '+q.name)}
  for(const p of plan.filter(p=>p.capital))ok(Math.hypot(p.x-home.x,p.y-home.y)>=46,p.name+' is not on your doorstep')}
{const p=plan.find(p=>p.id==='port-argent');let sea=0;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++)if(w.inside(p.x+i,p.y+j)&&w.biomeAt(p.x+i,p.y+j)==='ocean'&&!w.lakes.some(l=>Math.hypot(l.x-p.x-i,l.y-p.y-j)<l.r*2.6))sea++;ok(sea>=8,'Port Argent is a sea port ('+sea+' sea cells near)')}
// 4. kingdoms from the plan
const G=K.fromPlan(plan,{aldmere:'Aldmere'});ok(G.kingdoms.length===8&&G.places.length===plan.length,'eight empires');
for(const k of G.kingdoms){const own=G.places.filter(p=>p.owner===k.id);ok(own.length===5&&own.filter(p=>p.capitalOf===k.id).length===1&&own.filter(p=>p.kind==='fort').length===1,k.empire+' starts with a capital, a castle and three villages');ok(G.places.some(p=>p.id===k.id+'-capital'),'capital id');ok(own.every(p=>p.empire===k.empire),'only its own old lands')}
ok(new Set(G.kingdoms.map(k=>k.color.join())).size===8,'eight colours');{const you=[64,118,232];for(const k of G.kingdoms)ok(Math.hypot(...k.color.map((c,i)=>c-you[i]))>70,k.empire+' is not mistaken for your blue')}
{const L=K.state();L.kingdoms=G.kingdoms;K.initRelations(L);for(const[a,b,v]of K.GRUDGES){const A=G.kingdoms.find(k=>k.empire===a),B=G.kingdoms.find(k=>k.empire===b);ok(K.relBetween(A,B)===v&&K.relBetween(B,A)===v,'old grudge '+a+'/'+b)}
  RL.assign(L,Slim,7,{});for(const k of L.kingdoms)ok(k.lords.length===4&&k.lords.every(l=>Lore.clans.find(c=>c.id===l.clan).empire===k.empire),k.empire+' is led by its own lords')}
// 5. fifty minutes with all of them: nobody freezes, nobody is wiped out early, free places last for a new player, borders do not flicker
{const places=[P.init({id:'place-1',kind:'castle',x:home.x,y:home.y,owner:'you'}),...G.places.map(p=>P.init(p))],armies=[],L=K.state();L.kingdoms=G.kingdoms;K.useLord(AL);let id=0;const ev=[],env={T,w,places,armies,kingdoms:L.kingdoms,makeId:()=>'a'+(++id),time:0,isHeld:p=>p.owner==='you',capture:(p,o)=>P.capture(p,o),onEvent(e){if(e.type==='taken')ev.push({t:env.time,p:e.place.id,from:e.from})},attackYou:()=>({attWins:false,attLeft:0})};
  let searches=0,worst=0;const real=T.findPath;T.findPath=function(...a){searches++;return real.apply(T,a)};let free20=0;
  for(let t=0;t<=3000;t+=.5){env.time=t;P.tick(places,.5);searches=0;K.tick(env,L,.5,false);worst=Math.max(worst,searches);for(const m of armies)if(m.path&&m.prog&&!m.prog.done){const r=T.advance(w,m.path,m.prog,.5,.9*(m.speed||.8));m.prog=r;m.x=r.x;m.y=r.y;ok(T.cellSpeed(w,Math.round(m.x),Math.round(m.y))>0,'armies stay on land')}if(t===1200)free20=places.filter(p=>p.owner==='neutral').length}
  T.findPath=real;const last=ev.filter(e=>e.t>2400).length,back=ev.filter((e,i)=>ev.some((q,j)=>j<i&&q.p===e.p&&e.t-q.t<K.SETTLE)).length;
  ok(last>=5,'still active after 40 minutes: '+last+' captures');ok(L.kingdoms.every(k=>!k.fallen),'no empire is gone within 50 minutes');ok(free20>=70,'free places left at 20 minutes: '+free20);ok(back===0,'no place changes hands again within '+K.SETTLE+' s');
  ok(L.kingdoms.filter(k=>K.heldBy(places,k).length>5).length>=7,'nearly every empire grows');ok(worst<=8,'at most a few route searches in one step ('+worst+')')}
console.log('big-world: '+n+' checks passed');
