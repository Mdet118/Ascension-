// Rival AI kingdoms (stage 7c-2). Pure code: no screen, no clock of its own.
// Names, alignments and the four ruler styles come from the live game's AI (factions.js: rulerStyle = id % 4; ai-armies.js: the
// unit mix each style fields). Each rival holds a capital town and a few villages, earns gold, raises ONE mixed army (two once it
// holds 4+ places) and acts by style:
//   Aggressive   raids the nearest place you hold (after a grace period), else a neutral one
//   Expansionist grabs neutral villages, towns and hubs
//   Defensive    keeps its army home and only meets armies that come into its land
//   Economic     builds gold fast, sends its own caravans, attacks rarely and only neutral places
// A rival army is a normal army in S.armies: owner 'foe', role 'kingdom', kid = kingdom id. Contact, attack orders, battles
// and fog all work unchanged. A rival place has owner = the kingdom id ('k1'...), so each kingdom gets its own territory colour.
// Every number marked GUESS is a first guess to tune in play.
(function(root){
'use strict';
const NAMES=['Ash','Silver','Iron','Dawn','Storm','Jade','Ember','Frost','Moon','Thorn'],TITLES=['League','Crown','Order','Clans','Dominion','Pact','Circle','Host','Houses','Empire'];
const STYLES=['Aggressive','Defensive','Expansionist','Economic'],ALIGN=['Good','Neutral','Evil'];
const SETTLE=300,HOLD_AFTER=30;   // GUESS: seconds a place just taken is left alone by rivals (it would otherwise flip back and forth every few seconds), and seconds an army stays to hold it
const EXPAND_REST=480;   // GUESS: on a big world a realm that takes a FREE place needs 8 minutes before it goes for another, so the free towns last long enough for you to claim some
const resting=(k,env)=>env.w&&env.w.N>256&&k.expandAt!=null&&env.time<k.expandAt;
const BORDER_REACH=30;   // GUESS: besides its reach from the capital, an army will act against anything this close to a place its realm holds
const nearLand=(p,mine)=>mine.some(m=>dist(m,p)<=BORDER_REACH);
const settling=(p,time)=>p.takenAt!=null&&time-p.takenAt>=0&&time-p.takenAt<SETTLE;
const ROUTES_PER_TICK=1,REFILL_BELOW=.75;   // REFILL_BELOW (GUESS): an army with nothing it can beat goes home to recruit once it is under this share of full size

const COLORS=[[218,72,62],[196,120,40],[150,70,190],[40,160,150],[200,60,130],[226,196,70],[110,140,60],[120,150,190]];   // territory/flag colour per kingdom
const MIX={Aggressive:{infantry:.38,archers:.18,cavalry:.44},Defensive:{infantry:.5,archers:.5,cavalry:0},Expansionist:{infantry:.47,archers:.23,cavalry:.3},Economic:{infantry:.33,archers:.67,cavalry:0}}; // from ai-armies.js (rams, mages folded in)
const KINGDOMS=3,MIN_FROM_CASTLE=42,MIN_APART=34,VILLAGES=2,THINK=6,GRACE=900;   // GUESS: 3 rivals, 15 minutes before an aggressive ruler raids you
const INCOME_PER_PLACE=.5,ARMY_COST=1.6,ARMY_MIN=60,ARMY_MAX=150,REARM=90;           // GUESS: gold per second per place; gold per soldier; army size; seconds before a lost army is replaced
const WALLED={fort:1.35,castle:1.3,city:1.3,town:1.25,hub:1.1,village:1.05};                   // defenders behind walls hit harder


// bigger worlds give each realm more land: 2 villages on 128, 3 on 160, 4 on 192 (GUESS, tune in play)
const villagesFor=N=>VILLAGES+Math.max(0,Math.floor((N-128)/32));
const styleOf=id=>STYLES[id%4],alignOf=id=>ALIGN[id%3];
const nameOf=id=>NAMES[id%NAMES.length]+' '+TITLES[Math.floor(id/NAMES.length)%TITLES.length];
const mixOf=style=>Object.assign({},MIX[style]||MIX.Aggressive);
function troopsFor(count,style){const m=mixOf(style),t={infantry:Math.round(count*m.infantry),archers:0,cavalry:0};t.archers=Math.min(Math.round(count*m.archers),count-t.infantry);t.cavalry=count-t.infantry-t.archers;return t}

// Lanchester square law: the bigger side wins and keeps sqrt(W^2 - L^2). Returns {attWins, attLeft, defLeft}.
function resolve(att,def){const a=Math.max(0,att),d=Math.max(0,def);if(a<=0)return{attWins:false,attLeft:0,defLeft:d};if(d<=0)return{attWins:true,attLeft:a,defLeft:0};
  if(a>d)return{attWins:true,attLeft:Math.round(Math.sqrt(a*a-d*d)),defLeft:0};
  return{attWins:false,attLeft:0,defLeft:Math.round(Math.sqrt(d*d-a*a))}}
const defenceOf=(place,extra)=>(Math.max(0,place.garrison)+Math.max(0,extra||0))*(WALLED[place.kind]||1);

// Where the rivals live. taken: [{x,y}] everything already on the map. Returns {kingdoms, places} (places already have owner = kingdom id).
function generate(w,T,castle,taken,seed,count){const N=w.N,R=T.rng((seed==null?w.seed:seed)*104729+7),n=count==null?Math.round(KINGDOMS*Math.max(1,w.N/128*.9)):count,   /* 3 rivals on a 128 map, 4 on a 192 map */all=taken.map(p=>({x:p.x,y:p.y})),
  kingdoms=[],places=[];
  const VIL=villagesFor(N),walk=(x,y)=>x>=4&&y>=4&&x<N-4&&y<N-4&&T.cellSpeed(w,x,y)>0&&!['ocean','river'].includes(T.NAMES[w.biome[y*N+x]]);
  const far=(x,y,d)=>all.every(o=>Math.hypot(o.x-x,o.y-y)>=d);
  for(let i=0;i<n;i++){let cap=null;
    for(let t=0;t<6000&&!cap;t++){const x=4+Math.floor(R()*(N-8)),y=4+Math.floor(R()*(N-8));
      if(!walk(x,y)||Math.hypot(x-castle.x,y-castle.y)<MIN_FROM_CASTLE||!far(x,y,13))continue;
      if(kingdoms.some(k=>Math.hypot(k.capital.x-x,k.capital.y-y)<MIN_APART))continue;
      if(!T.reachable(w,{x:castle.x,y:castle.y},{x,y}))continue;cap={x,y}}
    if(!cap)break;all.push(cap);const id='k'+(i+1),num=i+1;
    const k={id,num,name:nameOf(i),style:styleOf(i),alignment:alignOf(i),color:COLORS[i%COLORS.length],gold:60,power:20+i%17,relation:0,armyId:null,rearmAt:0,nextThink:3+i*2,fallen:false,capital:cap};
    kingdoms.push(k);
    places.push({id:id+'-capital',kind:'town',x:cap.x,y:cap.y,owner:id,kingdom:id,name:k.name+' capital',capitalOf:id});
    let v=0;for(let t=0;t<4000&&v<VIL;t++){const ang=R()*Math.PI*2,d=12+R()*(6+(VIL-VILLAGES)*3),x=Math.round(cap.x+Math.cos(ang)*d),y=Math.round(cap.y+Math.sin(ang)*d);
      if(!walk(x,y)||!far(x,y,12)||!T.reachable(w,{x:cap.x,y:cap.y},{x,y}))continue;all.push({x,y});v++;
      places.push({id:id+'-village'+v,kind:'village',x,y,owner:id,kingdom:id,name:k.name+' village '+v})}}
  return{kingdoms,places}}

// The eight lore empires on a big world (map expansion). plan = WorldPlan.layout(...).places: every settlement with its place on the map. Each empire is one
// kingdom; the long war has broken them, so each starts with its capital, its nearest castle and its three nearest villages (5 places, as on the smaller map)
// and the rest of its old lands are free towns: anyone may take them, you too. Ruler styles, tempers and old grudges are GUESSES read from the lore texts.
const EMPIRE={aldmere:['Expansionist','Good',[198,62,116]],vellmark:['Aggressive','Neutral',[150,168,186]],highcairn:['Defensive','Good',[70,160,92]],thornwood:['Defensive','Neutral',[150,104,52]],
  emberfell:['Economic','Neutral',[222,84,44]],kharaz:['Aggressive','Neutral',[232,184,62]],fenmoor:['Expansionist','Neutral',[112,72,156]],saltreach:['Economic','Good',[36,170,166]]};
const GRUDGES=[['aldmere','thornwood',-40],['emberfell','kharaz',-45],['fenmoor','saltreach',-40],['vellmark','aldmere',-35],['vellmark','highcairn',30],['saltreach','aldmere',10]];
const START_HELD={fort:1,village:3};
function fromPlan(plan,names){const kingdoms=[],places=[],ids=[...new Set(plan.map(p=>p.empire))];
  ids.forEach((e,i)=>{const [style,alignment,color]=EMPIRE[e]||[styleOf(i),alignOf(i),COLORS[i%COLORS.length]],id='k'+(i+1),mine=plan.filter(p=>p.empire===e),cap=mine.find(p=>p.capital)||mine[0],nm=(names&&names[e])||e;
    kingdoms.push({id,num:i+1,empire:e,name:nm,style,alignment,color,gold:60,power:20+i%17,relation:0,armyId:null,rearmAt:0,nextThink:3+i*2,fallen:false,capital:{x:cap.x,y:cap.y}});
    const left=Object.assign({},START_HELD);
    for(const p of mine.slice().sort((a,b)=>Math.hypot(a.x-cap.x,a.y-cap.y)-Math.hypot(b.x-cap.x,b.y-cap.y))){const kind=p.kind==='castle'?'fort':p.kind,q={id:p===cap?id+'-capital':'lore-'+p.id,kind,x:p.x,y:p.y,owner:'neutral',name:p.name,empire:e};
      if(p===cap){q.owner=id;q.kingdom=id;q.capitalOf=id}else if(left[kind]>0){left[kind]--;q.owner=id;q.kingdom=id}
      places.push(q)}});
  for(const[a,b,v]of GRUDGES){const A=kingdoms.find(k=>k.empire===a),B=kingdoms.find(k=>k.empire===b);if(A&&B){(A.rel=A.rel||{})[B.id]=v;(B.rel=B.rel||{})[A.id]=v}}
  return{kingdoms,places}}

const state=()=>({kingdoms:[],log:[]});

// ---- diplomacy (rules from the live game's factions.js: relations 0..100, an envoy +10, trade needs 20, 60 or more is an ally who
// never attacks you and trades with you every day). Here relations run -100..100 so war has a place: -30 or lower is war.
const ALLY_AT=60,WAR_AT=-30,TRADE_AT=20,ENVOY_GOLD=40,ENVOY_GAIN=10,TRADE_FOOD=60,TRADE_GOLD=40,ALLY_GOLD_PER_MIN=3; // GUESS costs scaled to this economy
const RAID_HIT=10,ATTACK_HIT=30,TAKE_HIT=25,DRIFT_EVERY=60;                         // a raid on you, your attack on them, a place taken between rivals; drift 1 point a minute
const BASE_REL={Good:15,Neutral:0,Evil:-15};                                         // where a ruler's feelings drift back to
const KIN_REL=40;                                                                     // the player's own empire drifts back to friendly, whatever its ruler is like (same number as Home.KIN)
const clampRel=v=>Math.max(-100,Math.min(100,Math.round(v)));
function statusOf(k){const r=k.relation||0;return r>=ALLY_AT?'Ally':r<=WAR_AT?'War':'Neutral'}
function relBetween(a,b){return(a.rel&&a.rel[b.id])||0}
// rivals' feelings for each other at the start: the same alignment get along, good and evil are at war (like the live game's backing rule)
function initRelations(L){for(const a of L.kingdoms){a.relation=a.relation||0;a.rel=a.rel||{};for(const b of L.kingdoms)if(a!==b&&a.rel[b.id]==null)a.rel[b.id]=a.alignment===b.alignment?20:(a.alignment==='Good'&&b.alignment==='Evil')||(a.alignment==='Evil'&&b.alignment==='Good')?-40:0}}
function sendEnvoy(k){k.relation=clampRel((k.relation||0)+ENVOY_GAIN);return k.relation}
function canTrade(k){return statusOf(k)!=='War'&&(k.relation||0)>=TRADE_AT&&k.gold>=TRADE_GOLD&&!k.fallen}
function trade(k){if(!canTrade(k))return false;k.gold-=TRADE_GOLD;return true}
function declareWar(k){k.relation=clampRel(Math.min(k.relation||0,-50));return k.relation}
function hostile(k,amount){k.relation=clampRel((k.relation||0)-amount);return k.relation}
function rivalsHostile(a,b,amount){if(a.rel)a.rel[b.id]=clampRel(relBetween(a,b)-amount);if(b.rel)b.rel[a.id]=clampRel(relBetween(b,a)-amount)}
// gold per second your allies pay you in trade
function allyIncome(L){return L.kingdoms.filter(k=>!k.fallen&&statusOf(k)==='Ally').length*ALLY_GOLD_PER_MIN/60}
const heldBy=(places,k)=>places.filter(p=>p.owner===k.id);
const isCapital=(k,places)=>{const c=places.find(p=>p.capitalOf===k.id)||places.find(p=>p.id===k.id+'-capital');return !!c&&c.owner===k.id};
const myArmies=(armies,k)=>armies.filter(a=>a.role==='kingdom'&&a.kid===k.id);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// choose a target for an army of this kingdom; returns a place or null
function pickTarget(k,env,army){const style=army.style||k.style,mine=heldBy(env.places,k),home=mine.find(p=>p.capitalOf===k.id)||mine[0];if(!home)return null;
  const live=p=>p.kind!=='den'&&p.kind!=='camp'&&!p.promised&&p.owner!==k.id&&!settling(p,env.time),neutral=resting(k,env)?[]:env.places.filter(p=>live(p)&&p.owner==='neutral'&&['village','town','hub','fort'].includes(p.kind)),
    yours=env.places.filter(p=>live(p)&&env.isHeld(p)),near=(list,max)=>list.filter(p=>dist(p,home)<=max||nearLand(p,mine)).sort((a,b)=>dist(a,army)-dist(b,army));
  const weak=list=>list.filter(p=>army.count>defenceOf(p)*1.15);                      // never march on something it cannot beat (GUESS margin 15%)
  const st=statusOf(k),atWar=st==='War',mayHitYou=st!=='Ally'&&!pactActive(k)&&(atWar||(style==='Aggressive'&&!k.kin&&env.time>=GRACE));
  const foes=(env.kingdoms||[]).filter(o=>o!==k&&!o.fallen&&relBetween(k,o)<=WAR_AT).map(o=>o.id),rivalPlaces=env.places.filter(p=>live(p)&&foes.includes(p.owner));
  const hitYou=max=>mayHitYou?(weak(near(yours.filter(p=>p.kind!=='castle'),max))[0]||weak(near(yours,max))[0]):null;
  if(style==='Aggressive')return hitYou(75)||weak(near(rivalPlaces,70))[0]||weak(near(neutral,60))[0]||null;
  if(style==='Expansionist')return (atWar?hitYou(60):null)||weak(near(neutral,70))[0]||weak(near(rivalPlaces,60))[0]||null;
  if(style==='Economic')return (atWar?hitYou(40):null)||(env.time>1200?weak(near(neutral,35))[0]||null:null);
  return null}                                                                          // Defensive: stays home

// ---- lord decisions (wires ChatGPT's lord-decide + adapt-lord-decide): the adapter ranks attack / expand / defend orders by the ruler's personality; we keep only the
// ones the realm may legally and sensibly carry out (same margins as pickTarget), then take the best score, nearest place first. Injected by the game (useLord) so this file stays pure.
let lordApi=null;function useLord(api){lordApi=api||null}
const LORD_THREAT=22,LORD_DEFEND=60;                                                                // GUESS: how near a hostile army must be to call for defence, and how far a defender will go
// how far each style will march for each kind of order (the old pickTarget numbers); 0 = never. Economic raids only you, only at war.
function lordReach(k,kind,p,env,style){const you=env.isHeld(p),st=style||k.style;
  if(st==='Defensive')return 0;
  if(st==='Economic')return kind==='attack'?(you?40:0):kind==='expand'&&env.time>1200?35:0;
  if(st==='Aggressive')return kind==='attack'?(you?75:70):60;
  return kind==='attack'?60:70}
// the lord leading this army (its own personality) for the adapter; undefined = the adapter uses the ruler's style
function ownLord(k,army){const l=army.lord&&k.lords?k.lords.find(x=>x.id===army.lord):null;return l?{id:l.id,personality:l.personality}:undefined}
const armyStyle=(a,k)=>a.style||k.style;
function pickByLord(k,env,army){if(!lordApi)return null;const mine=heldBy(env.places,k),home=mine.find(p=>p.capitalOf===k.id)||mine[0];if(!home)return null;
  const st=statusOf(k),pact=pactActive(k),foesOf=o=>o&&relBetween(k,o)<=WAR_AT;
  let opts;try{opts=lordApi.options({kingdoms:{kingdoms:env.kingdoms||[]},places:env.places,armies:env.armies},env.w,k,[],ownLord(k,army))}catch(e){return null}
  const threat=p=>env.armies.some(o=>o!==army&&((o.owner==='you'&&st==='War'&&!pact)||(o.role==='kingdom'&&o.kid!==k.id&&foesOf((env.kingdoms||[]).find(x=>x.id===o.kid))))&&dist(o,p)<=LORD_THREAT);
  const ok=opts.filter(o=>{if(o.army!==army.id||!o.place||!(o.kind==='defend'||o.kind==='attack'||o.kind==='expand'))return false;const p=env.places.find(x=>x.id===o.place);if(!p||p.kind==='den')return false;
    if(o.kind==='defend')return p.owner===k.id&&dist(army,p)>3&&dist(home,p)<=LORD_DEFEND&&threat(p);
    if(p.owner===k.id||p.promised||settling(p,env.time)||(p.owner==='neutral'&&resting(k,env))||army.count<=defenceOf(p)*1.15||dist(p,home)>lordReach(k,o.kind,p,env,army.style)&&!(lordReach(k,o.kind,p,env,army.style)>0&&nearLand(p,mine)))return false;
    if(env.isHeld(p))return st==='War'&&!pact;                                                          // you are only hit while at war and with no treaty in force
    return true});
  ok.sort((a,b)=>b.score-a.score||dist(army,env.places.find(x=>x.id===a.place))-dist(army,env.places.find(x=>x.id===b.place)));
  if(!ok.length)return null;const p=env.places.find(x=>x.id===ok[0].place);return{place:p,kind:ok[0].kind,reason:ok[0].reason}}

function setPath(env,a,to){const p=env.T.findPath(env.w,{x:a.x,y:a.y},{x:to.x,y:to.y},undefined,{snapTo:true});if(!p)return false;p[0]={x:a.x,y:a.y};a.path=p;a.prog={seg:0,f:0};return true}

// the first lord lives in the capital, the others in the castles and towns their realm holds: armies set out from there
function seatOf(k,env,mine){if(!k.lords)return null;const i=k.lords.findIndex(l=>!env.armies.some(a=>a.role==='kingdom'&&a.kid===k.id&&a.lord===l.id));if(i<1)return null;const seats=mine.filter(p=>p.capitalOf!==k.id&&(p.kind==='town'||p.kind==='fort'||p.kind==='castle'));return seats.length?seats[(i-1)%seats.length]:null}
function spawnArmy(k,env,home){const size=Math.max(ARMY_MIN,Math.min(ARMY_MAX,Math.round(k.gold/ARMY_COST)));k.gold-=size*ARMY_COST;
  const lord=k.lords?k.lords.find(l=>!env.armies.some(a=>a.role==='kingdom'&&a.kid===k.id&&a.lord===l.id)):null,style=lord?lord.style:k.style;
  const a={id:env.makeId('army'),owner:'foe',role:'kingdom',kid:k.id,x:home.x,y:home.y,count:size,troops:troopsFor(size,style),path:null,prog:null,home:{x:home.x,y:home.y,id:home.id},speed:.85,target:null,wait:4};
  if(lord){a.lord=lord.id;a.lordName=lord.name;a.style=lord.style}
  env.armies.push(a);k.armyId=a.id;return a}

// One step. env: {T,w,places,armies,makeId,time,isHeld(place),attackYou(army,place)->result (or null: a playable defence battle was started; the game then clears army.held and sets its fate), onEvent(ev)}. fight: a battle or offer is open (no new orders).
function tick(env,L,dt,fight){
  if(!env.kingdoms)env.kingdoms=L.kingdoms;initRelations(L);
  L.drift=(L.drift||0)+dt;if(L.drift>=DRIFT_EVERY){L.drift-=DRIFT_EVERY;for(const k of L.kingdoms){const b=k.kin?KIN_REL:BASE_REL[k.alignment]||0,r=k.relation||0;if(r!==b)k.relation=r+(b>r?1:-1)}}   // feelings cool off toward the ruler's nature
  let routes=0;   // a new march needs a route search and a look at every place: at most ROUTES_PER_TICK a tick, the rest wait for the next one (a big world has dozens of armies)
  for(const k of L.kingdoms){
    k.fallen=!isCapital(k,env.places)&&!heldBy(env.places,k).length;
    const mine=heldBy(env.places,k);if(!mine.length){k.fallen=true}
    if(k.fallen){for(let i=env.armies.length-1;i>=0;i--)if(env.armies[i].role==='kingdom'&&env.armies[i].kid===k.id)env.armies.splice(i,1);continue}
    k.gold+=mine.length*INCOME_PER_PLACE*dt*(k.style==='Economic'?1.5:1);k.power=Math.round(mine.reduce((n,p)=>n+Math.max(0,p.garrison),0));
    if(k.gold>500&&(k.fort||0)<5){k.fort=(k.fort||0)+1;k.gold-=250;for(const p of mine){if(p.baseMax==null)p.baseMax=p.max;p.max=Math.round(p.baseMax*(1+.12*k.fort))}}   // GUESS: spare gold fortifies every place, +12% garrison cap per step, five steps
    const armies=myArmies(env.armies,k);if(k.armyId&&!armies.some(a=>a.id===k.armyId)){k.armyId=null;k.rearmAt=env.time+REARM}
    const cap=k.lords&&k.lords.length?Math.min(k.lords.length,1+Math.floor(mine.length/3)):mine.length>=4?2:1;   // each army needs its own lord: one more per 3 places held (GUESS)
    if(armies.length<cap&&k.gold>=ARMY_MIN*ARMY_COST&&env.time>=k.rearmAt&&isCapital(k,env.places)){const home=mine.find(p=>p.capitalOf===k.id);if(home)spawnArmy(k,env,seatOf(k,env,mine)||home)}
    if(fight)continue;let queued=false;
    for(const a of myArmies(env.armies,k)){
      const idle=!a.path||!a.prog||a.prog.done;if(!idle)continue;
      if(a.held)continue;                                                          // waiting outside your place while you fight the defence (the game releases it)
      if(a.wait>0){a.wait-=dt;continue}
      const tgt=a.target?env.places.find(p=>p.id===a.target):null;
      if(tgt&&dist(a,tgt)<2.8){                                                  // arrived: fight it
        a.target=null;
        if(tgt.owner===k.id){a.wait=10;continue}
        if(settling(tgt,env.time)){a.wait=6;continue}                                       // someone else got there first
        if(env.isHeld(tgt)&&pactActive(k)){a.target='home';a.wait=6;continue}                      // a treaty holds: turn back
        if(env.isHeld(tgt)){hostile(k,RAID_HIT);const r=env.attackYou(a,tgt);if(r===null){a.held=tgt.id;continue}           // null: the game turned it into a playable defence; it will release the army
          if(r&&r.attWins){a.count=Math.max(1,r.attLeft);a.troops=troopsFor(a.count,armyStyle(a,k))}else if(r){env.armies.splice(env.armies.indexOf(a),1);k.armyId=null;k.rearmAt=env.time+REARM}
          if(a.count>0&&env.armies.includes(a)){a.target='home';a.wait=6}continue}
        const r=resolve(a.count,defenceOf(tgt));
        if(r.attWins){const was=tgt.owner,victim=(env.kingdoms||[]).find(o=>o.id===was);if(victim)rivalsHostile(k,victim,TAKE_HIT);env.capture(tgt,k.id);tgt.kingdom=k.id;tgt.takenAt=env.time;if(was==='neutral')k.expandAt=env.time+EXPAND_REST;a.count=Math.max(1,r.attLeft);a.troops=troopsFor(a.count,armyStyle(a,k));a.wait=HOLD_AFTER;env.onEvent&&env.onEvent({type:'taken',kingdom:k,place:tgt,from:was})}
        else{tgt.garrison=Math.max(1,r.defLeft/(WALLED[tgt.kind]||1));env.armies.splice(env.armies.indexOf(a),1);k.armyId=null;k.rearmAt=env.time+REARM;env.onEvent&&env.onEvent({type:'repelled',kingdom:k,place:tgt})}
        continue}
      if(a.target==='home'){const h=mine.find(p=>p.capitalOf===k.id)||mine[0];if(dist(a,h)<2.5){a.target=null;a.wait=12;{const add=Math.max(0,Math.min(ARMY_MAX-a.count,Math.floor(k.gold/ARMY_COST)));a.count+=add;k.gold-=add*ARMY_COST;a.troops=troopsFor(a.count,armyStyle(a,k))}}else if(!setPath(env,a,h))a.wait=8;continue}
      if(env.time<k.nextThink)continue;
      if(routes>=ROUTES_PER_TICK){queued=true;continue}                             // its turn comes on a later tick: the realm keeps thinking until every idle army has had one
      routes++;
      const lp=pickByLord(k,env,a),t=lp?lp.place:pickTarget(k,env,a);if(t&&setPath(env,a,t)){a.target=t.id;a.why=lp?lp.reason:armyStyle(a,k)+' · long-standing aim';if(env.isHeld(t)&&env.onEvent){let len=0;const pp=a.path;for(let i=1;i<pp.length;i++)len+=Math.hypot(pp[i].x-pp[i-1].x,pp[i].y-pp[i-1].y);env.onEvent({type:'incoming',kingdom:k,army:a,place:t,eta:len/(.9*(a.speed||.85))})}}
      else{const h=mine.find(p=>p.capitalOf===k.id)||mine[0];      // nothing it can beat: a worn-down army marches home and fills its ranks from the treasury (without this every army ended up too small to act and the wars stopped)
        if(h&&a.count<ARMY_MAX*REFILL_BELOW&&k.gold>=ARMY_COST*20){if(dist(a,h)<2.5){const add=Math.max(0,Math.min(ARMY_MAX-a.count,Math.floor(k.gold/ARMY_COST)));a.count+=add;k.gold-=add*ARMY_COST;a.troops=troopsFor(a.count,armyStyle(a,k));a.wait=12}else{a.target='home';a.why='falling back to recruit'}}
        else a.wait=THINK+k.num}}
    if(env.time>=k.nextThink&&!queued)k.nextThink=env.time+THINK}
}

// ---- Realms panel helpers (pure, so the panel text is testable). What an envoy does, why a button is shut, how strong a rival looks.
const STYLE_ICON={Aggressive:'\u2694',Defensive:'\u{1F6E1}',Expansionist:'\u{1F9ED}',Economic:'\u{1FA99}'};
const envoysTo=(k,target)=>Math.max(0,Math.ceil((target-(k.relation||0))/ENVOY_GAIN));
function tradeBlock(k,food){if(k.fallen)return'They have fallen.';if(statusOf(k)==='War')return'Not while at war.';if((k.relation||0)<TRADE_AT)return'Needs relations '+TRADE_AT+' (now '+(k.relation||0)+'): '+envoysTo(k,TRADE_AT)+' envoy'+(envoysTo(k,TRADE_AT)===1?'':'s')+'.';if(k.gold<TRADE_GOLD)return'Their treasury is short of '+TRADE_GOLD+' gold.';if(food!=null&&food<TRADE_FOOD)return'You need '+TRADE_FOOD+' food.';return''}
function outlook(k){const r=k.relation||0,st=statusOf(k);
  if(k.fallen)return'This kingdom has fallen.';
  if(st==='War')return envoysTo(k,WAR_AT+1)+' envoy'+(envoysTo(k,WAR_AT+1)===1?'':'s')+' ('+envoysTo(k,WAR_AT+1)*ENVOY_GOLD+' gold) would end the war.';
  if(st==='Ally')return'Ally: never attacks you and pays you '+ALLY_GOLD_PER_MIN+' gold a minute. Relations drift back toward the ruler\'s nature, so keep sending envoys.';
  const n=envoysTo(k,ALLY_AT);return n+' envoy'+(n===1?'':'s')+' ('+n*ENVOY_GOLD+' gold) would make them an ally.'}
function strength(k,places,armies){const mine=heldBy(places,k),arm=myArmies(armies,k);return{places:mine.length,armies:arm.length,soldiers:arm.reduce((n,a)=>n+Math.max(0,a.count||0),0),garrison:Math.round(mine.reduce((n,p)=>n+Math.max(0,p.garrison||0),0)),capital:isCapital(k,places)}}
function summary(L){const alive=L.kingdoms.filter(k=>!k.fallen);return{allies:alive.filter(k=>statusOf(k)==='Ally').length,wars:alive.filter(k=>statusOf(k)==='War').length,fallen:L.kingdoms.length-alive.length,income:allyIncome(L)*60}}

// ---- treaties with you (game/treaties.js + adapt-treaties.js keep the lifecycle; these are the offer rules and prices). A treaty "day" is TREATY_DAY seconds of game time (GUESS).
const TREATY_DAY=300,PACTS={truce:{gold:60,min:-75,label:'Truce',what:'stops their raids for 7 days and cools the war to relations 0; asked for at war'},peace:{gold:120,min:0,label:'Peace pact',what:'stops their raids for 60 days'},'trade-pact':{gold:90,min:20,label:'Trade pact',what:'for 45 days each trade pays +50% gold'}};
const pactActive=k=>!!(k.pact&&k.pact.status==='active');
function pactOffer(k,kind,gold){const d=PACTS[kind];if(!d)return{ok:false,reason:'Unknown treaty.'};if(k.fallen)return{ok:false,reason:'They have fallen.'};
  if(pactActive(k))return{ok:false,reason:'A treaty is already in force.'};
  if(kind==='truce'&&statusOf(k)!=='War')return{ok:false,reason:'A truce is only for war.'};
  if(kind==='peace'&&statusOf(k)==='War')return{ok:false,reason:'Not while at war: ask for a truce first.'};
  if((k.relation||0)<d.min)return{ok:false,reason:'They refuse: relations '+(k.relation||0)+', needs '+d.min+'. '+envoysTo(k,d.min)+' envoy'+(envoysTo(k,d.min)===1?'':'s')+' first.'};
  if(gold!=null&&gold<d.gold)return{ok:false,reason:'Costs '+d.gold+' gold.'};return{ok:true,reason:'',cost:d.gold}}
const tradeBonus=k=>pactActive(k)&&k.pact.kind==='trade-pact'?1.5:1;
const pactDaysLeft=(k,day)=>pactActive(k)?Math.max(0,k.pact.until-day):0;

// A named lord comes for one of your places on a grudge (game/story.js), outside the realm's own plans. He starts part of the way along the road.
function raidParty(env,k,lord,place,count,seconds){const home=heldBy(env.places,k)[0];if(!home)return null;
  const p=env.T.findPath(env.w,{x:k.capital.x,y:k.capital.y},{x:place.x,y:place.y},undefined,{snapTo:true});if(!p||p.length<2)return null;
  // walk back from the place over the real ground until the march takes as long as the warning says (he may start between two bends)
  let left=seconds,i=p.length-1,from=p[i];const v=(env.pace||.9)*.85;while(i>0&&left>0){const b=from,a=p[i-1],len=dist(a,b);if(len<.01){i--;from=a;continue}const st=Math.min(.5,len),q={x:b.x+(a.x-b.x)*st/len,y:b.y+(a.y-b.y)*st/len};left-=st/(v*Math.max(.3,env.T.cellSpeed(env.w,Math.round((b.x+q.x)/2),Math.round((b.y+q.y)/2),env.road)||.3));from=q}
  const way=[from].concat(p.slice(i));
  const a={id:env.makeId('army'),owner:'foe',role:'kingdom',kid:k.id,x:from.x,y:from.y,count,troops:troopsFor(count,lord.style),path:way,prog:{seg:0,f:0},home:{x:home.x,y:home.y,id:home.id},speed:.85,target:place.id,wait:0,lord:lord.id,lordName:lord.name,style:lord.style,grudge:true};
  if(a.path.length<2)a.path=[{x:a.x,y:a.y},{x:place.x,y:place.y}];env.armies.push(a);return a}
const Kingdoms={raidParty,TREATY_DAY,PACTS,pactActive,pactOffer,tradeBonus,pactDaysLeft,STYLE_ICON,envoysTo,tradeBlock,outlook,strength,summary,ALLY_AT,WAR_AT,TRADE_AT,ENVOY_GOLD,ENVOY_GAIN,TRADE_FOOD,TRADE_GOLD,ALLY_GOLD_PER_MIN,RAID_HIT,ATTACK_HIT,TAKE_HIT,BASE_REL,statusOf,relBetween,initRelations,sendEnvoy,canTrade,trade,declareWar,hostile,rivalsHostile,allyIncome,KINGDOMS,STYLES,MIX,COLORS,GRACE,ARMY_MIN,ARMY_MAX,ARMY_COST,INCOME_PER_PLACE,WALLED,styleOf,alignOf,nameOf,mixOf,troopsFor,resolve,defenceOf,generate,fromPlan,EMPIRE,GRUDGES,START_HELD,ROUTES_PER_TICK,REFILL_BELOW,SETTLE,HOLD_AFTER,EXPAND_REST,BORDER_REACH,settling,villagesFor,state,tick,pickTarget,pickByLord,useLord,heldBy,isCapital,myArmies,spawnArmy};
if(typeof module!=='undefined'&&module.exports)module.exports=Kingdoms;else root.Kingdoms=Kingdoms;
})(typeof globalThis!=='undefined'?globalThis:this);
