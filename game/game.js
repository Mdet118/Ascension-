// Ascension (redesign): a painted world, free movement, terrain speed, finger-drawn paths, contact options.
(function(){
'use strict';
// names and signs are drawn on a layer over the 3D picture. Two dots a point are sharp enough: a phone with three would fill more than twice as many, in every frame
{const d=Object.getOwnPropertyDescriptor(window,'devicePixelRatio');if(d&&d.get&&d.configurable)Object.defineProperty(window,'devicePixelRatio',{configurable:true,get:()=>Math.min(2,d.get.call(window)||1)})}
const T=Terrain,N=/[?&]world=192\b/.test(location.search)?192:384,w=T.generate(7,N);   // 384 x 384 since the map expansion (2026-12-21); ?world=192 opens the old size for comparison only
const BIGW=N>256,NV=Math.min(N,192);   // NV: the most cells the painted map shows across; zoom out past that and you get the world view
const $=id=>document.getElementById(id),cv=$('c');let ctx=cv.getContext('2d');   // let: the city view bakes into an offscreen canvas by swapping it
const ids=Sim.createIds();let S={armies:[],places:[],time:0,speed:1,selected:null,sel:null};
const cmds=Sim.createCommands(()=>S);

// ---- places and armies (placed on land, joined by carved passes/fords when needed)
function find(biome,near,rad){let best=null,bd=1e9;
  for(let i=0;i<N*N;i++)if(T.NAMES[w.biome[i]]===biome){const x=i%N,y=(i/N)|0,d=Math.hypot(x-near.x,y-near.y);if(d>=rad&&d<bd){bd=d;best={x,y}}}
  return best}
// find a spot near a target that keeps its distance from the places already chosen (a camp keeps further away)
function findSpaced(biome,near,rad,kind,chosen){let best=null,bd=1e9;
  for(let i=0;i<N*N;i++)if(T.NAMES[w.biome[i]]===biome){const x=i%N,y=(i/N)|0,d=Math.hypot(x-near.x,y-near.y);if(d>=rad&&d<bd&&!Places.tooClose(chosen,x,y,kind)){bd=d;best={x,y}}}
  return best||find(biome,near,rad)}
const chosen=[];const pick=(biome,near,rad,kind)=>{const p=findSpaced(biome,near,rad,kind,chosen);chosen.push({x:p.x,y:p.y,kind});return p};
// where the game starts: your castle on the central plains, with the same neighbours at the same distances on every world size (offsets in cells)
const HOME=BIGW?{x:N*.36,y:N*.5}:{x:N*.35,y:N*.55},by=(u,v)=>BIGW?{x:castle.x+(u-.35)*192,y:castle.y+(v-.55)*192}:{x:N*u,y:N*v};
let castle=pick('plains',HOME,0,'castle');const village=pick('plains',by(.6,.48),BIGW?0:10,'village'),hub=pick('plains',by(.2,.32),0,'hub'),
  town=pick('plains',by(.76,.3),0,'town'),village2=pick('plains',by(.58,.7),0,'village'),camp=pick('forest',by(.42,.8),0,'camp');
T.connect(w,castle,village);T.connect(w,castle,camp);T.connect(w,castle,hub);T.connect(w,castle,town);T.connect(w,castle,village2);
S.places=[{id:ids.make('place'),kind:'castle',x:castle.x,y:castle.y,owner:'you',name:'Your castle'},
  {id:ids.make('place'),kind:'village',x:village.x,y:village.y,owner:'neutral',name:'Village'},
  {id:ids.make('place'),kind:'camp',x:camp.x,y:camp.y,owner:'bandit',name:'Bandit camp'},
  {id:ids.make('place'),kind:'hub',x:hub.x,y:hub.y,owner:'neutral',name:'Trade hub'},
  {id:ids.make('place'),kind:'town',x:town.x,y:town.y,owner:'neutral',name:'Redwall'},
  {id:ids.make('place'),kind:'village',x:village2.x,y:village2.y,owner:'neutral',name:BIGW?'Willowbrook':'Millbrook'}];   // Millbrook is a lore village of Aldmere
S.places[1].name='Ashford';for(const pl of S.places)Places.init(pl);S.places[0].garrison=S.places[0].max;
// things to find in the fog (game/discoveries.js): monster dens are places (fought like a camp), ruins are searched by parking an army beside them
// the eight empires' towns, castles and villages from the lore, each in its own land (game/world-plan.js)
const PLAN=BIGW?WorldPlan.layout(w.seed,N,{w,taken:S.places,home:castle,minHome:46,gap:11,step:2}).places:[];
// the lord picked at the title decides where you start (game/home.js). A save remembers its own answer, so a game begun before this keeps its old castle.
const START=(()=>{try{const d=JSON.parse(localStorage.getItem('ascension-redesign-save'));if(d&&d.S&&d.K&&d.N===N)return d.start||null}catch(e){}return window.ASCENSION_LORD||null})();
const HOMEP=BIGW&&START&&window.Home&&window.RivalLore?Home.homeOf(RivalLore,PLAN,START):null;
if(HOMEP){castle={x:HOMEP.x,y:HOMEP.y};Object.assign(S.places[0],{x:HOMEP.x,y:HOMEP.y,name:HOMEP.name,homeName:HOMEP.name,empire:HOMEP.empire})}
// dry ground beside the home for the first army (seats stand on rivers, hills and coasts)
function besideHome(){const R=T.regions(w),at=(x,y)=>x>=0&&y>=0&&x<N&&y<N?R[y*N+x]:-1,home=at(castle.x,castle.y);let best=null,bd=1e9;
  for(let y=castle.y-7;y<=castle.y+7;y++)for(let x=castle.x-7;x<=castle.x+7;x++){const far=Math.hypot(x-castle.x,y-castle.y),d=Math.hypot(x-castle.x-4,y-castle.y-3);if(far<3.2||d>=bd||at(x,y)<0||at(x,y)!==home||T.cellSpeed(w,x,y)<=0)continue;bd=d;best={x,y}}
  return best||{x:castle.x+4,y:castle.y+3}}
const BASE_PLACES=S.places.concat(PLAN).map(p=>({x:p.x,y:p.y}));   // spacing is judged against the starting places only, so a destroyed camp never changes where dens are
function freshDiscoveries(){return Discoveries.generate(w,T,castle,BASE_PLACES,w.seed)}
{const D=freshDiscoveries();for(const d of D.dens){Places.init(d);S.places.push(d)}S.sites=D.ruins}
// rival AI kingdoms (game/kingdoms.js): each holds a capital town and two villages far from your castle; placed from the world seed
function freshKingdoms(){if(BIGW){const G=Kingdoms.fromPlan(PLAN,Object.fromEntries(RivalLore.empires.map(e=>[e.id,RivalLords.shortName(e)])));return HOMEP?Home.adopt(G,HOMEP,START):G}
  return Kingdoms.generate(w,T,castle,BASE_PLACES.concat(S.places.filter(p=>p.kind==='den'),S.sites||[]).map(p=>({x:p.x,y:p.y})),w.seed)}
S.kingdoms=Kingdoms.state();{const G=freshKingdoms();S.kingdoms.kingdoms=G.kingdoms;for(const p of G.places){Places.init(p);S.places.push(p)}}
// individual lords: every rival kingdom takes a lore empire and a roster of named lords, one per army (old saves get one too)
function giveLords(){if(window.RivalLords&&window.RivalLore)RivalLords.assign(S.kingdoms,RivalLore,w.seed,{rename:!BIGW,places:S.places});if(HOMEP)for(const k of S.kingdoms.kingdoms)if(k.kin)Home.withoutPlayer(k,START)}
giveLords();
const lordLine=k=>!k.lords?'':k.lords.map(l=>(l.ruler?'\u265B ':'')+l.name+(S.armies.some(a=>a.role==='kingdom'&&a.lord===l.id&&a.kid===k.id)?' \u2694':'')).join(' \u00b7 ');
// more places and resource sites (game/landmarks.js): placed from the world seed after everything else, so nothing else moves
function freshLandmarks(){return Landmarks.generate(w,T,castle,S.places.map(p=>({x:p.x,y:p.y})).concat((S.sites||[]).map(p=>({x:p.x,y:p.y}))),w.seed)}
{const G=freshLandmarks();for(const p of G.places){Places.init(p);S.places.push(p)}S.nodes=G.nodes}
const kingOf=id=>S.kingdoms.kingdoms.find(k=>k.id===id)||null;
const FIRST=HOMEP?besideHome():{x:castle.x+4,y:castle.y+3},
  LAIR=HOMEP?S.places.filter(p=>p.kind==='camp').sort((a,b)=>Math.hypot(a.x-castle.x,a.y-castle.y)-Math.hypot(b.x-castle.x,b.y-castle.y))[0]||camp:camp;   // the first bandit band comes from the camp nearest to you
S.armies=[{id:ids.make('army'),owner:'you',x:FIRST.x,y:FIRST.y,count:200,troops:{infantry:84,archers:66,cavalry:50},path:null,prog:null},
  {id:ids.make('army'),owner:'foe',x:LAIR.x,y:LAIR.y,count:HOMEP?70:160,path:null,prog:null,home:{x:LAIR.x,y:LAIR.y}}];
const BASE=.9;
S.life=Life.state();S.scouts=Scouts.state();
let rebakeSoon=false;
if(window.AdaptLord)Kingdoms.useLord(window.AdaptLord);   // rival armies pick targets with the lord-decide adapter (falls back to pickTarget when nothing legal)
const seen=a=>!!a&&S.armies.some(o=>o.owner==='you'&&Math.hypot(o.x-a.x,o.y-a.y)<26)||!!a&&S.places.some(p=>p.owner==='you'&&Math.hypot(p.x-a.x,p.y-a.y)<20);   // near enough for your scouts to tell
function kingEnv(){return{kingdoms:S.kingdoms.kingdoms,T,w,places:S.places,armies:S.armies,makeId:k=>ids.make(k),time:S.time,isHeld:p=>p.owner==='you',
  capture(p,o){Places.capture(p,o);p.kingdom=o;rebakeSoon=true},
  attackYou:attackedByKingdom,strengthen:p=>City.improve(cityOf(p)),
  onEvent(e){const k=e.kingdom;
    if(e.type==='incoming'){const m=Math.max(1,Math.round(e.eta/60));toast('\u26A0 '+k.name+' ('+e.army.count+' soldiers) marches on '+e.place.name+'. Arrives in about '+(e.eta<90?Math.round(e.eta)+' s':m+' min'),'\u2694');info(k.name+' sends an army against '+e.place.name+'. Move an army there to help defend it.')}
    else if(e.type==='works'){if(k.met&&seePlace(e.place))note({kind:'world',icon:'\u{1F527}',title:e.place.name+' grows stronger',text:k.name+' has built '+City.BETTER[e.work]+'.',place:{x:e.place.x,y:e.place.y}})}
    else if(e.type==='clash'){if(k&&e.loser&&(k.met||e.loser.met)&&seen(e.army))toast(k.name+' beat an army of '+e.loser.name+' in the field','\u2694')}
    else if(e.type==='joined'){if(seen(e.army)&&Kingdoms.statusOf(k)==='War')toast('Dust on the road: two armies of '+k.name+' became one host of '+e.army.count,'\u26A0')}
    else if(e.type==='hunts'){if(seen(e.army))toast((e.army.lordName||k.name)+' turns on your army of '+e.prey.count+' with '+e.army.count+'. Fight, or fall back to a town','\u26A0')}
    else if(e.type==='turned'){if(e.place.owner==='you')toast(k.name+(e.from&&e.from.owner==='you'?' leaves '+e.from.name+' alone and marches':' marches')+' on '+e.place.name+' instead: it is weaker','\u26A0')}
    else if(e.type==='withdraws'&&e.from&&e.from.owner==='you'&&window.Firebrand&&Firebrand.turnedBack&&Firebrand.turnedBack(k,e.army,e.from)){}   // he burned the fields before he left, or your men stopped him
    else if(e.type==='withdraws'){if(seen(e.army)&&(e.from?e.from.owner==='you':Kingdoms.statusOf(k)==='War'))toast((e.army.lordName||k.name)+' turns back: '+(e.from?e.from.name+' is too well guarded':'your army is too strong for him'),'\u{1F3F3}')}
    else if(e.type==='weary'){if(k.met)toast(k.name+' is tired of this war. Its people want peace: relations '+k.relation,'\u{1F3F3}')}
    else if(e.type==='taken'&&Fog.explored(FG,e.place.x,e.place.y))toast(k.name+' took '+e.place.name,'\u{1F6A9}')}}}
// a rival army reaches a place you hold: your garrison plus any of your armies standing there (not in a fight) defend; walls help
// A rival army at a place you hold. If you are at the screen (no other fight open, page visible), it becomes a playable defence:
// enter it to command your garrison and the armies standing there, or let it play out on its own (the same squad battle, simulated).
// Otherwise (page hidden, another fight open) it is settled at once by the square-law helper below.
function attackedByKingdom(army,pl){if(!battle&&!offer&&!contact&&!document.hidden&&!window.__autoRaids){offerDefence(army,pl);return null}return resolveRaid(army,pl)}
function defendersAt(pl){return S.armies.filter(a=>a.owner==='you'&&Math.hypot(a.x-pl.x,a.y-pl.y)<3.2&&!(a.path&&a.prog&&!a.prog.done))}
function defenceTroops(pl){const o={infantry:0,archers:0,cavalry:0},g=Math.max(0,Math.round(pl.garrison)),add=t=>{for(const k of TROOP_TYPES)o[k]+=Math.round(t[k]||0)};
  if(isCastle(pl)){add({infantry:g*MIX.infantry,archers:g*MIX.archers,cavalry:g*MIX.cavalry});add(K.reserve||{})}else if(pl.troops)add(pl.troops);else add({infantry:g*MIX.infantry,archers:g*MIX.archers,cavalry:g*MIX.cavalry});
  for(const a of defendersAt(pl))add(troopsOf(a));return o}
function offerDefence(army,pl){const k=kingOf(army.kid),t=defenceTroops(pl),n=TROOP_TYPES.reduce((m,x)=>m+t[x],0);
  offer={defend:pl,me:{id:'def-'+pl.id,owner:'you',count:n,troops:t,x:pl.x,y:pl.y},foe:army,left:led()<3?30:15};
  const el=$('contact');el.style.display='block';$('cmsg').textContent=(k?k.name:'A rival')+' ('+army.count+') attacks '+pl.name+'!';{const t=window.Raids&&Raids.word&&Raids.word(army,pl);if(t){const e=document.createElement('div');e.id='hesays';e.style.cssText='margin-top:6px;font-style:italic';e.textContent=(army.lordName?army.lordName+': ':'')+'\u201c'+t+'\u201d';$('cmsg').append(e)}}adviceLine(offer.me,army,pl);
  $('ctime').textContent='';el.querySelectorAll('button').forEach(b=>{b.style.display=b.dataset.c==='enter'||b.dataset.c==='auto'?'':'none'});
  if(!el.querySelector('[data-c=enter]')){const b=document.createElement('button');b.dataset.c='enter';el.append(b)}
  if(!el.querySelector('[data-c=auto]')){const b=document.createElement('button');b.dataset.c='auto';el.append(b)}
  el.querySelector('[data-c=enter]').textContent='Lead them';el.querySelector('[data-c=auto]').textContent='Let them fight';el.querySelector('[data-c=enter]').style.display='';el.querySelector('[data-c=auto]').style.display='';
  info('Your '+n+' defenders at '+pl.name+' face '+army.count+'. Enter to place your squads behind the walls.');toast((k?k.name:'A rival')+' attacks '+pl.name+'!','\u2694')}
// your squads start inside the walls next to the hall; the attackers form up outside the gate (west)
// a fight you do not enter runs by the same rules as the one you would have seen (siege/campaign.js); the old squad battle is the fallback when those files are not loaded
function playOut(){const b=battle,CB=window.CampaignBattle;let r=null;if(CB&&CB.resolve&&window.Siege)try{r=CB.resolve(window.slice,b)}catch(e){console.warn('battle rules failed, using the squad battle',e);b.over=null}
  if(r){CB.conclude(window.slice,b,r);return}
  while(!b.over&&b.t<600)Squads.step(b,.1);finishBattle()}
function startDefence(o,enter){const pl=o.defend,blocks=siegeLayout(pl),keep=blocks.find(r=>r.t==='keep'),inX=keep?Math.max(20,Math.min(36,keep.x-2.5)):30;
  battle=Squads.create(lineup(o.me,'you'),lineup(o.foe,'foe'),undefined,blocks,{mode:'engage',siege:true,attacker:'foe',auto:enter?['foe']:['foe','you'],youX:inX,foeX:5});
  for(const q of battle.squads)if(q.side==='you'&&!q.onWall){const sp=Squads.freeSpot?Squads.freeSpot(battle,q.x,q.y):null;if(sp){q.x=sp.x;q.y=sp.y}}
  battle.me=o.me;battle.foe=o.foe;battle.defend=pl;battle.view=enter;battle.sel=null;battle.biome=T.NAMES[w.biome[Math.round(pl.y)*N+Math.round(pl.x)]];battle.site=pl.kind;battle.startYou=Squads.total(battle,'you');
  if(cityOf(pl))battle.roads=organic(pl,false).roads;
  {const cmA=defendersAt(pl).find(a=>commanderOf(a)),cm=cmA&&commanderOf(cmA);if(cm){const m=Commanders.mods(cm);for(const q of battle.squads)if(q.side==='you'){q.mult=m.dmg*m.type[q.type];q.armor=m.armor;q.moraleMul=m.morale;if(q.type==='archers')q.rangeMul=m.range;q.wallMul=m.wall;if(q.type==='cavalry'){q.chargeMul=m.charge;q.charges=m.charges}if(m.moraleFloor)q.moraleFloor=m.moraleFloor}battle.cmd=cm}clanHand();bandHand()}
  if(enter)toastBox.replaceChildren();   // the attack toast is said; keep the battle header clear
  if(enter)info('Defend '+pl.name+': your archers man the walls. Place your squads, then hold the gate. The enemy will batter it and pour in through any breach.');
  if(!enter)playOut()}
function finishDefence(b){const pl=b.defend,army=b.foe,won=b.over&&b.over.winner==='you',left=Squads.total(b,'you'),keep=b.startYou>0?Math.max(0,Math.min(1,left/b.startYou)):0,k=kingOf(army.kid);
  {const c=cityOf(pl);if(c)for(const r of b.blocks)if(r.t==='gate'&&r.ti!=null&&c.tiles[r.ti]){const wr=r.max>0?Math.min(.9,1-r.hp/r.max):0;c.tiles[r.ti].gateWear=Math.max(c.tiles[r.ti].gateWear||0,wr)}}
  // losses fall on everyone who defended, in the same share
  for(const a of defendersAt(pl)){a.count=Math.max(0,Math.round(a.count*keep));if(a.troops)for(const t in a.troops)a.troops[t]=Math.round(a.troops[t]*keep);if(a.count<1)S.armies=S.armies.filter(z=>z!==a)}
  if(isCastle(pl)&&K.reserve)for(const t of TROOP_TYPES)K.reserve[t]=Math.round((K.reserve[t]||0)*keep);
  if(pl.troops&&!isCastle(pl))for(const t of TROOP_TYPES)pl.troops[t]=Math.round((pl.troops[t]||0)*keep);
  pl.garrison=Math.max(won?1:0,Math.round(pl.garrison*keep));
  {const cm=b.cmd;if(cm){const foeLost=b.squads.filter(q=>q.side==='foe').reduce((n,q)=>n+(q.start-q.count),0);Commanders.addXp(cm,Math.round(foeLost*(won?3:1.2)+(won?40:10)))}}
  if(window.StoryUI)StoryUI.fought(b,won);
  army.held=null;note(Object.assign(Reports.battle(b,won,'at '+pl.name+(k?', attacked by '+k.name:'')),{place:{x:pl.x,y:pl.y}}));if(b.usedPower)K.powerUsed=true;
  if(won)hallPay();if(won)awardRenown({id:'defence-'+pl.id+'-'+army.id+'-'+Math.round(S.time*10),kind:'battle',confirmed:true,won:true,army:{id:'defence-'+pl.id,owner:'you'},foe:army,lost:army});
  if(won){if(k)k.beaten=(k.beaten||0)+1;S.armies=S.armies.filter(a=>a!==army);if(window.CourtUI)CourtUI.beaten(army,!!b.duel);info('Victory! '+pl.name+' held. '+(k?k.name:'The rival')+'\'s army is broken.');toast(pl.name+' held against '+(k?k.name:'the rival'),'\u{1F6E1}')}
  else{army.count=Math.max(1,Squads.total(b,'foe'));army.troops=Kingdoms.troopsFor(army.count,k?k.style:'Aggressive');army.target='home';army.wait=6;
    lostPlace(pl,army.kid)}
  hud();battle=null;S.selected=null}
// A place you held falls to a rival. Its city leaves your economy (buildings stop working for you; they stay on the tile and come
// back if you retake it). Losing the castle also loses the soldiers waiting in its keep and the Barracks queue there.
// your clan's way of fighting (lands.js)
function clanHand(){const u=(K.mods&&K.mods.unit)||{},v=1+VET*Math.min(VET_MAX,(battle&&battle.me&&battle.me.owner==='you'&&battle.me.wins)||0);if(battle)for(const q of battle.squads)if(q.side==='you')q.mult=(q.mult||1)*(u[q.type]||1)*v;if(battle)Economy.learned(K,battle.squads,!!battle.defend);const lv={easy:.82,hard:1.18}[K.level];if(battle&&lv)for(const q of battle.squads)if(q.side!=='you')q.mult=(q.mult||1)*lv}   // difficulty: how hard enemies hit. GUESS

function bandHand(){const W=window.Warband;if(!W||!battle)return;const L=(battle.defend?defendersAt(battle.defend):[battle.me]).filter(a=>a&&a.owner==='you'&&a.squads);if(!L.length)return;const kin=id=>window.RivalLore&&RivalLore.lords.find(l=>l.id===id),all=battle.defend?defenceTroops(battle.defend):troopsOf(L[0]);
  for(const q of battle.squads)if(q.side==='you'){for(const a of L){const bc=commanderOf(a);W.sync(a,bc?Commanders.mods(bc).size:a.count);const m=W.mods(a,q.type,kin),sh=Math.min(1,(troopsOf(a)[q.type]||0)/Math.max(1,all[q.type]||0)),f=v=>1+sh*(v-1);q.mult=(q.mult||1)*f(m.dmg);q.armor=(q.armor||1)*f(m.armor);{const S0=a.squads.filter(z=>z.type===q.type&&z.n>0),n0=S0.reduce((x,z)=>x+z.n,0);if(n0)(battle.ranks=battle.ranks||{})[q.type]=Math.max(battle.ranks[q.type]||1,Math.floor(S0.reduce((x,z)=>x+(z.tier||1)*z.n,0)/n0+.001))}q.moraleMul=(q.moraleMul||1)*f(m.morale);if(q.type==='archers')q.rangeMul=(q.rangeMul||1)*f(m.range);if(q.type==='cavalry')q.chargeMul=(q.chargeMul||1)*f(m.charge)}}}
const gunsOf=a=>a.engines?(a.engines.bolt||0)+(a.engines.stone||0):0,GUN_MAX=4;
const firstMarch=a=>a.owner==='you'&&a.goal&&S.places.some(p=>p.id===a.goal&&p.fullMax)?1.9:1;   // the way to your very first target is quick (GUESS)
const bandSpeed=a=>(window.Warband&&a.owner==='you'?Warband.speed(a)*(gunsOf(a)?.9:1):1)*(a.owner==='you'&&K.mods&&K.mods.march||1)*firstMarch(a);   // engines are slow on the road (GUESS)
// an army that wins learns: 2% harder blows for each victory, up to five (GUESS)
const VET=.02,VET_MAX=5,VET_NAME=['','Tested','Tested','Veteran','Veteran','Elite'],vetName=a=>VET_NAME[Math.floor(Math.min(VET_MAX,(a&&a.wins)||0))];
// whoever joined since the last look has not fought with them yet
function vetTick(){for(const a of S.armies){if(a.owner!=='you'||inFight(a))continue;if(a.wins>0&&a.vet>0&&a.count>a.vet+.5){const was=vetName(a);a.wins=ArmyManage.vetMix(a.wins,a.vet,a.count);if(vetName(a)!==was)toast('Recruits join '+armyName(a)+'. It is '+(vetName(a)?'now '+vetName(a).toLowerCase():'untested again'),'\u{1F396}')}a.vet=a.count}}
// a test attack on a town of yours: the same rules, but nobody is hurt and nothing changes
function drill(pl,n,side){const CB=window.CampaignBattle;if(!CB||!window.Siege||battle)return null;const d={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]}[side]||[0,1],k=S.kingdoms.kingdoms.find(k=>!k.kin&&!k.fallen)||S.kingdoms.kingdoms[0],t=defenceTroops(pl),me={id:'drill-me',owner:'you',x:pl.x,y:pl.y,count:TROOP_TYPES.reduce((a,x)=>a+t[x],0),troops:t},foe={id:'drill-foe',owner:'foe',role:'kingdom',kid:k.id,x:pl.x+d[0]*6,y:pl.y+d[1]*6,count:n,troops:Kingdoms.troopsFor(n,'Aggressive')};
  if(!me.count)return{won:false,left:0};const b=Squads.create(lineup(me,'you'),lineup(foe,'foe'),undefined,siegeLayout(pl),{mode:'engage',siege:true,attacker:'foe',auto:['foe','you']});b.me=me;b.foe=foe;b.defend=pl;b.biome=T.NAMES[w.biome[Math.round(pl.y)*N+Math.round(pl.x)]];battle=b;try{const cm=commanderOf(defendersAt(pl).find(a=>commanderOf(a)));if(cm){const m=Commanders.mods(cm);for(const q of b.squads)if(q.side==='you'){q.mult=m.dmg*m.type[q.type];q.armor=m.armor;q.moraleMul=m.morale}}clanHand();bandHand()}finally{battle=null}
  const was=S.armies;S.armies=[];let r;try{r=CB.resolve(window.slice,b)}finally{S.armies=was}return r&&{won:r.won,left:r.counts.filter((c,i)=>b.squads[i].side==='you').reduce((a,c)=>a+c,0),time:r.time}}
// a stormed place smokes and shows black walls for ten minutes
const BURN=600,burning=pl=>!!(pl&&pl.burntAt!=null&&S.time-pl.burntAt<BURN);
function lostPlace(pl,kid){pl.burntAt=S.time;const k=kingOf(kid),c=S.cities[pl.id],kn=k?k.name:'the rival';Places.capture(pl,kid);pl.kingdom=kid;pl.troops=null;rebakeSoon=true;
  if(c)K.cities=K.cities.filter(x=>x!==c);
  if(isCastle(pl)){K.reserve={infantry:0,archers:0,cavalry:0};K.training=[];if(!pl.homeName)pl.name='Fallen castle';
    for(const a of S.armies)if(a.owner==='you'&&!a.path&&Math.hypot(a.x-pl.x,a.y-pl.y)<5){const h=homeBase();if(h)order(a,{x:h.x+3,y:h.y+2})}
    const left=S.places.filter(p=>p.owner==='you').length,arms=S.armies.filter(a=>a.owner==='you').length;
    info((pl.homeName||'Your castle')+' has fallen to '+kn+'! The soldiers in its keep are lost and its buildings no longer work for you. '+(left?'Fall back to your other places and retake it with an army.':arms?'You hold no place now: retake the castle with your army.':'Your kingdom has fallen. Someone may still open a door to you.'));
    toast((pl.homeName||'Your castle')+' has fallen to '+kn+'!','\u{1F525}')}
  else{info('You lost '+pl.name+' to '+kn+'. Retake it with an army.');toast('Lost '+pl.name+' to '+kn,'\u{1F525}')}
  hud()}
// where a beaten or withdrawing army of yours goes: the castle if you hold it, else the nearest place you hold
function homeBase(from){const c=S.places[0];if(c.owner==='you')return c;const f=from||c;let best=null,bd=1e9;for(const p of S.places)if(p.owner==='you'&&p.kind!=='camp'){const d=Math.hypot(p.x-f.x,p.y-f.y);if(d<bd){bd=d;best=p}}return best}
function resolveRaid(army,pl){const near=S.armies.filter(a=>a.owner==='you'&&Math.hypot(a.x-pl.x,a.y-pl.y)<3.2),extra=near.reduce((n,a)=>n+a.count,0),def=Kingdoms.defenceOf(pl,extra),r=Kingdoms.resolve(army.count,def),k=kingOf(army.kid);
  const keepShare=r.attWins?0:Math.max(0,r.defLeft/def);
  for(const a of near){a.count=r.attWins?Math.max(0,Math.floor(a.count*.25)):Math.max(1,Math.round(a.count*keepShare));if(a.troops)for(const t in a.troops)a.troops[t]=Math.round(a.troops[t]*(r.attWins?.25:keepShare));if(!a.count)S.armies=S.armies.filter(z=>z!==a)}
  if(r.attWins){
    lostPlace(pl,k.id)}
  else{pl.garrison=Math.max(1,Math.round(pl.garrison*keepShare));toast('Your forces beat back '+k.name+' at '+pl.name,'\u{1F6E1}');info(k.name+' attacked '+pl.name+' and was driven off.')}
  hud();return r}
function lifeEnv(){return{T,w,places:S.places,armies:S.armies,makeId:k=>ids.make(k),seed:w.seed,time:S.time,isHeld:p=>p.owner==='you',
  onArrive(a,pl,fee){if(fee>0){const got=grantLoot({gold:fee});toast('A merchant caravan reached '+pl.name+': trade fee '+got,'🪙')}}}}
// the land never changes, so the last few roads that were asked for are kept: the card, the check and the order all want the same one
const roadsKnown=new Map();function roadTo(a,to,snap){const k=[a.x,a.y,to.x,to.y,snap].join();let p=roadsKnown.get(k);if(p===undefined){p=T.findPath(w,{x:a.x,y:a.y},{x:to.x,y:to.y},ROAD,{snapTo:snap});if(roadsKnown.size>=24)roadsKnown.delete(roadsKnown.keys().next().value);roadsKnown.set(k,p||null)}return p?p.map(q=>Object.assign({},q)):null}
cmds.register('move',{
  check:(s,c)=>{const a=s.armies.find(a=>a.id===c.army);if(!a)return 'No such army';
    const p=c.path||roadTo(a,c.to,!!c.chase);return p?null:'Cannot reach that place'},
  apply:(s,c)=>{const a=s.armies.find(a=>a.id===c.army);
    if(a.owner==='you')chase={id:a.id,v:chase&&chase.id===a.id&&chase.v,t:performance.now()};a.path=c.path||roadTo(a,c.to,!!c.chase);a.path[0]={x:a.x,y:a.y};a.prog={seg:0,f:0};return a.path}});
cmds.register('halt',{check:(s,c)=>s.armies.some(a=>a.id===c.army)?null:'No such army',apply:(s,c)=>{const a=s.armies.find(a=>a.id===c.army);a.path=null;a.prog=null;a.attack=null;a.rush=false}});
cmds.register('setSpeed',{apply:(s,c)=>{s.speed=c.value}});

// ---- painted ground: elevation shading, soft biome colours, drawn once to a small canvas
const COL={ocean:[40,92,126],coast:[196,184,132],plains:[116,154,84],forest:[64,110,70],desert:[214,178,104],snow:[236,240,244],hills:[132,138,88],mountain:[150,118,92],river:[80,140,190],swamp:[78,100,72],badlands:[178,100,68],tundra:[148,160,134]};
// The ground itself is painted in tiles near the camera by game/ground.js; this file keeps the names the rest of it uses.
const{hash,vnoise}=Ground,OWNER_RGB={you:[64,118,232],foe:[218,72,62],bandit:[130,70,70]};
const GR=Ground.create({T,w,COL,keep:()=>S.places.concat(S.nodes||[],S.sites||[]),places:()=>S.places});
const{RES,TILT,HGT,HMAX,VOLC,CANY,volcAt,chainPts,elevAt,ROAD,hAt,TR,TGc,TB,TAl}=GR,TGN=N;   // hAt: height above sea at a map position (cells), smooth, used for placing everything on the tilted ground
// colours for people who mix up red and green: eight that stay apart from each other and from your blue in all common kinds of colour blindness (tests/clear-colors.cjs)
const BORN=performance.now();
const CLEAR=[[20,202,254],[228,254,46],[72,46,46],[150,124,20],[150,202,124],[46,20,150],[98,98,124],[176,254,228]];let clearOn=false;try{clearOn=localStorage.getItem('ascension-colors')==='clear'}catch(e){}
function ownerColors(){S.kingdoms.kingdoms.forEach((k,i)=>{if(clearOn){if(!k.color0)k.color0=k.color;k.color=CLEAR[i%8]}else if(k.color0){k.color=k.color0;delete k.color0}OWNER_RGB[k.id]=k.color})}
// a place changed hands: move the territory wash. Only the tiles whose colours changed are painted again, a little each frame.
function rebake(){ownerColors();GR.retint(OWNER_RGB,Places.KINDS)}
rebake();
// decorations: trees on forests, side-on peaks on mountains and hills
const deco=[],R=T.rng(5);
for(let i=0;i<N*N;i++){const nm=T.NAMES[w.biome[i]],x=i%N,y=(i/N)|0;
  if(nm==='forest'&&R()<.8){const r=R();deco.push({t:r<.68?'bush':'tree',x:x+R(),y:y+R(),v:R()})}
  if(nm==='plains'&&R()<.09)deco.push({t:R()<.5?'tuft':'flower',x:x+R(),y:y+R(),v:R()});
  if(nm==='swamp'){if(R()<.35)deco.push({t:'reed',x:x+R(),y:y+R(),v:R()});if(R()<.05)deco.push({t:'dead',x:x+R(),y:y+R()})}
  if(nm==='badlands'&&R()<.012)deco.push({t:'mesa',x:x+R(),y:y+R(),s:.7+R()*.6});
  if(nm==='desert'){if(R()<.03)deco.push({t:'cactus',x:x+R(),y:y+R(),v:R()});if(R()<.05)deco.push({t:'dune',x:x+R(),y:y+R()})}
  if(nm==='tundra'){if(R()<.1)deco.push({t:'tree',x:x+R(),y:y+R(),snow:1});if(R()<.05)deco.push({t:'rock',x:x+R(),y:y+R(),s:.5})}
  if(nm==='hills'&&R()<.05)deco.push({t:'rock',x:x+R(),y:y+R(),s:.5+R()*.4});
  if(nm==='mountain'&&R()<.05)deco.push({t:'rock',x:x+R(),y:y+R(),s:1+R()*.6});
  if(nm==='snow'&&R()<.06)deco.push({t:'tree',x:x+R(),y:y+R(),snow:1})}
for(const pd of w.ponds)if(pd.kind==='oasis')for(let k=0;k<5;k++){const a=k*1.26+.4;deco.push({t:'palm',x:pd.x+Math.cos(a)*(pd.r+.5),y:pd.y+Math.sin(a)*(pd.r*.8+.4),v:k/5})}
// 7z-11 ground props (own rng, so the older scenery stays where it was): mushroom clusters, pebbles, mossy boulders, fallen logs, and a few
// standing-stone rings far from any place. All are scenery only.
{const PR=T.rng(w.seed*71+23),placeXY=S.places.concat(S.sites||[]),far=(x,y,d)=>!placeXY.some(p=>Math.hypot(p.x-x,p.y-y)<d),dry=(x,y)=>{const i=Math.min(N-1,Math.floor(y))*N+Math.min(N-1,Math.floor(x));return !w.river[i]&&!GR.waterAt(x,y)};
  for(let i=0;i<N*N;i++){const nm=T.NAMES[w.biome[i]],x=i%N,y=(i/N)|0,at=(f)=>({x:x+PR(),y:y+PR(),v:PR(),s:f});
    const add=(t,pr)=>{if(PR()<pr){const d=at(.6+PR()*.7);d.t=t;if(dry(d.x,d.y)&&far(d.x,d.y,1.6))deco.push(d)}};
    if(nm==='forest'){add('shroom',.045);add('pebbles',.03);add('log',.015)}
    else if(nm==='plains'){add('pebbles',.03);add('shroom',.012);add('boulder',.003)}
    else if(nm==='hills'){add('pebbles',.04);add('boulder',.008)}
    else if(nm==='swamp'){add('shroom',.06);add('log',.02)}
    else if(nm==='tundra'||nm==='snow'){add('pebbles',.02)}}
  const ringC=[];for(let n=0;n<4000&&ringC.length<6;n++){const x=6+PR()*(N-12),y=6+PR()*(N-12),nm=T.NAMES[w.biome[Math.floor(y)*N+Math.floor(x)]];if((nm==='plains'||nm==='hills')&&far(x,y,9)&&dry(x,y)&&dry(x+1,y)&&dry(x-1,y)&&dry(x,y+1)&&dry(x,y-1)&&!ringC.some(c=>Math.hypot(c.x-x,c.y-y)<24)&&Math.hypot(x-castle.x,y-castle.y)>12)ringC.push({x,y})}
  for(const c of ringC){const k=6+Math.floor(PR()*2);for(let j=0;j<k;j++){const a=j/k*6.283+PR()*.2,mx=c.x+Math.cos(a)*.75,my=c.y+Math.sin(a)*.6;if(dry(mx,my))deco.push({t:'menhir',x:mx,y:my,v:PR(),s:.8+PR()*.3})}deco.push({t:'menhir',x:c.x,y:c.y,v:PR(),s:1.35,tall:1})}
  window.__ringC=ringC}
if(CANY.length){for(let i=deco.length-1;i>=0;i--){const d=deco[i];if(GR.canyonAt(d.x,d.y)<1.2)deco.splice(i,1)}   // nothing stands in a gorge but a few fallen boulders
  const CR=T.rng(w.seed*37+3);for(const c of CANY)for(let i=4;i<c.pts.length-4;i+=7){const p=c.pts[i];deco.push({t:'rock',x:p[0]+(CR()-.5)*c.w*.5,y:p[1]+(CR()-.5)*c.w*.5,s:.35+CR()*.3})}}
if(VOLC){for(let i=deco.length-1;i>=0;i--)if(volcAt(deco[i].x,deco[i].y)<.95)deco.splice(i,1);                       // nothing grows on the cone...
  const VR=T.rng(w.seed*31+5);for(let k=0;k<14;k++){const a=VR()*6.28,r=VOLC.r*(.95+VR()*.35);deco.push({t:VR()<.6?'dead':'rock',x:VOLC.x+Math.cos(a)*r,y:VOLC.y+Math.sin(a)*r/1.08,s:.5+VR()*.4})}} // ...only charred trees and boulders at its foot
deco.sort((a,b)=>a.y-b.y);
const decoFrom=y=>{let a=0,b=deco.length;while(a<b){const m=(a+b)>>1;if(deco[m].y<y)a=m+1;else b=m}return a};   // first decoration at or south of y (the list is sorted), so a big world only pays for what is on screen

// ---- camera
let cam={s:8,x:0,y:0};
// turning the phone keeps the same spot in the middle, at the same closeness (it used to keep the top left corner, and your army slid out of sight)
function fit(){const W0=cv.width,H0=cv.height,was=cam.set?[cam.x+W0/cam.s/2,cam.y+H0/cam.s/2]:null;cv.width=innerWidth*devicePixelRatio;cv.height=innerHeight*devicePixelRatio;
  if(was&&(cv.width!==W0||cv.height!==H0)){if(H0)cam.s*=cv.height/H0;cam.s=Math.min(cam.s,S_MAX());cam.x=was[0]-cv.width/cam.s/2;cam.y=was[1]-cv.height/cam.s/2}
  if(!cam.set){cam.s=Math.max(cv.width,cv.height)/(NV*.5);cam.x=castle.x-cv.width/cam.s/2;cam.y=castle.y*TILT-cv.height/cam.s/2;cam.set=1}clamp()}
function clamp(){cam.s=Math.max(cam.s,Math.max(cv.width/NV,cv.height/(NV*TILT+HMAX)));cam.x=Math.max(0,Math.min(N-cv.width/cam.s,cam.x));cam.y=Math.max(-HMAX,Math.min(N*TILT-cv.height/cam.s,cam.y))}
addEventListener('resize',fit);fit();
// ---- the 3D map (game/world3d.js) uses this same camera; when it is on, these two functions ask it where things are
let flatMap=false;try{flatMap=localStorage.getItem('ascension-map')==='flat'}catch(e){}
const W3=()=>!!(!flatMap&&window.World3D&&World3D.ready()),S_MAX=()=>W3()?World3D.smax(cv.height):40;
const toWorld=(px,py)=>{if(W3()){World3D.aim(cam,cv.width,cv.height);const q=World3D.toWorld(px*devicePixelRatio,py*devicePixelRatio,cv.width,cv.height);return{x:q.x-.5,y:q.y-.5}}const x=cam.x+px*devicePixelRatio/cam.s,Y=cam.y+py*devicePixelRatio/cam.s;// the visible ground under a screen point is the nearest surface that projects to it: scan from the front backwards (cliffs make the simple formula wobble)
  const g=yy=>yy*TILT-hAt(x,yy)*HGT;let hi=(Y+HGT*1.25)/TILT+.2,y=Y/TILT,prev=hi;
  for(let yy=hi;yy>=Y/TILT-.01;yy-=.12){const gy=g(yy);if(gy<=Y){const gp=g(prev),t=gp===gy?0:(Y-gy)/(gp-gy);y=yy+(prev-yy)*Math.max(0,Math.min(1,t));break}prev=yy}
  return{x,y}};
const toScreen=(x,y)=>W3()?(World3D.aim(cam,cv.width,cv.height),World3D.toScreen(x,y,cv.width,cv.height)):[(x-cam.x)*cam.s,(y*TILT-hAt(x,y)*HGT-cam.y)*cam.s];

// ---- drawing
// ---- fog of war (game/fog.js): sight from your armies and the places you hold, drawn as a soft mist over the 2.5D ground.
// The mist is projected through the same height field as the ground picture (a heightfield painter, front to back), so it
// hugs plateaus and cliffs instead of floating flat above them. Each cell eases between hidden / remembered / in sight.
const FG=Fog.create(N),FA=new Float32Array(N*N).fill(.94),FAs=new Float32Array(N*N),FOG_A=[.94,.45,0],FS=N>256?2:4,FW=N*FS,FH=Math.ceil((N*TILT+HMAX+.5)*FS);
const fgC=document.createElement('canvas');fgC.width=FW;fgC.height=FH;const fgx=fgC.getContext('2d'),fgI=fgx.createImageData(FW,FH);
const elevCell=(x,y)=>w.elev[Math.max(0,Math.min(N-1,Math.round(y)))*N+Math.max(0,Math.min(N-1,Math.round(x)))];
let FRUN=null;   // for every on-screen sample of the ground: its column, rows it covers, the cells around it and a mist tone (built once)
function fogRuns(){const col=[],r0=[],r1=[],ci=[],fx=[],fy=[],tone=[],ST=1/FS;
  for(let px=0;px<FW;px++){const x=(px+.5)/FS;let top=FH;
    for(let y=N-ST/2;y>0;y-=ST){const pr=Math.floor((y*TILT-hAt(x,y)*HGT+HMAX)*FS);if(pr<0)break;if(pr>=top)continue;
      const gx=Math.max(0,Math.min(N-1.001,x-.5)),gy=Math.max(0,Math.min(N-1.001,y-.5)),cx=Math.floor(gx),cy=Math.floor(gy);
      col.push(px);r0.push(pr);r1.push(Math.min(FH,top));ci.push(cy*N+cx);fx.push(gx-cx);fy.push(gy-cy);tone.push(vnoise(x*.55+3,y*.55+9)*.7+vnoise(x*1.7,y*1.7)*.3);top=pr;if(top<=0)break}}
  FRUN={n:col.length,col:Uint16Array.from(col),r0:Int16Array.from(r0),r1:Int16Array.from(r1),ci:Int32Array.from(ci),fx:Float32Array.from(fx),fy:Float32Array.from(fy),tone:Float32Array.from(tone)}}
function fogBuild(){if(!FRUN&&!W3())fogRuns();
  // round the corners of the mist: two passes of a small blur over the per-cell opacity
  const tmp=fogBuild.t||(fogBuild.t=new Float32Array(N*N));FAs.set(FA);
  for(let pass=0;pass<2;pass++){const src=pass?tmp:FAs,dst=pass?FAs:tmp;
    for(let y=1;y<N-1;y++)for(let i=y*N+1,e=y*N+N-1;i<e;i++)dst[i]=(src[i]+.75*(src[i-1]+src[i+1]+src[i-N]+src[i+N])+.5*(src[i-N-1]+src[i-N+1]+src[i+N-1]+src[i+N+1]))/6;   // the inside in one plain pass (a big world has 147,000 cells)
    for(let y=0;y<N;y++)for(let x=0;x<N;x+=(y===0||y===N-1)?1:N-1){let t=0,c=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=Math.max(0,Math.min(N-1,x+dx)),Y=Math.max(0,Math.min(N-1,y+dy)),wt=(dx&&dy)?.5:(dx||dy)?.75:1;t+=src[Y*N+X]*wt;c+=wt}dst[y*N+x]=t/c}}
  if(W3()){World3D.mist(FAs,fogOn);fogBuild.flat=true;return}
  const d=fgI.data,R=FRUN;d.fill(0);
  for(let i=0;i<R.n;i++){const c=R.ci[i],fx=R.fx[i],fy=R.fy[i],a=(FAs[c]*(1-fx)+FAs[c+1]*fx)*(1-fy)+(FAs[c+N]*(1-fx)+FAs[c+N+1]*fx)*fy;if(a<.01)continue;
    const t=R.tone[i],r=20+t*30,g=29+t*34,b=42+t*38,al=Math.round(a*255),px=R.col[i];
    for(let row=R.r0[i];row<R.r1[i];row++){const o=(row*FW+px)*4;d[o]=r;d[o+1]=g;d[o+2]=b;d[o+3]=al}}
  fgx.putImageData(fgI,0,0)}
// who may kill a scout (or start a fight): the same rule as contact, an enemy army that is not a caravan and not an ally
const hostileArmy=f=>f.owner==='foe'&&f.role!=='caravan'&&!(f.role==='kingdom'&&kingOf(f.kid)&&Kingdoms.statusOf(kingOf(f.kid))==='Ally');
function fogSources(){const out=[];
  for(const sc of Scouts.sight(S.scouts))out.push({x:sc.x,y:sc.y,r:Fog.radiusOf(sc.base,elevCell(sc.x,sc.y))});
  for(const p of S.places)if(p.owner==='you')out.push({x:p.x,y:p.y,r:Fog.radiusOf(Fog.SIGHT[p.kind]||8,elevCell(p.x,p.y),1+Economy.LEARN.Watchcraft*Economy.techLevel(K,'Watchcraft'))});
  for(const a of S.armies)if(a.owner==='you'){const cm=typeof commanderOf==='function'?commanderOf(a):null;out.push({x:a.x,y:a.y,r:Fog.radiusOf(Fog.SIGHT.army,elevCell(a.x,a.y),(cm?Commanders.mods(cm).sight:1)+Economy.LEARN.Watchcraft*Economy.techLevel(K,'Watchcraft'))})}
  if(window.Alliance)for(const k of S.kingdoms.kingdoms)if(Alliance.sees(k))for(const p of S.places)if(p.owner===k.id)out.push({x:p.x,y:p.y,r:Fog.radiusOf(7,0)});   // a far-seeing ally shows you his lands
  return out}
let fogOn=(()=>{const q=/[?&]fog=([01])/.exec(location.search);if(q)return q[1]==='1';try{return localStorage.getItem('ascension-sketch')!=='0'}catch(e){return true}})(),fogClock=0,fogBuilt=0,fogDirty=true,fogSnap=true;
// every frame on the map: refresh sight a few times a second, ease the mist toward it, redraw it when it moved
function fogTick(rdt,force){fogClock+=rdt;
  let look=force||fogSnap||fogDirty||fogTick.busy;if(force||fogClock>.15){fogClock=0;look=true;const src=fogSources(),key=src.map(s=>Math.round(s.x*20)+','+Math.round(s.y*20)+','+Math.round(s.r*20)).join('|')+'#'+FG.rev+'#'+FG.visRev;if(force||key!==fogTick.key){Fog.update(FG,src);fogTick.key=key.slice(0,key.indexOf('#'))+'#'+FG.rev+'#'+FG.visRev}}
  if(!look)return;
  const k=fogSnap?1:Math.min(1,rdt*5);let moving=false;
  for(let i=0;i<N*N;i++){const t=FOG_A[FG.vis[i]?2:FG.seen[i]?1:0],d=t-FA[i];if(d!==0){if(Math.abs(d)<.004)FA[i]=t;else{FA[i]+=d*k;moving=true}}}
  const now=performance.now();if(moving||fogSnap||fogDirty){if(fogSnap||now-fogBuilt>80){fogBuild();fogBuilt=now;fogDirty=moving}}
  fogTick.busy=moving;fogSnap=false}
const known=(x,y)=>!fogOn||Fog.explored(FG,x,y),seeFoe=a=>!fogOn||!!a.trade||Fog.visible(FG,a.x,a.y),seePlace=p=>p.owner==='you'||known(p.x,p.y);   // with the fog switched off the whole world is open to look at
// ---- world atlas (owner, 2026-12-19: "how the map zooms out to the world view in the live game... I like that and want to keep it").
// Zoom out past the whole map and the tilted painted map turns into a flat political chart, as in the live game's political.js:
// paper relief, each realm's land as a tinted province with a dashed border, a banner and name for every realm seat you know,
// your armies and seen foes as dots, the unexplored world dark. A legend lists the realms (Locate zooms back in on one),
// Fit World shows the whole chart, Capital zooms in on your castle. Zoom in past the chart and you are back on the map.
let atlas=null,atlasKey='',atlasSel=null;
const AU=BIGW?3:4,atlasCv=document.createElement('canvas');atlasCv.width=atlasCv.height=N*AU;const atx=atlasCv.getContext('2d');
const mapMinS=()=>Math.max(cv.width/NV,cv.height/(NV*TILT+HMAX));                                    // the smallest zoom of the painted map (it fills the screen)
function atlasArea(){const top=barY()*devicePixelRatio,bot=(innerHeight-$('info').getBoundingClientRect().top+8)*devicePixelRatio,wide=cv.width>cv.height*1.2&&cv.width>=700*devicePixelRatio,side=wide?Math.min(300*devicePixelRatio,cv.width*.3):0;
  return{x:8*devicePixelRatio,y:top+8*devicePixelRatio,w:cv.width-side-16*devicePixelRatio,h:Math.max(60,cv.height-top-bot-(wide?16:(atlasUI.getBoundingClientRect().height||104)+14)*devicePixelRatio)}}
const atlasMinK=()=>{const A=atlasArea();return Math.min(A.w,A.h)/N*.96};
function atlasFit(){const A=atlasArea();atlas.k=atlasMinK();atlas.x=N/2-(A.x+A.w/2-cv.width/2)/atlas.k;atlas.y=N/2-(A.y+A.h/2-cv.height/2)/atlas.k}
function atlasClamp(){if(!atlas)return;atlas.k=Math.max(atlasMinK(),Math.min(mapMinS()*1.02,atlas.k));const A=atlasArea(),half=N*atlas.k/2,mx=A.x+A.w/2-cv.width/2,my=A.y+A.h/2-cv.height/2,   // smaller than its room: centred in it. Larger: no edge comes further in than the edge of the room
    hold=(c,m,room)=>{const slack=Math.max(0,half-room/2)/atlas.k+(half>room/2?6:0),mid=N/2-m/atlas.k;return Math.max(mid-slack,Math.min(mid+slack,c))};atlas.x=hold(atlas.x,mx,A.w);atlas.y=hold(atlas.y,my,A.h)}
const atlasToScreen=(x,y)=>[(x-atlas.x)*atlas.k+cv.width/2,(y-atlas.y)*atlas.k+cv.height/2];
const atlasToWorld=(px,py)=>({x:atlas.x+(px*devicePixelRatio-cv.width/2)/atlas.k,y:atlas.y+(py*devicePixelRatio-cv.height/2)/atlas.k});
function enterAtlas(x,y,k){atlas={x,y,k};atlasClamp();atlasKey='';S.sel=null;if(scoutMode){scoutMode=false}
  info('The world atlas: every realm you know, its lands and banners. Tap a banner or a realm. Zoom in, or use Locate, to go back to the map.')}
function leaveAtlas(x,y,s){atlas=null;atlasSync();cam.s=s?Math.min(S_MAX(),Math.max(mapMinS(),s)):Math.max(cv.width,cv.height)/(NV*.5);clamp();
  cam.x=x-cv.width/cam.s/2;cam.y=y*TILT-hAt(Math.max(0,Math.min(N-1,x)),Math.max(0,Math.min(N-1,y)))*HGT-cv.height/cam.s/2;clamp()}
// who holds each cell, for the province fill and the dashed borders (the same soft-territory pull as the map, argmax per cell)
// who holds each cell: the rule of Places.ownerAt (strongest pull, at least 1), added up place by place so that 160 places on 147,000 cells stay quick
function atlasOwners(){const own=new Array(N*N).fill(null),best=new Float32Array(N*N).fill(.9999),sum={};
  for(const p of S.places){const kd=Places.KINDS[p.kind];if(!kd||!kd.radius||p.owner==='neutral')continue;(sum[p.owner]=sum[p.owner]||[]).push([p,kd.radius])}
  const F=new Float32Array(N*N);for(const o in sum){F.fill(0);let a=N,b=N,c=0,d=0;for(const[p,r]of sum[o]){const e=Math.ceil(r*4),x0=Math.max(0,p.x-e|0),x1=Math.min(N-1,p.x+e|0),y0=Math.max(0,p.y-e|0),y1=Math.min(N-1,p.y+e|0);a=Math.min(a,x0);b=Math.min(b,y0);c=Math.max(c,x1);d=Math.max(d,y1);
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)F[y*N+x]+=Math.pow(r*r/Math.max(.25,(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y)),1.1)}
    for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){const i=y*N+x;if(F[i]>best[i]){best[i]=F[i];own[i]=o}}}
  return own}
const realmOf=o=>o==='you'?{name:'Your realm',color:OWNER_RGB.you}:kingOf(o)?{name:kingOf(o).name,color:kingOf(o).color}:o==='bandit'||o==='foe'?{name:'Outlaws',color:[120,70,60]}:{name:o,color:[160,160,160]};
// The chart itself (scribble.js holds the pen). `atlasBuild` paints the paper: bare where you have not been, washed with colour where you have, the wash
// soaking out into the paper at its edge. Shores, ripples, rivers, roads, borders and all the little drawings are pen lines, drawn on top at the
// sharpness of the screen, so they stay crisp however far you zoom in.
const WASH={ocean:[126,186,196],coast:[240,217,156],plains:[186,206,112],forest:[142,180,94],desert:[243,214,140],snow:[236,243,250],hills:[172,192,108],mountain:[186,172,140],river:[126,186,196],swamp:[122,164,130],badlands:[212,142,100],tundra:[200,216,220]};
let inked=null,chartInk=null,chartKey='';const chartCv=document.createElement('canvas');
function atlasInk(){if(inked)return inked;const P=Scribble,L=P.lay({N,biome:w.biome,names:T.NAMES,elev:w.elev,sea:w.sea,places:S.places,home:S.places[0],volcano:VOLC}),D=P.blur(L.D,N,1);
  return inked={art:L.out,shore:P.path(P.contour(w.elev,N,w.sea),110),ponds:P.path(P.contour(w.elev,N,w.sea),6,110),ripples:[1.9,3.7,5.9].map(v=>P.path(P.contour(D,N,v),40))}}
// what never changes on the chart: the grain of the paper, land or sea, how deep, and the light on the hills. Worked out once, a few rows at a time while nobody is waiting
let chartQ=null;function chartLand(){const n=N*AU*N*AU;return chartQ||(chartQ={row:0,tone:new Int8Array(n),soak:new Int8Array(n),shade:new Int8Array(n),kind:new Uint8Array(n),deep:new Uint8Array(n)})}
function chartRow(Q){const W=N*AU,py=Q.row++,v=(py+.5)/AU-.5;for(let px=0;px<W;px++){const o=py*W+px,u=(px+.5)/AU-.5,e=elevAt(u,v),sea=e<w.sea;
  Q.tone[o]=Math.round((((px*7+py*13)%11)/11*5-2.5+(vnoise(u*.045+3,v*.045)-.5)*20+(vnoise(u*.6,v*.6+9)-.5)*5)*6);Q.soak[o]=Math.round((vnoise(u*.7+5,v*.7)-.5)*.34*600);Q.shade[o]=Math.round((Math.max(-.09,Math.min(.09,(elevAt(u-1.5,v-1.5)-e)*.6))+(vnoise(u*.28+7,v*.28)-.5)*.16)*600);
  if(sea){Q.kind[o]=255;Q.deep[o]=Math.round(Math.min(1,(w.sea-e)/.12)*255)}else{const uw=u+(vnoise(u*1.7+11,v*1.7)-.5)*1.6,vw=v+(vnoise(u*1.7,v*1.7+37)-.5)*1.6;Q.kind[o]=w.biome[Math.min(N-1,Math.max(0,Math.round(vw)))*N+Math.min(N-1,Math.max(0,Math.round(uw)))]}}}
setTimeout(function ahead(){const Q=chartLand();if(Q.row>=N*AU)return;if(!battle&&!offer&&!contact&&!atlas&&performance.now()-map3Touch>700){const t=performance.now();while(Q.row<N*AU&&performance.now()-t<4)chartRow(Q)}setTimeout(ahead,40)},9000);
function atlasBuild(){const own=atlasOwners(),img=atx.createImageData(N*AU,N*AU),D=img.data,ex=(x,y)=>!fogOn||Fog.explored(FG,x,y),W=N*AU,V=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)V[y*N+x]=ex(x,y)?1:0;const F=Scribble.blur(V,N,2);
  const Q=chartLand();while(Q.row<W)chartRow(Q);
  for(let py=0;py<W;py++)for(let px=0;px<W;px++){const o=py*W+px,u=(px+.5)/AU-.5,v=(py+.5)/AU-.5,x0=Math.max(0,Math.min(N-2,Math.floor(u))),y0=Math.max(0,Math.min(N-2,Math.floor(v))),fx=Math.max(0,Math.min(1,u-x0)),fy=Math.max(0,Math.min(1,v-y0)),i0=y0*N+x0,w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy,
      f=F[i0]*w00+F[i0+1]*w10+F[i0+N]*w01+F[i0+N+1]*w11,sea=Q.kind[o]===255,g0=Q.tone[o]/6;
    let r=(sea?226:246)+g0,g=(sea?226:238)+g0,b=(sea?208:217)+g0*1.2,a=f<=0?0:f>=1?1:f+Q.soak[o]/600;a=a<=.36?0:a>=.56?1:(a-.36)/.2;
    if(a>0){const c=WASH[sea?'ocean':T.NAMES[Q.kind[o]]]||WASH.plains,sh=1+Q.shade[o]/600;
      let R=c[0]*sh,G=c[1]*sh,B=c[2]*sh;if(sea){const d=Q.deep[o]/255;R-=d*34;G-=d*26;B-=d*16}
      else{const ta=(TAl[i0]*w00+TAl[i0+1]*w10+TAl[i0+N]*w01+TAl[i0+N+1]*w11)*.8;if(ta>.01){R+=((TR[i0]*w00+TR[i0+1]*w10+TR[i0+N]*w01+TR[i0+N+1]*w11)-R)*ta;G+=((TGc[i0]*w00+TGc[i0+1]*w10+TGc[i0+N]*w01+TGc[i0+N+1]*w11)-G)*ta;B+=((TB[i0]*w00+TB[i0+1]*w10+TB[i0+N]*w01+TB[i0+N+1]*w11)-B)*ta}}
      const rim=1-.2*4*a*(1-a);r+=(R*rim-r)*a;g+=(G*rim-g)*a;b+=(B*rim-b)*a}
    const q=o*4;D[q]=r;D[q+1]=g;D[q+2]=b;D[q+3]=255}
  atx.putImageData(img,0,0);
  const rivers=new Path2D(),known=new Path2D(),run=(P,all,seen)=>{let on=false;P.forEach((q,i)=>{const X=q[0]/RES,Y=q[1]/RES;if(all)i?all.lineTo(X,Y):all.moveTo(X,Y);if(seen){if(ex(Math.max(0,Math.min(N-1,Math.floor(X))),Math.max(0,Math.min(N-1,Math.floor(Y))))){on?seen.lineTo(X,Y):seen.moveTo(X,Y);on=true}else on=false}})},roads=new Path2D();
  for(const ch of w.riverChains)run(chainPts(ch,.35),rivers,known);for(const t of GR.TRAILS)run(t.P,null,roads);
  const who=new Set();for(let i=0;i<N*N;i++)if(V[i]&&own[i])who.add(own[i]);const borders=[];
  for(const o of who){const I=new Float32Array(N*N);for(let i=0;i<N*N;i++)I[i]=own[i]===o?1:0;borders.push([Scribble.path(Scribble.contour(Scribble.blur(I,N,1),N,.5,(x,y)=>V[y*N+x])),realmOf(o).color])}
  chartInk={rivers,known,roads,borders,ex};chartKey=''}
function chartFrame(c,x,y,s,dpr){const b=7*dpr,g=3*dpr,ink='#4a3222',R=(q,lw,col)=>{c.lineWidth=lw;c.strokeStyle=col;c.strokeRect(x-q,y-q,s+2*q,s+2*q)};
  c.fillStyle='#f3e4bc';c.fillRect(x-b-g,y-b-g,s+2*(b+g),b+g);c.fillRect(x-b-g,y+s,s+2*(b+g),b+g);c.fillRect(x-b-g,y,b+g,s);c.fillRect(x+s,y,b+g,s);
  c.fillStyle='#8a3b26';const n=16;for(let i=0;i<n;i+=2){const q=x+s*i/n,t=y+s*i/n,l=s/n;c.fillRect(q,y-b+dpr,l,b-3*dpr);c.fillRect(q+l,y+s+2*dpr,l,b-3*dpr);c.fillRect(x-b+dpr,t+l,b-3*dpr,l);c.fillRect(x+s+2*dpr,t,b-3*dpr,l)}
  R(b+g,1.6*dpr,ink);R(b,.8*dpr,ink);R(0,1.4*dpr,ink)}
function chartTitle(c,x,y,fs,dpr){c.font='bold '+Math.round(fs*1.55)+'px Almendra,AscIcons,serif';c.textAlign='center';c.textBaseline='middle';const tw=c.measureText('The Realms').width/2+fs*1.1,h=fs*1.15,ink='#4a3222';c.lineWidth=1.5*dpr;c.strokeStyle=ink;c.lineJoin='round';
  for(const d of[-1,1]){c.fillStyle='#c9854f';c.beginPath();c.moveTo(x+d*(tw-fs*.5),y-h*.55);c.lineTo(x+d*(tw+fs*1.5),y-h*.35);c.lineTo(x+d*(tw+fs*.8),y+h*.42);c.lineTo(x+d*(tw+fs*1.5),y+h*1.25);c.lineTo(x+d*(tw-fs*.5),y+h*1.12);c.closePath();c.fill();c.stroke()}
  c.fillStyle='#fbf0d4';c.beginPath();c.moveTo(x-tw,y-h*.75);c.quadraticCurveTo(x,y-h*1.35,x+tw,y-h*.75);c.lineTo(x+tw,y+h*.95);c.quadraticCurveTo(x,y+h*.4,x-tw,y+h*.95);c.closePath();c.fill();c.stroke();c.fillStyle='#8a2f14';c.fillText('The Realms',x,y-h*.13)}
function drawChart(k,dpr,x0,y0){const c=chartCv.getContext('2d'),zoomed=k/atlasMinK(),I=atlasInk(),J=chartInk,S0=N*k;if(chartCv.width!==cv.width||chartCv.height!==cv.height){chartCv.width=cv.width;chartCv.height=cv.height}
  const g=c.createRadialGradient(cv.width/2,cv.height/2,0,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.7);g.addColorStop(0,'#ecdcb2');g.addColorStop(1,'#c39a62');c.fillStyle=g;c.fillRect(0,0,cv.width,cv.height);
  c.save();c.shadowColor='rgba(60,36,16,.6)';c.shadowBlur=18*dpr;c.fillStyle='#f3e4bc';c.fillRect(x0-9*dpr,y0-9*dpr,S0+18*dpr,S0+18*dpr);c.restore();
  c.save();c.beginPath();c.rect(x0,y0,S0,S0);c.clip();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(atlasCv,x0,y0,S0,S0);
  c.save();c.setTransform(k,0,0,k,x0,y0);c.lineCap=c.lineJoin='round';const line=(p,wd,col,dash)=>{c.lineWidth=wd*dpr/k;c.strokeStyle=col;c.setLineDash((dash||[]).map(d=>d*dpr/k));c.stroke(p)};
  I.ripples.forEach((p,i)=>line(p,.9-.15*i,'rgba(70,92,104,'+(.62-.17*i)+')'));line(I.shore,2.1,'rgba(74,58,44,.35)');line(I.shore,1.3,'#5a4634');line(I.ponds,1,'rgba(90,70,52,.8)');
  line(J.rivers,1.1,'rgba(92,104,112,.6)');line(J.known,1.9,'#4d93ad');if(zoomed>1.25)line(J.roads,1.5,'rgba(138,59,38,.75)',[.1,4]);
  for(const[p,col]of J.borders){line(p,4.2,'rgba('+col.join(',')+',.5)');line(p,1.4,'#7a2a1a',[5,4])}c.restore();c.setLineDash([]);
  const late=Math.max(0,Math.min(1,(zoomed-1.45)/.5)),shrink=Math.pow(zoomed,-.42),M=cv.width;
  for(const q of I.art){if(q.lv&&!late)continue;const seen=J.ex(Math.min(N-1,q.x|0),Math.max(0,Math.min(N-1,q.y-2|0)));if(q.wild&&seen)continue;const x=x0+q.x*k,y=y0+q.y*k,s=q.s*k*(q.lv?shrink*1.15:shrink);if(x<-s||x>M+s||y<-s||y>cv.height+s)continue;
    if(q.text){c.font='italic '+Math.round(Math.max(11*dpr,s))+'px Almendra,serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#6b5c4c';c.fillText(q.text,x,y);continue}
    c.globalAlpha=(q.soft?.42:seen||q.always?1:.86)*(q.lv?late:1);const A=Scribble.get(q.k,!!(seen||q.always),s,null,q.hand);if(q.flip){c.save();c.translate(x,y);c.scale(-1,1);c.drawImage(A,-s/2,-s*.87,s,s);c.restore()}else c.drawImage(A,x-s/2,y-s*.87,s,s)}
  c.globalAlpha=1;c.restore();chartFrame(c,x0,y0,S0,dpr);
  const top=atlasArea().y,fs=15*dpr;if(y0-top>fs*3){const ty=Math.max(top+fs*1.8,y0-fs*2.5);chartTitle(c,cv.width/2,ty,fs,dpr);const m=Math.min(46*dpr,y0-top-14*dpr);if(cv.width>300*dpr){c.globalAlpha=.8;c.drawImage(Scribble.get('moon',true,m),cv.width*.1-m*.3,ty-m*.55,m,m);c.save();c.translate(cv.width*.9+m*.3,ty-m*.55);c.scale(-1,1);c.drawImage(Scribble.get('moon',true,m),0,0,m,m);c.restore();c.globalAlpha=1}}}
function atlasMarks(){const out=[];
  for(const p of S.places){if(!seePlace(p)||p.kind==='den')continue;const seat=p.kind==='castle'&&p.owner==='you'&&p===S.places[0]||(p.kingdom&&kingOf(p.kingdom)&&kingOf(p.kingdom).capital&&kingOf(p.kingdom).capital.x===p.x&&kingOf(p.kingdom).capital.y===p.y);
    out.push({p,seat,label:seat?realmOf(p.owner==='you'?'you':p.kingdom).name:p.kind==='town'||p.kind==='hub'||p.kind==='fort'?p.name:''})}
  return out.sort((a,b)=>b.seat-a.seat||RANKS.indexOf(a.p.kind)-RANKS.indexOf(b.p.kind))}   // the ones that matter most first: they get the room for a name
const RANKS=['castle','town','hub','fort','village','camp'];
function drawAtlas(){atlasClamp();const k=atlas.k,dpr=devicePixelRatio;
  const key=FG.rev+':'+fogOn+':'+S.places.map(p=>p.owner).join('');if(key!==atlasKey){atlasKey=key;atlasBuild()}
  const[x0,y0]=atlasToScreen(0,0),look=[k,x0,y0,cv.width,cv.height,barY()].map(v=>v.toFixed(2)).join();if(look!==chartKey){chartKey=look;drawChart(k,dpr,x0,y0)}   // the chart is only drawn again when it moved
  ctx.drawImage(chartCv,0,0);
  // armies: yours always, foes only in sight
  for(const a of S.armies){if(a.in||a.owner!=='you'&&!seeFoe(a))continue;const[x,y]=atlasToScreen(a.x+.5,a.y+.5);const q=dpr*(a.owner==='you'?1.25:1);ctx.lineJoin='round';ctx.strokeStyle='#3f2a1a';ctx.lineWidth=1.4*dpr;ctx.fillStyle=a.owner==='you'?'#3f7be0':a.role==='caravan'?'#e0a93a':'#cf3f2e';ctx.beginPath();ctx.moveTo(x,y+3*q);ctx.lineTo(x,y-13*q);ctx.lineTo(x+11*q,y-9*q);ctx.lineTo(x,y-5*q);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(x,y+3*q,2.2*q,0,7);ctx.fill();ctx.stroke()}
  // places: a small keep or hut in the holder's colour; realm seats get a banner and a name plate
  const fs=Math.round(Math.max(11,Math.min(15,k/dpr*2.4))*dpr);ctx.font='600 '+fs+'px AscIcons,Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
  // names are written where there is room: realm seats first, then towns; towns, hubs and castles wait until you zoom in, so a phone is not buried in labels
  const zoomed=atlas.k/atlasMinK(),marks=atlasMarks().filter(m=>!BIGW||zoomed>=1.7||m.seat||m.p.id===atlasSel||(m.p.owner!=='neutral'&&m.p.kind!=='camp')||m.p.kind==='town'),   // zoomed right out: free villages, castles, markets and camps wait
    plates=[],showName=m=>m.label&&(m.seat||atlasSel===m.p.id||!BIGW||zoomed>(m.p.kind==='fort'?2.6:1.7));
  for(const m of marks.slice().reverse()){const p=m.p,[x,y]=atlasToScreen(p.x+.5,p.y+.5),m0x=x,R=realmOf(p.owner==='you'?'you':p.kingdom||p.owner),col=p.owner==='neutral'?'#b8b0a0':'rgb('+R.color.join(',')+')',sz=(m.seat?9:p.kind==='village'||p.kind==='camp'?BIGW&&zoomed<1.7?2.4:4:BIGW&&zoomed<1.7?4:6)*dpr;m.col=col;m.sz=sz;
    const art=m.seat?'seat':{castle:'fort',fort:'fort',town:'town',hub:'market',village:'hamlet',camp:'tent'}[p.kind]||'hamlet',S1=sz*(m.seat?4.6:4);ctx.save();ctx.shadowColor='#fbf3df';ctx.shadowBlur=5*dpr;const A=Scribble.get(art,true,S1,col);ctx.drawImage(A,x-S1/2,y+sz*.7-S1*.87,S1,S1);ctx.drawImage(A,x-S1/2,y+sz*.7-S1*.87,S1,S1);ctx.restore();
    m.sx=x;m.sy=y}
  for(const m of marks){const p=m.p,x0=m.sx,y=m.sy,sz=m.sz,m0x=x0;if(m.sx==null)continue;
    if(showName(m)){const tw=ctx.measureText(m.label).width+10*dpr,x=Math.max(tw/2+2*dpr,Math.min(cv.width-tw/2-2*dpr,m0x)),hits=l=>plates.some(q=>q[0]<x+tw/2+2&&q[2]>x-tw/2-2&&q[1]<l+fs*.65+2&&q[3]>l-fs*.65-2);let ly=y+sz*1.4+fs*.7;   // the name goes under the mark, or above it when that spot is taken
      if(hits(ly)){const up=y-sz*(m.seat?2.5:1)-fs*.8;if(!hits(up))ly=up;else if(atlasSel!==p.id)continue}plates.push([x-tw/2,ly-fs*.65,x+tw/2,ly+fs*.65]);ctx.fillStyle=atlasSel===p.id?'#8a2f14':'rgba(251,240,212,.95)';ctx.fillRect(x-tw/2,ly-fs*.65,tw,fs*1.3);ctx.strokeStyle=atlasSel===p.id?'#4a1c0c':'#8a6a48';ctx.lineWidth=1*dpr;ctx.strokeRect(x-tw/2,ly-fs*.65,tw,fs*1.3);ctx.fillStyle=atlasSel===p.id?'#fff6dc':'#4a3222';ctx.fillText(m.label,x,ly)}}
  window.__plates=plates}   // for the overlap test
function atlasTap(px,py){const sx=px*devicePixelRatio,sy=py*devicePixelRatio;let best=null,bd=26*devicePixelRatio;
  for(const m of atlasMarks()){const[x,y]=atlasToScreen(m.p.x+.5,m.p.y+.5),d=Math.hypot(x-sx,y-sy);if(d<bd){bd=d;best=m.p}}
  if(best){atlasSel=best.id;const o=best.owner==='you'?'you':best.kingdom||best.owner,R=realmOf(o),held=S.places.filter(q=>(q.owner==='you'?'you':q.kingdom||q.owner)===o).length;
    if(window.SendArmy)SendArmy.atlas(best);info(best.name+(best.owner==='neutral'?' (free, nobody holds it)':' ('+R.name+(o==='you'||o==='bandit'||o==='foe'?'':', holds '+held+' places')+')')+'. Tap Locate to zoom in on it.');atlasPanelSync();return}
  const wp=atlasToWorld(px,py);if(wp.x<0||wp.y<0||wp.x>=N||wp.y>=N){info('The sea. Zoom in, or tap Fit World to see every realm.');return}
  if(fogOn&&!Fog.explored(FG,wp.x,wp.y)){info('Unexplored land. Send an army or scouts to see it.');return}
  const o=Places.ownerAt(S.places,wp.x,wp.y);info(o?'Land of '+realmOf(o).name+'.':'Free land: no realm holds it.')}
// the legend and buttons (only in the atlas): realm picker + Locate, Fit World, Capital
const atlasUI=document.createElement('div');atlasUI.id='atlasUI';atlasUI.style.cssText='position:fixed;z-index:8;display:none;right:10px;padding:8px;border-radius:12px;background:rgba(251,240,212,0.93);border:2px solid #8a6a48;color:#4a3222;font:14px AscIcons,system-ui;max-width:min(300px,calc(100vw - 20px));box-sizing:border-box';
atlasUI.innerHTML='<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><select id="atlasRealm" aria-label="Realms and places" style="flex:1 1 140px;min-width:0;width:140px;min-height:40px;border-radius:8px;background:#fbf0d4;color:#4a3222;border:1px solid #8a6a48;font:14px AscIcons,system-ui"></select><button id="atlasLocate" style="min-height:40px;padding:6px 12px;border-radius:8px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font:600 14px AscIcons,system-ui">Locate</button></div><div style="display:flex;gap:6px;margin-top:6px"><button id="atlasFit" style="flex:1;min-height:40px;border-radius:8px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font:600 14px AscIcons,system-ui">Fit World</button><button id="atlasCap" style="flex:1;min-height:40px;border-radius:8px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font:600 14px AscIcons,system-ui">Capital</button></div>';
document.body.append(atlasUI);
function atlasPanelSync(){const sel=$('atlasRealm'),opts=[];
  for(const m of atlasMarks())if(m.seat||m.p.kind==='town'||m.p.kind==='hub')opts.push([m.p.id,(m.seat?'\u2691 ':'')+(m.label||m.p.name)+(m.seat&&m.p.owner!=='you'?' \u00b7 '+m.p.name:'')]);
  for(const k of S.kingdoms.kingdoms)if(!knownKingdom(k))opts.push(['',k.fallen?'A fallen kingdom':'An unknown kingdom']);
  const html=opts.map(([v,t])=>'<option value="'+v+'"'+(v===''?' disabled':'')+(v&&v===atlasSel?' selected':'')+'>'+t.replace(/</g,'&lt;')+'</option>').join('');if(sel.innerHTML!==html)sel.innerHTML=html;if(!atlasSel&&opts[0])atlasSel=opts[0][0]}
$('atlasRealm').addEventListener('change',e=>{atlasSel=e.target.value;const p=S.places.find(q=>q.id===atlasSel);if(p){atlas.x=p.x+.5;atlas.y=p.y+.5;atlasClamp()}});
$('atlasLocate').addEventListener('click',()=>{const p=S.places.find(q=>q.id===atlasSel)||S.places[0];leaveAtlas(p.x+.5,p.y+.5,null);info(p.name+'.')});
$('atlasFit').addEventListener('click',()=>{if(atlas)atlasFit()});
$('atlasCap').addEventListener('click',()=>{const c=S.places[0];leaveAtlas(c.x+.5,c.y+.5,null);info((c.homeName||'Your castle')+'.')});
function atlasSync(){const on=!!atlas;atlasUI.style.display=on?'block':'none';if(!on)return;
  const wide=innerWidth>innerHeight*1.2&&innerWidth>=700;   // wide screens: legend top right beside the chart; phones: a strip above the info bar
  if(wide){atlasUI.style.top=(barY()+8)+'px';atlasUI.style.bottom='';atlasUI.style.left='';atlasUI.style.width=''}else{atlasUI.style.top='';atlasUI.style.bottom=(innerHeight-$('info').getBoundingClientRect().top+8)+'px';atlasUI.style.left='10px';atlasUI.style.width='calc(100vw - 20px)';atlasUI.style.maxWidth='none'}
  atlasPanelSync()}

// water glints (7z-7): little star sparkles that twinkle on the sea, lakes and rivers. Sampled once from the baked water mask and
// the smoothed river courses; each one flashes briefly on its own rhythm (a sharp power of a sine), so the water never twinkles in step.
let GLINTS=null;
function buildGlints(){const G=[],R=T.rng(w.seed*53+11),DENS=(N/192)*(N/192);
  for(let n=0;n<40000*DENS&&G.length<4000*DENS;n++){const gx=(Math.floor(R()*N*RES)+.5)/RES,gy=(Math.floor(R()*N*RES)+.5)/RES;if(GR.waterAt(gx,gy))G.push({x:gx,y:gy,h:0,ph:R(),sp:.35+R()*.5,s:.7+R()*.6})}
  for(const ch of w.riverChains){const P=chainPts(ch,.35);for(let i=0;i<P.length;i+=4){const x=P[i][0]/RES+(R()-.5)*.6,y=P[i][1]/RES+(R()-.5)*.6;G.push({x,y,h:GR.rawAt(x,y),ph:R(),sp:.5+R()*.6,s:.55+R()*.4})}}
  return G}
// ---- 7z-10 waterfalls and rock stairs on the sheer plateau walls (live-drawn, few, hidden by the mist like the glints)
let FALLS=null;
function buildFalls(){const F=[],ST=[],R=T.rng(w.seed*61+17),ph=GR.plateauAt;
  const avoid=S.places.concat(S.sites||[],S.nodes||[]);
  const clear=(x,y,d)=>!avoid.some(p=>Math.hypot(p.x-x,p.y-y)<d)&&!(VOLC&&volcAt(x,y)<1.6)&&!(CANY.length&&GR.canyonAt(x,y)<1.6);
  const C=[];   // sheer south-facing walls: a high top, a dry foot two cells lower, wall at least 3 cells wide
  for(let y=3;y<N-5;y++)for(let x=3;x<N-3;x++){const cx=x+.5,cy=y+.5;if(ph(cx,cy)<.2||ph(cx-1,cy)<.2||ph(cx+1,cy)<.2||ph(cx,cy+1.8)>.03||ph(cx-1,cy+1.8)>.03||ph(cx+1,cy+1.8)>.03)continue;
    let ry=cy;while(ry<cy+2&&ph(cx,ry)>.2)ry+=.05;let fy=ry;while(fy<cy+3&&ph(cx,fy)>.01)fy+=.05;if(fy-ry>1.6||fy-ry<.1)continue;
    if(w.river[Math.min(N-1,Math.floor(fy+.5))*N+x]||GR.waterAt(cx,fy+.4))continue;
    let wd=99,wx=0,wy=0;for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=N||Y>=N)continue;if(w.river[Y*N+X]||T.NAMES[w.biome[Y*N+X]]==='ocean'){const d=Math.hypot(i,j);if(d<wd){wd=d;wx=X+.5;wy=Y+.5}}}
    C.push({x:cx,rim:ry,foot:fy,wd,wx,wy,hh:GR.rawAt(cx,ry)-GR.rawAt(cx,fy)})}
  C.sort((a,b)=>a.wd-b.wd+R()*3);const take=(list,max,gap,fn)=>{for(const c of C){if(list.length>=max)break;if(!fn(c))continue;if(list.some(f=>Math.hypot(f.x-c.x,f.rim-c.rim)<gap))continue;if(F.some(f=>Math.hypot(f.x-c.x,f.rim-c.rim)<5)||ST.some(f=>Math.hypot(f.x-c.x,f.rim-c.rim)<5))continue;list.push(c)}};
  take(F,7,14,c=>c.wd<10&&c.hh>.05&&clear(c.x,c.foot,4));                      // falls need water within 10 cells to feed them
  take(ST,7,12,c=>clear(c.x,c.foot,2.2)&&avoid.some(p=>p.kind&&Math.hypot(p.x-c.x,p.y-c.foot)<16));   // stairs where people live
  return{F,ST,C}}
function drawFalls(u){if(!FALLS)FALLS=buildFalls();const tm=performance.now()/1000,P=(x,y)=>[(x-cam.x)*cam.s,(y*TILT-hAt(x,y)*HGT-cam.y)*cam.s];ctx.save();ctx.lineCap='round';
  for(const f of FALLS.F){const[tx,ty]=P(f.x,f.rim+.05),[bx,by]=P(f.x,f.foot+.12),[sx,sy]=P(f.wx,f.wy);if(Math.max(tx,bx,sx)<-40||Math.min(tx,bx,sx)>cv.width+40||Math.max(ty,by)<-40||Math.min(ty,sy)>cv.height+40)continue;
    const wd=u*.8,len=by-ty;if(len<3)continue;
    {const sg=f.wx>f.x?1:-1,[fx0,fy0]=P(f.x-sg*1.5,f.rim-.9),[fx1,fy1]=P(f.x-sg*.6,f.rim-.35);ctx.strokeStyle='rgba(110,186,214,.8)';ctx.lineWidth=Math.max(1.5,u*.22);ctx.beginPath();ctx.moveTo(fx0,fy0);ctx.quadraticCurveTo(fx1,fy1+u*.1,tx,ty);ctx.stroke()}   // a short brook runs to the rim
    const g=ctx.createLinearGradient(0,ty,0,by);g.addColorStop(0,'rgba(120,196,222,.9)');g.addColorStop(.5,'rgba(176,226,240,.88)');g.addColorStop(1,'rgba(236,250,254,.9)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(tx-wd*.4,ty);ctx.lineTo(tx+wd*.4,ty);ctx.lineTo(tx+wd*.55,by);ctx.lineTo(tx-wd*.55,by);ctx.closePath();ctx.fill();   // the sheet widens as it falls
    ctx.lineWidth=Math.max(1,u*.05);for(let k=0;k<6;k++){const xx=tx-wd*.4+wd*.8*(k+.5)/6,ph0=(tm*(.9+k%3*.25)+k*.37)%1;ctx.strokeStyle='rgba(255,255,255,'+(.55+.3*Math.sin(k*2+tm*3)).toFixed(2)+')';ctx.beginPath();const y1=ty+len*ph0,y2=Math.min(by,y1+len*.35);ctx.moveTo(xx,y1);ctx.lineTo(xx+Math.sin(k)*u*.02,y2);ctx.stroke()}   // streaks fall
    ctx.fillStyle='rgba(80,160,190,.55)';ctx.beginPath();ctx.ellipse(bx,by+u*.05,wd*1.05,u*.2,0,0,7);ctx.fill();                                              // plunge pool
    for(let k=0;k<5;k++){const a=(tm*.7+k/5)%1;ctx.fillStyle='rgba(255,255,255,'+(.5*(1-a)).toFixed(2)+')';ctx.beginPath();ctx.arc(bx+(k-2)*wd*.22,by-a*u*.5,u*(.1+.16*a),0,7);ctx.fill()}}   // mist rises
  for(const f of FALLS.ST){const[tx,ty]=P(f.x,f.rim),[bx,by]=P(f.x,f.foot+.1),h=by-ty;if(tx<-60||tx>cv.width+60||by<-20||ty>cv.height+20||h<4)continue;
    const n=Math.max(4,Math.round(h/(u*.11))),sw=u*.62,dx=u*.5;for(let i=0;i<n;i++){const t=i/n,x=tx-dx/2+dx*t-sw/2,y=ty+h*t,sh=h/n;
      ctx.fillStyle='#7a7467';ctx.fillRect(x,y+sh*.45,sw,sh*.6);ctx.fillStyle='#c4bdac';ctx.fillRect(x,y,sw,sh*.5);ctx.fillStyle='rgba(255,255,240,.35)';ctx.fillRect(x,y,sw,Math.max(1,sh*.1));ctx.fillStyle='rgba(40,36,28,.35)';ctx.fillRect(x,y+sh*.9,sw,Math.max(1,sh*.12))}   // tread, riser, lit edge, shadow
    ctx.fillStyle='rgba(176,138,84,.7)';ctx.beginPath();ctx.ellipse(tx-dx/2,ty-u*.04,sw*.7,u*.1,0,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(tx+dx/2,by+u*.03,sw*.7,u*.1,0,0,7);ctx.fill()}   // trodden dirt at both ends
  ctx.restore()}
function drawGlints(u){if(!GLINTS)GLINTS=buildGlints();const tm=performance.now()/1000,sz=Math.max(1.5,u*.16);ctx.save();ctx.lineCap='round';
  for(const g of GLINTS){const x=(g.x-cam.x)*cam.s,y=(g.y*TILT-g.h*HGT-cam.y)*cam.s;if(x<-8||y<-8||x>cv.width+8||y>cv.height+8)continue;
    const a=Math.pow(Math.max(0,Math.sin(tm*g.sp*2+g.ph*6.283)),10);if(a<.06)continue;
    const r=sz*g.s*(.6+.4*a);ctx.strokeStyle='rgba(255,255,250,'+(a*.9).toFixed(3)+')';ctx.lineWidth=Math.max(1,r*.28);ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r*.7);ctx.lineTo(x,y+r*.7);ctx.stroke()}
  ctx.restore()}
// how much autumn and winter to show; snow lies in the north of the world
function looks3(y){if(!window.Court)return{};const p=Court.seasonAt(S.time),e=(a,b)=>Math.max(0,Math.min(1,(p-a)/(b-a))),winter=p<.06?(S.time>=Court.YEAR?1-p/.06:0):e(.74,.8),autumn=e(.48,.56)*(1-e(.76,.82));return{autumn,winter,snow:y==null?0:winter*Math.max(0,Math.min(1,(.62-y/N)/.18))}}
const colOf=o=>OWNER_RGB[o]||(o==='neutral'?[176,168,148]:[150,120,110]);
// ---- the 3D map: hand it what may be seen, then write the names, counts and routes on top
function map3Start(){if(flatMap||!window.World3D||World3D.state()!=='none')return;const M=N+1,H=new Float32Array(M*M),line=L=>L.map(r=>Array.from(r.P,p=>[p[0]/RES,p[1]/RES]));for(let y=0;y<M;y++)for(let x=0;x<M;x++)H[y*M+x]=GR.coarseH(x,y);
  World3D.start({N,H,biome:Uint8Array.from(w.biome),names:T.NAMES,rivers:line(GR.RIVERS),trails:line(GR.TRAILS),volcano:VOLC?{x:VOLC.x,y:VOLC.y,r:VOLC.r}:null,places:S.places.concat(S.sites||[],S.nodes||[]).map(p=>({x:p.x,y:p.y,kind:p.kind||'ruin',big:!!(p.capitalOf||p===S.places[0])}))},ok=>{if(!ok||flatMap)return;const u=World3D.smax(cv.height)*13/26,c=toMid();if(cam.s<u){cam.s=u;cam.x=c.x-cv.width/cam.s/2;cam.y=c.y*TILT-cv.height/cam.s/2;clamp()}fogDirty=true;fogBuild();if(frameLater){const[a,b]=frameLater;frameLater=null;frameBoth(a,b)}})}
const toMid=()=>({x:cam.x+cv.width/cam.s/2,y:(cam.y+cv.height/cam.s/2)/TILT});
let map3Own='',map3Touch=0;addEventListener('pointerdown',()=>{map3Touch=performance.now()},true);addEventListener('pointermove',()=>{map3Touch=performance.now()},true);addEventListener('wheel',()=>{map3Touch=performance.now()},true);
const WILD_EMP={vellmark:1,emberfell:1};
// after an order the view goes with the army, close enough to see the men, until you move the map yourself
let chase=null;const chaseOff=()=>{chase=null};
// The view keeps the player's own zoom and glides after the army he sent (owner, 2026-12-22): it starts from rest, never jumps, and stays still while the army is near the middle.
// a smooth trip of the eye to a place, at the zoom the player has; a finger on the map ends it
let glide=null;function glideTo(p){if(!W3())return centerOn(p);chase=null;const c=toMid();glide={x:c.x,y:c.y,X:p.x+.5,Y:p.y+.5,t:performance.now(),ms:Math.min(1100,500+Math.hypot(p.x-c.x,p.y-c.y)*14)}}
function chaseStep(now){if(glide){if(ptrs.size||inside||battle||atlas)glide=null;else{const g=glide,k=Math.min(1,(now-g.t)/g.ms),e=k*k*(3-2*k);cam.x=g.x+(g.X-g.x)*e-cv.width/cam.s/2;cam.y=(g.y+(g.Y-g.y)*e)*TILT-cv.height/cam.s/2;clamp();if(k>=1)glide=null}}
  const dt=Math.min(.12,(now-(chaseStep.t||now))/1000);chaseStep.t=now;if(!chase||inside||battle||atlas||ptrs.size||!dt)return;const a=S.armies.find(q=>q.id===chase.id);if(!a||a.in){chase=null;return}
  const c=toMid(),h=a.heading||{x:0,y:0},l=Math.hypot(h.x,h.y)||1,go=a.path&&a.prog&&!a.prog.done,v=chase.v||(chase.v=[0,0]),span=cv.width/cam.s,lead=go?span*.07:0,gx=a.x+.5+h.x/l*lead-c.x,gy=a.y+.5+h.y/l*lead+span*.04-c.y,g=Math.hypot(gx,gy),f=g?Math.max(0,1-span*.07/g):0,w=2/1.1,q=w*dt,e=1/(1+q+.48*q*q+.235*q*q*q);
  const step=(to,k)=>{const n=-to,t=(v[k]+w*n)*dt;v[k]=(v[k]-w*t)*e;return to+(n+t)*e},x=c.x+step(gx*f,0),y=c.y+step(gy*f,1);cam.x=x-cv.width/cam.s/2;cam.y=y*TILT-cv.height/cam.s/2;clamp();if(!go&&now-chase.t>2500&&Math.hypot(v[0],v[1])<span*.002)chase=null}
function drawMap3(){const now=performance.now(),marching=S.armies.some(a=>a.owner==='you'&&a.path&&a.prog&&!a.prog.done);chaseStep(now);if(!marching&&!chase&&now-map3Touch>4000&&(drawMap3.odd=!drawMap3.odd)&&!drawMap3.was)return;drawMap3.was=false;
  const ok=now-(drawMap3.own||-1e9)>200?(drawMap3.own=now,S.places.map(p=>p.owner).join()+S.kingdoms.kingdoms.map(k=>k.id+k.color).join()):map3Own;if(ok!==map3Own){map3Own=ok;World3D.owners(atlasOwners(),o=>o==='bandit'||o==='foe'?null:OWNER_RGB[o])}
  if(fogOn!==drawMap3.fog){drawMap3.fog=fogOn;World3D.mist(FAs,fogOn)}
  let P=drawMap3.P;if(!P||now-drawMap3.at>200||drawMap3.f2!==fogOn){drawMap3.at=now;drawMap3.f2=fogOn;P=drawMap3.P=[];const add=(o,kind)=>P.push({x:o.x+.5,y:o.y+.5,kind,big:!!(o.capitalOf||o===S.places[0]),col:kind==='camp'?[122,48,48]:colOf(o.owner==='you'?'you':o.kingdom||o.owner||'neutral')});for(const p of S.places)if(seePlace(p))add(p,p.kind);for(const r of S.sites||[])if(known(r.x,r.y))add(r,'ruin');for(const r of S.nodes||[])if(known(r.x,r.y))add(r,r.kind);drawMap3.key=P.map(p=>p.kind[0]+p.x+','+p.y+p.col).join('|')}
  const A=[];for(const a of S.armies){if(a.in||a.owner==='foe'&&!seeFoe(a))continue;const h=a.heading||{x:a.owner==='you'?.6:-.6,y:.8},tot=a.troops?Object.values(a.troops).reduce((n,v)=>n+v,0):0;A.push({id:a.id,wild:a.owner!=='you'&&(a.role!=='kingdom'||WILD_EMP[(kingOf(a.kid)||{}).empire]),fight:contact&&(contact.me===a||contact.foe===a)||offer&&(offer.me===a||offer.foe===a),x:a.x+.5,y:a.y+.5,n:a.count,kind:a.role==='caravan'?'caravan':a.beast?'beast':'army',beast:a.beast,cav:tot?(a.troops.cavalry||0)/tot:.2,hx:h.x,hy:h.y,moving:!!(a.path&&a.prog&&!a.prog.done),hero:a.owner==='you'&&a.role!=='caravan'?(cm=>cm?cm.champ||(cm.id===K.playerLordId?'me':''):'')(commanderOf(a)):'',col:a.owner==='you'?OWNER_RGB.you:a.role==='caravan'?[200,150,60]:a.role==='kingdom'?colOf(a.kid):[150,52,48]})}
  for(const sc of S.scouts.list)A.push({id:'scout'+sc.id,x:sc.x+.5,y:sc.y+.5,n:2,kind:'scout',cav:1,hx:(sc.to&&sc.phase==='out'?sc.to.x-sc.x:-1),hy:(sc.to&&sc.phase==='out'?sc.to.y-sc.y:.5),moving:true,col:OWNER_RGB.you});
  const me=S.armies.find(a=>a.id===S.selected);if(!World3D.draw({...looks3(),part:window.Court?Court.seasonAt(S.time):.3,home:S.places[0]&&S.places[0].owner==='you'?S.places[0]:null,cam,W:cv.width,H:cv.height,time:S.time,places:P,placeKey:drawMap3.key,armies:A,sel:me&&{x:me.x+.5,y:me.y+.5},live:now-map3Touch<2000}))return false;
  // names stay as they are while nothing moves: a fresh look four times a second is plenty then
  const key=cam.x+','+cam.y+','+cam.s+','+cv.width+','+cv.height+','+S.selected+(drag?'d':''),still=key===drawMap3.cam&&!contact&&!offer&&!S.scouts.list.length&&!A.some(a=>a.moving&&Math.hypot(a.x-World3D.view.x,a.y-World3D.view.z)<World3D.view.d*1.3+6)&&!S.places.some(burning);if(still&&now-drawMap3.names<240)return true;drawMap3.cam=key;drawMap3.names=now;
  ctx.clearRect(0,0,cv.width,cv.height);labels3();return true}
// a place that was stormed or set on fire burns for two minutes and smokes for ten
function mapFire(p,t){const Z=World3D.size(),a=World3D.toScreen(p.x+.5,p.y+.5,cv.width,cv.height,Z*.5),b=World3D.toScreen(p.x+.5,p.y+.5,cv.width,cv.height,Z*2.2),u=Math.abs(a[1]-b[1]);if(a[0]<-90||a[1]<-90||a[0]>cv.width+90||a[1]>cv.height+90||u<3)return;const age=S.time-p.burntAt,hot=Math.max(0,Math.min(1,(140-age)/30)),thin=Math.min(1,(BURN-age)/120);
  ctx.save();for(let i=0;i<7;i++){const v=(t*.16+i/7)%1,r=u*(.16+v*.42);ctx.globalAlpha=.42*(1-v)*thin*Math.min(1,v*6);ctx.fillStyle=hot>.3?'#4a4038':'#7d746a';ctx.beginPath();ctx.arc(a[0]+Math.sin(i*9+t*.6)*u*.14+v*u*.7+(i%3-1)*u*.3,a[1]-u*.45-v*u*2,r,0,7);ctx.fill()}
  ctx.globalAlpha=1;if(hot>0){const g=ctx.createRadialGradient(a[0],a[1],0,a[0],a[1],u*1.5);g.addColorStop(0,'rgba(255,150,40,'+.5*hot+')');g.addColorStop(1,'rgba(255,120,20,0)');ctx.fillStyle=g;ctx.fillRect(a[0]-u*1.5,a[1]-u*1.5,u*3,u*3);
    for(let i=0;i<6;i++){const x=a[0]+[-.62,-.28,.05,.4,.68,-.05][i]*u,y=a[1]+[.08,-.3,.12,-.22,.05,-.5][i]*u,h=u*(.62+.16*Math.sin(t*9+i*2.1))*hot,q=h*.34;for(const[f,c]of[[1,'#e8501a'],[.68,'#ff9a2a'],[.36,'#ffe58a']]){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x+Math.sin(t*7+i)*q*.5*f,y-h*f);ctx.quadraticCurveTo(x+q*1.5*f,y-h*.28*f,x,y+q*.25*f);ctx.quadraticCurveTo(x-q*1.5*f,y-h*.28*f,x+Math.sin(t*7+i)*q*.5*f,y-h*f);ctx.fill()}}}
  ctx.restore()}
// the name plates on the map can be tapped like the place itself
let labelBoxes=[];const labelAt=(cx,cy)=>{if(!W3())return null;const k=devicePixelRatio,x=cx*k,y=cy*k,b=labelBoxes.find(b=>x>=b[0]&&x<=b[0]+b[2]&&y>=b[1]-4*k&&y<=b[1]+b[3]+6*k);return b?{x:b[4].x,y:b[4].y}:null};
// friend or foe by shape too, not only by colour: foes carry a pointed badge and a diamond
const hostile=id=>{const o=kingOf(id);return !!o&&!o.fallen&&Kingdoms.statusOf(o)==='War'};
function labels3(){labelBoxes=[];{const t=performance.now()/1000;for(const p of S.places)if(burning(p)&&seePlace(p))mapFire(p,t)}const k=devicePixelRatio,d=World3D.view.d,took=[],free=(x,y,w2,h2)=>!took.some(r=>Math.abs(r[0]-x)<(r[2]+w2)/2&&Math.abs(r[1]-y)<(r[3]+h2)/2),off=(x,y)=>x<-60*k||y<-40*k||x>cv.width+60*k||y>cv.height+40*k,css=c=>'rgb('+c.join(',')+')',rr=(x,y,w2,h2,r)=>{ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w2,h2,r):ctx.rect(x,y,w2,h2)};
  for(const a of S.armies)if(a.owner==='you'&&a.path&&a.prog&&!a.prog.done)arrow(a);if(S.sel&&S.sel.pts)arrowPts(S.sel.pts);else if(window.SendArmy&&SendArmy.route)arrowPts(SendArmy.route);if(window.TradeUI)TradeUI.draw(ctx,(x,y)=>toScreen(x,y),d>170);if(window.WildsUI)WildsUI.draw(ctx,(x,y)=>toScreen(x,y),d>95);
  // armies first: their numbers matter most
  for(const a of S.armies){if(a.in||a.owner==='foe'&&!seeFoe(a)||a.role==='caravan'&&d>90)continue;const q=World3D.toScreen(a.x+.5,a.y+.5,cv.width,cv.height,World3D.size()*2.2),x=q[0],y=q[1]-6*k;if(off(x,y))continue;const you=a.owner==='you',col=you||a.trade&&a.role==='caravan'?'#2f62c4':a.role==='caravan'?'#a8761e':a.role==='kingdom'&&OWNER_RGB[a.kid]?css(OWNER_RGB[a.kid]):'#a3302a',t=(a.role==='patrol'&&!a.beast?'\u2694 ':a.trade?'\u{1F6D2} ':'')+a.count;ctx.font='bold '+13*k+'px AscIcons,system-ui';const wd=Math.max(30*k,ctx.measureText(t).width+14*k);ctx.fillStyle=col;ctx.strokeStyle=S.selected===a.id?'#ffe08a':'#fff';ctx.lineWidth=(S.selected===a.id?3:1.6)*k;if(!you&&a.role!=='caravan'&&!(a.kid&&hostile(a.kid)===false)){const l=x-wd/2,z=x+wd/2,o=y-20*k,e=5*k;ctx.lineJoin='miter';ctx.beginPath();ctx.moveTo(l-e,o+10*k);ctx.lineTo(l+3*k,o);ctx.lineTo(z-3*k,o);ctx.lineTo(z+e,o+10*k);ctx.lineTo(z-3*k,o+20*k);ctx.lineTo(l+3*k,o+20*k);ctx.closePath()}else rr(x-wd/2,y-20*k,wd,20*k,10*k);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(t,x,y-5.5*k);took.push([x,y-10*k,wd,22*k]);
    const lab=a.slow>0?'slowed':a.role==='kingdom'&&a.lordName?RivalLords.firstName(a.lordName):you&&S.armies.filter(z=>z.owner==='you').length>1?ArmyManage.cleanName(a.name)||(commanderOf(a)?ArmyManage.given(commanderOf(a).name):'no commander'):'';if(lab&&d<120){ctx.font='bold '+11*k+'px AscIcons,system-ui';ctx.lineWidth=3.4*k;ctx.lineJoin='round';ctx.strokeStyle='rgba(253,246,227,.95)';ctx.strokeText(lab,x,y-25*k);ctx.fillStyle=you?'#24509c':'#a3241c';ctx.fillText(lab,x,y-25*k);took.push([x,y-29*k,ctx.measureText(lab).width,14*k])}}
  const rank=p=>(p.owner==='you'?0:p.capitalOf?1:p.kind==='castle'||p.kind==='town'?2:p.kind==='hub'||p.kind==='fort'?3:p.owner!=='neutral'&&p.kingdom?4:p.kind==='village'?5:6),L=S.places.filter(seePlace).map(p=>({p,r:rank(p)})).concat((S.sites||[]).concat(S.nodes||[]).filter(r=>known(r.x,r.y)).map(p=>({p,r:p.kind==='iron'||p.kind==='harbor'?5:6}))).filter(o=>d<75||o.r<(d<115?6:d<160?4:3)).sort((a,b)=>a.r-b.r);
  for(const{p,r}of L){const q=World3D.toScreen(p.x+.5,p.y+.5+World3D.size()*(p.capitalOf||p===S.places[0]?2.9:2),cv.width,cv.height),x=q[0],y=q[1]+9*k;if(off(x,y))continue;const den=p.kind==='den',site=p.searched!=null||p.kind==='ruin'||!('garrison'in p)&&p.kind!=='iron'&&p.kind!=='harbor',g=Math.round(p.garrison||0),t2=d>95&&r>1?'':den?(g>=1?'pack '+g+' \u00b7 tier '+p.tier:'cleared'):p.kind==='iron'||p.kind==='harbor'?(p.owner==='you'?'yours':'tier '+p.tier):site?(p.searched?'searched':'unsearched'):(p.unrest>0?'unrest \u00b7 ':'')+'garrison '+g+(insideCount(p)?' \u00b7 \u2694 '+insideCount(p):'')+(window.Lands&&window.CourtUI&&(p.kind==='village'||p.kind==='town'||p.kind==='hub'||p.kind==='fort')?' '+((Lands.work(p,CourtUI.biomeOf(p))||{}).icon||''):'');
    ctx.font='bold '+(r<2?15:13.5)*k+'px Almendra,AscIcons,system-ui';const w1=ctx.measureText(p.name).width;ctx.font=11.5*k+'px AscIcons,system-ui';const w2=t2?ctx.measureText(t2).width:0,wd=Math.max(w1+14*k,w2)+14*k,h2=(t2?31:19)*k;if(!free(x,y+h2/2,wd,h2))continue;labelBoxes.push([x-wd/2,y,wd,h2,p]);took.push([x,y+h2/2,wd+4*k,h2+2*k]);ctx.fillStyle='rgba(251,240,212,.95)';rr(x-wd/2,y,wd,h2,8*k);ctx.fill();ctx.strokeStyle=p.owner==='you'?'#2f62c4':'#8a6a48';ctx.lineWidth=1.5*k;ctx.stroke()
    ctx.font='bold '+(r<2?15:13.5)*k+'px Almendra,AscIcons,system-ui';ctx.textAlign='center';ctx.fillStyle=site&&p.searched?'#9a8462':'#4a3222';ctx.fillText(p.name,x+6*k,y+14*k);ctx.fillStyle=den?'#7fae5a':site?'#b9ae92':p.kind==='camp'?'#a3302a':css(colOf(p.owner==='you'?'you':p.kingdom||p.owner||'neutral'));ctx.beginPath();{const dx=x-w1/2-2*k,dy=y+9.8*k,e=5.4*k;if(p.kind==='camp'||p.owner!=='you'&&p.kingdom&&hostile(p.kingdom)){ctx.moveTo(dx,dy-e);ctx.lineTo(dx+e,dy);ctx.lineTo(dx,dy+e);ctx.lineTo(dx-e,dy);ctx.closePath()}else ctx.arc(dx,dy,4*k,0,7)}ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1*k;ctx.stroke();if(t2){ctx.font=11.5*k+'px AscIcons,system-ui';ctx.fillStyle='#7a6146';ctx.fillText(t2,x,y+26.5*k)}}
  for(const sc of S.scouts.list){const[x,y]=World3D.toScreen(sc.x+.5,sc.y+.5,cv.width,cv.height,World3D.size()*1.2);ctx.font=16*k+'px AscIcons,system-ui';ctx.textAlign='center';ctx.fillText('\u{1F52D}',x,y);if(sc.path&&sc.prog&&!sc.prog.done){const e=sc.phase==='out'?sc.to:(S.armies.find(a=>a.id===sc.army)||sc),b=toScreen(e.x+.5,e.y+.5),a=toScreen(sc.x+.5,sc.y+.5);ctx.save();ctx.setLineDash([6*k,6*k]);ctx.strokeStyle='rgba(255,236,170,.8)';ctx.lineWidth=2*k;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.restore()}}}
function draw(){
  if(atlas){if(window.GL3)GL3.hide();drawAtlas();return}
  if(W3()){if(drawMap3()!==false)return}if(map3Soon()){sheet('The map is unfolding');return}if(window.GL3)GL3.hide();if(fogBuild.flat){fogBuild.flat=false;fogSnap=true}
  ctx.fillStyle='#1b1a14';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  GR.draw(ctx,cam,cv.width,cv.height);
  const u=cam.s;
  {const gr=ctx.createRadialGradient(cv.width/2,cv.height/2,Math.min(cv.width,cv.height)*.35,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.75);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(10,14,20,.38)');ctx.fillStyle=gr;ctx.fillRect(0,0,cv.width,cv.height)}
  drawGlints(u);drawFalls(u);
  const y0=cam.y/TILT-2,y1=(cam.y+cv.height/cam.s+HMAX)/TILT+2,x0=cam.x-2,x1=cam.x+cv.width/cam.s+2;
  for(let di=decoFrom(y0);di<deco.length&&deco[di].y<=y1;di++){const d=deco[di];if(d.x<x0||d.x>x1)continue;const[x,y]=toScreen(d.x,d.y);if(x<-30||y<-30||x>cv.width+30||y>cv.height+30)continue;
    if(d.t==='reed'){ctx.strokeStyle=d.v<.5?'#6b7a3a':'#8a8f4c';ctx.lineWidth=Math.max(1,u*.04);ctx.beginPath();for(let i=-2;i<=2;i++){ctx.moveTo(x+i*u*.06,y);ctx.lineTo(x+i*u*.1,y-u*(.3+(i&1)*.12))}ctx.stroke();ctx.fillStyle='#5a3f26';ctx.fillRect(x+u*.08,y-u*.34,u*.04,u*.1)}
    else if(d.t==='dead'){ctx.strokeStyle='#4a3d33';ctx.lineWidth=Math.max(1.5,u*.07);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-u*.8);ctx.moveTo(x,y-u*.5);ctx.lineTo(x-u*.28,y-u*.75);ctx.moveTo(x,y-u*.6);ctx.lineTo(x+u*.22,y-u*.88);ctx.stroke()}
    else if(d.t==='mesa'){const h=u*1.1*d.s,wd=u*.9*d.s;ctx.fillStyle='rgba(0,0,0,.24)';ctx.beginPath();ctx.ellipse(x+wd*.35,y+u*.03,wd*.95,u*.13,0,0,7);ctx.fill();
      const bands=['#b0654a','#9a4f3a','#c07a56','#8c4634'];for(let i=0;i<4;i++){const y0=y-h*(i+1)/4,y1=y-h*i/4,i0=wd*(.42-.04*i+.02*(4-i)*.2),i1=wd*(.46-.035*(i-1));
        ctx.fillStyle=bands[i];ctx.beginPath();ctx.moveTo(x-i0,y0);ctx.lineTo(x+i0,y0);ctx.lineTo(x+(i?i1:wd*.5),y1);ctx.lineTo(x-(i?i1:wd*.5),y1);ctx.fill()}
      ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.moveTo(x+wd*.08,y-h);ctx.lineTo(x+wd*.4,y-h);ctx.lineTo(x+wd*.5,y);ctx.lineTo(x+wd*.12,y);ctx.fill();
      ctx.fillStyle='#d49467';ctx.beginPath();ctx.ellipse(x,y-h,wd*.4,u*.07*d.s,0,0,7);ctx.fill()}
    else if(d.t==='cactus'){ctx.strokeStyle='#4e8a4a';ctx.lineCap='round';ctx.lineWidth=Math.max(2,u*.14);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-u*.6);ctx.stroke();ctx.lineWidth=Math.max(1.5,u*.09);ctx.beginPath();ctx.moveTo(x,y-u*.3);ctx.lineTo(x+u*.2,y-u*.3);ctx.lineTo(x+u*.2,y-u*.5);if(d.v<.5){ctx.moveTo(x,y-u*.22);ctx.lineTo(x-u*.18,y-u*.22);ctx.lineTo(x-u*.18,y-u*.4)}ctx.stroke()}
    else if(d.t==='dune'){ctx.strokeStyle='rgba(150,110,60,.35)';ctx.lineWidth=Math.max(1,u*.05);ctx.beginPath();ctx.moveTo(x-u*.5,y);ctx.quadraticCurveTo(x,y-u*.28,x+u*.5,y);ctx.stroke();ctx.strokeStyle='rgba(255,240,200,.35)';ctx.beginPath();ctx.moveTo(x-u*.45,y-u*.05);ctx.quadraticCurveTo(x,y-u*.33,x+u*.45,y-u*.05);ctx.stroke()}
    else if(d.t==='palm'){ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(x+u*.25,y+u*.04,u*.4,u*.1,0,0,7);ctx.fill();ctx.strokeStyle='#7a5a36';ctx.lineWidth=Math.max(2,u*.08);ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+u*.1,y-u*.5,x+u*.05,y-u*.9);ctx.stroke();
      ctx.strokeStyle='#4f9a4a';ctx.lineWidth=Math.max(2,u*.07);for(let i=0;i<6;i++){const a=i*1.05;ctx.beginPath();ctx.moveTo(x+u*.05,y-u*.9);ctx.quadraticCurveTo(x+u*.05+Math.cos(a)*u*.3,y-u*1.12,x+u*.05+Math.cos(a)*u*.5,y-u*.85+Math.sin(a)*u*.1);ctx.stroke()}}
    else if(d.t==='bush'){const h=u*.9,pal=d.v<.03?['#8a3f3a','#b4574a','#d27a62']:d.v<.055?['#9a5226','#c46f34','#e29a50']:d.v<.07?['#94445c','#b8627a','#d88ca0']:d.v<.4?['#2f6a4a','#3d7f55','#5a9b66']:['#376e3c','#4a8745','#6aa655'];
      ctx.fillStyle='rgba(0,0,0,.26)';ctx.beginPath();ctx.ellipse(x+u*.3,y+u*.05,u*.5,u*.15,0,0,7);ctx.fill();
      ctx.fillStyle='#4a3622';ctx.fillRect(x-u*.04,y-u*.2,u*.08,u*.24);
      for(const[ox,oy,rr,c]of[[-.16,-.5,.3,0],[.17,-.5,.28,0],[0,-.74,.34,1],[-.08,-.86,.2,2]]){ctx.fillStyle=pal[c];ctx.beginPath();ctx.arc(x+ox*u,y+oy*u*(h/u),rr*u,0,7);ctx.fill()}}
    else if(d.t==='shroom'){const cols=d.v<.45?['#c8453a','#fff2e0']:d.v<.75?['#a8703c','#e8d8b0']:['#e6dcc0','#b09a70'];for(let k=0;k<3;k++){const ox=(k-1)*u*.13,h=u*(.1+.05*((k+1)%3))*d.s,r=u*(.075+.02*(k%2))*d.s,xx=x+ox,yy=y-(k===1?u*.02:0);ctx.fillStyle='#efe6cf';ctx.fillRect(xx-r*.28,yy-h,r*.56,h);ctx.fillStyle=cols[0];ctx.beginPath();ctx.ellipse(xx,yy-h,r,r*.62,0,Math.PI,0);ctx.fill();ctx.fillStyle=cols[1];if(u>14){ctx.beginPath();ctx.arc(xx-r*.3,yy-h-r*.25,Math.max(.6,r*.14),0,7);ctx.arc(xx+r*.32,yy-h-r*.18,Math.max(.6,r*.11),0,7);ctx.fill()}}}
    else if(d.t==='pebbles'){for(let k=0;k<4;k++){const ox=(k-1.5)*u*.1*d.s,oy=((k*7)%3-1)*u*.04,r=u*(.035+.02*((k*5)%3))*d.s;ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(x+ox+r*.4,y+oy+r*.5,r*1.1,r*.45,0,0,7);ctx.fill();ctx.fillStyle=k%2?'#8d8b82':'#a19d90';ctx.beginPath();ctx.ellipse(x+ox,y+oy,r,r*.72,0,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,240,.3)';ctx.beginPath();ctx.ellipse(x+ox-r*.25,y+oy-r*.25,r*.45,r*.28,0,0,7);ctx.fill()}}
    else if(d.t==='boulder'){const r=u*.3*d.s;ctx.fillStyle='rgba(0,0,0,.26)';ctx.beginPath();ctx.ellipse(x+r*.35,y+r*.2,r*1.05,r*.34,0,0,7);ctx.fill();ctx.fillStyle='#8f8c82';ctx.beginPath();ctx.moveTo(x-r,y);ctx.quadraticCurveTo(x-r*.9,y-r*.95,x-r*.1,y-r*1.05);ctx.quadraticCurveTo(x+r*.9,y-r*.95,x+r,y);ctx.closePath();ctx.fill();ctx.fillStyle='#b5b2a4';ctx.beginPath();ctx.moveTo(x-r*.8,y-r*.3);ctx.quadraticCurveTo(x-r*.7,y-r*.9,x-r*.1,y-r*.98);ctx.quadraticCurveTo(x+r*.2,y-r*.9,x-r*.1,y-r*.45);ctx.closePath();ctx.fill();ctx.fillStyle='#5f8f45';ctx.beginPath();ctx.moveTo(x-r*.7,y-r*.55);ctx.quadraticCurveTo(x-r*.2,y-r*1.15,x+r*.6,y-r*.7);ctx.quadraticCurveTo(x+r*.1,y-r*.8,x-r*.7,y-r*.55);ctx.fill()}
    else if(d.t==='log'){const L=u*.42*d.s,r=u*.07*d.s;ctx.fillStyle='rgba(0,0,0,.24)';ctx.beginPath();ctx.ellipse(x+r*.4,y+r*.5,L*.55,r*.5,0,0,7);ctx.fill();ctx.fillStyle='#6b4a2c';ctx.fillRect(x-L/2,y-r*1.6,L,r*1.7);ctx.fillStyle='#8a6439';ctx.fillRect(x-L/2,y-r*1.6,L,r*.6);ctx.fillStyle='#c9a46a';ctx.beginPath();ctx.ellipse(x+L/2,y-r*.75,r*.55,r*.85,0,0,7);ctx.fill();ctx.strokeStyle='#8a6439';ctx.lineWidth=Math.max(.6,u*.012);ctx.beginPath();ctx.ellipse(x+L/2,y-r*.75,r*.28,r*.45,0,0,7);ctx.stroke();ctx.fillStyle='#5f8f45';ctx.fillRect(x-L*.3,y-r*1.75,L*.35,r*.35)}
    else if(d.t==='menhir'){const h=u*(d.tall?.95:.62)*d.s,wd=u*(d.tall?.26:.19)*d.s;ctx.fillStyle='rgba(0,0,0,.26)';ctx.beginPath();ctx.ellipse(x+wd*.9,y+u*.02,wd*1.5,u*.07,0,0,7);ctx.fill();ctx.fillStyle='#7f7d76';ctx.beginPath();ctx.moveTo(x-wd/2,y);ctx.lineTo(x-wd*.42,y-h*.9);ctx.lineTo(x-wd*.1,y-h);ctx.lineTo(x+wd*.38,y-h*.86);ctx.lineTo(x+wd/2,y);ctx.closePath();ctx.fill();ctx.fillStyle='#a9a69a';ctx.beginPath();ctx.moveTo(x-wd/2,y);ctx.lineTo(x-wd*.42,y-h*.9);ctx.lineTo(x-wd*.1,y-h);ctx.lineTo(x-wd*.02,y-h*.9);ctx.lineTo(x-wd*.12,y);ctx.closePath();ctx.fill();ctx.fillStyle='#5f8f45';ctx.fillRect(x-wd/2,y-h*.18,wd,h*.18);ctx.strokeStyle='rgba(40,38,34,.45)';ctx.lineWidth=Math.max(.6,u*.012);ctx.beginPath();ctx.moveTo(x+wd*.1,y-h*.8);ctx.lineTo(x+wd*.02,y-h*.45);ctx.stroke()}
    else if(d.t==='tuft'){ctx.strokeStyle='#4f8a46';ctx.lineWidth=Math.max(1,u*.05);ctx.beginPath();for(let i=-1;i<=1;i++){ctx.moveTo(x+i*u*.06,y);ctx.lineTo(x+i*u*.12,y-u*.22)}ctx.stroke()}
    else if(d.t==='flower'){const c=d.v<.33?'#f2e9b8':d.v<.66?'#e89aae':'#b7a6e8';ctx.fillStyle=c;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(x+(i-1)*u*.14,y-(i%2)*u*.08,Math.max(1,u*.045),0,7);ctx.fill()}}
    else if(d.t==='tree'){const h=u*.95,sh=d.snow?'#e8f0f2':(d.x*7%2<1?'#2d5a2c':'#3d6e30');
      ctx.fillStyle='rgba(0,0,0,.26)';ctx.beginPath();ctx.ellipse(x+u*.3,y+u*.04,u*.46,u*.14,0,0,7);ctx.fill();
      ctx.fillStyle='#4f3a22';ctx.fillRect(x-u*.045,y-u*.14,u*.09,u*.2);
      for(let i=0;i<3;i++){ctx.fillStyle=i===1?(d.snow?'#cfdcdc':'#356a2e'):sh;ctx.beginPath();ctx.moveTo(x,y-h+i*h*.22);ctx.lineTo(x-u*(.2+i*.1),y-h*.2-(2-i)*h*.12+h*.1);ctx.lineTo(x+u*(.2+i*.1),y-h*.2-(2-i)*h*.12+h*.1);ctx.fill()}}
    else if(d.t==='peak'){const h=u*1.7*d.s,wd=h*.62;
      ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.moveTo(x-wd,y);ctx.lineTo(x+wd*1.6,y);ctx.lineTo(x+wd*.3,y-h*.15);ctx.fill();
      ctx.fillStyle='#8a8478';ctx.beginPath();ctx.moveTo(x-wd,y);ctx.lineTo(x,y-h);ctx.lineTo(x+wd*.1,y);ctx.fill();
      ctx.fillStyle='#5e5a52';ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+wd,y);ctx.lineTo(x+wd*.1,y);ctx.fill();
      ctx.fillStyle='#f3f6f8';ctx.beginPath();ctx.moveTo(x-wd*.28,y-h*.7);ctx.lineTo(x,y-h);ctx.lineTo(x+wd*.28,y-h*.7);ctx.lineTo(x+wd*.1,y-h*.62);ctx.lineTo(x-wd*.05,y-h*.74);ctx.fill()}
    else{ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(x+u*.12,y+u*.05,u*.4*(d.s||1),u*.12,0,0,7);ctx.fill();ctx.fillStyle='#8c8478';ctx.beginPath();ctx.ellipse(x,y-u*.1,u*.36*(d.s||1),u*.24*(d.s||1),0,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();ctx.ellipse(x-u*.1,y-u*.18,u*.16*(d.s||1),u*.09*(d.s||1),0,0,7);ctx.fill()}}
  for(const r of S.ruins||[]){if(!known(r.x,r.y))continue;const[x,y]=toScreen(r.x+.5,r.y+.5);ctx.fillStyle='rgba(60,45,35,.55)';for(const[dx,dy,s2]of[[-.5,0,.5],[.3,.2,.4],[.0,-.3,.35]]){ctx.beginPath();ctx.ellipse(x+dx*u,y+dy*u,u*s2,u*s2*.5,0,0,7);ctx.fill()}}
  if(VOLC){const[vx,vy]=toScreen(VOLC.x,VOLC.y);if(vx>-u*8&&vy>-u*12&&vx<cv.width+u*8&&vy<cv.height+u*6){const tm=performance.now()/1000,pl=.75+.25*Math.sin(tm*2.1)+.08*Math.sin(tm*7.3);
    const g=ctx.createRadialGradient(vx,vy,0,vx,vy,u*2.4);g.addColorStop(0,'rgba(255,170,70,'+(.55*pl).toFixed(3)+')');g.addColorStop(.5,'rgba(255,90,30,'+(.22*pl).toFixed(3)+')');g.addColorStop(1,'rgba(255,60,20,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(vx,vy,u*2.4,u*1.6,0,0,7);ctx.fill();                                         // the crater glows and flickers
    for(let i=0;i<9;i++){const p=(tm*.07+i/9)%1,x=vx+p*u*1.8+Math.sin(tm*.6+i*2.3)*u*.25*p,y=vy-u*.3-p*u*5.5,r=u*(.35+p*1.3);   // smoke rises and drifts east
      ctx.fillStyle='rgba('+(46+p*120|0)+','+(40+p*116|0)+','+(40+p*112|0)+','+((1-p)*Math.min(1,p*6)*.62).toFixed(3)+')';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}}}
  {const q=ctx.imageSmoothingQuality,k=cam.s/FS,sx=Math.max(0,Math.floor(cam.x*FS)),sy=Math.max(0,Math.floor((HMAX+cam.y)*FS)),sw=Math.min(FW-sx,Math.ceil(cv.width/k)+2),sh=Math.min(FH-sy,Math.ceil(cv.height/k)+2);
   ctx.imageSmoothingQuality='low';if(fogOn&&sw>0&&sh>0)ctx.drawImage(fgC,sx,sy,sw,sh,sx*k-cam.x*cam.s,sy*k-(HMAX+cam.y)*cam.s,sw*k,sh*k);ctx.imageSmoothingQuality=q}   // the mist (only the part on screen)
  const off=(x,y,m)=>x<-m||y<-m||x>cv.width+m||y>cv.height+m;
  for(const p of S.places){if(!seePlace(p))continue;const[x,y]=toScreen(p.x+.5,p.y+.5);if(off(x,y,u*6+60))continue;drawPlace(p,x,y,u)}
  for(const r of S.sites||[]){if(!known(r.x,r.y))continue;const[x,y]=toScreen(r.x+.5,r.y+.5);if(x<-80||y<-80||x>cv.width+80||y>cv.height+80)continue;drawRuin(r,x,y,u)}
  for(const r of S.nodes||[]){if(!known(r.x,r.y))continue;const[x,y]=toScreen(r.x+.5,r.y+.5);if(x<-90||y<-90||x>cv.width+90||y>cv.height+90)continue;drawNode(r,x,y,u)}
  // planned path as a big translucent arrow
  if(window.TradeUI)TradeUI.draw(ctx,(x,y)=>toScreen(x,y),false);if(window.WildsUI)WildsUI.draw(ctx,(x,y)=>toScreen(x,y),false);for(const a of S.armies)if(a.owner==='you'&&a.path&&a.prog&&!a.prog.done)arrow(a);
  if(S.sel&&S.sel.pts)arrowPts(S.sel.pts);else if(window.SendArmy&&SendArmy.route)arrowPts(SendArmy.route);
  for(const a of S.armies){if(a.in||a.owner==='foe'&&!seeFoe(a))continue;const[x,y]=toScreen(a.x+.5,a.y+.5);if(off(x,y,u*5+60))continue;squad(a,x,y,u)}
  for(const sc of S.scouts.list){const[x,y]=toScreen(sc.x+.5,sc.y+.5),r=Math.max(7,u*.55);           // scouts: a small rider disc with a spyglass flag and the way they are heading
    if(sc.path&&sc.prog&&!sc.prog.done){const e=sc.phase==='out'?sc.to:(S.armies.find(a=>a.id===sc.army)||sc);const[ex,ey]=toScreen(e.x+.5,e.y+.5);ctx.save();ctx.setLineDash([u*.3,u*.3]);ctx.strokeStyle='rgba(255,236,170,.7)';ctx.lineWidth=Math.max(1.5,u*.08);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();ctx.restore()}
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(x+r*.4,y+r*.5,r*1.1,r*.4,0,0,7);ctx.fill();
    ctx.fillStyle='#3a73d6';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y-r*.3,r,0,7);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#4a3420';ctx.lineWidth=Math.max(1.5,r*.15);ctx.beginPath();ctx.moveTo(x+r*.6,y-r*.3);ctx.lineTo(x+r*.6,y-r*2.2);ctx.stroke();
    ctx.fillStyle='#ffd978';ctx.beginPath();ctx.moveTo(x+r*.6,y-r*2.2);ctx.lineTo(x+r*1.6,y-r*1.9);ctx.lineTo(x+r*.6,y-r*1.6);ctx.fill();
    ctx.font='bold '+Math.round(r*1.1)+'px AscIcons,system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('\u{1F52D}',x,y-r*.25)}
}

// a monster den: a rock mound with a dark mouth, bones and (while a pack lives there) glowing eyes
function drawDen(p,x,y,u,shadow){shadow(u*1.8,u*.55);
  ctx.fillStyle='#625a52';ctx.beginPath();ctx.moveTo(x-u*1.7,y+u*.35);ctx.quadraticCurveTo(x-u*1.4,y-u*1.15,x-u*.3,y-u*1.4);ctx.quadraticCurveTo(x+u*.9,y-u*1.55,x+u*1.7,y+u*.35);ctx.closePath();ctx.fill();
  ctx.fillStyle='#8a8074';ctx.beginPath();ctx.moveTo(x-u*1.5,y+u*.3);ctx.quadraticCurveTo(x-u*1.25,y-u*1,x-u*.3,y-u*1.3);ctx.quadraticCurveTo(x-u*.7,y-u*.6,x-u*.9,y+u*.3);ctx.fill();
  ctx.fillStyle='rgba(25,20,16,.34)';ctx.beginPath();ctx.moveTo(x+u*.5,y-u*1.4);ctx.quadraticCurveTo(x+u*1.2,y-u*1.3,x+u*1.7,y+u*.35);ctx.lineTo(x+u*.7,y+u*.35);ctx.fill();
  ctx.fillStyle='#4c7a3c';for(const[dx,dy,r]of[[-1.2,-.1,.3],[1.3,.05,.26],[-.4,-1.35,.22]]){ctx.beginPath();ctx.ellipse(x+dx*u,y+dy*u,u*r,u*r*.5,0,0,7);ctx.fill()}
  ctx.fillStyle='#120d0a';ctx.beginPath();ctx.moveTo(x-u*.62,y+u*.38);ctx.quadraticCurveTo(x-u*.66,y-u*.75,x,y-u*.85);ctx.quadraticCurveTo(x+u*.66,y-u*.75,x+u*.62,y+u*.38);ctx.fill();
  if(p.garrison>=1){const k=.55+.45*Math.sin(S.time*3+p.x*1.7);ctx.fillStyle='rgba(255,185,50,'+k.toFixed(2)+')';for(const dx of[-.17,.17]){ctx.beginPath();ctx.ellipse(x+dx*u,y-u*.12,u*.07,u*.045,0,0,7);ctx.fill()}}
  ctx.fillStyle='#e6dec9';ctx.beginPath();ctx.arc(x+u*.95,y+u*.5,u*.15,0,7);ctx.fill();ctx.fillRect(x+u*.85,y+u*.58,u*.2,u*.07);ctx.fillStyle='#2a211a';ctx.fillRect(x+u*.88,y+u*.46,u*.05,u*.06);ctx.fillRect(x+u*.98,y+u*.46,u*.05,u*.06);
  ctx.strokeStyle='#e6dec9';ctx.lineWidth=Math.max(1.5,u*.06);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-u*1.05,y+u*.55);ctx.lineTo(x-u*.7,y+u*.62);ctx.moveTo(x-u*.9,y+u*.5);ctx.lineTo(x-u*.85,y+u*.68);ctx.stroke();
  ctx.fillStyle='#b13030';for(let i=0;i<(p.tier||1);i++){ctx.beginPath();ctx.moveTo(x-u*.45+i*u*.3,y-u*1.55);ctx.lineTo(x-u*.3+i*u*.3,y-u*1.8);ctx.lineTo(x-u*.15+i*u*.3,y-u*1.55);ctx.fill()}}   // one red pennant per tier (danger)
// resource sites: an iron deposit is a heap of grey rock shot with rust-orange ore, a timber mine frame and an ore cart; a harbor is a plank pier
// on posts with a moored rowing boat, bollards and a lantern. A small pennant shows who holds it (grey = nobody).
function nodeFlag(n,x,y,u){const c=n.owner==='you'?'#3a73d6':n.owner==='neutral'?'#a8a8a8':OWNER_RGB[n.owner]?'rgb('+OWNER_RGB[n.owner].join(',')+')':'#c63a34';
  ctx.strokeStyle='#3b2a1a';ctx.lineWidth=Math.max(1.5,u*.07);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-u*1.5);ctx.stroke();ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-u*1.5);ctx.lineTo(x+u*.6,y-u*1.3);ctx.lineTo(x,y-u*1.08);ctx.fill();
  ctx.fillStyle='#e8d9a0';for(let i=0;i<(n.tier||1);i++){ctx.beginPath();ctx.arc(x+u*.12+i*u*.17,y-u*1.3,u*.045,0,7);ctx.fill()}}
function drawNode(n,x,y,U){const u=U*1.6;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x+u*.25,y+u*.35,u*1.5,u*.42,0,0,7);ctx.fill();
  if(n.kind==='iron'){
    for(const[dx,h,wd,c1,c2]of[[-.9,.8,.9,'#8a8478','#6d675c'],[.2,1.15,1.1,'#9b958a','#756f64'],[1.05,.7,.8,'#827c70','#665f55']]){const cx=x+dx*u,hh=h*u,ww=wd*u;
      ctx.fillStyle=c2;ctx.beginPath();ctx.moveTo(cx-ww/2,y+u*.2);ctx.lineTo(cx-ww*.35,y-hh*.7);ctx.lineTo(cx,y-hh);ctx.lineTo(cx+ww*.4,y-hh*.6);ctx.lineTo(cx+ww/2,y+u*.2);ctx.fill();
      ctx.fillStyle=c1;ctx.beginPath();ctx.moveTo(cx-ww/2,y+u*.2);ctx.lineTo(cx-ww*.35,y-hh*.7);ctx.lineTo(cx,y-hh);ctx.lineTo(cx+ww*.05,y+u*.2);ctx.fill()}
    ctx.strokeStyle='#c8662c';ctx.lineWidth=Math.max(1.5,u*.1);ctx.lineCap='round';for(const[a,b,c,d]of[[-.95,-.1,-.6,-.55],[.1,-.2,.35,-.8],[.2,.1,.65,-.25],[1,-.05,1.2,-.4]]){ctx.beginPath();ctx.moveTo(x+a*u,y+b*u);ctx.lineTo(x+c*u,y+d*u);ctx.stroke()}
    ctx.fillStyle='#e0a35a';for(const[a,b]of[[-.7,-.4],[.3,-.55],[.5,-.05]]){ctx.beginPath();ctx.arc(x+a*u,y+b*u,u*.06,0,7);ctx.fill()}
    ctx.fillStyle='#4a3420';ctx.fillRect(x-u*.62,y-u*.55,u*.1,u*.8);ctx.fillRect(x-u*.05,y-u*.55,u*.1,u*.8);ctx.fillRect(x-u*.7,y-u*.62,u*.85,u*.1);   // timber mine frame
    ctx.fillStyle='#17130f';ctx.fillRect(x-u*.52,y-u*.3,u*.47,u*.55);
    ctx.fillStyle='#5a4326';ctx.fillRect(x+u*.55,y+u*.12,u*.55,u*.22);ctx.fillStyle='#b5622a';ctx.beginPath();ctx.ellipse(x+u*.82,y+u*.1,u*.24,u*.09,0,0,7);ctx.fill();ctx.fillStyle='#222';for(const dx of[.65,1])ctx.beginPath(),ctx.arc(x+dx*u,y+u*.38,u*.08,0,7),ctx.fill()}
  else{
    ctx.fillStyle='#6c4e2c';ctx.fillRect(x-u*1.4,y-u*.1,u*2.4,u*.42);ctx.fillStyle='#8a6a3e';ctx.fillRect(x-u*1.4,y-u*.1,u*2.4,u*.16);
    ctx.strokeStyle='#4a3420';ctx.lineWidth=Math.max(1,u*.04);for(let i=0;i<7;i++){const px=x-u*1.4+i*u*.4;ctx.beginPath();ctx.moveTo(px,y-u*.1);ctx.lineTo(px,y+u*.32);ctx.stroke()}
    ctx.fillStyle='#3b2a1a';for(const dx of[-1.3,-.4,.5,.95]){ctx.fillRect(x+dx*u,y+u*.3,u*.1,u*.35)}
    ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(x+u*.2,y+u*.8,u*.85,u*.16,0,0,7);ctx.fill();   // ripple
    ctx.fillStyle='#7a3a22';ctx.beginPath();ctx.moveTo(x-u*.5,y+u*.5);ctx.quadraticCurveTo(x+u*.2,y+u*.95,x+u*.9,y+u*.5);ctx.lineTo(x+u*.75,y+u*.66);ctx.quadraticCurveTo(x+u*.2,y+u*.98,x-u*.35,y+u*.66);ctx.fill();ctx.fillStyle='#c5683f';ctx.fillRect(x-u*.5,y+u*.44,u*1.4,u*.08);
    ctx.strokeStyle='#3b2a1a';ctx.lineWidth=Math.max(1,u*.05);ctx.beginPath();ctx.moveTo(x+u*.2,y+u*.5);ctx.lineTo(x+u*.2,y-u*.35);ctx.stroke();ctx.fillStyle='#efe6cf';ctx.beginPath();ctx.moveTo(x+u*.24,y-u*.32);ctx.lineTo(x+u*.8,y+u*.42);ctx.lineTo(x+u*.24,y+u*.42);ctx.fill();
    ctx.fillStyle='#4a3420';ctx.beginPath();ctx.arc(x-u*1.05,y-u*.15,u*.12,0,7);ctx.fill();ctx.beginPath();ctx.arc(x+u*.85,y-u*.15,u*.12,0,7);ctx.fill();
    ctx.fillStyle='#ffd978';ctx.beginPath();ctx.arc(x-u*1.3,y-u*.65,u*.1,0,7);ctx.fill();ctx.strokeStyle='#3b2a1a';ctx.beginPath();ctx.moveTo(x-u*1.3,y-u*.1);ctx.lineTo(x-u*1.3,y-u*.55);ctx.stroke();
    ctx.fillStyle='rgba(255,217,120,.18)';ctx.beginPath();ctx.arc(x-u*1.3,y-u*.65,u*.4,0,7);ctx.fill()}
  nodeFlag(n,x+u*.1,y,u)}
// ruins: broken columns, a half arch, fallen stones and ivy; a glint while there is still something to find
function drawRuin(r,x,y,U){const u=U*1.25;ctx.fillStyle='rgba(0,0,0,.24)';ctx.beginPath();ctx.ellipse(x+u*.3,y+u*.4,u*1.5,u*.45,0,0,7);ctx.fill();
  const stone=r.searched?'#8f8a80':'#a8a296',dark=r.searched?'#6c675f':'#7e786c';
  for(const[dx,h,wd]of[[-1.1,1.0,.34],[-.15,1.45,.36],[.95,.6,.34]]){const cx=x+dx*u,hh=h*u;ctx.fillStyle=stone;ctx.beginPath();ctx.moveTo(cx-wd*u/2,y+u*.2);ctx.lineTo(cx-wd*u/2,y-hh);ctx.lineTo(cx-wd*u*.15,y-hh-u*.12);ctx.lineTo(cx+wd*u*.1,y-hh+u*.04);ctx.lineTo(cx+wd*u/2,y-hh-u*.06);ctx.lineTo(cx+wd*u/2,y+u*.2);ctx.fill();ctx.fillStyle=dark;ctx.fillRect(cx+wd*u*.1,y-hh,wd*u*.4,hh+u*.2)}
  ctx.strokeStyle=stone;ctx.lineWidth=Math.max(2,u*.2);ctx.beginPath();ctx.arc(x-u*.62,y-u*.95,u*.5,Math.PI*1.05,Math.PI*1.9);ctx.stroke();
  ctx.fillStyle=stone;for(const[dx,dy,sw]of[[.5,.35,.34],[1.4,.3,.26],[-1.7,.3,.3],[.2,.45,.22]]){ctx.beginPath();ctx.ellipse(x+dx*u,y+dy*u,u*sw,u*sw*.55,0,0,7);ctx.fill()}
  ctx.fillStyle='#4f8a46';for(const[dx,dy,sw]of[[-1.1,-.3,.22],[-.15,-.9,.2],[.9,-.1,.18]]){ctx.beginPath();ctx.ellipse(x+dx*u,y+dy*u,u*sw,u*sw*1.4,0,0,7);ctx.fill()}
  if(!r.searched){const k=(Math.sin(S.time*2.2+r.x)+1)/2,sz=u*(.14+.12*k);ctx.fillStyle='rgba(255,226,120,'+(.55+.45*k).toFixed(2)+')';const gx=x+u*.1,gy=y-u*.35;ctx.beginPath();ctx.moveTo(gx,gy-sz*1.6);ctx.lineTo(gx+sz*.4,gy-sz*.4);ctx.lineTo(gx+sz*1.6,gy);ctx.lineTo(gx+sz*.4,gy+sz*.4);ctx.lineTo(gx,gy+sz*1.6);ctx.lineTo(gx-sz*.4,gy+sz*.4);ctx.lineTo(gx-sz*1.6,gy);ctx.lineTo(gx-sz*.4,gy-sz*.4);ctx.fill()}
  ctx.font='bold '+(U*.8)+'px AscIcons,system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.fillStyle='#fff';ctx.strokeText(r.name,x,y+U*1.9);ctx.fillText(r.name,x,y+U*1.9);
  ctx.font='bold '+(U*.62)+'px AscIcons,system-ui';const t2=r.searched?'searched':'unsearched · park an army here';ctx.strokeText(t2,x,y+U*2.65);ctx.fillStyle=r.searched?'#bdb7a8':'#ffe9b0';ctx.fillText(t2,x,y+U*2.65)}
// a lore castle on the map: a squat stone fort on a rocky footing. A round tower at each front corner, a square keep behind, lit from the upper left like the
// land, with arrow slits, a barred gate and the holder's banner (grey when nobody holds it).
function drawFort(p,x,y,u,shadow){const s=u*1.25,flag=p.owner==='you'?'#3a73d6':OWNER_RGB[p.owner]&&p.owner!=='foe'?'rgb('+OWNER_RGB[p.owner].join(',')+')':'#a8a49a';shadow(s*1.75,s*.5);
  ctx.fillStyle='#6f6a5e';ctx.beginPath();ctx.moveTo(x-s*1.6,y+s*.42);ctx.lineTo(x-s*1.35,y-s*.02);ctx.lineTo(x+s*1.35,y-s*.02);ctx.lineTo(x+s*1.62,y+s*.4);ctx.lineTo(x+s*.9,y+s*.6);ctx.lineTo(x-s*.8,y+s*.58);ctx.closePath();ctx.fill();   // rock footing
  ctx.fillStyle='#5f8f45';for(const[dx,w]of[[-1.3,.3],[.55,.36],[1.35,.24]]){ctx.beginPath();ctx.ellipse(x+dx*s,y+s*.46,s*w,s*.09,0,0,7);ctx.fill()}
  const crenel=(x0,yt,w,n,c)=>{ctx.fillStyle=c;const m=w/(n*2-1);for(let i=0;i<n;i++)ctx.fillRect(x0+i*2*m,yt-m*.95,m,m)};
  const kw=s*.95,kx=x-s*.1-kw/2,ky=y-s*1.75;ctx.fillStyle='#8d8778';ctx.fillRect(kx,ky,kw,s*1.6);ctx.fillStyle='#a9a392';ctx.fillRect(kx,ky,kw*.55,s*1.6);ctx.fillStyle='rgba(40,36,28,.25)';for(let i=1;i<6;i++)ctx.fillRect(kx,ky+i*s*.26,kw,Math.max(1,s*.025));crenel(kx-s*.04,ky,kw+s*.08,4,'#bdb7a5');   // the keep, with stone courses
  ctx.fillStyle='#2b2118';ctx.fillRect(x-s*.32,ky+s*.35,s*.09,s*.26);ctx.fillRect(x+s*.02,ky+s*.35,s*.09,s*.26);
  ctx.fillStyle='#97917f';ctx.fillRect(x-s*1.15,y-s*.62,s*2.3,s*.85);ctx.fillStyle='#7c7667';ctx.fillRect(x-s*1.15,y+s*.02,s*2.3,s*.21);crenel(x-s*1.1,y-s*.62,s*2.2,8,'#b4ae9c');   // front wall
  for(const dx of[-1.2,1.2]){const tx=x+dx*s,r=s*.36;ctx.fillStyle='#837d6e';ctx.fillRect(tx-r,y-s*1.02,r*2,s*1.15);ctx.beginPath();ctx.ellipse(tx,y+s*.13,r,r*.42,0,0,7);ctx.fill();ctx.fillStyle='#a49e8c';ctx.fillRect(tx-r,y-s*1.02,r*.95,s*1.15);
    ctx.fillStyle='#6d6759';ctx.beginPath();ctx.ellipse(tx,y-s*1.02,r*1.12,r*.4,0,0,7);ctx.fill();crenel(tx-r*1.08,y-s*1.02,r*2.16,4,'#bab4a2');ctx.fillStyle='#2b2118';ctx.fillRect(tx-s*.03,y-s*.66,s*.07,s*.22)}   // round towers
  ctx.fillStyle='#2f2217';ctx.beginPath();ctx.moveTo(x-s*.24,y+s*.23);ctx.lineTo(x-s*.24,y-s*.16);ctx.arc(x,y-s*.16,s*.24,Math.PI,0);ctx.lineTo(x+s*.24,y+s*.23);ctx.fill();ctx.strokeStyle='#8a7a5a';ctx.lineWidth=Math.max(1,s*.035);ctx.beginPath();for(const d of[-.12,0,.12]){ctx.moveTo(x+d*s,y-s*.34);ctx.lineTo(x+d*s,y+s*.22)}ctx.stroke();   // barred gate
  const fx=kx+kw*.5,fy=ky-s*.2,wv=Math.sin(S.time*2.4+p.x)*s*.05;ctx.strokeStyle='#3b2a1a';ctx.lineWidth=Math.max(1.5,s*.05);ctx.beginPath();ctx.moveTo(fx,ky);ctx.lineTo(fx,fy-s*.75);ctx.stroke();ctx.fillStyle=flag;ctx.beginPath();ctx.moveTo(fx,fy-s*.75);ctx.quadraticCurveTo(fx+s*.3,fy-s*.8+wv,fx+s*.62,fy-s*.62-wv);ctx.lineTo(fx+s*.5,fy-s*.48);ctx.lineTo(fx+s*.62,fy-s*.32-wv);ctx.quadraticCurveTo(fx+s*.3,fy-s*.42+wv,fx,fy-s*.36);ctx.fill()}
function drawPlace(p,x,y,u){
  const shadow=(rx,ry)=>{ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x+u*.3,y+u*.55,rx,ry,0,0,7);ctx.fill()};
  if(p.kind==='castle'){const s=u*1.8;shadow(s*1.5,s*.5);
    // curtain wall with battlements, two round corner towers with cone roofs, a keep and a gate
    ctx.fillStyle='#9a9484';ctx.fillRect(x-s*1.2,y-s*.45,s*2.4,s*.95);ctx.fillStyle='#7d786b';ctx.fillRect(x-s*1.2,y+s*.3,s*2.4,s*.2);
    ctx.fillStyle='#b4ae9c';for(let i=0;i<9;i++)ctx.fillRect(x-s*1.2+i*s*.28,y-s*.62,s*.16,s*.2);
    for(const dx of[-1.25,1.25]){const tx=x+dx*s;ctx.fillStyle='#8b8576';ctx.beginPath();ctx.arc(tx,y,s*.38,0,7);ctx.fill();ctx.fillRect(tx-s*.38,y-s*.9,s*.76,s*.9);ctx.fillStyle='#b13a2a';ctx.beginPath();ctx.moveTo(tx-s*.5,y-s*.9);ctx.lineTo(tx,y-s*1.55);ctx.lineTo(tx+s*.5,y-s*.9);ctx.fill()}
    ctx.fillStyle='#a8a190';ctx.fillRect(x-s*.5,y-s*1.25,s,s*1.2);ctx.fillStyle='#c9c3b1';for(let i=0;i<4;i++)ctx.fillRect(x-s*.5+i*s*.27,y-s*1.4,s*.16,s*.18);
    ctx.fillStyle='#3a2a18';ctx.beginPath();ctx.moveTo(x-s*.22,y+s*.5);ctx.lineTo(x-s*.22,y-s*.05);ctx.arc(x,y-s*.05,s*.22,Math.PI,0);ctx.lineTo(x+s*.22,y+s*.5);ctx.fill();
    ctx.fillStyle=p.owner==='you'?'#3a73d6':OWNER_RGB[p.owner]?'rgb('+OWNER_RGB[p.owner].join(',')+')':'#c63a34';ctx.fillRect(x-s*.02,y-s*2,s*.06,s*.75);/* the flag shows who holds it */ctx.beginPath();ctx.moveTo(x+s*.04,y-s*2);ctx.lineTo(x+s*.62,y-s*1.82);ctx.lineTo(x+s*.04,y-s*1.62);ctx.fill()}
  else if(p.kind==='fort'){drawFort(p,x,y,u,shadow)}
  else if(p.kind==='village'){shadow(u*1.8,u*.6);
    for(const[dx,dy,sc]of[[-1.1,.1,1],[.1,.5,1.1],[1.1,-.1,.9],[-.2,-.7,.85]]){const hx=x+dx*u,hy=y+dy*u,w=u*1.1*sc,h=u*.7*sc;
      ctx.fillStyle='#d8c7a0';ctx.fillRect(hx-w/2,hy-h,w,h);ctx.fillStyle='#5a4028';ctx.fillRect(hx-w*.1,hy-h*.5,w*.2,h*.5);
      ctx.fillStyle='#a8452e';ctx.beginPath();ctx.moveTo(hx-w*.62,hy-h);ctx.lineTo(hx,hy-h*1.85);ctx.lineTo(hx+w*.62,hy-h);ctx.fill();ctx.fillStyle='#7a2f20';ctx.beginPath();ctx.moveTo(hx,hy-h*1.85);ctx.lineTo(hx+w*.62,hy-h);ctx.lineTo(hx+w*.1,hy-h);ctx.fill()}
    ctx.fillStyle='rgba(220,220,220,.55)';for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(x-u*.1+Math.sin(S.time+i)*u*.15,y-u*1.8-i*u*.35,u*(.16+i*.05),0,7);ctx.fill()}}
  else if(p.kind==='town'){shadow(u*2.2,u*.7);ctx.fillStyle='#8f8a7c';ctx.fillRect(x-u*2,y-u*.7,u*4,u*.9);ctx.fillStyle='#b4ae9c';for(let i=0;i<9;i++)ctx.fillRect(x-u*2+i*u*.5,y-u*.9,u*.28,u*.22);
    for(const[dx,sc]of[[-.9,1.1],[0,1.5],[.95,1.05]]){const hx=x+dx*u*1.1,w2=u*1.0*sc,h2=u*.75*sc;ctx.fillStyle='#d8c7a0';ctx.fillRect(hx-w2/2,y-h2-u*.3,w2,h2);ctx.fillStyle='#a8452e';ctx.beginPath();ctx.moveTo(hx-w2*.62,y-h2-u*.3);ctx.lineTo(hx,y-h2*1.8-u*.3);ctx.lineTo(hx+w2*.62,y-h2-u*.3);ctx.fill()}
    ctx.fillStyle='#4a3622';ctx.fillRect(x-u*.25,y-u*.2,u*.5,u*.4)}
  else if(p.kind==='hub'){shadow(u*2,u*.65);for(const[dx,c1]of[[-1.2,'#c9503c'],[0,'#e0b84a'],[1.2,'#4a7fb5']]){const hx=x+dx*u;ctx.fillStyle=c1;ctx.beginPath();ctx.moveTo(hx-u*.8,y);ctx.lineTo(hx,y-u*1.1);ctx.lineTo(hx+u*.8,y);ctx.fill();ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(hx-u*.12,y-u*.35,u*.24,u*.35)}
    ctx.fillStyle='#6a4a2a';ctx.fillRect(x-u*1.9,y+u*.15,u*3.8,u*.12);ctx.fillStyle='#d8c7a0';for(let i=0;i<4;i++)ctx.fillRect(x-u*1.5+i*u*.9,y+u*.3,u*.45,u*.3)}
  else if(p.kind==='den')drawDen(p,x,y,u*1.25,(rx,ry)=>shadow(rx*1.0,ry));
  else{shadow(u*1.5,u*.5);ctx.fillStyle='#3a2a22';ctx.beginPath();ctx.moveTo(x-u*1.3,y+u*.3);ctx.lineTo(x,y-u*1.2);ctx.lineTo(x+u*1.3,y+u*.3);ctx.fill();
    ctx.fillStyle='#1c130f';ctx.beginPath();ctx.moveTo(x-u*.35,y+u*.3);ctx.lineTo(x,y-u*.5);ctx.lineTo(x+u*.35,y+u*.3);ctx.fill();
    ctx.fillStyle='#5a3b26';for(let i=-2;i<=2;i++)ctx.fillRect(x+i*u*.5-u*.05,y+u*.15,u*.1,u*.5);
    ctx.fillStyle='#b13030';ctx.fillRect(x+u*.9,y-u*1.8,u*.08,u*1.4);ctx.beginPath();ctx.moveTo(x+u*.98,y-u*1.8);ctx.lineTo(x+u*1.7,y-u*1.6);ctx.lineTo(x+u*.98,y-u*1.4);ctx.fill()}
  ctx.fillStyle='#fff';ctx.font='bold '+(u*.8)+'px AscIcons,system-ui';ctx.textAlign='center';ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=3;ctx.strokeText(p.name,x,y+u*2.5);ctx.fillText(p.name,x,y+u*2.5);
  // owner flag dot and garrison strength under the name
  const oc=OWNER_RGB[p.owner]&&p.kingdom?'rgb('+OWNER_RGB[p.owner].join(',')+')':p.owner==='you'?'#3a73d6':p.owner==='foe'?'#c63a34':p.owner==='bandit'?'#7a3a3a':p.kind==='den'?'#4f7a3a':'#9a9a9a';ctx.font='bold '+(u*.62)+'px AscIcons,system-ui';ctx.lineWidth=3;
  const g=Math.round(p.garrison),t2=p.kind==='den'?(g>=1?'pack '+g+(Discoveries.refillSeconds(p)>0?' · recovering':'')+' · tier '+p.tier:'cleared · ready in '+fmtTime(Math.max(1,Discoveries.refillSeconds(p)))):(p.unrest>0?'unrest · ':'')+'garrison '+g+(insideCount(p)?' · ⚔ '+insideCount(p):''),tw=ctx.measureText(t2).width;ctx.strokeText(t2,x+u*.4,y+u*3.3);ctx.fillStyle='#ffe9b0';ctx.fillText(t2,x+u*.4,y+u*3.3);
  ctx.fillStyle=oc;ctx.beginPath();ctx.arc(x+u*.4-tw/2-u*.45,y+u*3.1,u*.26,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke()}
function squad(a,x,y,u){const col=a.owner==='you'?'#3a73d6':a.role==='caravan'?'#b8862e':a.role==='patrol'?'#8a2f2f':a.role==='kingdom'&&OWNER_RGB[a.kid]?'rgb('+OWNER_RGB[a.kid].join(',')+')':'#c63a34',team=a.owner==='you'?'you':'foe';
  const moving=a.path&&a.prog&&!a.prog.done,hd=a.heading||{x:team==='you'?1:-1,y:1};
  const size=Math.max(28,u*2.6),cols=5,rows=2,n=a.role==='caravan'?Math.min(4,Math.max(2,Math.ceil(a.count/12))):Math.min(10,Math.max(4,Math.ceil(a.count/25)));
  ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(x,y+u*.2,u*1.9,u*.65,0,0,7);ctx.fill();
  if(a.role==='caravan'){                                                   // a covered wagon: plank bed, canvas hoop, two wheels (drawn under its guards)
    const f=hd.x<0?-1:1,bx=x,by=y-u*.15;ctx.save();ctx.translate(bx,by);ctx.scale(f,1);
    ctx.fillStyle='#6b4a2a';ctx.fillRect(-u*1.1,-u*.55,u*2.2,u*.62);ctx.strokeStyle='#3d2814';ctx.lineWidth=1.5;ctx.strokeRect(-u*1.1,-u*.55,u*2.2,u*.62);
    ctx.fillStyle='#e9dcb8';ctx.beginPath();ctx.moveTo(-u*.95,-u*.55);ctx.bezierCurveTo(-u*.95,-u*1.6,u*.95,-u*1.6,u*.95,-u*.55);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(120,90,50,.55)';ctx.beginPath();ctx.moveTo(0,-u*1.3);ctx.lineTo(0,-u*.55);ctx.moveTo(-u*.5,-u*1.2);ctx.lineTo(-u*.5,-u*.55);ctx.moveTo(u*.5,-u*1.2);ctx.lineTo(u*.5,-u*.55);ctx.stroke();
    ctx.fillStyle='#2e2016';for(const wx of[-u*.6,u*.6]){ctx.beginPath();ctx.arc(wx,u*.12,u*.3,0,7);ctx.fill();ctx.fillStyle='#a9824f';ctx.beginPath();ctx.arc(wx,u*.12,u*.12,0,7);ctx.fill();ctx.fillStyle='#2e2016'}
    ctx.restore()}
  const soon3=!flatMap&&(window.World3D?World3D.state()!=='no':performance.now()-BORN<20000);   // the 3D map is on its way: do not fetch the painted men (400 KB) for that short time
  let drew=true;
  // back row first so front soldiers overlap them
  for(let i=n-1;i>=0;i--){const c=i%cols,r=Math.floor(i/cols),fx=x+(c-(cols-1)/2)*u*.62+(r?u*.3:0),fy=y+(r-.5)*u*.75;
    drew=!soon3&&Sprites.draw(ctx,'infantry',team,hd.x,hd.y,moving?'run':'idle',S.time+i*.37,fx,fy,size,1)&&drew}
  if(!drew){ctx.fillStyle=col;for(let i=0;i<n;i++){ctx.beginPath();ctx.arc(x+(i%cols-2)*u*.5,y+(Math.floor(i/cols)-.5)*u*.5,u*.18,0,7);ctx.fill()}}
  ctx.beginPath();ctx.arc(x,y-u*1.9,u*.62,0,7);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold '+(u*.6)+'px AscIcons,system-ui';ctx.textAlign='center';ctx.fillText(a.count,x,y-u*1.7);
  if(a.role==='patrol'){ctx.font=(u*.8)+'px AscIcons,system-ui';ctx.fillText('\u2694',x+u*.95,y-u*2.3)}
  if(S.selected===a.id){ctx.strokeStyle='#ffd978';ctx.lineWidth=3;ctx.strokeRect(x-u*2,y-u*1.1,u*4,u*2)}
  if(a.slow>0){ctx.fillStyle='#ffd978';ctx.font='bold '+(u*.6)+'px AscIcons,system-ui';ctx.fillText('slowed',x,y+u*1.6)}
  else if(a.role==='kingdom'&&a.lordName){const lab=RivalLords.firstName(a.lordName);ctx.font='bold '+Math.max(12,u*.62)+'px AscIcons,system-ui';ctx.strokeStyle='rgba(0,0,0,.75)';ctx.lineWidth=3;ctx.strokeText(lab,x,y+u*1.6);ctx.fillStyle='#ffd9c9';ctx.fillText(lab,x,y+u*1.6)}
  else if(team==='you'&&S.armies.filter(z=>z.owner==='you').length>1){const cm=commanderOf(a),lab=ArmyManage.cleanName(a.name)||(cm?ArmyManage.given(cm.name):'no commander');ctx.font='bold '+Math.max(10,u*.5)+'px AscIcons,system-ui';ctx.strokeStyle='rgba(0,0,0,.75)';ctx.lineWidth=3;ctx.strokeText(lab,x,y+u*1.6);ctx.fillStyle=cm?'#dfe9ff':'#ffb3a0';ctx.fillText(lab,x,y+u*1.6)}}
function arrow(a){const pts=[{x:a.x,y:a.y}];for(let i=a.prog.seg+1;i<a.path.length;i++)pts.push(a.path[i]);arrowPts(pts)}
function arrowPts(pts){if(pts.length<2)return;if(W3()){const Q=[],k=devicePixelRatio,wd=Math.max(5*k,Math.min(14*k,cam.s*.4));for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));for(let j=i>1?1:0;j<=n;j++)Q.push(toScreen(a.x+(b.x-a.x)*j/n+.5,a.y+(b.y-a.y)*j/n+.5))}
    ctx.save();ctx.lineCap=ctx.lineJoin='round';const wd2=Math.max(3.2*k,wd*.42);ctx.setLineDash([wd2*2.6,wd2*2.2]);ctx.lineDashOffset=-performance.now()/40*k;for(const[c,l]of[['rgba(253,246,227,.95)',wd2+3.4*k],['#b5301f',wd2]]){ctx.strokeStyle=c;ctx.lineWidth=l;ctx.beginPath();Q.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke()}const e=Q[Q.length-1],f=Q[Math.max(0,Q.length-4)],g=Math.atan2(e[1]-f[1],e[0]-f[0]),h=wd2*3;ctx.setLineDash([]);ctx.fillStyle='#b5301f';ctx.strokeStyle='rgba(253,246,227,.95)';ctx.lineWidth=3*k;ctx.beginPath();ctx.moveTo(e[0]+Math.cos(g)*h,e[1]+Math.sin(g)*h);ctx.lineTo(e[0]+Math.cos(g+2.4)*h,e[1]+Math.sin(g+2.4)*h);ctx.lineTo(e[0]+Math.cos(g-2.4)*h,e[1]+Math.sin(g-2.4)*h);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();return}
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(150,190,255,.65)';ctx.lineWidth=cam.s*.55;
  ctx.beginPath();pts.forEach((p,i)=>{const[x,y]=toScreen(p.x+.5,p.y+.5);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
  const a=pts[pts.length-2],b=pts[pts.length-1],ang=Math.atan2(b.y-a.y,b.x-a.x),[x,y]=toScreen(b.x+.5,b.y+.5),h=cam.s*1.3;
  ctx.fillStyle='rgba(170,205,255,.85)';ctx.beginPath();ctx.moveTo(x+Math.cos(ang)*h,y+Math.sin(ang)*h);ctx.lineTo(x+Math.cos(ang+2.5)*h,y+Math.sin(ang+2.5)*h);ctx.lineTo(x+Math.cos(ang-2.5)*h,y+Math.sin(ang-2.5)*h);ctx.fill();ctx.restore()}

// ---- input: tap to select/order, drag to pan, drag from the army to draw a path, pinch/wheel to zoom
const ptrs=new Map();let drag=null,pinch=null;
const army=()=>S.armies.find(a=>a.id===S.selected);
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===2){drag=null;const[p,q]=[...ptrs.values()];pinch={d:Math.hypot(p.x-q.x,p.y-q.y),s:atlas?atlas.k:cam.s};return}
  if(atlas){drag={mode:'pan',x:e.clientX,y:e.clientY,moved:0,start:null,sx:e.clientX,sy:e.clientY};return}
  const wp=toWorld(e.clientX,e.clientY),a=army();
  if(a&&!a.in&&Math.hypot(wp.x-a.x,wp.y-a.y)<Math.max(2.2,40/cam.s*devicePixelRatio))drag={mode:'draw',pts:[{x:a.x,y:a.y}],moved:0,start:wp,cx:e.clientX,cy:e.clientY};
  else drag={mode:'pan',x:e.clientX,y:e.clientY,moved:0,start:wp,cx:e.clientX,cy:e.clientY}});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
  if(pinch&&ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoom(pinch.s*d/pinch.d,(a.x+b.x)/2,(a.y+b.y)/2);return}
  if(!drag)return;
  if(drag.mode==='pan'&&atlas){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);atlas.x-=dx*devicePixelRatio/atlas.k;atlas.y-=dy*devicePixelRatio/atlas.k;atlasClamp();drag.x=e.clientX;drag.y=e.clientY;return}
  if(drag.mode==='pan'){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);if(drag.moved>8)chaseOff();cam.x-=dx*devicePixelRatio/cam.s;cam.y-=dy*devicePixelRatio/cam.s*(W3()?TILT/Math.sin(World3D.pitch()):1);clamp();drag.x=e.clientX;drag.y=e.clientY}
  else{const wp=toWorld(e.clientX,e.clientY),l=drag.pts[drag.pts.length-1];if(Math.hypot(wp.x-l.x,wp.y-l.y)>.5){drag.pts.push({x:wp.x,y:wp.y});drag.moved+=1;S.sel={pts:drag.pts}}}});
cv.addEventListener('pointerup',e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!drag)return;const d=drag;drag=null;
  if(d.mode==='draw'&&d.moved>3){S.sel=null;drawnPath(d.pts);return}
  S.sel=null;if(d.mode==='pan'&&d.moved<8||d.mode==='draw'){if(atlas)atlasTap(d.sx,d.sy);else if(d.start){if(W3()&&World3D.boo)World3D.boo(d.start.x+.5,d.start.y+.5);const men=S.armies.some(a=>!a.in&&(a.owner==='you'||seeFoe(a))&&Math.hypot(d.start.x-a.x,d.start.y-a.y)<1.4);tap(!men&&labelAt(d.sx??d.cx,d.sy??d.cy)||d.start)}}});
cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);drag=null;pinch=null});
cv.addEventListener('wheel',e=>{e.preventDefault();zoom((atlas?atlas.k:cam.s)*(e.deltaY<0?1.12:.89),e.clientX,e.clientY)},{passive:false});
function zoom(s,px,py){
  if(atlas){const b=atlasToWorld(px,py);if(s>mapMinS()*1.02){leaveAtlas(atlas.x,atlas.y,s);return}atlas.k=Math.max(atlasMinK(),s);const a2=atlasToWorld(px,py);atlas.x+=b.x-a2.x;atlas.y+=b.y-a2.y;atlasClamp();return}
  if(s<mapMinS()*.98&&!inside&&!battle&&!offer&&!contact){const c=toWorld(cv.width/2/devicePixelRatio,cv.height/2/devicePixelRatio);enterAtlas(c.x,c.y,mapMinS());return}   // zoomed out past the whole map: the world atlas
  const before=toWorld(px,py);cam.s=Math.min(S_MAX(),s);const after=toWorld(px,py);cam.x+=before.x-after.x;cam.y+=(before.y-after.y)*TILT;clamp()}
// dens and ruins that have been seen: what the player may tap to read about
function poiAt(wp){const hit=(o,r)=>Math.hypot(wp.x-o.x,wp.y-o.y)<r&&known(o.x,o.y);return S.places.find(pl=>pl.kind==='den'&&hit(pl,2.6))||(S.sites||[]).find(r=>hit(r,2.4))||(S.nodes||[]).find(r=>hit(r,2.6))||null}
function rivalText(p){const k=kingOf(p.kingdom||p.owner);if(!k)return p.name;const held=Kingdoms.heldBy(S.places,k).length,ar=Kingdoms.myArmies(S.armies,k),sty={Aggressive:'raids your places once it is strong enough',Defensive:'keeps its army at home',Expansionist:'grabs neutral villages and towns',Economic:'builds gold, fortifies and rarely fights'}[k.style];
  return p.name+' belongs to '+k.name+' ('+k.style+' ruler, '+k.alignment.toLowerCase()+'): it '+sty+'. Garrison '+Math.round(p.garrison)+' of '+p.max+'. The kingdom holds '+held+' place'+(held===1?'':'s')+(k.fallen?' and has fallen':'')+(k.lords&&k.lords.length?'. Its lords: '+lordLine(k):'')+(ar.some(a=>a.why&&a.target&&a.target!=='home')?'. '+(ar.find(a=>a.why&&a.target&&a.target!=='home').lordName?ar.find(a=>a.why&&a.target&&a.target!=='home').lordName+'\'s army':'Its army')+' is marching: '+ar.find(a=>a.why&&a.target&&a.target!=='home').why.replace(/^[A-Za-z]+ \u00b7 /,''):'')+'. Relations: '+(k.relation||0)+' ('+Kingdoms.statusOf(k).toLowerCase()+'). Send an army to its gate to attack, or open \u{1F3F3} Realms to deal with them.'}
function poiText(o){const L=Object.entries(o.loot||{}).map(([k,v])=>LOOT_IC[k]+' '+v).join('  ');
  if(o.kind==='den'){const g=Math.round(o.garrison),wait=Discoveries.refillSeconds(o);return o.name+' (danger tier '+o.tier+' of '+Discoveries.MAX_TIER+', stronger the farther from your castle). '+(g>=1?'A pack of about '+g+' lives here.':'It is cleared.')+' Beating it pays up to '+L+', in proportion to how much of its strength has come back'+(wait>0?' (back to half strength in about '+fmtTime(wait)+')':'')+'. Send an army to its door to fight; it never leaves.'}
  if(o.kind==='iron'||o.kind==='harbor'){const pay=Landmarks.pays(o),t=Object.entries(pay).map(([r,v])=>LOOT_IC[r]+' '+v+'/h').join('  '),who=o.owner==='you'?'You hold it':o.owner==='neutral'?'Nobody holds it':(kingOf(o.owner)?kingOf(o.owner).name:'A rival')+' holds it';
    return o.name+' (tier '+o.tier+' of '+Landmarks.MAX_TIER+', richer the farther from your castle). '+who+'. Held, it pays '+t+'. '+(o.owner==='you'?'A rival army that stands beside it for '+Landmarks.RAID_SECONDS+' seconds takes it.':'Send an army and let it stand beside it to '+(o.owner==='neutral'?'claim it; nobody guards it.':'take it; it falls after '+Landmarks.RAID_SECONDS+' seconds.'))}
  return o.name+(o.searched?': already searched.':': unsearched. Send an army and let it stand beside the ruin to search it once.')}
let scoutMode=false;
function sendScout(a,wp){scoutMode=false;scoutSync();const r=Scouts.launch(S.scouts,a,wp,{T,w,makeId:k=>ids.make(k)});
  if(!r.ok){info('Cannot send scouts: '+r.reason+'.');return false}
  K.scouted=true;info(Scouts.SIZE+' riders gallop out. They see far through the mist, turn round at the spot and ride back to the army. An enemy army that catches them kills them.');return true}
function tap(wp){if(scoutMode){const a=army();if(a){sendScout(a,wp);return}scoutMode=false;scoutSync()}
  const t=whatAt(wp),a=army();if(window.SendArmy&&SendArmy.tap(t))return;
  if(t.kind==='army'){picked=t.o.id;S.selected=t.o.id;info('Army selected: '+t.o.count+' soldiers. Tap the map to send it.');return}
  if(t.kind==='home'){tapHome(t.o);return}
  if(!a){info(t.kind==='poi'?poiText(t.o):'Tap your blue army first.');return}
  if(t.kind==='place')tapForeign(t.o);else if(t.kind==='foe')engage(a,t.o);else order(a,t.at)}
// what lies under a finger on the map: your army, your town, a den, ruin or mine, somebody's place, another army, or only land
function whatAt(wp){const d=o=>Math.hypot(wp.x-o.x,wp.y-o.y),nearPl=S.places.reduce((n,p)=>Math.min(n,d(p)),9),near=(L,r)=>L.filter(o=>d(o)<r).sort((a,b)=>d(a)-d(b))[0],at=o=>({x:Math.round(o.x),y:Math.round(o.y)});
  const mine=near(S.armies.filter(a=>a.owner==='you'&&!a.in),Math.min(2.4,nearPl+.4));if(mine)return{kind:'army',o:mine,at:at(mine)};   // whichever is nearer to the finger: the army or the town
  const foe=near(S.armies.filter(f=>f.owner!=='you'&&seeFoe(f)),2.4),home=near(S.places.filter(p=>p.owner==='you'),2.4),poi=poiAt(wp),pl=near(S.places.filter(p=>p.owner!=='you'&&p.kind!=='den'&&seePlace(p)),2.4),spot=home||poi||pl;
  if(foe&&(!spot||d(foe)<d(spot)-.3))return{kind:'foe',o:foe,at:at(foe)};if(home)return{kind:'home',o:home,at:at(home)};if(poi)return{kind:'poi',o:poi,at:{x:poi.x,y:poi.y}};if(pl)return{kind:'place',o:pl,at:at(pl)};
  const dim=near(S.places.filter(p=>p.owner!=='you'&&!known(p.x,p.y)),2.4);return dim?{kind:'dim',o:dim,at:at(dim)}:{kind:'land',at:at(wp)}}
// the road an army would take and how long it would need, before you say yes
function routeFor(a,to,o={}){const path=roadTo(a,to,!!o.chase);if(!path||path.length<2)return null;path[0]={x:a.x,y:a.y};const was=a.goal;a.goal=o.goal||null;const sec=marchSeconds(a,path);a.goal=was;return{path,sec:Math.max(1,Math.round(sec))}}
const marchSeconds=(a,path)=>T.travelTime(w,path,BASE*marchOf()*(a.owner==='you'&&commanderOf(a)?Commanders.mods(commanderOf(a)).speed:1)*bandSpeed(a),ROAD).seconds;
// your own town: a chosen army marches there and goes inside; with no army chosen, or on a second tap, you go in yourself
let picked=null;   // the army you chose yourself; one that is only chosen from the start does not march when you tap a town
function tapHome(pl){const a=army();if(a&&a.id===picked&&a.in!==pl.id&&a.into!==pl.id&&canHouse(pl)&&!inFight(a)){if(garrisonIn(a,pl)&&a.into)info(armyName(a)+' marches to '+pl.name+' and goes inside.'+arrives(a)+' Tap '+pl.name+' again to look inside yourself.');return}enterPlace(pl)}
// somebody else's place: a chosen army marches on it and moves in when it wins; with no army chosen you see what it is
function tapForeign(pl){const a=army();if(a&&friendly(pl)){if(garrisonIn(a,pl)&&a.into)info(armyName(a)+' marches to '+pl.name+' and stays there as a guest.'+arrives(a));return}if(a){order(a,{x:Math.round(pl.x),y:Math.round(pl.y)});if(isMarching(a)){a.goal=pl.id;const k=pl.kingdom&&kingOf(pl.kingdom);info(armyName(a)+' marches on '+pl.name+'.'+arrives(a)+' If you win, the army moves in.'+(k&&Kingdoms.statusOf(k)!=='War'?' You are not at war with '+k.name+': an attack will change that. Tap other ground to call it off.':''))}return}visitPanel(pl)}
const wallLine=pl=>{const c=cityOf(pl);return c?City.tell(c.spoiled&&c.spoiled.drain>S.time?Object.assign({},c,{moat:false}):c):''},spoiledNow=pl=>window.Deeds&&Deeds.broken?Deeds.broken(cityOf(pl),S.time):'',spoiledLine=pl=>{const t=spoiledNow(pl);return t?'<br><b style="color:#3f7a24">'+t+'</b>':''};
function visitPanel(pl){const k=pl.kingdom&&kingOf(pl.kingdom),d=document.createElement('div');panel.innerHTML='';panel.style.display='block';const x=btn('\u2715',null,()=>{panel.style.display='none'});x.style.float='right';x.setAttribute('aria-label','Close');d.id='visitpanel';d.style.cssText='margin:4px 0 8px;line-height:1.45';d.innerHTML='<b>'+pl.name+'</b> \u00b7 '+pl.kind+'<br>'+(k?k.name+' ('+Kingdoms.statusOf(k).toLowerCase()+')':'Belongs to no realm')+' \u00b7 garrison '+Math.round(pl.garrison||0)+(cityOf(pl)&&wallLine(pl)?'<br><small>'+wallLine(pl)+'</small>':'')+spoiledLine(pl)+(k?'<br><small>'+rivalText(pl)+'</small>':'<br><small>Win the fight at its gate and the place is yours.</small>');panel.append(x,d);
  const L=myArmies().filter(a=>!inFight(a)&&a.in!==pl.id).sort((a,b)=>Math.hypot(a.x-pl.x,a.y-pl.y)-Math.hypot(b.x-pl.x,b.y-pl.y)).slice(0,3);for(const a of L)panel.append(btn((friendly(pl)?'\u{1F6E1}':'\u2694')+' Send '+armyName(a)+' \u00b7 '+a.count+' soldiers',commanderOf(a)?null:'It has no commander',()=>{panel.style.display='none';S.selected=picked=a.id;tapForeign(pl)}));
  for(const a of S.armies)if(a.owner==='you'&&a.in===pl.id)panel.append(btn('March out with '+armyName(a),null,()=>{panel.style.display='none';marchOut(a);S.selected=a.id;centerOn(a);info(armyName(a)+' stands outside '+pl.name+', selected. Tap a place to send it.')}));
  if(friendly(pl)&&pl.kind!=='iron'&&pl.kind!=='harbor')panel.append(btn('\u{1F3F0} Look inside',null,()=>{panel.style.display='none';enterPlace(pl)}));
  if(window.RealmLife&&RealmLife.townSpy&&!friendly(pl)&&cityOf(pl)&&!(k&&(k.kin||Kingdoms.statusOf(k)==='Ally'))){const b=btn('\u{1F5DD} Send a spy',null,()=>RealmLife.townSpy(pl));b.dataset.spy='1';panel.append(b)}
  if(k&&!k.fallen)panel.append(btn('\u{1F3F3} Talk to '+k.name,null,()=>{if(k.kin||!window.AllianceScreen)return realmPanel();k.met=true;panel.style.display='none';AllianceScreen.open(k.id)}))}
function nearFoe(a,d){return S.armies.some(f=>f.owner==='foe'&&Math.hypot(f.x-a.x,f.y-a.y)<d)}
// merchants of a realm: robbing them is remembered (goods still come home with you)
const ownerOfCaravan=f=>{if(f.role!=='caravan'||f.trade)return null;const p=S.places.find(p=>p.id===f.from);return p?kingOf(p.owner):null};
function engage(a,foe){a.goal=null;if(foe.role==='caravan'&&foe.trade){info('That is your own trade wagon. Look after it: Economy, Trade routes.');return}a.into=null;a.attack=foe.id;const r=cmds.dispatch({type:'move',army:a.id,to:{x:foe.x,y:foe.y},chase:true},{tick:Math.floor(S.time)});
  if(!r.ok){a.attack=null;info('Cannot reach that army: '+r.reason+'.');return}info('Attacking the '+describeFoe(foe).replace(/ \(.*/,'')+'. Your army will engage it on contact.'+(k=>k?' They carry goods of '+k.name+': robbing them costs 12 relations.':'')(ownerOfCaravan(foe)))}
function order(a,to){a.into=null;a.goal=null;{const g=S.places.find(p=>p.owner!=='you'&&p.kind!=='den'&&p.kind!=='camp'&&Math.hypot(p.x-to.x,p.y-to.y)<2);if(g)a.goal=g.id}   // also when the place still lies in the mist
  if(a.owner==='you'&&!commanderOf(a)){info('This army has no commander. Hire one at a Tavern and assign them first.');return}a.rush=false;if(nearFoe(a,3.5)&&!a.attack)a.slow=5;else if(a.attack)a.attack=null;const r=cmds.dispatch({type:'move',army:a.id,to},{tick:Math.floor(S.time)});
  if(!r.ok){info('Order refused: '+r.reason+'.');return}report(a)}
function drawnPath(pts){const a=army();if(!a)return;a.into=null;if(nearFoe(a,3.5))a.slow=5;a.attack=null;
  // use the drawn line where it is walkable, otherwise route to where the finger ended
  const cells=[];for(const p of pts){const c={x:Math.round(p.x),y:Math.round(p.y)};if(T.cellSpeed(w,c.x,c.y)<=0){order(a,{x:c.x,y:c.y});return}cells.push(p)}
  const path=[{x:a.x,y:a.y},...cells.filter((_,i)=>i%2===0),pts[pts.length-1]];
  const r=cmds.dispatch({type:'move',army:a.id,path},{tick:Math.floor(S.time)});if(!r.ok){info('Order refused: '+r.reason+'.');return}report(a)}
function report(a){if(a.owner==='you'&&a.id===S.selected)picked=a.id;const sec=Math.max(1,Math.round(marchSeconds(a,a.path))),on=roadShare(a.path);a.takes=sec>=60?Math.floor(sec/60)+' min '+String(sec%60).padStart(2,'0')+' s':sec+' s';a.due=S.time+sec;
  info('Marching. Arrives in about '+a.takes+'.'+(on>.5?' Most of the way is on a road.':on>.1?' Part of the way is on a road.':''))}
// the share of a route that runs over trail cells
function roadShare(path){let n=0,r=0;for(let i=1;i<path.length;i++){const A=path[i-1],B=path[i],st=Math.max(1,Math.ceil(Math.hypot(B.x-A.x,B.y-A.y)*4));for(let k=0;k<st;k++){const f=(k+.5)/st,x=Math.round(A.x+(B.x-A.x)*f),y=Math.round(A.y+(B.y-A.y)*f);n++;if(ROAD[y*N+x])r++}}return n?r/n:0}
if(document.fonts&&document.fonts.load)document.fonts.load('16px AscIcons','\u{1FA99}').catch(()=>{});      // the drawn icons (tools/art/icon-font.py) are used on the canvas too
let infoAt=0,infoText='';function info(t){const e=$('info');e.textContent=t;e.style.opacity='1';e.style.pointerEvents='';infoAt=performance.now()}

// ---- time, movement, the foe, and contact options with a 10-second window
let contact=null,last=performance.now();
const marchOf=()=>window.Court?Court.season(S.time).march:1;
// the accounts of the realm: income, building, training, upkeep. The time since the last look is added up, so nothing is lost
let econLag=0,econAt=-1e9;function accounts(){const dt=econLag;econLag=0;if(!(dt>0)&&K.fielded!=null)return;K.fielded=S.armies.filter(a=>a.owner==='you').reduce((n,a)=>n+a.count*(commanderOf(a)?Commanders.mods(commanderOf(a)).upkeep:1),0);econTick(dt);K.res.gold+=Kingdoms.allyIncome(S.kingdoms)*dt;nodeTick(dt);
    for(const pl of S.places)syncPool(pl);K.soldiers=S.places.filter(pl=>pl.owner==='you'&&!isCastle(pl)&&pl.kind!=='camp').reduce((n,pl)=>n+poolSum(poolOf(pl)),0); // troops at held places are soldiers too (upkeep)
    for(const cm of K.commanders||[])if(cm.army&&!S.armies.some(z=>z.id===cm.army))cm.army=null;   // a commander whose army was destroyed is free again
}
const covered=()=>!!(battle&&battle.view&&window.CampaignBattle&&CampaignBattle.covers);
function frame(now){if(covered()&&now-last<95){requestAnimationFrame(frame);return}ctSync();if(atlas&&(battle||inside||offer||contact))leaveAtlas(atlas.x,atlas.y,null);clamp();syncFit();miniSync(now);scoutSync();atlasSync();const dt=Math.max(0,Math.min(.1,(now-last)/1000))*S.speed;last=now;S.time+=dt;
  if(!battle)Places.tick(S.places,dt);
  if(!(contact||offer||battle)&&S.scouts.list.length)for(const e of Scouts.tick(S.scouts,{T,w,armies:S.armies,hostile:hostileArmy,base:BASE},dt)){
    if(e.type==='turned')info('Your scouts reached the spot and are riding back.');
    else if(e.type==='back')toast('Scouts are back with their army','\u{1F52D}');
    else if(e.type==='killed')toast('Your scouts were caught and killed ('+Scouts.SIZE+' riders lost)','\u{1F480}');
    else if(e.type==='lost')toast('Your scouts lost their army and scattered','\u{1F52D}')}
  econLag+=dt;if(now-econAt>=200){econAt=now;accounts()}
  // an army that stops beside an unsearched ruin searches it once
  for(const me0 of S.armies.filter(a=>a.owner==='you')){if(!(!me0.path||(me0.prog&&me0.prog.done)))continue;const ru=Discoveries.ruinNear(S.sites||[],me0.x,me0.y);
    if(ru&&!inFight(me0)){const loot=Discoveries.searchRuin(ru),got=grantLoot(loot);info('Your army searches the '+ru.name+' and finds '+got+'.');toast('Searched the '+ru.name+': '+got,'🏺')}}
  // an army that stops beside a place it does not own has to beat the garrison
  for(const me0 of S.armies.filter(a=>a.owner==='you')){                    // every one of your armies: stopping beside a place you do not own starts its fight
   if(!me0.in&&!contact&&!offer&&!battle&&S.time>(S.coolUntil||0)&&S.time>2&&(!me0.path||(me0.prog&&me0.prog.done))){
     const pl=S.places.find(q=>q.owner!=='you'&&!(q.kingdom&&peaceful(kingOf(q.kingdom)))&&Math.hypot(q.x-me0.x,q.y-me0.y)<2.8);   // standing at an ally's or a fellow clan's gate is a visit, not an attack: declare war first
     if(pl&&pl.garrison>=1){me0.attack=null;offerBattle(me0,{id:'garrison-'+pl.id,owner:'foe',x:pl.x,y:pl.y,count:Math.max(10,Math.round(pl.garrison)),place:pl,path:null})}}}
  if(S.time>2)Life.tick(lifeEnv(),S.life,dt,!!(contact||offer||battle));if(window.TradeUI)TradeUI.tick(!!(contact||offer||battle));if(window.WildsUI)WildsUI.tick(!!(contact||offer||battle||inside));
  if(S.time>2){Kingdoms.tick(kingEnv(),S.kingdoms,dt,!!(contact||offer||battle));if(rebakeSoon&&!battle&&!inside){rebakeSoon=false;rebake()}}
  for(const a of S.armies){if(a.owner==='foe'&&!a.role&&(!a.path||a.prog.done)&&!contact){const to=Math.random()<.5?{x:S.places[0].x+3,y:S.places[0].y+2}:HOMEP&&a.home?{x:a.home.x,y:a.home.y}:{x:S.places[1].x,y:S.places[1].y};
      const p=T.findPath(w,{x:a.x,y:a.y},to);if(p){a.path=p;a.path[0]={x:a.x,y:a.y};a.prog={seg:0,f:0}}}
    if(a.path&&a.prog&&!a.prog.done&&!(contact||offer||battle)){const px=a.x,py=a.y,r=T.advance(w,a.path,a.prog,dt,BASE*marchOf()*(a.owner==='foe'?(a.speed||.8):1)*(a.slow>0?.55:1)*(a.rush?2.2:1)*(a.owner==='you'&&typeof commanderOf==='function'&&commanderOf(a)?Commanders.mods(commanderOf(a)).speed:1)*bandSpeed(a),ROAD);a.prog=r;if(r.done)a.rush=false;a.x=r.x;a.y=r.y;if(Math.hypot(a.x-px,a.y-py)>1e-4)a.heading={x:a.x-px,y:a.y-py}}
    if(!(contact||offer||battle)&&!a.trade)Warbook.march(a,dt,!!(a.path&&a.prog&&!a.prog.done));
    if(a.slow>0)a.slow=Math.max(0,a.slow-dt)}
  // an attack order: keep heading for the enemy (it moves too), and fight on contact without asking
  garrisonTick();
  // an army never rests inside water: if its position rounds into a river or the sea, step it to dry land
  for(const a of S.armies){if(!a.in&&T.cellSpeed(w,Math.round(a.x),Math.round(a.y))<=0){const n=T.nearestWalkable(w,a);if(n){a.x=n.x;a.y=n.y;if(a.path)a.path[a.prog.seg]={x:a.x,y:a.y}}}}
  for(const hunter of S.armies.filter(a=>a.owner==='you'&&a.attack)){const prey=S.armies.find(f=>f.id===hunter.attack);
  if(!prey){hunter.attack=null;continue}
  if(!offer&&!battle){hunter.rep=(hunter.rep||0)+dt;if(hunter.rep>1){hunter.rep=0;const p=T.findPath(w,{x:hunter.x,y:hunter.y},{x:prey.x,y:prey.y},undefined,{snapTo:true});if(p){hunter.path=p;hunter.path[0]={x:hunter.x,y:hunter.y};hunter.prog={seg:0,f:0}}}
    if(Math.hypot(hunter.x-prey.x,hunter.y-prey.y)<2.6){hunter.attack=null;hunter.path=null;offerBattle(hunter,prey)}}}
  let me=null,foe=null;for(const a of S.armies)if(a.owner==='you'&&!a.in)for(const f of S.armies)if(f.owner==='foe'&&f.role!=='caravan'&&!(f.role==='kingdom'&&peaceful(kingOf(f.kid)))&&!leftAlone(a,f)&&!me&&Math.hypot(a.x-f.x,a.y-f.y)<2.6){me=a;foe=f}  // the first of your armies an enemy army reaches
  if(me&&foe&&!contact&&!offer&&!battle&&S.time>(S.coolUntil||0)&&Math.hypot(me.x-foe.x,me.y-foe.y)<2.6&&S.time>2)startContact(me,foe);
  if(contact){contact.left-=dt/Math.max(S.speed,1)*(S.speed?1:0);$('ctime').textContent=Math.max(0,Math.ceil(contact.left))+' s';if(contact.left<=0)resolveContact(null)}
  if(offer){offer.left-=dt/Math.max(S.speed,1);$('ctime').textContent='They start without you in '+Math.max(0,Math.ceil(offer.left))+' s';if(offer.left<=0)endOffer(false)}
  if(battle&&battle.view){Squads.step(battle,Math.min(.1,(now-(frame.l||now))/1000)*(battle.slow?.3:1));if(battle.over)finishBattle()}
  frame.l=now;
  if(!battle&&!inside&&typeof fogTick==='function')fogTick(Math.min(.1,Math.max(0,(now-(frame.f||now))/1000)));frame.f=now;
  if(battle&&battle.view){if(window.Town3D&&Town3D.ready())Town3D.release();else if(window.GL3&&GL3.gl)GL3.close();if(!covered())drawBattle(battle)}else if(inside)drawInside();else if(!(window.WildsUI&&WildsUI.covered)){if(!atlas&&!W3()&&!map3Soon())paintGround(now);draw()}if(W3()&&!flatTown&&!battle&&!inside&&window.Town3D&&Town3D.state()==='none'&&!townAsked&&GL3.losses<3&&now-(frame.w3||(frame.w3=now))>2500){townAsked=true;Town3D.start(()=>{townAsked=false})}requestAnimationFrame(frame)}   // nothing to draw while a game of the wild covers the map
// paint missing ground: a burst before the first picture, then a slice of each frame. A slow device already draws few frames a second, so there the slice grows
// with the frame time (up to 80 ms); otherwise a view would take far longer to fill in on exactly the devices that need it soonest.
// the painted map and town are only for devices without 3D. While the 3D one is on its way a sheet of paper waits instead, so nobody sees the old picture first
let townAsked=false;const BORN3=performance.now(),map3Soon=()=>!flatMap&&!!window.World3D&&(World3D.state()==='none'||World3D.state()==='loading')&&performance.now()-BORN3<60000,
  town3Soon=()=>{if(flatTown||!window.Town3D||!inside)return false;const s=Town3D.state();if(s==='none'){if(window.GL3&&GL3.losses>2)return false;Town3D.start()}return(s==='none'||s==='loading')&&performance.now()-(inside.since||(inside.since=performance.now()))<30000};
function sheet(text){if(window.GL3)GL3.hide();const k=devicePixelRatio,W=cv.width,H=cv.height;ctx.fillStyle='#f6f0dd';ctx.fillRect(0,0,W,H);ctx.fillStyle='#8a3b16';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font='bold '+24*k+'px Almendra,system-ui';ctx.fillText(text,W/2,H*.46);const t=performance.now()/260;ctx.fillStyle='#c98a2b';for(let i=0;i<3;i++){ctx.globalAlpha=.35+.65*Math.max(0,Math.sin(t-i*.9));ctx.beginPath();ctx.arc(W/2+(i-1)*20*k,H*.46+26*k,4.5*k,0,7);ctx.fill()}ctx.globalAlpha=1}
function paintGround(now){const last=paintGround.t;paintGround.t=now;if(!last){GR.flush(cam,cv.width,cv.height,600);return}GR.step(cam,cv.width,cv.height,4,Math.max(14,Math.min(80,(now-last)*.6)))}
function describeFoe(f){if(f.role==='kingdom'){const k=kingOf(f.kid);return(f.lordName?f.lordName+' \u00b7 ':'')+(k?k.name:'Rival')+' army ('+f.count+(Warbook.tiredWord(f)?', '+Warbook.tiredWord(f):'')+')'}return Life.describe(f)}
const passed=new Set(),passKey=(a,f)=>a.id+'|'+f.id;   // armies you chose to leave alone: no new question until they have been out of reach
function leftAlone(a,f){const k=passKey(a,f);if(!passed.has(k))return false;if(Math.hypot(a.x-f.x,a.y-f.y)>5){passed.delete(k);return false}return true}
const peaceful=k=>!!k&&(Kingdoms.statusOf(k)==='Ally'||k.kin&&Kingdoms.statusOf(k)!=='War');
// who stands in front of you: the beast of a den, or the lord who leads the army
const BEASTS=[[/wolf/i,0],[/bear/i,1],[/troll/i,2],[/bog/i,3],[/scorpion/i,4],[/boar/i,5],[/drake/i,6],[/frost/i,7]];
function foeFace(f){const e=$('cface');if(!e)return;const den=f&&f.place&&f.place.kind==='den',b=(den||f&&f.beast)&&window.MonsterArt&&BEASTS.find(b=>b[0].test(den?f.place.name:f.beast));let t='';try{t=b?MonsterArt.draw(b[1],96):f&&f.lord&&window.Portraits?Portraits.portraitSVG(f.lord,96):''}catch(x){}e.innerHTML=t}
function startContact(me,foe){foeFace(foe);contact={left:10,me,foe,cool:0};$('cmsg').textContent=''+describeFoe(foe)+' is in reach. What do you do?';adviceLine(me,foe,false);$('contact').style.display='block'}
function resolveContact(choice){const c=contact;$('contact').style.display='none';
  if(choice==='attack')offerBattle(c.me,c.foe);
  else if(choice==='withdraw'){const h=homeBase(c.me);if(h){info('You pull back toward '+(isCastle(h)?'the castle':h.name)+'.');order(c.me,{x:h.x+4,y:h.y+3});if(isMarching(c.me))c.me.into=h.id}else{info('You have no place to fall back to. You hold position.');c.me.path=null}}
  else if(choice==='hold'){info('You hold position.');c.me.path=null}
  else info('No decision made. The armies move past each other.');
  if(choice!=='attack')passed.add(passKey(c.me,c.foe));
  contact=null;S.coolUntil=S.time+8;
  // the foe keeps its own decision: it walks on, so it leaves reach on its own
  setTimeout(()=>{},0)}
$('contact').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c==='enter'&&offer)endOffer(true);else if(b.dataset.c==='auto'&&offer)endOffer(false);else if(contact)resolveContact(b.dataset.c)});

// ---- the squad battle: enter it and drive the squads, or let it simulate itself
let battle=null,offer=null;
const LINEUP={you:[['infantry',.42],['archers',.33],['cavalry',.25]],foe:[['infantry',.44],['archers',.31],['cavalry',.25]]};
function lineup(a,side){if(a.troops){const l=['infantry','archers','cavalry'].filter(t=>a.troops[t]>=1).map(t=>({type:t,count:Math.round(a.troops[t])}));if(l.length)return l}
  return LINEUP[side].map(([type,f])=>({type,count:Math.round(a.count*f)}))}
const troopsOf=a=>a.troops||Object.fromEntries(LINEUP.you.map(([t,f])=>[t,Math.round(a.count*f)]));
// how many battles you led yourself: the first ones come with fewer buttons and more time
const led=()=>K.led??(K.renownLedger&&K.renownLedger.ids||[]).length;
function offerBattle(me,foe){foeFace(foe);offer={me,foe,left:led()<3?45:20};{const kv=foe.role==='kingdom'?kingOf(foe.kid):foe.place&&foe.place.kingdom?kingOf(foe.place.kingdom):null;if(kv&&me.owner==='you'){breakPact(kv);const was=Kingdoms.statusOf(kv);Kingdoms.hostile(kv,Kingdoms.ATTACK_HIT);kv.met=true;if(was!=='War')toast('You attacked '+kv.name+': relations fall to '+kv.relation+(Kingdoms.statusOf(kv)==='War'?' (war)':''),'\u{1F4DC}')}}const el=$('contact');el.style.display='block';$('cmsg').textContent=foe.place?'Attack on '+foe.place.name:'Battle in the open';adviceLine(me,foe,false);
  $('ctime').textContent='';for(const[c,t]of[['enter','Lead them'],['auto','Let them fight']]){let b=el.querySelector('[data-c='+c+']');if(!b){b=document.createElement('button');b.dataset.c=c;el.append(b)}b.textContent=t}
  el.querySelectorAll('button').forEach(b=>{b.style.display=b.dataset.c==='enter'||b.dataset.c==='auto'?'':'none'})}
// a line of advice before a fight (warbook.js): who is stronger, who is tired, what kind of man leads them
function oddsOf(me,foe,defending){const pl=foe.place||defending,k=foe.kid?kingOf(foe.kid):pl&&pl.kingdom?kingOf(pl.kingdom):null,l=k&&k.lords&&k.lords.find(l=>l.id===foe.lord),walls=pl&&pl.kind!=='camp'&&pl.kind!=='den'?Kingdoms.WALLED[pl.kind]||1:1,pc=pl&&!defending&&pl.kind!=='camp'&&pl.kind!=='den'&&cityOf(pl);
  return{mine:Math.max(1,me.count),foe:Math.max(1,foe.count),myTired:me.tired,foeTired:foe.tired,walls:defending?1/walls:walls*(pc?City.tough(pc):1),defending:!!defending,fault:l&&Warbook.faultOf(l.personality),biome:T.NAMES[w.biome[Math.round(me.y)*N+Math.round(me.x)]]}}
function adviceLine(me,foe,defending){const pl=foe.place||defending,pc=pl&&!defending&&pl.kind!=='camp'&&pl.kind!=='den'&&cityOf(pl),how=pc&&(wallLine(pl)+(spoiledNow(pl)?' '+spoiledNow(pl):''));
  const O=oddsOf(me,foe,defending),L=Warbook.counsel(O),V=Warbook.verdict(O),n1=Math.round(me.count),n2=Math.round(foe.count),q=Warbook.ratio(O),share=Math.max(8,Math.min(92,100*q/(1+q)));
  // both armies side by side, and one plain word on how it looks
  {const v=document.createElement('div');v.id='versus';v.innerHTML='<div><b>You '+n1+'</b><b>'+n2+' Enemy</b></div><i><u style="width:'+share.toFixed(0)+'%"></u></i><strong class="'+V[0]+'">'+V[1]+'</strong>';$('cmsg').append(v)}
  const d=document.createElement('div');d.dataset.counsel='1';d.style.cssText='margin-top:6px;font-size:13px;line-height:1.35;opacity:.92';d.textContent=(how?[how,L[0]]:L).join(' ');$('cmsg').append(d)}
function endOffer(enter){const el=$('contact');el.style.display='none';el.querySelectorAll('button').forEach(b=>{b.style.display=b.dataset.c==='enter'||b.dataset.c==='auto'?'none':''});
  const o=offer;offer=null;if(enter)K.led=led()+1;for(const a of o.defend?defendersAt(o.defend):[o.me])if(a&&a.owner==='you'&&!a.ally)wholeMix(a);if(o.defend){startDefence(o,enter);return}battle=o.foe.place?Squads.create(lineup(o.me,'you'),lineup(o.foe,'foe'),undefined,siegeLayout(o.foe.place),(o.foe.place.kind!=='camp'&&o.foe.place.kind!=='den')?{mode:'engage',siege:true,attacker:'you',auto:enter?['foe']:['foe','you']}:{mode:'engage'}):Squads.create(lineup(o.me,'you'),lineup(o.foe,'foe'),FIELD,undefined,Object.assign({},FIELD_OPTS,{mode:'engage'}));battle.me=o.me;battle.foe=o.foe;battle.view=enter;battle.sel=null;battle.biome=T.NAMES[w.biome[Math.round(o.me.y)*N+Math.round(o.me.x)]];battle.site=o.foe.place?o.foe.place.kind:null;if(battle.site&&cityOf(o.foe.place)){battle.roads=organic(o.foe.place,false).roads;if(enter&&battle.siege)info('Siege of '+o.foe.place.name+': place your squads, then select one and tap the gate or a wall to batter it. Archers can shoot the defenders on the walls.')}if(!battle.site){setupField(battle,o.me,o.foe);fitBattle(battle,false);if(enter)info('Drag the ground to look around · pinch or wheel to zoom · ⤢ whole field')}else{const fs=battle.squads.filter(q=>q.side==='foe'&&!q.onWall),hall=(battle.blocks||[]).find(r=>r.t==='keep');fs.forEach((q,i)=>{const tx=hall?hall.x-3.2:28,ty=(hall?hall.y+hall.h/2:12)+(i-(fs.length-1)/2)*3.4,o=Squads.openNear(battle,tx,ty);q.x=o.x;q.y=o.y})}
  {const cm=commanderOf(o.me);if(o.me.owner==='you'&&cm){const m=Commanders.mods(cm);for(const q of battle.squads)if(q.side==='you'){q.mult=m.dmg*m.type[q.type];q.armor=m.armor;q.moraleMul=m.morale;if(q.type==='archers')q.rangeMul=m.range;q.siegeMul=m.siege;q.wallMul=m.wall;if(q.type==='cavalry'){q.chargeMul=m.charge;q.charges=m.charges}if(m.moraleFloor)q.moraleFloor=m.moraleFloor}battle.cmd=cm}clanHand();bandHand()}
  if(!enter)playOut()}
// ---- the big open battlefield: 96 x 56 units with its own camera (drag empty ground to look around, pinch or wheel to zoom, ⤢ to see it all)
const WS=.175,FIELD={w:96,h:56},FIELD_OPTS={youX:34,foeX:62,gap:6,deployMax:46};
const BZ_MIN=1,BZ_MAX=5;
function battleBox(b){const W=cv.width,H=cv.height,k=devicePixelRatio,f=fieldBox(W,H,k,b.size.w,b.size.h);if(!b.cam)return f;
  const u=f.u*b.cam.z,cy=f.oy+f.u*b.size.h/2;return{sx:u,sy:u,u,ox:W/2-b.cam.x*u,oy:cy-b.cam.y*u}}
// keep the view on the field: zoom between the whole field and close-up, and never pan past the edges
function clampBattle(b){const c=b.cam,W=cv.width,H=cv.height,k=devicePixelRatio,f=fieldBox(W,H,k,b.size.w,b.size.h);c.z=Math.max(BZ_MIN,Math.min(BZ_MAX,c.z));
  const u=f.u*c.z,vw=W/u,vh=f.availH/u;c.x=vw>=b.size.w?b.size.w/2:Math.max(vw/2,Math.min(b.size.w-vw/2,c.x));c.y=vh>=b.size.h?b.size.h/2:Math.max(vh/2,Math.min(b.size.h-vh/2,c.y))}
// start the view close enough to read the squads (about 44 x 28 units on screen, more if the armies need it), centred on the two armies; all=true shows the whole field
function fitBattle(b,all){const live=b.squads.filter(q=>!q.dead&&!q.routed);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of live){x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)}
  if(!live.length){x0=0;x1=b.size.w;y0=0;y1=b.size.h}
  const W=cv.width,k=devicePixelRatio,f=fieldBox(W,cv.height,k,b.size.w,b.size.h),fitZ=Math.min(W/((x1-x0+16)*f.u),f.availH/((y1-y0+20)*f.u));
  b.cam={x:(x0+x1)/2,y:(y0+y1)/2,z:all?BZ_MIN:Math.min(BZ_MAX,Math.max(BZ_MIN,Math.min(b.size.w/44,b.size.h/28,fitZ),9*k/f.u))};
  if(!all){const fillZ=Math.min(BZ_MAX,f.availH/(b.size.h*f.u));if(fillZ>b.cam.z&&W/(fillZ*f.u)>=x1-x0+6)b.cam.z=fillZ; // tall phone: fill the screen with ground when both armies still fit across
    if(cv.height/k<500)b.cam.y-=3}                                                                     // short landscape phone: leave room for the setup line at the top
  clampBattle(b)} // never smaller than 9 CSS px per unit, so squads stay readable on a short landscape phone
function zoomBattle(b,z,px,py){const p0=bpos(b,px,py);b.cam.z=z;clampBattle(b);const p1=bpos(b,px,py);b.cam.x+=p0.x-p1.x;b.cam.y+=p0.y-p1.y;clampBattle(b)}
// squads outside the view get an arrow at the screen edge in their colour, so nothing gets lost on a big field
function edgeMarkers(b,P){const W=cv.width,H=cv.height,k=devicePixelRatio,top=(barY()+30)*k,ib=$('info').getBoundingClientRect(),bot=(ib.height?ib.top-6:H/k-80)*k,m=18*k;
  for(const q of b.squads){if(q.dead||q.routed)continue;const[x,y]=P(q.x,q.y);if(x>=0&&x<=W&&y>=top&&y<=bot)continue;
    const cx=W/2,cy=(top+bot)/2,dx=x-cx,dy=y-cy,t=Math.min((W/2-m)/Math.max(1e-6,Math.abs(dx)),((bot-top)/2-m)/Math.max(1e-6,Math.abs(dy))),ex=cx+dx*t,ey=cy+dy*t,a=Math.atan2(dy,dx);
    ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.fillStyle=q.side==='you'?'#3a73d6':'#c63a34';ctx.strokeStyle='#fff';ctx.lineWidth=2*k;ctx.beginPath();ctx.moveTo(11*k,0);ctx.lineTo(-7*k,-8*k);ctx.lineTo(-7*k,8*k);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}}
// ⤢ button: flip between the whole field and the close view
const bfit=document.createElement('button');bfit.id='bfit';bfit.style.cssText='position:fixed;right:10px;top:calc(100px + env(safe-area-inset-top,0px));z-index:7;display:none;min-height:40px;padding:6px 12px;border-radius:10px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font-size:14px';
bfit.onclick=()=>{const b=battle;if(!b||!b.cam)return;fitBattle(b,b.cam.z>BZ_MIN+.01)};document.body.append(bfit);
function syncFit(){syncMode();const on=!!(battle&&battle.view&&battle.cam);bfit.style.display=on?'block':'none';if(on){const tp=(barY()+38)+'px';if(bfit.style.top!==tp)bfit.style.top=tp;const t=battle.cam.z>BZ_MIN+.01?'⤢ Whole field':'⤡ Close up';if(bfit.textContent!==t)bfit.textContent=t}}
// ⚔ All engage / ✋ All hold: a stance for every squad of yours (setup included). The default at the start of every battle is engage, so your squads
// attack the moment the countdown ends; hold keeps them standing and shooting; any order you give a squad still wins.
const bmode=document.createElement('div');bmode.id='bmode';bmode.style.cssText='position:fixed;right:10px;top:calc(148px + env(safe-area-inset-top,0px));z-index:7;display:none;flex-direction:column;gap:6px;align-items:stretch';
for(const[m,t]of[['engage','⚔ All engage'],['hold','✋ All hold']]){const e=document.createElement('button');e.dataset.mode=m;e.textContent=t;e.style.cssText='min-height:40px;padding:6px 10px;border-radius:10px;border:2px solid #8a6a48;color:#4a3222;font-size:14px;background:#f6e2b3';
  e.onclick=()=>{const b=battle;if(!b||b.over)return;Squads.setMode(b,'you',m);info(m==='engage'?'All squads engage: they attack the nearest enemy and keep fighting until you tell them to hold.':'All squads hold: they stand where they are and shoot anything in range. Tap a squad then the map to move it.');syncFit()};bmode.append(e)}
document.body.append(bmode);
function syncMode(){const on=!!(battle&&battle.view&&battle.cam&&!battle.over);bmode.style.display=on?'flex':'none';if(on){const nar=innerWidth<520,tp=(barY()+(nar?38:86))+'px';if(bmode.style.top!==tp)bmode.style.top=tp;const fd=nar?'row':'column',lf=nar?'10px':'auto',rt=nar?'auto':'10px';if(bmode.style.flexDirection!==fd){bmode.style.flexDirection=fd;bmode.style.left=lf;bmode.style.right=rt}const cur=Squads.modeOf(battle,'you');for(const e of bmode.children){const a=e.dataset.mode===cur;e.style.background=a?'#2f6b3a':'#5b3b1a';e.style.borderColor=a?'#9be08a':'#c9a24a'}}}
// the battle/city field (40 x 24) is drawn with one scale for both axes and centred, so nothing stretches on a tall phone
// the strip under the top bar (it wraps to more lines on a narrow phone, so measure it)
let barV=0,barAt=-1e9;const barY=()=>{const n=performance.now();if(n-barAt>250){barAt=n;barV=Math.max(56,Math.round($('top').getBoundingClientRect().bottom))}return barV};addEventListener('resize',()=>{barAt=-1e9});
function fieldBox(W,H,k,fw=40,fh=24){const top=(barY()+40)*k,availH=H-top-74*k,u=Math.min(W/fw,availH/fh);return{sx:u,sy:u,ox:(W-fw*u)/2,oy:top+(availH-fh*u)/2,u,top,availH}}
function fieldPos(px,py,fw=40,fh=24){const k=devicePixelRatio,f=fieldBox(cv.width,cv.height,k,fw,fh);return{x:(px*k-f.ox)/f.sx,y:(py*k-f.oy)/f.sy}}
const bpos=(b,px,py)=>{const k=devicePixelRatio,f=battleBox(b);return{x:(px*k-f.ox)/f.sx,y:(py*k-f.oy)/f.sy}};
function figCount(q){return q.dead?0:Math.max(1,Math.min(12,Math.ceil(q.count/(q.start/12))))}
// the fight happens inside the place itself: its walls, gate and buildings fill the defenders' end of the field
// siege drawing: rubble where a section fell, cracks and dust while it is battered, a barred door on a shut gate
function rubble(px,py,w,h,t){ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(px,py-h*.3,w,h*.45);const cols=t==='palisade'?['#5e4630','#7a5c3c','#4a3624']:['#7c776c','#8f8a80','#66625a'];
  for(let i=0;i<10;i++){const rx=px+hash(i+(px|0),3)*w*.9+w*.05,ry=py-hash(i,5+(py|0))*h*.5,s2=Math.max(3,(h+w)*.06*(.6+hash(i,9)));ctx.fillStyle=cols[i%cols.length];ctx.beginPath();ctx.moveTo(rx,ry-s2);ctx.lineTo(rx+s2,ry);ctx.lineTo(rx+s2*.2,ry+s2*.6);ctx.lineTo(rx-s2*.8,ry+s2*.3);ctx.fill()}}
function cracks(r,tx,ty,w,h,sxx){const f=1-r.hp/r.max;if(f<.1)return;const n=Math.ceil(f*7);ctx.strokeStyle='rgba(25,18,12,'+Math.min(.85,.3+f)+')';ctx.lineWidth=Math.max(1.2,sxx*.07);ctx.lineCap='round';
  for(let i=0;i<n;i++){let x=tx+hash(i+(tx|0),11)*w,y=ty+h*.1;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<3;j++){x+=(hash(i*3+j,13)-.5)*w*.18;y+=h*.28;ctx.lineTo(x,y)}ctx.stroke()}}
function dust(b,r,px,py,w,h,now){if(b.t-(r.hit||-9)>.35)return;for(let i=0;i<4;i++){const u=((now*2.2+i*.27)%1),x=px+w*(.15+.7*hash(i,17))+Math.sin(u*6+i)*w*.08,y=py-h*(.2+u*.9);ctx.fillStyle='rgba(205,190,160,'+(.55*(1-u))+')';ctx.beginPath();ctx.arc(x,y,Math.max(2,h*.12*(.6+u)),0,7);ctx.fill()}}
function gateDraw(b,r,px,py,w,h,sxx,syy,now){const stone=!(b.blocks||[]).some(z=>z.t==='palisade'),GH=sxx*(stone?1.65:1.35);
  if(r.broken){CityArt.gate(ctx,px,py,w,h,sxx,r.lvl||1,stone,'open');rubble(px,py+sxx*.1,w,h*.8,'palisade');return}
  CityArt.gate(ctx,px,py,w,h,sxx,r.lvl||1,stone,'shut');cracks(r,px,py-GH,w,GH,sxx);dust(b,r,px,py,w,GH,now)}
function structBars(b,P,sx,sy,items){for(const r of b.blocks||[]){if(!(r.max>0)||r.broken||r.hp>=r.max*.995)continue;if(r.t!=='gate'&&b.t-(r.hit||-99)>5)continue; // a bar for the gate once hurt, and for a wall section only while it is being battered
  const[px,py]=P(r.x+r.w/2,r.y),f=Math.max(0,r.hp/r.max);
  items.push({y:1e8,draw:()=>{const bw=Math.max(sx*2.4,r.w*sx*.9),bh=Math.max(4,sy*.32),x=px-bw/2,y=py-sy*(r.t==='gate'?2.2:1.7);ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(x-1,y-1,bw+2,bh+2);ctx.fillStyle=f>.5?'#8ccf6a':f>.25?'#e0b84a':'#d9553a';ctx.fillRect(x,y,bw*f,bh)}})}}
// pre-rendered sprites (building-sprites.js) for buildings, walls and gates; the hand-drawn art in city-art.js is the fallback until the atlas has loaded.
// A sprite is sized from its block (tile = one city cell in px), anchored at the footprint's ground centre, and uses its damaged / ruin picture
// from the block's hit points or `broken`. Chimney smoke anchors from the atlas feed the live smoke (recorded while a town is baked).
function sprItem(items,b,r,px,py,w,h,sx,sy,stoneTown,B,fb){
  if(!window.BSprite)return false;const t=r.t,horiz=w>=h;let kind=(t==='wall'||t==='palisade')?(horiz?'wall':'wallv'):BSprite.kindOf(r);if(kind==='gate'&&!horiz)kind='gatev';if(!kind)return false;
  const tile=sx*1.8,now=()=>performance.now()/1000,sm=(x,y)=>CityArt.smoke(ctx,x,y,sx*1.3,now());
  const gl=Math.max(1,...B.filter(q=>q.t==='gate').map(q=>q.lvl||1)),lvl=t==='wall'?Math.max(2,gl):t==='palisade'?1:(r.lvl||1);
  const state=()=>BSprite.stateOf(r);
  if(kind==='wall'||kind==='wallv'){const len=horiz?w:h,n=Math.max(1,Math.round(len/tile));
    for(let i=0;i<n;i++){const seg=len/n;
      if(horiz){const cx=px+seg*(i+.5),cy=py-h/2;items.push({y:py+1,draw:()=>{if(!BSprite.draw(ctx,'wall',lvl,state(),cx,cy,tile,{xs:seg/tile})&&i===0)fb(0)}})}
      else{const cy=py-len+seg*(i+.5),cx=px+w/2,ys=Math.min(1.5,seg/(tile*.64));items.push({y:cy+seg/2,draw:()=>{if(!BSprite.draw(ctx,'wallv',lvl,state(),cx,cy,tile,{ys})&&i===0)fb(0)}})}}
    if(r.max>0)items.push({y:py+2,draw:()=>dust(b,r,px,py,w,h+sx*1.25,now())});return true}
  let k=Math.min(w,h*1.3)/BSprite.NOM[kind]*.7,cy=py-h*.5,cx=px+w/2;
  let ext;
  if(kind==='gate'){k=Math.max(w,tile*1.3)/BSprite.NOM.gate}                  // as wide as the gap in the wall, centred on the wall line
  else if(kind==='gatev'){k=tile;const L=Math.max(h,tile*1.2);ext={ys:Math.max(.7,Math.min(1.6,L/(BSprite.NOM.gatev*.64*tile)))}}
  else if(kind==='watchtower')k=tile*.9/BSprite.NOM.watchtower*.7;
  else if(kind==='hall')k=Math.min(w,h*1.5)/BSprite.NOM.hall*.9;
  else if(kind==='farm'||kind==='garden'||kind==='well')k=tile*.95/BSprite.NOM[kind]*(kind==='well'?.55:1);
  if(b.peace)k*=kind==='hall'?1.3:kind==='watchtower'?1.2:['gate','gatev','well','farm','garden'].includes(kind)?1.05:1.4;   // in peace the town is drawn bigger, so you can tell the buildings apart on a phone
  const gk=kind==='gate'||kind==='gatev',o=Object.assign({smoke:sm},ext);items.push({y:py+(gk?2:0),draw:()=>{if(!BSprite.draw(ctx,kind,lvl,state(),cx,cy,k,o))fb(0);else if(gk&&r.max>0)dust(b,r,px,py,w,sx*1.65,now())}});return true}
// fields and yards: a flat sprite stretched over its plot (anchor = centre of the footprint)
function flatSprite(kind,lvl,state,px,py,w,h){if(!window.BSprite)return false;const sp=BSprite.sprite(kind,lvl,state)||BSprite.sprite(kind,lvl,'ok');if(!sp)return false;
  const k=w/BSprite.NOM[kind];return BSprite.draw(ctx,kind,lvl,state,px+w/2,py+h/2,k,{ys:h/(w*(BSprite.RATIO[kind]||.5))})}
function siteItems(b,P,sx,sy,items){
  const W=b.size.w,H=b.size.h,site=b.site||'village',B=b.blocks||[];
  // the ground is the dark mossy ground of the city view; plots, farms and roads are flat patches on it
  // the painted ground (city-art.js), baked once per layout and zoom, then drawn as one image
  items.push({y:-1e9,draw:()=>{const[a,c]=P(0,0),[d,e]=P(W,H),key=[W,H,sx.toFixed(2),sy.toFixed(2),B.length,B.filter(r=>r.t==='gate').map(r=>r.x.toFixed(1)+','+r.y.toFixed(1)).join(';'),b.roads?b.roads.length:0].join('|');
    if(!b._ground||b._ground.key!==key)b._ground={key,cv:CityArt.ground(b._ground&&b._ground.cv,W,H,sx,sy,B,b.roads,stoneTown)};ctx.drawImage(b._ground.cv,a,c,d-a,e-c)}});
  const stoneTown=!B.some(r=>r.t==='palisade'),now=()=>performance.now()/1000;
  for(const r of B){const rect=(fill,ord,rad)=>items.push({y:-1e9+ord,draw:()=>{const[px,py]=P(r.x,r.y),w=r.w*sx,h=r.h*sy;ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect?ctx.roundRect(px,py,w,h,rad||0):ctx.rect(px,py,w,h);ctx.fill()}});
    if(r.t==='plot')rect('rgba(150,165,135,.3)',1,sx*1.2);
    else if(r.t==='road')rect('rgba(150,128,96,.85)',2,sy*.4);
    else if(r.t==='farm'){const[px,py]=P(r.x,r.y+r.h);if(!sprItem(items,b,r,px,py,r.w*sx,r.h*sy,sx,sy,stoneTown,B,()=>{const[qx,qy]=P(r.x,r.y);CityArt.farm(ctx,qx+sx*.06,qy+sy*.06,r.w*sx-sx*.12,r.h*sy-sy*.12,sx,r.lvl||1)}))items.push({y:-1e9+3,draw:()=>{const[qx,qy]=P(r.x,r.y);CityArt.farm(ctx,qx+sx*.06,qy+sy*.06,r.w*sx-sx*.12,r.h*sy-sy*.12,sx,r.lvl||1)}})}
    else if(r.t==='field')items.push({y:-1e9+3,draw:()=>{const[px,py]=P(r.x,r.y);if(!flatSprite('field',r.lvl||1,BSprite.stateOf(r),px,py,r.w*sx,r.h*sy))CityArt.farm(ctx,px,py,r.w*sx,r.h*sy,sx,r.lvl||1)}});
    else if(r.t==='yard')items.push({y:-1e9+4,draw:()=>{const[px,py]=P(r.x,r.y);if(!flatSprite('yard',r.lvl||1+(r.seed||0)%3,'ok',px,py,r.w*sx,r.h*sy))CityArt.yard(ctx,px,py,r.w*sx,r.h*sy,sx,r.seed||1)}});
    else if(r.t==='props'){const[px,py]=P(r.x+r.w/2,r.y+r.h);items.push({y:py,draw:()=>{if(!(window.BSprite&&BSprite.draw(ctx,'prop_'+r.kind,1,'ok',px,py-sy*.1,sx*3/BSprite.NOM['prop_'+r.kind])))CityArt.props(ctx,r.kind,px,py,sx,r.seed||1)}})}
    else if(r.t==='well'){const[px,py]=P(r.x,r.y+r.h);if(!sprItem(items,b,r,px,py,r.w*sx,r.h*sy,sx,sy,stoneTown,B,()=>CityArt.well(ctx,px,py,sx,r.lvl||1)))items.push({y:py,draw:()=>CityArt.well(ctx,px,py,sx,r.lvl||1)})}}
  for(const r of B){const t=r.t;if(['plot','road','farm','well','field','yard','props'].includes(t))continue;const[px,py]=P(r.x,r.y+r.h),w=r.w*sx,h=r.h*sy;
    {const FB={wall:()=>{if(r.broken)rubble(px,py,w,h,t);else{const stone=t==='wall',WH=sx*(stone?1.25:1.1);CityArt.wall(ctx,px,py,w,h,sx,stone);if(r.max>0){cracks(r,px,py-h-WH,w,h+WH,sx)}}},
      gate:()=>r.max>0?gateDraw(b,r,px,py,w,h,sx,sy,performance.now()/1000):CityArt.gate(ctx,px,py,w,h,sx,r.lvl||1,stoneTown,'open'),
      tower:()=>CityArt.tower(ctx,px,py,w,h,sx,r.lvl||1,now(),stoneTown),house:()=>CityArt.house(ctx,px,py,w,h,sx,r.lvl||1,r.ti||Math.round(r.x*7+r.y),now()),keep:()=>CityArt.keep(ctx,px,py,w,h,sx,r.lvl||1,now()),
      garden:()=>CityArt.garden(ctx,px,py-h,w,h,sx),work:()=>CityArt.work(ctx,r.name,px,py,w,h,sx,r.lvl||1,now()),barracks:()=>CityArt.work(ctx,'Barracks',px,py,w,h,sx,r.lvl||1,now()),warehouse:()=>CityArt.work(ctx,'Warehouse',px,py,w,h,sx,r.lvl||1,now())};
     const fbk=FB[t==='palisade'?'wall':t];if(fbk&&t!=='farm'&&sprItem(items,b,r,px,py,w,h,sx,sy,stoneTown,B,fbk))continue}
    if((t==='wall'||t==='palisade')&&r.broken){items.push({y:py,draw:()=>rubble(px,py,w,h,t)});continue}
    if(t==='wall'||t==='palisade'){items.push({y:py-(r.w>r.h?0:h)+1,draw:()=>{const stone=t==='wall',WH=sx*(stone?1.25:1.1);CityArt.wall(ctx,px,py,w,h,sx,stone);
        if(r.max>0){cracks(r,px,py-h-WH,w,h+WH,sx);dust(b,r,px,py,w,h+WH,now())}}});continue}
    if(t==='gate'&&r.max>0){items.push({y:py+2,draw:()=>gateDraw(b,r,px,py,w,h,sx,sy,performance.now()/1000)});continue}
    if(t==='gate'){items.push({y:py+2,draw:()=>CityArt.gate(ctx,px,py,w,h,sx,r.lvl||1,stoneTown,'open')});continue}
    if(t==='tower'){items.push({y:py,draw:()=>CityArt.tower(ctx,px,py,w,h,sx,r.lvl||1,now(),stoneTown)});continue}
    if(t==='house'){items.push({y:py,draw:()=>CityArt.house(ctx,px,py,w,h,sx,r.lvl||1,r.ti||Math.round(r.x*7+r.y),now())});continue}
    if(t==='keep'){items.push({y:py,draw:()=>CityArt.keep(ctx,px,py,w,h,sx,r.lvl||1,now())});continue}
    if(t==='work'||t==='barracks'||t==='warehouse'){const nm=t==='barracks'?'Barracks':t==='warehouse'?'Warehouse':r.name;items.push({y:py,draw:()=>CityArt.work(ctx,nm,px,py,w,h,sx,r.lvl||1,now())});continue}
    if(t==='site'){items.push({y:py,draw:()=>{
      const tgt=Math.max(1,Math.min(5,r.tgt||1)),tot=Economy.TIER_TIME_H[tgt-1]*3600,prog=tot>0?Math.max(0,Math.min(.999,1-r.left/tot)):0,st=prog<.34?1:prog<.67?2:3;
      if(window.BSprite&&BSprite.draw(ctx,'site'+st,tgt,'ok',px+w/2,py-h*.5,Math.min(w,h*1.3)/BSprite.NOM['site'+st]*1.1)){CityArt.siteLabel(ctx,px,py,w,h,sx,fmtTime(r.left))}
      else CityArt.site(ctx,px,py,w,h,sx,fmtTime(r.left))}});continue}
    if(t==='rock'){items.push({y:py,draw:()=>CityArt.rock(ctx,px,py,w,h,sx)});continue}
    if(t==='tree'){const sd=Math.round(r.x*13+r.y*7);items.push({y:py,draw:()=>CityArt.tree(ctx,px+w/2,py-h*.2,sx,.95+hash(sd,5)*.3,sd,hash(sd,3)<.55?'pine':'round')});continue}
    if(t==='garden'){items.push({y:-1e9+4,draw:()=>CityArt.garden(ctx,px,py-h,w,h,sx)});continue}
    if(t==='stake'){items.push({y:py,draw:()=>{ctx.fillStyle='#5a4028';ctx.fillRect(px,py-h-sy*.5,w,h+sy*.5)}});continue}
    if(t==='tent'){items.push({y:py,draw:()=>{ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(px-sx*.3,py-sy*.2,sx*2.8,sy*.7);ctx.fillStyle='#6b4a34';ctx.beginPath();ctx.moveTo(px-sx*.2,py);ctx.lineTo(px+w/2,py-h-sy*1.4);ctx.lineTo(px+w+sx*.2,py);ctx.fill()}});continue}}
  // trees and rocks outside the walls, like the city view's surroundings
  if(!B.some(r=>r.t==='tree'))for(let i=0;i<46;i++){const x=hash(i,11)*13.5,y=.8+hash(i,13)*22.4;if(x>2.4&&x<9.6&&y>3&&y<21)continue;const[px,py]=P(x,y),big=hash(i,17)<.65,s2=.8+hash(i,19)*.5;
    items.push({y:py,draw:()=>{if(big)CityArt.tree(ctx,px,py,sx,s2,i,hash(i,23)<.6?'pine':'round');else CityArt.rock(ctx,px-sx*.7*s2,py+sy*.3,sx*1.4*s2,sy*1.2*s2,sx)}})}
  // townsfolk: they leave their houses and run to the keep while the soldiers fight
  const keep=(b.blocks||[]).find(r=>r.t==='keep');
  if(keep){if(!b.citizens){let n=0;b.citizens=[];const hs=b.blocks.filter(r=>r.t==='house');const per={village:14,town:26,city:44,hub:18,castle:0}[site]||0;
      for(let i=0;i<per&&hs.length;i++){const h=hs[i%hs.length],j=(i*37%10)/10;b.citizens.push({x0:h.x+h.w*(.2+.6*j),y0:h.y+h.h+.3,tx:keep.x-.3-((i*13)%5)*.35,ty:keep.y+.6+((i*7)%7)*.45,sp:2.2+((i*11)%5)*.25,hue:i%3})}}
    for(const c of b.citizens){const d=Math.hypot(c.tx-c.x0,c.ty-c.y0),u=b.t>0?Math.min(1,b.t*c.sp/d):0,cx=c.x0+(c.tx-c.x0)*u,cy=c.y0+(c.ty-c.y0)*u,[px,py]=P(cx,cy),run=u>0&&u<1;
      items.push({y:py,draw:()=>{const bob=run?Math.sin(performance.now()/90+c.x0)*sy*.12:0;ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(px-sx*.2,py-sy*.05,sx*.5,sy*.12);ctx.fillStyle=['#7a5a3a','#5a7a4a','#8a4a4a'][c.hue];ctx.fillRect(px-sx*.12,py-sy*.8+bob,sx*.3,sy*.75);ctx.fillStyle='#e0b890';ctx.beginPath();ctx.arc(px+sx*.03,py-sy*.95+bob,sx*.17,0,7);ctx.fill()}})}}}
// each place has a real city (same tile shape as the main game's city); battles and the inside view read it
S.cities=S.cities||{};
// towns of others get a plan each (City.plan): the places of one realm go through the list one after the other, so neighbours differ. Your castle keeps the plan the lessons know.
// A save from before 2026-12-23 has the one old plan everywhere: towns that were never yours are laid out again.
function planned(pl){const like=pl.capitalOf?p=>p.capitalOf:p=>p.kind===pl.kind&&!p.capitalOf&&p.empire===pl.empire,turn=S.places.slice(1).filter(like).indexOf(pl);return City.plan(pl.kind,Math.round(pl.x*31+pl.y*17),Math.max(0,turn),{seat:!!pl.capitalOf,empire:pl.capitalOf?'':pl.empire,plan:pl.fullMax?'triangle':undefined,first:!!pl.fullMax})}   // fullMax: your first target (story.js) gets a wall a beginner can take
function cityOf(pl){if(pl.kind==='camp'||pl.kind==='den')return null;const home=pl===S.places[0]||pl.kind==='castle',old=S.cities[pl.id];if(!home&&(!old||pl.fullMax&&old.plan!=='triangle'||!old.plan&&old.w===City.WIDTH&&pl.owner!=='you')){S.cities[pl.id]=planned(pl);S.cities[pl.id].id=pl.id}
  const c=S.cities[pl.id]||(S.cities[pl.id]=City.create(pl.kind,Math.round(pl.x*31+pl.y*17)));if(c.w===City.WIDTH&&pl.owner==='you')City.wide(c,Math.round(pl.x*31+pl.y*17));return c}   // a town of yours stands on 100 x 100 plots of open land
const upright=()=>innerHeight>innerWidth*1.1;            // tall screen: show a city upright, as in the main game, so it fills the phone
function layoutOf(pl,view){const c=cityOf(pl);return c?view?City.toLayout(c,40,24,{upright:upright()}):City.field(c):Places.layout(pl)}
// a siege is fought in the same gridless town you see in peace (turned so its gate faces the attackers), roads and gardens included
function siegeLayout(pl){const c=cityOf(pl);const k=c&&City.core(c,true);return c?organic(pl,false,k).blocks.filter(b=>!(b.ti!=null&&Math.floor(b.ti/k.w)>10&&k.tiles[b.ti].building)).map(b=>Object.assign({},b,b.ti!=null&&k.at?{ti:k.at[b.ti]}:{})):Places.layout(pl)}   // farms and mines out in the country are not on the battlefield
function viewSize(pl){const c=cityOf(pl);return c?City.fieldSize(c,{upright:upright()}):{w:40,h:24}}
// ---- inside a place you own: the same layout the fight uses, in peacetime (city management arrives with the economy stage)
let inside=null;
function enterPlace(pl){K.entered=true;place=null;inside={pl,layout:layoutOf(pl,true)};let b=document.getElementById('leave');if(!b){b=document.createElement('button');b.id='leave';b.textContent='Leave';b.style.cssText='position:fixed;right:12px;top:100px;z-index:9;padding:10px 18px;font:bold 16px AscIcons,system-ui;border-radius:8px;border:2px solid #8a6a48;background:#f6e2b3;color:#8a3b16';document.body.append(b);b.onclick=leavePlace}b.style.display='block';
  let kb=document.getElementById('keepbtn');if(!kb){kb=document.createElement('button');kb.id='keepbtn';kb.textContent='🏰 Keep';kb.style.cssText='position:fixed;right:112px;top:100px;z-index:9;padding:10px 14px;font:bold 16px AscIcons,system-ui;border-radius:8px;border:2px solid #8a6a48;background:#f6e2b3;color:#8a3b16';document.body.append(kb);
    kb.onclick=()=>{const c=inside&&cityOf(inside.pl),i=c?c.tiles.findIndex(t=>t.building==='Hall'):-1;if(i>=0){keepFocus=true;sel=null;showInView(i);showTile(i)}}}kb.style.display=pl.owner==='you'?'block':'none';
  let fb2=document.getElementById('fitbtn');if(!fb2){fb2=document.createElement('button');fb2.id='fitbtn';fb2.textContent='⤢';fb2.title='Show the whole town';fb2.setAttribute('aria-label','Show the whole town');fb2.style.cssText='position:fixed;z-index:9;width:44px;height:44px;font:bold 20px AscIcons,system-ui;border-radius:8px;border:2px solid #8a6a48;background:#f6e2b3;color:#8a3b16';document.body.append(fb2);fb2.onclick=()=>{if(inside){skipIntro();touched=performance.now();if(D3())Town3D.fit(Town3D.W.d<30);inside.cam=fitTown()}}}fb2.style.display='block';
  peaceView(pl);inside.cam=fitTown();if(window.Town3D&&!flatTown)Town3D.start();touched=performance.now();startIntro();placeButtons();info(pl.name+': drag to look around, pinch to zoom, tap a building or open ground.')}
// Leave and Keep sit just under the place's name bar, whatever height the top bar has on this screen
function placeButtons(){const y=(barY()+38)+'px';for(const id of['leave','keepbtn','fitbtn']){const e=document.getElementById(id);if(e)e.style.top=y}const kb=document.getElementById('keepbtn'),fb=document.getElementById('fitbtn');if(fb)fb.style.right=(kb&&kb.style.display!=='none'?212:112)+'px'}
function leavePlace(){if(window.Builder&&Builder.mode)Builder.close();{const e=$('info');if(e&&/drag to look around|tap a building/i.test(e.textContent)){e.textContent='';e.style.opacity='0'}}   // town hints stay in the town
  if(window.Town3D&&Town3D.ready())Town3D.leave();inside=null;place=null;if(typeof panel!=='undefined'){sel=null;panel.style.display='none'};const b=document.getElementById('leave');if(b)b.style.display='none';const kb=document.getElementById('keepbtn');if(kb)kb.style.display='none';const fb=document.getElementById('fitbtn');if(fb)fb.style.display='none'}
// ---- the city view: a close-up of the town you drag and zoom (like the live game's city), with a small city map in the corner.
// There is a 12 x 24 layout underneath (the same as the live game's), but it is never shown: buildings are set off their cells,
// sized a little differently, with yards, fields and props on the open ground beside them and winding roads from the gates.
const PEACE_JIT={house:[.34,.3,.25],work:[.26,.24,.15],barracks:[.2,.2,.1],warehouse:[.22,.2,.12],site:[.2,.2,0],farm:[.12,.12,0],garden:[.3,.28,.1],well:[.3,.3,0],tree:[.7,.6,.4],rock:[.6,.5,.3],keep:[.06,.05,0]};
// the gridless town for a place, drawn either way up (upright on a tall phone; turned, gate to the west, for a siege): the same seeds
// give the same town in peace and in war. Decorations (fields, gardens, props, extra trees) never block movement.
const organicCache=new Map();
const townSig=c=>(c.moat?c.spoiled&&c.spoiled.drain>S.time?'d':'m':'')+(c.third?'k':'')+Economy.built(c).map(i=>{const t=c.tiles[i];return i+t.building.slice(0,3)+(t.level||1)+(t.weapon||'')+(t.remaining>0&&!t.quick?'*':'')+(t.ox||t.oz||t.rot?'~'+(t.ox||0)+','+(t.oz||0)+','+(t.rot||0):'')}).join(';');
function organic(pl,up,part){const city=part||cityOf(pl),key=up+'|'+(city.cuts||0)+townSig(city),ck=pl.id+'|'+up+(part?'|part':''),hit=organicCache.get(ck);
  if(hit&&hit.key===key)return hit;const L=City.toLayout(city,40,24,{upright:up});
  const VS=City.fieldSize(city,{upright:up}),tw=up?VS.w/city.w:VS.w/city.rows,th=up?VS.h/city.rows:VS.h/city.w,R=City.roads(city),blocks=[],vis=new Map();
  for(const b of L){const j=PEACE_JIT[b.t];if(!j||b.ti==null){blocks.push(b);continue}const i=b.ti,sc=1+(hash(i,3)-.5)*j[2],w=b.w*sc,h=b.h*sc;
    const v=Object.assign({},b,{x:b.x+(b.w-w)/2+(hash(i,1)-.5)*tw*j[0],y:b.y+(b.h-h)/2+(hash(i,2)-.5)*th*j[1],w,h}),at=city.tiles[i];if(at.ox||at.oz){v.x=b.x+(b.w-w)/2+(up?at.ox||0:-(at.oz||0))*tw;v.y=b.y+(b.h-h)/2+(up?at.oz||0:at.ox||0)*th}blocks.push(v);vis.set(i,v)}
  // the open ground beside buildings: fields spread out from farms, kitchen gardens beside houses, props beside workshops
  const used=new Set(R.cells),T=city.tiles,W=city.w,nb=i=>{const r=Math.floor(i/W),c=i%W,o=[];if(r>0)o.push(i-W);if(r<city.rows-1)o.push(i+W);if(c>0)o.push(i-1);if(c<W-1)o.push(i+1);return o};
  const free=i=>!T[i].building&&T[i].terrain==='grass'&&!used.has(i),rect=i=>{const q=City.tileCenter(city,i,{upright:up});return{x:q.x-tw/2,y:q.y-th/2}};
  const PROP={Lumbermill:'logs',Quarry:'stone',Warehouse:'cart',Barracks:'dummies',Tavern:'barrels',Mine:'cart',Farm:'hay'};
  T.forEach((t,i)=>{if(!t.building||t.remaining>0)return;const n=nb(i).filter(free);if(!n.length)return;const pick=n[Math.floor(hash(i,7)*n.length)],q=rect(pick);
    if(t.building==='Farm'){for(const f of n.slice(0,1+Math.min(2,(t.level||1)>=2?2:1))){const r=rect(f);used.add(f);blocks.push({t:'field',open:true,x:r.x+tw*.08,y:r.y+th*.08,w:tw*.84,h:th*.84,lvl:t.level||1})}
      const h2=n.find(x=>!used.has(x));if(h2!=null){used.add(h2);const r=rect(h2);blocks.push({t:'props',open:true,kind:'hay',x:r.x+tw*.2,y:r.y+th*.2,w:tw*.6,h:th*.5,seed:i})}}
    else if(t.building==='House'&&hash(i,9)<.6){used.add(pick);blocks.push({t:'yard',open:true,x:q.x+tw*(.18+hash(i,11)*.15),y:q.y+th*(.2+hash(i,13)*.15),w:tw*.5,h:th*.42,seed:i})}
    else if(PROP[t.building]){used.add(pick);blocks.push({t:'props',open:true,kind:PROP[t.building],x:q.x+tw*(.15+hash(i,15)*.2),y:q.y+th*(.1+hash(i,17)*.2),w:tw*.6,h:th*.5,seed:i})}});
  // extra trees scattered on open country (the cells never show, so the woods do not stand in rows)
  const curt=L.filter(b=>b.t==='wall'||b.t==='palisade'||b.t==='tower'),cw=curt.filter(b=>b.t!=='tower'),low=(f,k)=>f.reduce((a,b)=>Math.min(a,k(b)),1e9),top=(f,k)=>f.reduce((a,b)=>Math.max(a,k(b)),-1e9),cb=cw.length?[low(cw,b=>b.x),top(cw,b=>b.x+b.w),low(cw,b=>b.y),top(cw,b=>b.y+b.h)]:null;
  T.forEach((t,i)=>{if(t.building||used.has(i)||t.terrain!=='grass'||hash(i,19)>(W>12?.05:.18))return;const r=rect(i);if(curt.some(b=>r.x+tw>b.x-1&&r.x<b.x+b.w+1&&r.y+th>b.y-1&&r.y<b.y+b.h+1))return;
    const inTown=!!cb&&r.x>cb[0]&&r.x<cb[1]&&r.y>cb[2]&&r.y<cb[3];
    if(!inTown)blocks.push({t:'tree',open:true,x:r.x+tw*hash(i,21)*.6,y:r.y+th*hash(i,23)*.6,w:tw*.5,h:th*.5})});
  // winding roads: through the cells' centres, nudged sideways a little, and into each building's door (its jittered front)
  const doorOf=i=>{const v=vis.get(i);return v?{x:v.x+v.w/2,y:v.y+v.h}:null},roads=R.paths.map((p,n)=>({main:p.main,pts:p.tiles.map((i,k)=>{const d=(k===0||k===p.tiles.length-1)&&doorOf(i);if(d)return d;
    const q=City.tileCenter(city,i,{upright:up});return{x:q.x+(hash(i,25)-.5)*tw*.35,y:q.y+(hash(i,27)-.5)*th*.3}})}));
  const fort=L.filter(b=>['wall','palisade','tower','gate'].includes(b.t)),hb=L.find(b=>b.t==='keep')||{x:VS.w/2,y:VS.h/2,w:0,h:0},town=fort.length?{x0:low(fort,b=>b.x)-1.2,y0:low(fort,b=>b.y)-1.6,x1:top(fort,b=>b.x+b.w)+1.2,y1:top(fort,b=>b.y+b.h)+1.2}:W>12?{x0:hb.x-9,y0:hb.y-8,x1:hb.x+hb.w+9,y1:hb.y+hb.h+8}:{x0:0,y0:0,x1:VS.w,y1:VS.h};
  const walkers=[];const lanes=roads.filter(r=>r.pts.length>=2);for(let i=0;i<Math.min(14,4+T.filter(t=>t.building==='House').length);i++)if(lanes.length)walkers.push({road:lanes[i%lanes.length],ph:hash(i,29),sp:.035+hash(i,31)*.03,hue:i});
  const animals=[];for(let i=0;i<5;i++){const a=hash(i,33)*Math.PI*2,rad=.5+hash(i,35)*.5,cx=(town.x0+town.x1)/2,cy=(town.y0+town.y1)/2,ext=Math.max(town.x1-town.x0,town.y1-town.y0)*.5;
    animals.push({kind:i<2?'deer':'rabbit',hx:Math.max(1,Math.min(VS.w-1,cx+Math.cos(a)*(ext+2+rad*4))),hy:Math.max(1.5,Math.min(VS.h-1,cy+Math.sin(a)*(ext+2+rad*4))),ph:hash(i,37)*10})}
  const o={key,blocks,vis,roads,town,walkers,animals,VS,tw,th};organicCache.set(ck,o);return o}
function peaceView(pl){return inside.pv=organic(pl,upright())}
// camera: z = zoom over "whole field fits", (cx,cy) = field point at the centre of the view area
// the town fills the whole screen under the name bar (the info line and panels float over it, as in the live game)
function insideArea(){const k=devicePixelRatio,top=(barY()+30)*k,bot=cv.height;return{top,h:Math.max(50,bot-top),w:cv.width}}
const zMin=(VS,A)=>Math.max(A.w/VS.w,A.h/VS.h)/Math.min(A.w/VS.w,A.h/VS.h);   // never zoom out past the edge of the land: it always covers the screen
function insideBox(){const pv=inside.pv,VS=pv?pv.VS:viewSize(inside.pl),A=insideArea(),u0=Math.min(A.w/VS.w,A.h/VS.h),cam=inside.cam||(inside.cam=fitTown()),u=u0*cam.z;
  return{sx:u,sy:u,u,u0,ox:A.w/2-cam.cx*u,oy:A.top+A.h/2-cam.cy*u,VS,A}}
const zMax=VS=>6*Math.max(1,Math.max(VS.w,VS.h)/40);   // the same closest look on small and on open land
function fitTown(){const pv=inside.pv||peaceView(inside.pl),A=insideArea(),VS=pv.VS,u0=Math.min(A.w/VS.w,A.h/VS.h),t=pv.town,z=Math.max(zMin(VS,A),Math.min(zMax(VS)*.83,Math.min(A.w/((t.x1-t.x0)*u0),A.h/((t.y1-t.y0)*u0))));
  return clampCam({z,cx:(t.x0+t.x1)/2,cy:(t.y0+t.y1)/2})}
function clampCam(c){const pv=inside.pv,VS=pv?pv.VS:viewSize(inside.pl),A=insideArea();c.z=Math.max(zMin(VS,A),Math.min(zMax(VS),c.z));const u=Math.min(A.w/VS.w,A.h/VS.h)*c.z,hw=A.w/2/u,hh=A.h/2/u;
  c.cx=hw*2>=VS.w?VS.w/2:Math.max(hw,Math.min(VS.w-hw,c.cx));c.cy=hh*2>=VS.h?VS.h/2:Math.max(hh,Math.min(VS.h-hh,c.cy));return c}
function insideZoom(f,px,py){const c=inside.cam,B=insideBox(),fx=(px-B.ox)/B.u,fy=(py-B.oy)/B.u;c.z=Math.max(zMin(B.VS,B.A),Math.min(zMax(B.VS),c.z*f));const u=B.u0*c.z;c.cx=fx-(px-B.A.w/2)/u;c.cy=fy-(py-B.A.top-B.A.h/2)/u;clampCam(c);inside.zoomAt=performance.now()}
// the screen rectangle of the small city map (top left, under the name bar)
function miniRect(){const k=devicePixelRatio,VS=inside.pv?inside.pv.VS:viewSize(inside.pl);let mh=Math.min(150,(insideArea().h/k)*.34),mw=mh*VS.w/VS.h;if(mw>130){mw=130;mh=mw*VS.h/VS.w}return{x:12*k,y:(barY()+54)*k,w:mw*k,h:mh*k}}
const miniOn=()=>miniOpen&&(innerWidth>=700&&!place||inside.cam.z>fitTown().z*1.35);   // a choice in the settings; on a phone the small map only shows once you have zoomed in
// ---- arriving at a town: the view comes down out of the sky like a bird gliding in. It starts high and wide and turned a little,
// banks as it drops through the clouds, and settles on the town. Any touch skips it; it is off for people who ask for reduced motion.
const INTRO=2.1;
function startIntro(){const target=fitTown(),reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;inside.cam=target;if(reduce){inside.intro=null;return}
  const VS=inside.pv.VS,side=hash(Math.round(inside.pl.x),Math.round(inside.pl.y))<.5?-1:1;
  inside.intro={t0:performance.now()/1000,target:Object.assign({},target),from:{z:target.z*.42,cx:target.cx+side*VS.w*.12,cy:target.cy+VS.h*.16},rot:side*.16}}
function skipIntro(){if(inside&&inside.intro){inside.cam=Object.assign({},inside.intro.target);inside.intro=null}}
const ease=t=>t<0?0:t>1?1:1-Math.pow(1-t,3);
let cloudSprite=null;
function cloud(){if(cloudSprite)return cloudSprite;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  for(const[x,y,r]of[[128,140,80],[80,150,58],[176,150,60],[110,110,56],[160,112,50],[128,170,60]]){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.6,'rgba(250,250,252,.75)');gr.addColorStop(1,'rgba(245,247,250,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  return cloudSprite=c}
function introOverlay(e,tnow){const W=cv.width,H=cv.height,k=devicePixelRatio,cl=cloud(),a=1-e;if(a<=.01)return;
  // clouds part to the sides as you drop through them, faster than the ground (they are nearer), and thin out
  for(let i=0;i<14;i++){const ang=hash(i,41)*Math.PI*2,r0=(.05+hash(i,43)*.45)*Math.max(W,H),r=r0*(1+e*2.6),x=W/2+Math.cos(ang)*r,y=H/2+Math.sin(ang)*r*.75,sz=Math.max(W,H)*(.42+hash(i,47)*.4)*(1+e*1.4);
    ctx.globalAlpha=Math.min(1,Math.pow(a,1.4)*1.2);ctx.drawImage(cl,x-sz/2,y-sz/2,sz,sz)}
  ctx.globalAlpha=1;ctx.fillStyle='rgba(235,240,245,'+Math.max(0,a*a*a*.9)+')';ctx.fillRect(0,0,W,H);
  // a few birds gliding below you across the view
  const bx=W*(-.15+1.25*e),by=H*(.78-.45*e);for(let i=0;i<5;i++){const ox=bx-(i%2?1:-1)*Math.ceil(i/2)*26*k-Math.ceil(i/2)*10*k,oy=by+Math.ceil(i/2)*16*k,fl=Math.sin(tnow*11+i)*5*k;
    ctx.strokeStyle='rgba(40,40,40,'+(.75*Math.min(1,a*2))+')';ctx.lineWidth=2*k;ctx.beginPath();ctx.moveTo(ox-9*k,oy-fl);ctx.quadraticCurveTo(ox-4*k,oy-6*k,ox,oy);ctx.quadraticCurveTo(ox+4*k,oy-6*k,ox+9*k,oy-fl);ctx.stroke()}}
// ---- on top of the town: harvest signs, upgrade arrows, building timers, names, and the spots you may build on
// ---- the 3D town (game/town3d.js) draws behind this canvas; everything below keeps working on either picture
let flatTown=false;try{flatTown=localStorage.getItem('ascension-town')==='flat'}catch(e){}
const D3=()=>!!(inside&&!flatTown&&window.Town3D&&Town3D.ready());
function model3(){const pl=inside.pl,c=cityOf(pl),key=pl.id+'|'+(burning(pl)?'b':'')+(pl.empire||'')+'|'+c.w+townSig(c)+(isCastle(pl)&&K.court?'|'+JSON.stringify(K.court.works||0)+(K.court.raising?K.court.raising.id:''):''),m=inside.m3;if(m&&m.key===key)return m;const R=City.roads(c),k=S.kingdoms.kingdoms.find(k=>k.kin),col=k&&k.color;
  return inside.m3={key,city:c,roads:R.paths,road:new Set(R.cells),inTown:i=>CityPlan.inTown(c,i),homes:Economy.built(c).filter(i=>c.tiles[i].building==='House').length,realm:col?(col[0]*.72<<16|col[1]*.72<<8|col[2]*.72):0,biome:T.NAMES[w.biome[Math.round(pl.y)*N+Math.round(pl.x)]],paved:Economy.keepTier(K)>=3,burnt:burning(pl),works:isCastle(pl)&&pl.owner==='you'&&K.court&&(K.court.works||K.court.raising)?K.court.works||{}:null,raising:K.court&&K.court.raising&&K.court.raising.id,own:pl.owner==='you',empire:pl.empire||K.playerEmpireId||'aldmere'}}
// where a tile is on the screen, in canvas pixels, at a height above the ground
function spotAt(i,B,h,fwd){const k=devicePixelRatio;if(D3()){const q=Town3D.screen(cityOf(inside.pl),i,h||0,fwd||0);return[q[0]*k,q[1]*k]}const q=City.tileCenter(cityOf(inside.pl),i,{upright:upright()});return[B.ox+q.x*B.u,B.oy+q.y*B.u]}
let touched=0;function drawTown3(){const k=devicePixelRatio,now=performance.now(),pl=inside.pl;if(now-touched>4000&&(drawTown3.odd=!drawTown3.odd))return;   // half the pictures while nobody touches it: a cooler phone and a longer battery
  if(inside.intro){inside.intro=null;inside.cam=inside.cam||fitTown()}
  const B0=window.Builder&&Builder.mode;if(B0)touched=now;Town3D.draw(B0?Builder.model(model3()):model3(),{live:now-touched<2000,...looks3(inside.pl.y),men:insideCount(inside.pl)+(inside.pl.garrison||0),part:window.Court&&!B0?Court.seasonAt(S.time):null,time:B0==='shop'?S.time*0+260:S.time,sel:B0?null:sel,spots:B0?Builder.marks():place&&place.spots,still:typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches});
  ctx.clearRect(0,0,cv.width,cv.height);if(B0){if(B0==='clear')drawAxes(insideBox());return}drawMarks(insideBox(),now/1000);ctx.fillStyle='rgba(251,240,212,.94)';ctx.fillRect(0,barY()*k,cv.width,30*k);ctx.fillStyle='#8a3b16';ctx.font='bold '+17*k+'px Almendra,AscIcons,system-ui';ctx.textAlign='left';ctx.fillText(pl.name+' \u00b7 '+Places.KINDS[pl.kind].label+' \u00b7 garrison '+Math.round(pl.garrison)+(insideCount(pl)?' \u00b7 \u2694 '+insideCount(pl)+' inside':'')+(pl.unrest>0?' \u00b7 unrest':''),14*k,(barY()+22)*k)}
let place=null,marks={at:-1,list:[]},floats=[];const TALL=v=>v.t==='keep'?(v.lvl>1?2.4+.4*(v.lvl-2):1.4):v.t==='farm'||v.t==='garden'?.35:.55+.13*((v.lvl||1)-1)+.4;
function cityMarks(){const now=performance.now();if(marks.pl===inside.pl.id&&now-marks.at<400)return marks.list;const c=cityOf(inside.pl),o=[];marks={at:now,pl:inside.pl.id,list:o};if(!c||inside.pl.owner!=='you')return o;
  const idle=Economy.busyBuilders?Economy.busyBuilders(K)<Economy.builders(K):Economy.allBuildings(K).filter(b=>b.remaining>0).length<Economy.builders(K);
  Economy.built(c).forEach(i=>{const t=c.tiles[i];if(t.remaining>0){if(!t.quick)o.push({i,kind:'timer'});return}const hv=t.basket>=60?Economy.harvest(K,t):null,rs=hv&&Object.keys(hv);
    if(rs&&rs.length){o.push({i,kind:'basket',res:rs[0],n:hv[rs[0]],full:t.basket/Economy.BASKET});return}
    if(idle&&t.building!=='Wall'&&(t.level||1)<5&&kcmds.can({type:'upgrade',city:c.id,tile:i}).ok)o.push({i,kind:'up'})});return o}
function markAt(m,B){if(D3())return spotAt(m.i,B,Town3D.heightOf(m.i)+.35);const c=cityOf(inside.pl),v=inside.pv.vis.get(m.i),k=devicePixelRatio;if(v)return[B.ox+(v.x+v.w/2)*B.u,B.oy+(v.y+v.h-TALL(v)*Math.max(1,v.w*.55))*B.u-10*k];const q=City.tileCenter(c,m.i,{upright:upright()});return[B.ox+q.x*B.u,B.oy+q.y*B.u-14*k]}
// what the clearing crew has still to do: an axe over every marked tree and rock, the time left over the one they are at
function drawAxes(B,pill){const k=devicePixelRatio,c=cityOf(inside.pl),Q=(K.clearing||[]).filter(q=>q[0]===c.id).slice(0,160);if(!Q.length)return;ctx.textAlign='center';ctx.textBaseline='middle';Q.forEach((q,n)=>{const t=c.tiles[q[1]],j=Economy.CLEAR[t.terrain],[x,y]=spotAt(q[1],B,.9);if(!j||x<0||y<0||x>cv.width||y>cv.height)return;if(!n&&pill)pill(x,y,'\u{1FA93} '+fmtTime(Math.max(1,j.time-(K.clearT||0))),'rgba(28,20,10,.88)','#ffe08a',11);else if(D3()?Town3D.V.d<75:true){ctx.font=(n?12:16)*k+'px AscIcons,system-ui';ctx.fillText('\u{1FA93}',x,y)}});ctx.textBaseline='alphabetic'}
function drawMarks(B,tnow){const k=devicePixelRatio,pv=inside.pv,c=cityOf(inside.pl),pill=(x,y,t,bg,fg,size)=>{ctx.font='600 '+(size||11)*k+'px AscIcons,system-ui';const w=ctx.measureText(t).width+12*k,h=(size||11)*k+7*k;if(/^rgba\((28,20|2[0-9],)/.test(bg)){bg='rgba(251,240,212,.95)';if(/^#f|^#e/.test(fg))fg='#4a3222'}ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect?ctx.roundRect(x-w/2,y-h/2,w,h,h/2):ctx.rect(x-w/2,y-h/2,w,h);ctx.fill();ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y+.5*k);ctx.textBaseline='alphabetic'};
  if(window.Builder&&Builder.mode){const g=Builder.ghost;for(const s of(Builder.mode==='shop'?[]:Builder.marks()).concat(g?[{i:g.i,bonus:1}]:[])){const[x,y]=spotAt(s.i,B);ctx.fillStyle=s.bonus>0?'rgba(255,210,80,.5)':'rgba(140,225,120,.35)';ctx.beginPath();ctx.ellipse(x,y,pv.tw*B.u*.45,pv.th*B.u*.4,0,0,7);ctx.fill()}return}
  if(place){for(const s of place.spots){const[x,y]=spotAt(s.i,B),good=s.bonus>0,pu=1+Math.sin(tnow*4+s.i)*.05,rx=pv.tw*B.u*.42*pu,ry=pv.th*B.u*.36*pu;
      if(!D3()){ctx.fillStyle=good?'rgba(255,210,80,.42)':'rgba(140,225,120,.3)';ctx.strokeStyle=good?'#ffdf80':'rgba(190,245,170,.9)';ctx.lineWidth=(good?2.5:1.5)*k;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();ctx.stroke()}if(good)pill(x,y,'+'+Math.round(s.bonus*100)+'%','rgba(60,40,10,.85)','#ffe08a',11)}return}
  if(D3()){const near=Town3D.V.d,took=[],names=[...pv.vis.keys()].filter(i=>{const t=c.tiles[i];return t.building&&!(t.remaining>0)&&!(CityPlan.DEFENCE.has(t.building)||['House','Garden','Well'].includes(t.building))});if(near<24)for(const i of names){const t=c.tiles[i],[x,y]=spotAt(i,B,0,t.building==='Hall'?1.15:.62);if(x<0||y<0||x>cv.width||y>cv.height||took.some(q=>Math.abs(q[0]-x)<78*k&&Math.abs(q[1]-y)<20*k))continue;took.push([x,y]);pill(x,y,(t.building==='Hall'?'Keep':bname(t.building))+' '+(t.level||1),'rgba(28,20,10,.72)','#f4e8c6',10)}}
  else if(B.u>17*k)for(const[i,v]of pv.vis){const t=c.tiles[i];if(!t.building||CityPlan.DEFENCE.has(t.building)||t.remaining>0||B.u<30*k&&['House','Garden','Well'].includes(t.building))continue;pill(B.ox+(v.x+v.w/2)*B.u,B.oy+(v.y+v.h)*B.u+9*k,(t.building==='Hall'?'Keep':bname(t.building))+' '+(t.level||1),'rgba(28,20,10,.72)','#f4e8c6',10)}
  drawAxes(B,pill);
  for(const m of cityMarks()){const[x,y0]=markAt(m,B),y=y0+(m.kind==='basket'?Math.sin(tnow*3+m.i)*2*k:0),t=c.tiles[m.i];
    if(m.kind==='timer'){pill(x,y,'\u{1F528} '+fmtTime(t.remaining||0),'rgba(28,20,10,.88)','#ffe08a',12);continue}
    const r=(m.kind==='basket'?15:11)*k;ctx.fillStyle=m.kind==='basket'?'#f3e3b4':'#2f8f4e';ctx.strokeStyle=m.kind==='basket'?'#8a6a2a':'#d9ffd0';ctx.lineWidth=2*k;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.stroke();
    if(m.kind==='basket'){ctx.strokeStyle='#e08a1e';ctx.lineWidth=3*k;ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,m.full));ctx.stroke();ctx.font=16*k+'px AscIcons,system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#222';ctx.fillText(CityPlan.IC[m.res],x,y+1*k);ctx.textBaseline='alphabetic'}
    else{ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(x,y-6*k);ctx.lineTo(x+6*k,y+1*k);ctx.lineTo(x+2.4*k,y+1*k);ctx.lineTo(x+2.4*k,y+6*k);ctx.lineTo(x-2.4*k,y+6*k);ctx.lineTo(x-2.4*k,y+1*k);ctx.lineTo(x-6*k,y+1*k);ctx.fill()}}
  floats=floats.filter(f=>tnow-f.t<1.4);for(const f of floats){const e=(tnow-f.t)/1.4;ctx.globalAlpha=1-e*e;pill(f.x,f.y-e*46*k,f.text,'rgba(28,20,10,.85)','#ffe9a8',14);ctx.globalAlpha=1}}
function collect(i){const c=cityOf(inside.pl),B=insideBox(),[x,y]=markAt({i},B),r=kcmds.dispatch({type:'collect',city:c.id,tile:i});if(!r.ok)return false;floats.push({x,y,t:performance.now()/1000,text:Object.entries(r.result||{}).map(([q,n])=>'+'+n+' '+CityPlan.IC[q]).join(' ')});marks.at=-1e9;hud();return true}
function collectAll(){let n=0;for(const m of cityMarks().slice())if(m.kind==='basket'&&collect(m.i))n++;cityExtras();return n}
// placing: pick a building (or lift one that stands) and the town shows where it may go; gold spots give more
function startPlace(name,from){const c=cityOf(inside.pl);if(!c)return;skipIntro();place={name,from,spots:CityPlan.spots(c,name)};sel=null;keepFocus=false;if(D3()&&!(place.from==null&&CityPlan.DEFENCE.has(name)&&panel.style.display==='block'&&panel.querySelector('#placepanel')))Town3D.fit(CityPlan.COUNTRY.has(name));const A=insideArea(),VS=inside.pv.VS;inside.cam=clampCam({z:zMin(VS,A),cx:VS.w/2,cy:inside.pv.town.y0+A.h/2/(Math.min(A.w/VS.w,A.h/VS.h)*zMin(VS,A))});
  panel.innerHTML='';panel.style.display='block';const d=document.createElement('div');d.id='placepanel';const best=CityPlan.best(c,name);
  if(from==null&&CityPlan.DEFENCE.has(name)){wallPanel(d,name);panel.append(d);ctRefresh();return}
  d.innerHTML='<b>'+(from!=null?'Move':'Place')+' the '+name+'</b><br><small>'+(place.spots.length?(best&&best.bonus?'Tap a spot. Gold spots give more: the best one has '+best.why+'.':'Tap a green spot.'):'There is no free ground for it.')+'</small><br>';
  if(best)d.append(btn('Use the best spot',null,()=>putAt(best.i)));d.append(btn('Cancel',null,()=>{place=null;panel.style.display='none';ctRefresh()}));panel.append(d);ctRefresh()}
// walls, gates, towers and platforms: you stay in building mode, and a second tap in the same row or column draws the whole wall between
function wallPanel(d,name){const c=cityOf(inside.pl),R=CityPlan.report(c),cost=Economy.costOf(name,1);d.innerHTML='<b>'+(place.erase?'Take down defences':'Build: '+(name==='Watchtower'?'Tower':name))+'</b> <small>'+(place.erase?'half the cost comes back':Object.entries(cost).map(([q,n])=>CT_IC[q]+n).join(' ')+' each')+'</small><br><small>'+(place.erase?'Tap a wall, gate, tower or platform to remove it.':name==='Wall'?'Tap where the wall starts, then where it ends.':name==='Platform'?'It fights from this spot. The four nearest the attack join a battle.':name==='Gate'?'Tap a wall or open ground.':'Archers shoot farther from up here.')+'<br>'+[['wall',R.walls],['gate',R.gates],['tower',R.towers],['platform',R.platforms]].map(([t,n])=>n+' '+t+(n===1?'':'s')).join(' \u00b7 ')+' \u00b7 '+(R.open.length?'<span style="color:#b02e1c">open to the '+R.open.join(', ')+'</span>':'<span style="color:#3f7a24">closed all round</span>')+'</small><br>';
  for(const n of ['Wall','Gate','Watchtower','Platform']){const b=btn(n==='Watchtower'?'Tower':n,null,()=>startPlace(n));if(n===name&&!place.erase)b.style.borderColor='#fff';d.append(b)}
  const e=btn('Remove',null,()=>{startPlace(name);place.erase=!0;place.spots=c.tiles.map((t,i)=>i).filter(i=>CityPlan.DEFENCE.has(c.tiles[i].building)).map(i=>({i,bonus:0}));rewall()});if(place.erase)e.style.borderColor='#fff';d.append(e,btn('Done',null,()=>{place=null;panel.style.display='none';ctRefresh()}))}
function rewall(){const d=panel.querySelector('#placepanel');if(d){d.innerHTML='';wallPanel(d,place.name)}}
function putWall(i){const c=cityOf(inside.pl),p=place;let n=0,why='';if(p.erase){const r=kcmds.dispatch({type:'demolish',city:c.id,tile:i});why=r.ok?'':r.reason;p.spots=p.spots.filter(s=>CityPlan.DEFENCE.has(c.tiles[s.i].building))}
  else{const L=p.name==='Wall'&&p.last!=null?CityPlan.line(c,p.last,i):[i];for(const j of L){if(!CityPlan.canPlace(c,j,p.name)||p.name==='Wall'&&c.tiles[j].building&&j!==i)continue;const r=kcmds.dispatch({type:'build',name:p.name,city:c.id,tile:j});if(!r.ok){why=r.reason;break}n++}K.defended=(K.defended||0)+n;p.last=p.name==='Wall'&&(p.last==null||L.length<2)?i:null;p.spots=CityPlan.spots(c,p.name)}
  if(why)info(why);marks.at=-1e9;organicCache.clear();inside.layout=layoutOf(inside.pl,true);hud();rewall();return !why}
function putAt(i){if(place&&place.from==null&&CityPlan.DEFENCE.has(place.name))return putWall(i);const c=cityOf(inside.pl),p=place,r=p.from!=null?kcmds.dispatch({type:'move',city:c.id,tile:p.from,to:i}):kcmds.dispatch({type:'build',name:p.name,city:c.id,tile:i});if(!r.ok){info(r.reason);return false}
  const s=p.spots.find(x=>x.i===i);place=null;CityPlan.refresh(c);marks.at=-1e9;organicCache.clear();inside.layout=layoutOf(inside.pl,true);panel.style.display='none';showInView(i);info(p.name+(p.from!=null?' moved':' started')+(s&&s.bonus?': +'+Math.round(s.bonus*100)+'% for '+s.why:'')+'.');if(window.Sfx&&Sfx.play)try{Sfx.play('building')}catch(e){}hud();ctRefresh();return true}
let gather=null;function cityExtras(){const on=!!(inside&&inside.pl.owner==='you'&&!battle&&!place&&panel.style.display!=='block'),n=on?cityMarks().filter(m=>m.kind==='basket').length:0;if(!gather){gather=document.createElement('button');gather.id='gather';gather.style.cssText='position:fixed;right:12px;bottom:calc(68px + env(safe-area-inset-bottom));z-index:8;min-height:48px;padding:8px 16px;border-radius:24px;border:2px solid #8a6a48;background:#f3e3b4;color:#3a2a10;font:700 15px AscIcons,system-ui;box-shadow:0 3px 10px rgba(0,0,0,.4);display:none';gather.onclick=collectAll;document.body.append(gather)}
  gather.style.display=n>1?'block':'none';gather.textContent='\u{1F9FA} Collect '+n;const e=$('info');if(inside&&!battle){const old=performance.now()-infoAt>5200;e.style.opacity=old?'0':'1';e.style.pointerEvents=old?'none':''}else{if(e.textContent!==infoText){infoText=e.textContent;infoAt=performance.now()}const old=!e.textContent||performance.now()-infoAt>9000;e.style.opacity=old?'0':'1';e.style.pointerEvents=old?'none':''}     // a line of news goes away by itself
  const q=document.getElementById('quest'),up=q&&q.style.display==='block'?q.offsetHeight+8:e.style.opacity!=='0'?e.offsetHeight+8:0;gather.style.bottom='calc('+(68+up)+'px + env(safe-area-inset-bottom))'}
setInterval(()=>{for(const c of K.cities)CityPlan.refresh(c);cityExtras()},1000);
// ---- the family: relatives of your lord hold posts in the keep
function kinsfolk(){const L=window.RivalLore,me=L&&L.lords.find(l=>l.id===K.playerLordId);return me?L.lords.filter(l=>l.clan===me.clan&&l.id!==me.id&&!(K.ancestors||[]).includes(l.id)):[]}
let famPick='steward';function familyPanel(){if(!inside)enterPlace(S.places[0]);skipIntro();sel=null;place=null;realmOpen=false;panel.innerHTML='';panel.style.display='block';const root=document.createElement('div');root.id='familypanel';panel.append(root);
  const close=btn('\u2715',null,()=>{panel.style.display='none'});close.style.float='right';close.setAttribute('aria-label','Close');root.append(close);const h=t=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 6px';d.innerHTML=t;root.append(d)},kin=kinsfolk();
  h('<b>\u{1F451} Family posts</b><br><small>Relatives work for you in the keep. Each post suits a different character.</small>');const tabs=document.createElement('div');tabs.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0';root.append(tabs);
  for(const p in CityPlan.POSTS){const P=CityPlan.POSTS[p],now=(K.posts||{})[p],b=document.createElement('button');b.style.cssText='text-align:left;padding:8px 10px;border-radius:10px;border:2px solid '+(p===famPick?'#c97b2e':'#cdb283')+';background:'+(p===famPick?'#f3cf86':'#fbf0d4')+';color:#4a3222;font-size:13px';b.innerHTML='<b>'+P.label+'</b><br><small>'+(now?now.name+' \u00b7 +'+Math.round(now.v*100)+'% '+P.does:'Empty \u00b7 '+P.does)+'</small>';b.onclick=()=>{famPick=p;familyPanel()};tabs.append(b)}
  const P=CityPlan.POSTS[famPick];if(!kin.length)h('<small>Start from the title screen with a lord to have a family here.</small>');else{h('<b>Who should be '+P.label+'?</b> <small>Look for '+P.word+'.</small>');
    for(const l of kin.slice().sort((a,b)=>CityPlan.fit(famPick,b)-CityPlan.fit(famPick,a)).slice(0,6)){const has=Object.entries(K.posts||{}).find(([q,v])=>v.id===l.id);root.append(btn(l.name+' \u00b7 +'+Math.round(CityPlan.fit(famPick,l)*100)+'% '+P.does+(has?' (now '+CityPlan.POSTS[has[0]].label+')':''),null,()=>{CityPlan.setPost(K,famPick,l);info(l.name+' is your '+P.label+' now.');hud();familyPanel()}))}}
  ctRefresh()}
function drawInside(){if(D3()){peaceView(inside.pl);drawTown3();return}if(town3Soon()){peaceView(inside.pl);sheet('The gates are opening');return}if(window.GL3)GL3.hide();inside.layout=layoutOf(inside.pl,true);const pl=inside.pl,pv=peaceView(pl),tnow0=performance.now()/1000;let introE=1,introRot=0;
  if(inside.intro){const it=inside.intro,p=(tnow0-it.t0)/INTRO;if(p>=1){inside.cam=Object.assign({},it.target);inside.intro=null}else{const e=ease(p);introE=e;introRot=it.rot*(1-e)*(1-e);
      inside.cam={z:it.from.z+(it.target.z-it.from.z)*e,cx:it.from.cx+(it.target.cx-it.from.cx)*e,cy:it.from.cy+(it.target.cy-it.from.cy)*e}}}
  const W=cv.width,H=cv.height,k=devicePixelRatio,B=insideBox(),u=B.u,VS=pv.VS,tnow=performance.now()/1000;
  ctx.fillStyle=introE<1?'#557458':'#3f5436';ctx.fillRect(0,0,W,H);
  if(introRot){ctx.save();ctx.translate(W/2,H/2);ctx.rotate(introRot);ctx.translate(-W/2,-H/2)}
  // the whole town is painted once into an offscreen canvas at about the current zoom (capped in size for phones) and reused
  // while you pan; after a zoom settles it is repainted sharp. Nothing in it moves; smoke, people and animals are drawn live.
  const maxU=Math.sqrt(7e6/(VS.w*VS.h)),wantU=Math.min(maxU,inside.intro?B.u0*inside.intro.target.z:u),settled=!inside.zoomAt||tnow*1000-inside.zoomAt>220;  // during the fly-in the town is painted once, at the zoom it lands on
  const key=[pv.key,inside.layout.map(b=>b.left!=null?fmtTime(b.left):'').join(','),window.BSprite?BSprite.version():0].join('|');
  if(!inside.bake||inside.bake.key!==key||(settled&&Math.abs(inside.bake.u-wantU)/wantU>.04)){const ub=wantU,c=inside.bake?inside.bake.cv:document.createElement('canvas');c.width=Math.round(VS.w*ub);c.height=Math.round(VS.h*ub);
    const fb={size:VS,blocks:pv.blocks,roads:pv.roads,peace:true},main=ctx;ctx=c.getContext('2d');CityArt.collect=[];
    try{const items=[];siteItems(fb,(x,y)=>[x*ub,y*ub],ub,ub,items,0);items.sort((a,z)=>a.y-z.y);for(const it of items)it.draw();
      ctx.globalCompositeOperation='soft-light';ctx.fillStyle='rgba(255,238,215,.4)';ctx.fillRect(0,0,c.width,c.height);ctx.globalCompositeOperation='source-over'}   /* daylight */finally{ctx=main}
    inside.bake={key,cv:c,u:ub,smoke:CityArt.collect};CityArt.collect=null;inside.bakes=(inside.bakes||0)+1}
  const bk=inside.bake,sc=u/bk.u;ctx.imageSmoothingQuality='high';ctx.drawImage(bk.cv,B.ox,B.oy,VS.w*u,VS.h*u);const P=(x,y)=>[B.ox+x*u,B.oy+y*u];
  for(const m of bk.smoke)CityArt.smoke(ctx,B.ox+m.x*sc,B.oy+m.y*sc,m.u*sc,tnow);
  // life: townsfolk walking the roads, deer and rabbits in the fields around
  for(const wk of pv.walkers){const pts=wk.road.pts,n=pts.length-1,f=((tnow*wk.sp+wk.ph)%2),g=f<1?f:2-f,seg=Math.min(n-1,Math.floor(g*n)),lf=g*n-seg,a=pts[seg],b2=pts[seg+1],[x,y]=P(a.x+(b2.x-a.x)*lf,a.y+(b2.y-a.y)*lf);
    if(x>-50&&y>-50&&x<W+50&&y<H+50)CityArt.walker(ctx,x,y,u,wk.hue,tnow+wk.ph*9,true)}
  for(const an of pv.animals){const t2=tnow*.12+an.ph,mv=Math.sin(t2*1.7)>.2,dx=Math.sin(t2)*1.6+Math.sin(t2*2.3)*.6,dy=Math.cos(t2*.8)*1.1,[x,y]=P(Math.max(.5,Math.min(VS.w-.5,an.hx+dx)),Math.max(.8,Math.min(VS.h-.3,an.hy+dy))),face=Math.cos(t2);
    if(an.kind==='deer')CityArt.deer(ctx,x,y,u,face,tnow,mv);else CityArt.rabbit(ctx,x,y,u,face,mv?Math.sin(tnow*7+an.ph):0)}
  // the selected building (or spot) gets a soft glow, never a square
  if(typeof sel!=='undefined'&&sel!=null){const v=pv.vis.get(sel),city=cityOf(pl);let cx,cy,rx,ry;
    if(v){[cx,cy]=P(v.x+v.w/2,v.y+v.h*.85);rx=v.w*u*.62;ry=v.h*u*.32}else{const q=City.tileCenter(city,sel,{upright:upright()});[cx,cy]=P(q.x,q.y);rx=pv.tw*u*.4;ry=pv.th*u*.25}
    CityArt.glow(ctx,cx,cy,rx,ry,tnow);if(v&&v.lvl){ctx.font='bold '+Math.max(11,u*.55)+'px AscIcons,system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#3a2a18';ctx.fillStyle='#ffe28a';ctx.strokeText('Tier '+v.lvl,cx,cy+ry+u*.55);ctx.fillText('Tier '+v.lvl,cx,cy+ry+u*.55)}}
  if(introE===1)drawMarks(B,tnow);
  if(introRot)ctx.restore();
  if(introE<1){introOverlay(introE,tnow);ctx.fillStyle='rgba(251,240,212,.94)';ctx.fillRect(0,barY()*k,W,30*k);ctx.fillStyle='#8a3b16';ctx.font='bold '+17*k+'px Almendra,AscIcons,system-ui';ctx.textAlign='left';ctx.fillText(pl.name,14*k,(barY()+22)*k);return}
  // the small city map: the whole town, with the part you are looking at outlined
  const M=miniRect();if(miniOn()){ctx.fillStyle='rgba(20,15,8,.8)';ctx.fillRect(M.x-3*k,M.y-16*k,M.w+6*k,M.h+19*k);ctx.drawImage(bk.cv,M.x,M.y,M.w,M.h);ctx.fillStyle='#e8d6a8';ctx.font='bold '+9*k+'px AscIcons,system-ui';ctx.textAlign='left';ctx.fillText('CITY MAP',M.x,M.y-5*k);
  const mx=v=>M.x+(v-B.ox)/u*M.w/VS.w,my=v=>M.y+(v-B.oy)/u*M.h/VS.h,vx0=Math.max(M.x,mx(0)),vy0=Math.max(M.y,my(B.A.top)),vx1=Math.min(M.x+M.w,mx(W)),vy1=Math.min(M.y+M.h,my(B.A.top+B.A.h));
  ctx.strokeStyle='#ffe28a';ctx.lineWidth=1.5*k;ctx.strokeRect(vx0,vy0,Math.max(2,vx1-vx0),Math.max(2,vy1-vy0));ctx.strokeStyle='rgba(201,162,74,.8)';ctx.lineWidth=1*k;ctx.strokeRect(M.x-3*k,M.y-16*k,M.w+6*k,M.h+19*k)}
  ctx.fillStyle='rgba(251,240,212,.94)';ctx.fillRect(0,barY()*k,W,30*k);ctx.fillStyle='#8a3b16';ctx.font='bold '+17*k+'px Almendra,AscIcons,system-ui';ctx.textAlign='left';
  ctx.fillText(pl.name+' · '+Places.KINDS[pl.kind].label+' · garrison '+Math.round(pl.garrison)+(insideCount(pl)?' · ⚔ '+insideCount(pl)+' inside':'')+(pl.unrest>0?' · unrest':''),14*k,(barY()+22)*k)}
// tap: the building whose picture (footprint and the walls and roof standing above it) is under the finger, else the open spot there
function insideHit(px,py){if(D3())return Town3D.pick(cityOf(inside.pl),px/devicePixelRatio,py/devicePixelRatio);const B=insideBox(),u=B.u,fx=(px-B.ox)/u,fy=(py-B.oy)/u,pv=inside.pv,city=cityOf(inside.pl);if(!pv||!city)return -1;let best=-1,by=-1e9;
  for(const[i,v]of pv.vis){if(!city.tiles[i].building)continue;const tall=v.t==='keep'?(v.lvl>1?2.4+.4*(v.lvl-2):1.2):v.t==='tree'||v.t==='rock'?0:v.t==='farm'||v.t==='garden'?0:.55+.13*((v.lvl||1)-1)+.3;if(fx>=v.x-.1&&fx<=v.x+v.w+.1&&fy>=v.y-tall&&fy<=v.y+v.h+.1&&v.y+v.h>by){by=v.y+v.h;best=i}}
  if(best>=0)return best;if(fx<0||fy<0||fx>B.VS.w||fy>B.VS.h)return -1;return City.tileAt(city,fx,fy,40,24,{upright:upright()})}
let ipt=new Map(),ipan=null,ipinch=null;
function insidePointer(type,e){if(window.Builder&&Builder.pointer(type,e)){ipt.delete(e.pointerId);if(type==='down')ipt.set(e.pointerId,{x:e.clientX*devicePixelRatio,y:e.clientY*devicePixelRatio});ipan=null;touched=performance.now();return}const k=devicePixelRatio,px=e.clientX*k,py=e.clientY*k;touched=performance.now();if(type==='down'&&inside.intro){skipIntro();return}
  if(type==='down'){ipt.set(e.pointerId,{x:px,y:py});const M=miniRect();
    if(ipt.size===1&&!D3()&&miniOn()&&px>=M.x&&px<=M.x+M.w&&py>=M.y&&py<=M.y+M.h){const VS=inside.pv.VS;inside.cam.cx=(px-M.x)/M.w*VS.w;inside.cam.cy=(py-M.y)/M.h*VS.h;clampCam(inside.cam);ipan={mini:true,moved:99};return}
    if(ipt.size===2){const[a,b]=[...ipt.values()];ipinch={d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};ipan=null}else{ipan={x:px,y:py,moved:0};
      // hold a building of yours and it comes along with your finger (a wall opens the wall tools)
      if(D3()&&window.Builder&&!place&&inside.pl.owner==='you'&&e.target===cv&&e.isPrimary!==false){const hold=ipan,x=e.clientX,y=e.clientY,id=e.pointerId,type=e.pointerType;setTimeout(()=>{if(ipan!==hold||hold.moved>8*k||!inside||Builder.mode||!ipt.has(id))return;const c=cityOf(inside.pl),ti=insideHit(px,py),t=ti>=0&&c.tiles[ti];if(!t||!t.building||CityPlan.FIXED.has(t.building)||t.remaining>0)return;ipan=null;if(navigator.vibrate)try{navigator.vibrate(18)}catch(e){}Builder.lift(ti,{pointerId:id,pointerType:type,clientX:x,clientY:y})},480)}}}
  else if(type==='move'){const p=ipt.get(e.pointerId);if(p){p.x=px;p.y=py}
    if(ipinch&&ipt.size===2){const[a,b]=[...ipt.values()],d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,B=insideBox();if(D3()){const rot=Math.atan2(a.y-b.y,a.x-b.x);let q=ipinch.r==null?0:rot-ipinch.r;if(q>3)q-=Math.PI*2;if(q<-3)q+=Math.PI*2;Town3D.spin(q);Town3D.zoom(d/Math.max(1,ipinch.d));Town3D.pan((mx-ipinch.mx)/k,(my-ipinch.my)/k);Object.assign(ipinch,{d,mx,my,r:rot});return}inside.cam.cx-=(mx-ipinch.mx)/B.u;inside.cam.cy-=(my-ipinch.my)/B.u;insideZoom(d/Math.max(1,ipinch.d),mx,my);ipinch.d=d;ipinch.mx=mx;ipinch.my=my;return}
    if(ipan&&!ipan.mini&&p){const dx=px-ipan.x,dy=py-ipan.y;ipan.moved+=Math.abs(dx)+Math.abs(dy);ipan.x=px;ipan.y=py;if(ipan.moved>8*k&&D3())Town3D.pan(dx/k,dy/k);else if(ipan.moved>8*k){const B=insideBox();inside.cam.cx-=dx/B.u;inside.cam.cy-=dy/B.u;clampCam(inside.cam)}}}
  else if(type==='up'){ipt.delete(e.pointerId);if(ipt.size<2)ipinch=null;if(ipan&&ipan.moved<=8*k&&e.target===cv){if(place){const B=insideBox(),c=cityOf(inside.pl);let b=null,bd=1e9;for(const s of place.spots){const q=spotAt(s.i,B),d=Math.hypot(q[0]-px,q[1]-py);if(d<bd){bd=d;b=s}}if(b&&bd<34*k)putAt(b.i);ipan=null;return}
    {const B=insideBox(),m=cityMarks().filter(m=>m.kind==='basket').map(m=>{const[x,y]=markAt(m,B);return[Math.hypot(x-px,y-py),m]}).sort((a,b)=>a[0]-b[0])[0];if(m&&m[0]<22*k){collect(m[1].i);cityExtras();ipan=null;return}}
    const ti=insideHit(px,py);if(ti>=0){keepFocus=false;showTile(ti)}}ipan=null}}
// ---- open-field battle: the field is the terrain the armies stand on, with its real slope, trees and rocks. High ground fights better.
const LIFT=3.2;
function setupField(b,me,foe){
  let dx=foe.x-me.x,dy=foe.y-me.y,d=Math.hypot(dx,dy);if(d<.3){dx=1;dy=0;d=1}dx/=d;dy/=d;const mx=(me.x+foe.x)/2,my=(me.y+foe.y)/2,FW=b.size.w,FH=b.size.h,GWd=FW+1,GHd=FH+1,hg=new Float32Array(GWd*GHd);
  // one battle unit is WS world cells, so the big field (96 x 56) is a real 17 x 10 cell stretch of the map around the clash
  const wp=(x,y)=>[mx+dx*(x-FW/2)*WS-dy*(y-FH/2)*WS,my+dy*(x-FW/2)*WS+dx*(y-FH/2)*WS];
  const base=hAt(mx,my);let lo=1e9;
  for(let j=0;j<GHd;j++)for(let i=0;i<GWd;i++){const[x,y]=wp(i,j);hg[j*GWd+i]=(hAt(x,y)-base)*1.8;lo=Math.min(lo,hg[j*GWd+i])}
  for(let k=0;k<hg.length;k++)hg[k]-=lo;
  b.hfn=(x,y)=>{const fx=Math.max(0,Math.min(FW-.01,x)),fy=Math.max(0,Math.min(FH-.01,y)),i=fx|0,j=fy|0,tx=fx-i,ty=fy-j,o=j*GWd+i;return(hg[o]*(1-tx)+hg[o+1]*tx)*(1-ty)+(hg[o+GWd]*(1-tx)+hg[o+GWd+1]*tx)*ty};
  const bn=b.biome==='coast'?'plains':b.biome,col=COL[bn]||COL.plains,R=FW>60?14:20,cvs=document.createElement('canvas');cvs.width=FW*R;cvs.height=FH*R;const c=cvs.getContext('2d'),im=c.createImageData(FW*R,FH*R);
  const[wx0,wy0]=wp(0,0);
  for(let py=0;py<FH*R;py++)for(let px=0;px<FW*R;px++){const x=px/R,y=py/R,h=b.hfn(x,y),sl=b.hfn(x+.12,y+.12)-b.hfn(x-.12,y-.12),[wx,wy]=wp(x,y),n=(vnoise(wx*3.1,wy*3.1)-.5)*.16+(vnoise(wx*9,wy*9)-.5)*.1,f=1+n-sl*9+h*.09,k=(py*FW*R+px)*4;
    let r=col[0],g=col[1],bl=col[2];if(bn==='plains'&&vnoise(wx*1.3+7,wy*1.3)>.6){r*=1.07;g*=1.05;bl*=.95}
    im.data[k]=Math.min(255,r*f);im.data[k+1]=Math.min(255,g*f);im.data[k+2]=Math.min(255,bl*f);im.data[k+3]=255}
  c.putImageData(im,0,0);
  const orn={plains:['#e8e07a','#f2f2f2','#d98ab0'],forest:['#b7c76a','#8a5a3a'],hills:['#e8e07a','#c9a0d8'],desert:['#a88a4a','#e8cf8a'],snow:['#ffffff','#cfe6f2'],tundra:['#d8e0c8','#8a9a6a'],swamp:['#8aa04a','#5a7a5a'],badlands:['#8a4a30','#d89a6a'],mountain:['#a39a8a','#6a6258']}[bn]||['#e8e07a'];
  for(let i=0,n=Math.round(340*FW*FH/960);i<n;i++){const x=hash(i,21)*FW,y=hash(i,23)*FH;c.fillStyle=orn[i%orn.length];c.globalAlpha=.7;c.beginPath();c.ellipse(x*R,y*R,R*.07+R*.05*hash(i,27),R*.05,0,0,7);c.fill()}c.globalAlpha=1;
  b.bg=cvs;
  // scenery that matches the biome; kept clear of the two deployment lines so squads start on open ground
  const dens={forest:.16,plains:.03,hills:.06,mountain:.06,desert:.03,snow:.08,tundra:.05,swamp:.08,badlands:.045}[bn]??.03,kind={forest:'tree',plains:'tree',hills:'tree',mountain:'rock',desert:'cactus',snow:'pine',tundra:'pine',swamp:'reed',badlands:'rock'}[bn]||'tree';
  b.decor=[];const dX=[b.squads.find(q=>q.side==='you').x,b.squads.find(q=>q.side==='foe').x];for(let j=0;j<FH;j+=1)for(let i=0;i<FW;i+=1){const hsh=hash(i*7+Math.round(mx)*13,j*11+Math.round(my)*17);if(hsh>dens*2.2)continue;const x=i+.5+(hash(i,j+5)-.5)*.8,y=j+.5+(hash(i+9,j)-.5)*.8;
    if(Math.abs(x-dX[0])<3.5||Math.abs(x-dX[1])<3.5)continue;b.decor.push({x,y,t:hash(i+3,j+8)<.8?kind:'rock',s:.7+hash(i,j+1)*.6})}
  const avg=side=>{const q=b.squads.filter(z=>z.side===side);return q.reduce((n,z)=>n+b.hfn(z.x,z.y),0)/q.length};b.high=avg('you')-avg('foe')}
function decorItem(b,P,sx,sy,d,items){const[px,py]=P(d.x,d.y),s=d.s;items.push({y:py,draw:()=>{ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.ellipse(px+sx*.2,py,sx*.7*s,sy*.25*s,0,0,7);ctx.fill();
  if(d.t==='tree'){ctx.fillStyle='#4a3420';ctx.fillRect(px-sx*.1,py-sy*.8*s,sx*.2,sy*.8*s);for(const[ox,oy,r,c]of[[0,-1.9,.9,'#2f6a38'],[-.5,-1.4,.7,'#37773f'],[.5,-1.4,.7,'#2a5e33']]){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(px+ox*sx*s,py+oy*sy*s,r*sx*s,r*sy*s*1.1,0,0,7);ctx.fill()}}
  else if(d.t==='pine'){ctx.fillStyle='#3d2c1c';ctx.fillRect(px-sx*.08,py-sy*.6*s,sx*.16,sy*.6*s);for(let i=0;i<3;i++){ctx.fillStyle=['#2d5a45','#35684f','#dfeaea'][i];ctx.beginPath();ctx.moveTo(px-sx*(1-i*.22)*s,py-sy*(.5+i*.9)*s);ctx.lineTo(px,py-sy*(1.9+i*.9)*s);ctx.lineTo(px+sx*(1-i*.22)*s,py-sy*(.5+i*.9)*s);ctx.fill()}}
  else if(d.t==='cactus'){ctx.fillStyle='#4f8a4a';ctx.fillRect(px-sx*.14,py-sy*1.5*s,sx*.28,sy*1.5*s);ctx.fillRect(px-sx*.6,py-sy*1.1*s,sx*.5,sy*.22*s);ctx.fillRect(px+sx*.1,py-sy*.8*s,sx*.5,sy*.22*s)}
  else if(d.t==='reed'){ctx.strokeStyle='#6a7a3a';ctx.lineWidth=2;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(px+i*sx*.15,py);ctx.lineTo(px+i*sx*.2,py-sy*(.9+((i+9)%3)*.3)*s);ctx.stroke()}}
  else{ctx.fillStyle='#8a847a';ctx.beginPath();ctx.ellipse(px,py-sy*.3*s,sx*.6*s,sy*.45*s,0,0,7);ctx.fill();ctx.fillStyle='#a9a398';ctx.beginPath();ctx.ellipse(px-sx*.15*s,py-sy*.45*s,sx*.3*s,sy*.2*s,0,0,7);ctx.fill()}}})}
function drawBattle(b){
  const W=cv.width,H=cv.height,k=devicePixelRatio,FBx=battleBox(b),sx=FBx.sx,sy=FBx.sy,ox=FBx.ox,oy=FBx.oy,now=performance.now()/1000;
  const c=COL[b.biome==='coast'?'plains':b.biome]||COL.plains;ctx.fillStyle=b.site&&b.site!=='den'?'#4b5c38':'rgb('+c.join(',')+')';ctx.fillRect(0,0,W,H);
  if(b.bg)ctx.drawImage(b.bg,ox,oy,b.size.w*sx,b.size.h*sy);
  if(b.cam){const fx=ox,fy=oy,fw=b.size.w*sx,fh=b.size.h*sy;ctx.fillStyle='rgba(18,26,12,.45)';ctx.fillRect(0,0,W,fy);ctx.fillRect(0,fy+fh,W,H-fy-fh);ctx.fillRect(0,fy,fx,fh);ctx.fillRect(fx+fw,fy,W-fx-fw,fh);ctx.strokeStyle='rgba(255,236,190,.35)';ctx.lineWidth=2*k;ctx.strokeRect(fx,fy,fw,fh)} // beyond the battlefield edge: dimmed
  // ground texture: grass tufts and a few stones, the same every frame
  if(!b.bg)for(let i=0;i<260;i++){const gx=((i*97)%b.size.w)*sx,gy=oy+((i*53)%b.size.h)*sy;ctx.fillStyle=i%7?'rgba(30,60,20,.13)':'rgba(120,110,100,.35)';ctx.beginPath();ctx.ellipse(gx,gy,sx*(i%7?.35:.2),sy*(i%7?.15:.1),0,0,7);ctx.fill()}
  const P=(x,y)=>[ox+x*sx,oy+y*sy-(b.hfn?b.hfn(x,y)*sy*LIFT:0)],size=Math.min(sx*3.9,sy*4.7);
  b.corpses=b.corpses||[];b.fx=b.fx||[];b.vis=b.vis||{};b.pfx=b.pfx||BattleFx.create();
  const items=[];if(b.decor)for(const d of b.decor)decorItem(b,P,sx,sy,d,items);
  for(const q of b.squads){
    const team=q.side==='you'?'you':'foe',[x,y]=P(q.x,q.y),n=figCount(q),was=b.vis[q.id]??n;
    // soldiers that fell since the last frame drop where they stood and stay on the ground
    for(let i=n;i<was;i++){const cx0=q.x+(Math.random()-.5)*3,cy0=q.y+(Math.random()-.5)*2;b.corpses.push({type:q.type,team,x:cx0,y:cy0,born:now,dx:team==='you'?1:-1});BattleFx.spawn(b.pfx,'dust',cx0,cy0,now,{s:1.1})}
    b.vis[q.id]=n;
    const sid=[...(q.id+'')].reduce((a,ch)=>(Math.imul(a,31)+ch.charCodeAt(0))|0,7);
    if(q.fxCount!==undefined&&q.count<q.fxCount){q.hitAt=now;q.hitFig=BattleFx.flinchers(n,sid,Math.floor(now*10),q.fxCount-q.count);BattleFx.impact(b.pfx,q.x,q.y,now,sid)}   // men lost: a few figures flinch and sparks fly
    q.fxCount=q.count;
    const mv=q.lx!==undefined?Math.hypot(q.x-q.lx,q.y-q.ly):0,tg=q.target&&b.squads.find(o=>o.id===q.target);
    let dx=q.side==='you'?1:-1,dy=.3;if(tg){dx=tg.x-q.x;dy=tg.y-q.y}else if(mv>1e-3){dx=q.x-q.lx;dy=q.y-q.ly}
    q.lx=q.x;q.ly=q.y;
    const sb=q.battering&&q.struct!=null?b.blocks[q.struct]:null;if(sb){dx=sb.x+sb.w/2-q.x;dy=sb.y+sb.h/2-q.y}
    const action=q.routed?'run':(tg&&mv<.02)||sb?'attack':mv>.003?(q.type==='cavalry'?'run':'walk'):'idle';
    if(q.path&&q.seg<q.path.length){ctx.strokeStyle='rgba(150,190,255,.55)';ctx.lineWidth=sx*.9;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x,y);for(let i=q.seg;i<q.path.length;i++)ctx.lineTo(...P(q.path[i].x,q.path[i].y));ctx.stroke();
      const e=q.path[q.path.length-1],[ex,ey]=P(e.x,e.y);ctx.fillStyle='rgba(170,205,255,.9)';ctx.beginPath();ctx.arc(ex,ey,sx*.7,0,7);ctx.fill()}
    if(q.attack){const o=b.squads.find(z=>z.id===q.attack);if(o){const[ox,oy2]=P(o.x,o.y);ctx.strokeStyle='rgba(255,120,90,.8)';ctx.setLineDash([sx*.5,sx*.4]);ctx.lineWidth=sx*.35;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ox,oy2);ctx.stroke();ctx.setLineDash([])}}
    for(let i=0;i<n;i++){const col=i%6,row=Math.floor(i/6);let fx=x+(col-2.5)*sx*.85+(row%2?sx*.3:0),fy=y+(row-.5)*sy*.9-(q.onWall?sy*.7:0),fa=action,ft=now+i*.31,sk=.8+((i*37)%5)/10;
      if(action==='attack'){fa=BattleFx.pose(i,sid,now);ft=BattleFx.poseTime(i,sid,now);sk=1}   // each soldier swings and blocks on their own rhythm
      else if(action==='idle'){const sw=BattleFx.sway(i,sid,now);fx+=sw.x*size;fy+=sw.y*size}
      if(q.hitFig&&now-q.hitAt<.45&&q.hitFig.includes(i)){const m=Math.hypot(dx,dy)||1,kk=BattleFx.knock((now-q.hitAt)/.45)*size*.12;fa='hit';ft=now-q.hitAt;sk=1;fx-=dx/m*kk;fy-=dy/m*kk*.6}   // flinch and stagger away from the foe
      const gx=fx,gy=fy;items.push({y:gy,draw:()=>{Sprites.draw(ctx,q.type,team,dx,dy,fa,ft,gx,gy,size,sk)||(ctx.fillStyle=team==='you'?'#3a73d6':'#c63a34',ctx.beginPath(),ctx.arc(gx,gy,sx*.3,0,7),ctx.fill())}})}
    if(action==='attack'&&tg&&now>(q.nextImp||0)){q.nextImp=now+.45+Math.random()*.5;BattleFx.impact(b.pfx,q.x+(tg.x-q.x)*.45,q.y+(tg.y-q.y)*.45,now,sid)}   // blades meeting
    if(q.type==='cavalry'&&action==='run'&&now>(q.nextDust||0)){q.nextDust=now+.11;BattleFx.spawn(b.pfx,'dust',q.x-Math.sign(dx||1)*1.6+(Math.random()-.5)*2,q.y+(Math.random()-.5)*1.5,now,{s:.9})}   // hooves kick up dust
    if(q.type==='archers'&&tg&&now-(q.shot||0)>.3){q.shot=now;b.fx.push({x0:q.x,y0:q.y,x1:tg.x+(Math.random()-.5)*2,y1:tg.y+(Math.random()-.5)*2,t0:now})}
    q.badge={x,y,n,team}
  }
  b.corpses=b.corpses.filter(c=>now-c.born<9);
  for(const c of b.corpses){const[x,y]=P(c.x,c.y);items.push({y,draw:()=>{ctx.fillStyle='rgba(0,0,0,.15)';ctx.beginPath();ctx.ellipse(x,y,size*.3,size*.1,0,0,7);ctx.fill();ctx.globalAlpha=Math.min(1,(9-(now-c.born))/2);Sprites.draw(ctx,c.type,c.team,c.dx,.2,'death',now-c.born,x,y,size,1);ctx.globalAlpha=1}})}
  if(b.site)siteItems(b,P,sx,sy,items,size);
  if(b.siege)structBars(b,P,sx,sy,items);
  items.sort((a,z)=>a.y-z.y);for(const it of items)it.draw();
  // arrows in flight: a shaft that follows its arc (nock to point), a shadow on the ground, a puff where it lands
  for(const f of b.fx)if(now-f.t0>=.55&&!f.done){f.done=1;BattleFx.spawn(b.pfx,'dust',f.x1,f.y1,now,{s:.5});BattleFx.spawn(b.pfx,'spark',f.x1,f.y1,now,{vx:.3,vy:-.4,s:.7})}
  b.fx=b.fx.filter(f=>now-f.t0<.55);
  for(const f of b.fx){const u=(now-f.t0)/.55,lift=sy*3,A=BattleFx.arrow(f,u,lift),B=BattleFx.arrow(f,Math.min(1,u+.04),lift),[gx,gy]=P(A.x,A.y),[hx,hy]=P(B.x,B.y),px=gx,py=gy-A.h,qx=hx,qy=hy-B.h;
    ctx.fillStyle='rgba(0,0,0,'+(.22*(1-A.h/lift*.6))+')';ctx.beginPath();ctx.ellipse(gx,gy,sx*.45,sy*.14,0,0,7);ctx.fill();
    const L=Math.hypot(qx-px,qy-py)||1,ux=(qx-px)/L,uy=(qy-py)/L,len=Math.max(sx*1.3,9*k);
    ctx.strokeStyle='#4a331b';ctx.lineWidth=Math.max(1.5,sx*.14);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(px-ux*len*.5,py-uy*len*.5);ctx.lineTo(px+ux*len*.5,py+uy*len*.5);ctx.stroke();
    ctx.fillStyle='#d9dde0';ctx.beginPath();ctx.moveTo(px+ux*len*.5+ux*len*.2,py+uy*len*.5+uy*len*.2);ctx.lineTo(px+ux*len*.5-uy*len*.1,py+uy*len*.5+ux*len*.1);ctx.lineTo(px+ux*len*.5+uy*len*.1,py+uy*len*.5-ux*len*.1);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#e8e2d0';ctx.lineWidth=Math.max(1,sx*.1);ctx.beginPath();ctx.moveTo(px-ux*len*.5,py-uy*len*.5);ctx.lineTo(px-ux*len*.35-uy*len*.1,py-uy*len*.35+ux*len*.1);ctx.moveTo(px-ux*len*.5,py-uy*len*.5);ctx.lineTo(px-ux*len*.35+uy*len*.1,py-uy*len*.35-ux*len*.1);ctx.stroke()}
  // sparks, flashes and dust over the figures
  BattleFx.prune(b.pfx,now);
  for(const p of b.pfx.list){const st=BattleFx.state(p,now),[gx,gy]=P(st.x,st.y),R=st.r*size*.5;ctx.save();
    if(p.kind==='dust'){ctx.fillStyle='rgba(196,178,140,'+st.a+')';ctx.beginPath();ctx.ellipse(gx,gy,R,R*.6,0,0,7);ctx.fill()}
    else if(p.kind==='spark'){ctx.strokeStyle='rgba(255,236,170,'+st.a+')';ctx.lineWidth=Math.max(1.5,k*1.4);ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(gx-p.vx*R*1.2,gy-p.vy*R*1.2);ctx.stroke()}
    else if(p.kind==='flash'){ctx.fillStyle='rgba(255,236,170,'+(st.a*.55)+')';ctx.beginPath();ctx.arc(gx,gy,R,0,7);ctx.fill();ctx.fillStyle='rgba(255,252,235,'+st.a+')';ctx.beginPath();ctx.arc(gx,gy,R*.45,0,7);ctx.fill()}
    else{ctx.strokeStyle='rgba(255,255,255,'+st.a+')';ctx.lineWidth=Math.max(1,k);ctx.beginPath();ctx.ellipse(gx,gy,R,R*.5,0,0,7);ctx.stroke()}
    ctx.restore()}
  // badges and labels on top
  const bz=Math.max(sx,13*k);
  for(const q of b.squads){if(q.dead||q.routed||!q.badge)continue;const{x,y,team}=q.badge,col=team==='you'?'#3a73d6':'#c63a34';
    ctx.beginPath();ctx.arc(x,y-sy*1.75,bz*.85,0,7);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle=b.sel===q.id?'#ffd978':'#fff';ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='bold '+bz*.8+'px AscIcons,system-ui';ctx.textAlign='center';ctx.fillText(Math.round(q.count),x,y-sy*1.75+bz*.28);
    if(sx<9*k)continue; // zoomed far out: the number badges stay, the type labels would overlap
    ctx.font=bz*.62+'px AscIcons,system-ui';ctx.strokeStyle='rgba(0,0,0,.7)';ctx.lineWidth=3;const lab=Squads.TYPES[q.type].label+(q.routed?' (routed)':q.onWall?' (on the wall)':q.battering?' (battering)':q.slow>0?' (slowed)':'');ctx.strokeText(lab,x,y+sy*1.9);ctx.fillText(lab,x,y+sy*1.9)}
  if(b.cam)edgeMarkers(b,P);
  ctx.fillStyle='rgba(251,240,212,.94)';ctx.fillRect(0,barY()*k,W,30*k);ctx.fillStyle='#fff';ctx.font='bold '+(W/k<520?13:16)*k+'px AscIcons,system-ui';ctx.textAlign='left';
  ctx.fillText(b.defend?'Defending '+b.defend.name+'  ·  You '+Squads.total(b,'you')+'   vs   '+((kingOf(b.foe.kid)||{}).name||'Enemy')+' '+Squads.total(b,'foe'):(b.site==='den'?b.foe.place.name+'  ·  ':b.site?(b.foe.place?b.foe.place.name+' · ':'')+'inside the walls  ·  ':'')+'You '+Squads.total(b,'you')+'   vs   '+(b.site==='den'?'Pack ':b.site?'Garrison ':'Enemy ')+Squads.total(b,'foe')+(b.hfn&&Math.abs(b.high)>.05?'   ·   High ground: '+(b.high>0?'you':'enemy')+' +'+Math.round(Math.min(20,Math.abs(b.high)*50))+'%':''),14*k,(barY()+22)*k);
  if(b.siege&&b.setup<=0){const gs=b.blocks.filter(r=>r.t==='gate'&&r.max>0),ws=b.blocks.filter(r=>r.seg),gt=gs.length?gs.some(g=>g.broken)?'gate broken':'gate '+Math.round(100*Math.min(...gs.map(g=>g.hp/g.max)))+'%':'';
    const txt=(gt?gt+'  ·  ':'')+'walls '+ws.filter(r=>r.broken).length+'/'+ws.length+' down'+(!b.over?(b.defend?(b.breaches?'  ·  breach! send infantry to plug it':'  ·  hold the gate · tap an enemy to attack it'):(!b.breaches?'  ·  select a squad, tap the gate or a wall to batter it':'')):'');ctx.textAlign='left';ctx.font='bold '+(W/k<520?11:13)*k+'px AscIcons,system-ui';ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=4*k;ctx.fillStyle='#ffe9b0';ctx.strokeText(txt,14*k,(barY()+44)*k);ctx.fillText(txt,14*k,(barY()+44)*k)}
  // setup countdown sits under the banner (not over the armies), on a dark pill so it reads on any ground; the hint fits phone widths
  if(b.setup>0){if(H/k<500){const msg=Math.ceil(b.setup)+' · Set up: drag your squads into place';ctx.font='bold '+14*k+'px AscIcons,system-ui';const tw=ctx.measureText(msg).width,x0=10*k,y0=(barY()+38)*k; // short screen: one compact line at the top left
      ctx.fillStyle='rgba(20,15,8,.78)';ctx.beginPath();ctx.roundRect?ctx.roundRect(x0,y0,tw+24*k,30*k,10*k):ctx.rect(x0,y0,tw+24*k,30*k);ctx.fill();ctx.fillStyle='rgba(255,217,120,.97)';ctx.textAlign='left';ctx.fillText(msg,x0+12*k,y0+20*k)}
    else{const y0=(barY()+40+(b.cam&&W/k<520?52:0))*k,msg=W/k<520?'Set up: drag your squads into place':'Set up: drag your squads into place (your side only) before the timer ends';ctx.textAlign='center';ctx.font=15*k+'px AscIcons,system-ui';const tw=ctx.measureText(msg).width;
    ctx.fillStyle='rgba(20,15,8,.72)';ctx.beginPath();ctx.roundRect?ctx.roundRect(W/2-tw/2-16*k,y0,tw+32*k,66*k,12*k):ctx.rect(W/2-tw/2-16*k,y0,tw+32*k,66*k);ctx.fill();
    ctx.font='bold '+32*k+'px AscIcons,system-ui';ctx.fillStyle='rgba(255,217,120,.97)';ctx.fillText(Math.ceil(b.setup),W/2,y0+34*k);ctx.font=15*k+'px AscIcons,system-ui';ctx.fillStyle='#f1e6c8';ctx.fillText(msg,W/2,y0+56*k)}}}
function saveGateWear(b){const c=b.foe&&b.foe.place&&cityOf(b.foe.place);if(!c||!b.siege)return;for(const r of b.blocks)if(r.t==='gate'&&r.ti!=null&&c.tiles[r.ti]){const w=r.max>0?Math.min(.9,1-r.hp/r.max):0;c.tiles[r.ti].gateWear=Math.max(c.tiles[r.ti].gateWear||0,w)}}  // gate damage persists on the real city tile, like the main game
const LOOT_IC={food:'🌾',wood:'🪵',stone:'🪨',iron:'⛏',gold:'🪙'};
// loot goes into the stores like any other income: storage caps it (never destroying what you hold), gold has no cap
function grantLoot(pay){const cap=Economy.storage(K),parts=[];for(const r in pay){const v=pay[r];if(!(v>0))continue;K.res[r]=r==='gold'?K.res[r]+v:Math.max(K.res[r],Math.min(cap,K.res[r]+v));parts.push(LOOT_IC[r]+' '+v)}hud();return parts.join('  ')}
// ---- renown (wires ChatGPT's renown.js + adapt-renown.js): a confirmed win of yours earns renown once (the ledger keeps every event id,
// so a replayed or double-delivered event cannot pay twice). Rank-ups are toasted. Perks (retinue slots, influence) are NOT active yet.
function awardRenown(ev){if(!ev)return null;const r=AdaptRenown.award(K,ev);if(!r)return null;K.renownLedger=r.renownLedger;
  for(const p of r.promotions||[])setTimeout(()=>{toast('Rank: '+p.title+'!','\u{1F396}');info('Your renown has grown: you are now a '+p.title+'.')},1800);return r}
function renownEventId(b,tag){return tag+'-'+(b.me&&b.me.id||'def')+'-'+(b.foe&&b.foe.id||(b.foe&&b.foe.place&&b.foe.place.id)||'foe')+'-'+Math.round(S.time*10)}
const plunder=(b,L)=>{const m=b.me&&commanderOf(b.me)?Commanders.mods(commanderOf(b.me)).loot:1;return m===1||!L?L:Object.fromEntries(Object.entries(L).map(([k,v])=>[k,typeof v==='number'?Math.round(v*m):v]))};
// a battle that was won pays crowns (purse.js)
function hallPay(){if(window.Daily)for(const t of Daily.note('battle'))setTimeout(()=>toast('Task of the day done: '+t,'\u{1F396}'),5200);if(!window.Purse)return;const r=Purse.change(p=>Purse.earn(p,'battle',1,Purse.today()));if(r)setTimeout(()=>toast('For the Store: +'+r+' crowns','\u{1F396}'),3200)}
function finishBattle(){const b=battle;if(b.defend){finishDefence(b);return}saveGateWear(b);const won=b.over&&b.over.winner==='you';if(window.StoryUI)StoryUI.fought(b,won);
  if(won){awardRenown(AdaptRenown.battle(renownEventId(b,'battle'),b));hallPay()}
  {const fp=b.foe.place;note(Object.assign(Reports.battle(b,won,fp?'at '+fp.name:'over the '+describeFoe(b.foe).replace(/ \(.*/,'').toLowerCase()),{place:{x:(fp||b.me).x,y:(fp||b.me).y}}));if(won&&fp&&fp.kind==='den')K.dens=(K.dens||0)+1;if(b.usedPower)K.powerUsed=true}
  // the winner holds the field; the beaten side's survivors (its routed squads) fall back to their garrison fast
  const lost=won?b.foe:b.me,winner=won?b.me:b.foe,sideKey=won?'foe':'you';
  winner.count=Math.max(1,Squads.total(b,won?'you':'foe'));winner.rush=false;if(won&&b.me&&b.me.owner==='you'){const was=vetName(b.me);const st=k=>b.squads.reduce((n,q)=>n+(q.side===k?q.start||0:0),0);b.me.wins=Math.min(VET_MAX,(b.me.wins||0)+ArmyManage.vetGain(st('you'),st('foe')));if(vetName(b.me)!==was)toast((armyName(b.me)||'Your army')+' is now '+vetName(b.me).toLowerCase()+': +'+Math.round(100*VET*Math.min(VET_MAX,b.me.wins))+'% damage','\u{1F396}')}
  {const o={infantry:0,archers:0,cavalry:0};for(const q of b.squads)if(q.side==='you'&&!q.dead)o[q.type]+=Math.round(q.count);{const hc=b.me&&commanderOf(b.me)?Commanders.mods(commanderOf(b.me)).heal:0,hl=b.me&&b.me.owner==='you'?hc+Economy.LEARN.Medicine*Economy.techLevel(K,'Medicine'):0;if(hl&&won){let n=0;for(const q of b.squads)if(q.side==='you'){const v=Math.round((q.start-(q.dead?0:q.count))*hl);o[q.type]+=v;n+=v}if(n){b.me.count+=n;toast((hc?commanderOf(b.me).name+' saves ':'Your healers save ')+n+' wounded','\u{1F396}')}}}if(b.me&&b.me.owner==='you'){b.me.troops=o;b.me.vet=b.me.count}}
  {const cm=b.me&&commanderOf(b.me);if(cm){const foeLost=b.squads.filter(q=>q.side==='foe').reduce((n,q)=>n+(q.start-q.count),0),lv=cm.level;Commanders.addXp(cm,Math.round(foeLost*(won?3:1.2)+(won?40:10)));if(cm.level>lv)setTimeout(()=>info(cm.name+' reached level '+cm.level+'! The army can hold '+Commanders.mods(cm).size+' soldiers now.'),1600)}} // your army keeps the soldiers that survived, by type
  const left=Math.round(b.squads.filter(q=>q.side===sideKey&&!q.dead).reduce((n,q)=>n+q.count,0)),home=lost.home||(lost.owner==='you'?homeBase(lost):null);
  const pl=b.foe.place;
  if(pl){ // a garrison fight: win and the place is yours, lose and the garrison keeps what it has left
    if(won&&pl.kind==='den'){const r=Discoveries.clearDen(pl,S.time),got=grantLoot(plunder(b,r.pay));info('Victory! The '+pl.name+' is cleared'+(got?'. Loot: '+got+(r.share<.99?' ('+Math.round(r.share*100)+'% of its strength had returned)':'')+'.':'. It had not recovered enough to hold any loot.')+' It will fill up again slowly.');if(got)toast('Loot from the '+pl.name+': '+got,'🏆')}
    else if(won&&pl.kind==='camp'){S.places=S.places.filter(z=>z!==pl);S.ruins=(S.ruins||[]).concat([{x:pl.x,y:pl.y}]);info('Victory! The '+pl.name+' is destroyed. Bandits will not rebuild it.');setTimeout(rebake,60)}
    else if(won){if(b.duel&&b.host&&window.CourtUI)CourtUI.beaten(b.host,true);pl.burntAt=S.time;const was=pl.owner;Places.capture(pl,'you');pl.kingdom=undefined;pl.takenAt=S.time;if(isCastle(pl)){pl.name=pl.homeName||'Your castle';toast('You retook '+(pl.homeName||'your castle')+'!','\u{1F451}')}addCity(pl);info('Victory! '+pl.name+' is yours. A small garrison holds it and will grow; the town is restless for a while.');if(was!==pl.owner)setTimeout(rebake,60)}
    else{pl.garrison=Math.max(1,Math.round(b.squads.filter(q=>q.side==='foe'&&!q.dead).reduce((n,q)=>n+q.count,0)));
      const hb=homeBase(lost)||{x:lost.x,y:lost.y};if(left>=1){lost.count=left;lost.rush=true;lost.attack=null;cmds.dispatch({type:'move',army:lost.id,to:{x:hb.x+4,y:hb.y+3},chase:true},{tick:Math.floor(S.time)});lost.slow=0}else S.armies=S.armies.filter(a=>a!==lost);
      info('Defeat at '+pl.name+'. '+(left?'Your survivors ('+left+') fall back.':'Your army was broken.'))}
    if(won&&b.me&&b.me.goal===pl.id&&canHouse(pl)&&S.armies.includes(b.me)){enterTown(b.me,pl);b.me.goal=null}   // you sent it here: it moves in
    battle=null;S.selected=null;return}
  if(won&&(lost.role==='caravan'||lost.role==='patrol')){const k0=ownerOfCaravan(lost);if(k0){k0.relation=Math.max(-100,(k0.relation||0)-12);toast(k0.name+' knows who robbed its merchants: \u221212 relations','\u{1F4DC}')}const loot=Life.lootOf(lost),got=loot?grantLoot(plunder(b,loot)):'';S.armies=S.armies.filter(a=>a!==lost);
    info(lost.role==='caravan'?'Victory! The caravan guards fall and you take the cargo'+(got?': '+got:'')+'.':'Victory! '+(lost.beast?'The pack is beaten, and its den is weaker now':'The bandit patrol is scattered')+(got?'. Loot: '+got:'')+'.');if(lost.beast){K.packs=(K.packs||0)+1;const d=S.places.find(p=>p.id===lost.campId);if(d)d.garrison=Math.max(1,Math.round(d.garrison*.7))}if(got)toast((lost.role==='caravan'?'Caravan cargo: ':'Patrol loot: ')+got,lost.role==='caravan'?'🛒':'🏴');
    battle=null;S.selected=null;return}
  if(lost.role==='kingdom'){lost.target='home';lost.wait=0;lost.hunt=lost.join=null;if(won){const lk=kingOf(lost.kid);if(lk)lk.beaten=(lk.beaten||0)+1}if(won&&window.CourtUI)CourtUI.beaten(lost,left<1||!!b.duel)}
  if(left>=1&&home){lost.count=left;lost.rush=true;lost.attack=null;cmds.dispatch({type:'move',army:lost.id,to:{x:home.x+(lost.owner==='you'?4:0),y:home.y+(lost.owner==='you'?3:0)},chase:true},{tick:Math.floor(S.time)});lost.slow=0}
  else S.armies=S.armies.filter(a=>a!==lost);
  if(b.me&&b.foe&&!b.foe.place){passed.add(passKey(b.me,b.foe));S.coolUntil=S.time+4}   // the beaten side gets away: no second 'in reach' in the same breath. Tap it to hunt it down
  info(won?'Victory! '+(left?'The enemy falls back to its camp with '+left+'.':'The enemy army is destroyed.'):'Defeat. '+(left?'Your survivors ('+left+') fall back.':'Your army was broken.'));
  battle=null;S.selected=null}
// the gate or wall section under a tap (a little forgiving; the gate wins over a wall next to it)
function structAt(b,p,tol=1.4){let best=-1,bd=tol;(b.blocks||[]).forEach((r,i)=>{if(!(r.max>0)||r.broken)return;const d=Squads.distRect(r,p.x,p.y)-(r.t==='gate'?.5:0);if(d<bd){bd=d;best=i}});return best}
let bdrag=null;
// battle input: tap/drag your squad to select it and draw its path, tap an enemy to attack, tap ground to send the selected squad.
// On the big field: drag empty ground to look around, pinch (or wheel) to zoom. A drag that moved is a look, not an order.
const bptrs=new Map();let bpan=null,bpinch=null;
function battlePointer(type,e){const b=battle;if(!b||!b.view)return false;const p=bpos(b,e.clientX,e.clientY);
  if(type==='down'){try{cv.setPointerCapture(e.pointerId)}catch(_){}bptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(bptrs.size===2&&b.cam){const[a,c]=[...bptrs.values()];bpinch={d:Math.hypot(a.x-c.x,a.y-c.y),z:b.cam.z,mx:(a.x+c.x)/2,my:(a.y+c.y)/2};bdrag=null;bpan=null;return true}
    const ucss=battleBox(b).u/devicePixelRatio,hit=Math.max(4,38/ucss);
    const near=side=>b.squads.filter(s=>s.side===side&&!s.dead&&!s.routed).sort((a,c)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(c.x-p.x,c.y-p.y))[0];
    const mine=near('you'),foe=near('foe');
    if(b.sel&&b.siege&&b.setup<=0&&structAt(b,p,.6)>=0){Squads.setStruct(b,b.sel,structAt(b,p,.6))}   // tap a gate or wall section (tight, so it never steals a tap on a squad): batter it
    else if(foe&&Math.hypot(foe.x-p.x,foe.y-p.y)<hit&&b.sel){Squads.setTarget(b,b.sel,foe.id)}      // tap an enemy squad: attack it
    else if(mine&&Math.hypot(mine.x-p.x,mine.y-p.y)<hit){b.sel=mine.id;bdrag={q:mine,pts:[{x:mine.x,y:mine.y}]}}
    else bpan={x:e.clientX,y:e.clientY,moved:0,p}}                                              // empty ground: a look-around drag or, if it does not move, an order
  else if(type==='move'){const pt=bptrs.get(e.pointerId);if(pt){pt.x=e.clientX;pt.y=e.clientY}
    if(bpinch&&bptrs.size===2&&b.cam){const[a,c]=[...bptrs.values()],d=Math.hypot(a.x-c.x,a.y-c.y),mx=(a.x+c.x)/2,my=(a.y+c.y)/2,u=battleBox(b).u/devicePixelRatio;
      b.cam.x-=(mx-bpinch.mx)/u;b.cam.y-=(my-bpinch.my)/u;bpinch.mx=mx;bpinch.my=my;zoomBattle(b,bpinch.z*d/Math.max(1,bpinch.d),mx,my);return true}
    if(bpan){const dx=e.clientX-bpan.x,dy=e.clientY-bpan.y;bpan.moved+=Math.abs(dx)+Math.abs(dy);bpan.x=e.clientX;bpan.y=e.clientY;
      if(b.cam&&bpan.moved>8){const u=battleBox(b).u/devicePixelRatio;b.cam.x-=dx/u;b.cam.y-=dy/u;clampBattle(b)}}
    else if(bdrag){const l=bdrag.pts[bdrag.pts.length-1];if(b.setup>0)Squads.place(b,bdrag.q.id,p.x,p.y);else if(Math.hypot(p.x-l.x,p.y-l.y)>1){bdrag.pts.push(p);Squads.setPath(b,bdrag.q.id,bdrag.pts.slice(1))}}}
  else if(type==='up'){bptrs.delete(e.pointerId);if(bptrs.size<2)bpinch=null;
    if(bpan&&bpan.moved<=8&&b.sel){const q=bpan.p;if(b.setup>0)Squads.place(b,b.sel,q.x,q.y);else Squads.setPath(b,b.sel,[q])}
    bpan=null;bdrag=null}
  return true}
cv.addEventListener('pointercancel',e=>{if(battle&&battle.view){bptrs.delete(e.pointerId);bpan=null;bpinch=null;bdrag=null}},true);
cv.addEventListener('wheel',e=>{if(inside&&!battle){e.preventDefault();e.stopImmediatePropagation();skipIntro();touched=performance.now();if(D3()){Town3D.zoom(e.deltaY<0?1.15:.87);return}insideZoom(e.deltaY<0?1.15:.87,e.clientX*devicePixelRatio,e.clientY*devicePixelRatio);return}if(battle&&battle.view&&battle.cam){e.preventDefault();e.stopImmediatePropagation();zoomBattle(battle,battle.cam.z*(e.deltaY<0?1.15:.87),e.clientX,e.clientY)}},{capture:true,passive:false});
for(const[t,n]of[['down','pointerdown'],['move','pointermove'],['up','pointerup']])cv.addEventListener(n,e=>{if(inside&&!battle){e.stopImmediatePropagation();insidePointer(t,e);return}if(battle&&battle.view){battlePointer(t,e);e.stopImmediatePropagation()}},true);
// ---- the kingdom: resources, builders, research and your cities (economy.js), shown in the top bar and the city view
const K=Economy.newKingdom(),kcmds=Sim.createCommands(()=>K);Economy.install(kcmds);Commanders.install(kcmds);S.kingdom=K;K.seed=7;
// every army needs a commander: your first army starts with a Common one from the Tavern pool
K.commanders=[Commanders.make(Commanders.POOL[0])];K.hired=[Commanders.POOL[0][0]];K.commanders[0].army=S.armies.find(a=>a.owner==='you').id;
function commanderOf(a){return a&&(K.commanders||[]).find(c=>c.army===a.id)||null}
// ---- more armies: two for your castle (a second commander has work at once) plus one for every other place you hold, up to 8 (design doc). A new army is raised at the castle
// from the soldiers waiting at the Barracks, under a commander who leads no army yet.
const myArmies=()=>S.armies.filter(a=>a.owner==='you');
const holdings=()=>S.places.filter(p=>p.owner==='you'&&p!==S.places[0]&&p.kind!=='camp').length;
const points=()=>Math.max(0,Math.floor((K.renownLedger&&K.renownLedger.points)||0)),armyCap=()=>Commanders.armiesAllowed(holdings())+(window.Court?Court.extraArmies(points()):0);
// ---- the keep: soldiers stay at the place they are in until you move them by hand. At the castle they are the ones the Barracks trained;
// at any other place you hold they are its garrison. Armies are formed, filled and emptied at a keep (tap the hall in a place you own).
const TROOP_TYPES=['infantry','archers','cavalry'],MIX={infantry:.5,archers:.3,cavalry:.2},FORM_MIN=20,AT_KEEP=6.5;
const isCastle=pl=>pl===S.places[0];
const insideCount=p=>p.owner==='you'?S.armies.reduce((n,a)=>n+(a.in===p.id?a.count:0),0):0;
function poolOf(pl){if(isCastle(pl))return K.reserve;if(!pl.troops){const g=Math.max(0,Math.floor(pl.garrison||0)),ar=Math.floor(g*MIX.archers),cv2=Math.floor(g*MIX.cavalry);pl.troops={infantry:g-ar-cv2,archers:ar,cavalry:cv2};pl.garrison=g}return pl.troops}  // whole soldiers, the remainder to infantry
const poolSum=p=>TROOP_TYPES.reduce((n,t)=>n+Math.floor(p[t]||0),0);
// a held place's troops are its garrison: regrowth adds by the usual mix, losses come off every type alike
function syncPool(pl){if(isCastle(pl)||pl.owner!=='you'||pl.kind==='camp')return;const p=poolOf(pl),sum=TROOP_TYPES.reduce((n,t)=>n+p[t],0),g=pl.garrison;
  if(g>sum+1e-6){for(const t of TROOP_TYPES)p[t]+=(g-sum)*MIX[t]}else if(g<sum-1e-6){const f=sum>0?g/sum:0;for(const t of TROOP_TYPES)p[t]*=f}}
function setPool(pl,t,v){const p=poolOf(pl);p[t]=Math.max(0,v);if(!isCastle(pl))pl.garrison=TROOP_TYPES.reduce((n,x)=>n+p[x],0)}
const armiesAt=pl=>myArmies().filter(a=>Math.hypot(a.x-pl.x,a.y-pl.y)<AT_KEEP&&(!a.path||!a.prog||a.prog.done));
const picks={},pickOf=pl=>picks[pl.id]||(picks[pl.id]={infantry:0,archers:0,cavalry:0});
const pickSum=pk=>TROOP_TYPES.reduce((n,t)=>n+pk[t],0);
// only the army that is fighting (or about to) is locked; the rest of the kingdom carries on
const inFight=a=>!!a&&[battle,offer,contact].some(x=>x&&(x.me===a||x.foe===a));
function keepBlock(pl,a){if(!pl||pl.owner!=='you')return'You do not hold this place';if(a&&inFight(a))return'This army is in a battle';if(battle&&battle.foe&&battle.foe.place===pl)return pl.name+' is under attack';return null}
// move picked soldiers from the keep into an army (dir 'in') or from the army back to the keep (dir 'out'); returns how many moved
// a.whole: the men this army had when it was last whole. Refilling after a battle brings back the same mix
function wholeMix(a,chosen){const t=troopsOf(a),n=Math.round(a.count),w=a.whole;if(chosen||!w||n>=w.infantry+w.archers+w.cavalry)a.whole={infantry:Math.round(t.infantry||0),archers:Math.round(t.archers||0),cavalry:Math.round(t.cavalry||0)}}
function transfer(pl,a,pick,dir){const why=keepBlock(pl,a);if(why)return{ok:false,reason:why,moved:0};if(!armiesAt(pl).includes(a))return{ok:false,reason:'That army is not at this keep',moved:0};
  const cm=commanderOf(a),cap=cm?Commanders.mods(cm).size:a.count;a.troops=troopsOf(a);let room=cap-a.count,moved=0;
  for(const t of TROOP_TYPES){const p=poolOf(pl);let m=dir==='in'?Math.min(Math.floor(pick[t]||0),Math.floor(p[t]),Math.max(0,room)):Math.min(Math.floor(pick[t]||0),Math.floor(a.troops[t]||0));if(m<=0)continue;
    if(dir==='in'){a.troops[t]=(a.troops[t]||0)+m;setPool(pl,t,p[t]-m);room-=m}else{a.troops[t]-=m;setPool(pl,t,p[t]+m)}moved+=m}
  a.count=TROOP_TYPES.reduce((n,t)=>n+(a.troops[t]||0),0);
  if(a.count<=0){if(gunsOf(a)){K.engines=K.engines||{bolt:0,stone:0};for(const t in K.engines)K.engines[t]+=a.engines[t]||0}S.armies.splice(S.armies.indexOf(a),1);if(cm)cm.army=null;if(S.selected===a.id)S.selected=null;return{ok:true,moved,disbanded:true}}
  if(!moved)return{ok:false,moved:0,reason:dir==='in'?(room<=0?'The army is full ('+cap+')':'Pick soldiers that are here first'):'The army has none of the picked soldiers'};
  wholeMix(a,dir==='out');if(dir==='in')K.filled=true;return{ok:true,moved}}
// take an engine out of the workshop's yard, or bring one back
function loadGun(a,t,n){K.engines=K.engines||{bolt:0,stone:0};a.engines=a.engines||{bolt:0,stone:0};const pl=keepOfArmy(a);if(!pl)return{ok:false,reason:'Bring the army to one of your towns first'};if(n>0&&gunsOf(a)>=GUN_MAX)return{ok:false,reason:'An army can pull '+GUN_MAX+' engines'};if(n>0&&a.engines[t]>=2)return{ok:false,reason:'Two of a kind is the most'};if(n>0?!K.engines[t]:!a.engines[t])return{ok:false,reason:n>0?'None are waiting. The Siege Workshop builds them':'The army has none'};a.engines[t]+=n;K.engines[t]-=n;return{ok:true}}
// the first engines: every game starts with one of each, so that the first siege is not fought with bare hands
function firstGuns(){if(K.gunsGiven)return;const a=S.armies.find(a=>a.owner==='you');if(!a)return;K.gunsGiven=true;a.engines=a.engines||{bolt:1,stone:1}}
function formBlock(pl,cm,pick){const why=keepBlock(pl);if(why)return why;if(!cm||cm.army)return'This commander already leads an army';
  if(myArmies().length>=armyCap())return'Armies '+myArmies().length+'/'+armyCap()+': take another place to field one more';
  const p=poolOf(pl),n=Math.min(Commanders.mods(cm).size,TROOP_TYPES.reduce((x,t)=>x+Math.min(Math.floor(pick[t]||0),Math.floor(p[t])),0));
  if(n<FORM_MIN)return'Pick at least '+FORM_MIN+' soldiers from this keep ('+n+' picked)';return null}
// free ground beside a place for an army to stand on
function besidePlace(pl){const spots=[[-5,-2],[4,-3],[-4,3],[-4,-3],[0,5],[0,-5],[5,0],[-5,0],[4,4],[-5,5]];
  for(const[dx,dy]of spots){const x=Math.round(pl.x+dx),y=Math.round(pl.y+dy);if(T.cellSpeed(w,x,y)>0&&!S.armies.some(z=>!z.in&&Math.hypot(z.x-x,z.y-y)<2.2))return{x,y}}
  return T.nearestWalkable(w,{x:pl.x+3,y:pl.y+3})||{x:pl.x+3,y:pl.y+3}}
function formArmy(pl,cmId,pick){Commanders.tidy(K,id=>S.armies.some(a=>a.id===id));let cm=(K.commanders||[]).find(c=>c.id===cmId);if(!cm&&/^captain-/.test(cmId))cm=Commanders.captain(K);const why=formBlock(pl,cm,pick);if(why)return{ok:false,reason:why};Commanders.enlist(K,cm);
  const cap=Commanders.mods(cm).size,troops={infantry:0,archers:0,cavalry:0};let room=cap;
  for(const t of TROOP_TYPES){const p=poolOf(pl),m=Math.min(room,Math.floor(pick[t]||0),Math.floor(p[t]));troops[t]=m;setPool(pl,t,p[t]-m);room-=m}
  const a={id:ids.make('army'),owner:'you',in:pl.id,x:pl.x,y:pl.y,count:troops.infantry+troops.archers+troops.cavalry,troops,path:null,prog:null};S.armies.push(a);K.filled=true;
  const r=kcmds.dispatch({type:'assign',commander:cm.id,army:a.id});S.selected=a.id;return{ok:r.ok,army:a,reason:r.reason}}
// the keep panel (inside the hall): what is here, which armies are here, pick soldiers, fill or empty an army, form a new one
function keepSection(pl,ti,h){const pool=poolOf(pl),pk=pickOf(pl),here=armiesAt(pl),L=t=>Economy.TROOPS[t].label,re=()=>{showTile(ti);hud()};
  for(const t of TROOP_TYPES)pk[t]=Math.max(0,Math.floor(pk[t]));
  h((keepFocus?'':'<b>The keep · armies and troops</b><br>')+'<small>'+(isCastle(pl)?'Soldiers trained at the Barracks wait here.':'The garrison here is its troops. Taking them leaves '+pl.name+' weaker; it regrows over time.')+' Nobody joins an army on their own: pick soldiers, then add them to an army that is here, or form a new army.</small>');
  h('<b>In the keep:</b> '+TROOP_TYPES.map(t=>Math.floor(pool[t])+' '+L(t)).join(' · '));
  const mini=(label,fn,off)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='margin:2px;padding:6px 9px;min-width:40px;border-radius:7px;border:1px solid #8a6a48;background:#f6e2b3;color:#4a3222;font-size:13px'+(off?';opacity:.45':'');b.disabled=!!off;b.onclick=fn;return b};
  for(const t of TROOP_TYPES){const row=document.createElement('div');row.className='pickrow';row.dataset.t=t;row.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:2px;margin:2px 0';
    const lab=document.createElement('span');lab.style.cssText='min-width:118px';lab.innerHTML='Pick '+L(t)+' <b class="pickv">'+pk[t]+'</b>';row.append(lab,
      mini('−10',()=>{pk[t]=Math.max(0,pk[t]-10);re()},pk[t]<=0),mini('+10',()=>{pk[t]=Math.min(Math.floor(pool[t]),pk[t]+10);re()},pk[t]>=Math.floor(pool[t])),mini('All here',()=>{pk[t]=Math.floor(pool[t]);re()},Math.floor(pool[t])<=0),mini('Clear',()=>{pk[t]=0;re()}));panel.append(row)}
  h('<small>Picked: '+pickSum(pk)+'</small>');
  {const b=btn('\u2694 Your armies',null,()=>armyScreen());b.className='mainjob';panel.append(b)}
  if(here.length)h('<b>Fill or empty the armies at '+(isCastle(pl)?'the castle':pl.name)+'</b>');
  for(const a of here){const cm=commanderOf(a),cap=cm?Commanders.mods(cm).size:a.count,tr=troopsOf(a);
    h((cm?cm.name:'No commander')+' · '+a.count+'/'+cap+' · '+TROOP_TYPES.map(t=>Math.floor(tr[t]||0)+' '+L(t)).join(', '));
    const go=(dir,label,pick)=>btn(label,null,()=>{const r=transfer(pl,a,pick,dir);info(r.ok?(r.disbanded?(cm?cm.name+'\'s':'The')+' army is disbanded; its soldiers are back in the keep.':r.moved+' soldiers '+(dir==='in'?'join '+(cm?cm.name+'\'s':'the')+' army ('+a.count+'/'+cap+').':'go back to the keep.')):r.reason);if(r.ok&&dir==='in')for(const t of TROOP_TYPES)pk[t]=0;re()});
    panel.append(go('in','Add picked to '+(cm?cm.name.split(' ')[0]+'\'s':'this')+' army',pk),go('out','Send picked back to the keep',pk),go('out','Send all back (disband)',troopsOf(a)))}
  if(!here.length)h('<small>No army of yours is at '+(isCastle(pl)?'the castle':pl.name)+'. March one here to fill it, or form a new one.</small>');
  const free=(K.commanders||[]).filter(c=>!c.army);
  h('<b>Form a new army</b> <small>(armies '+myArmies().length+'/'+armyCap()+' · three for your castle and one more per place you hold, up to '+Commanders.ARMY_CAP+')</small>');
  if(!free.length)free.push(Commanders.captain(K));
  for(const cm of free)panel.append(btn('Form an army with '+cm.name+' (up to '+Commanders.mods(cm).size+')',formBlock(pl,cm,pk),()=>{const r=formArmy(pl,cm.id,pk);info(r.ok?cm.name+' forms an army of '+r.army.count+' inside '+(isCastle(pl)?'your castle':pl.name)+'. It is selected: leave and tap a place to send it.':r.reason);if(r.ok)for(const t of TROOP_TYPES)pk[t]=0;re()}))}
function addCity(pl){const c=cityOf(pl);if(!c)return;c.id=pl.id;if(!K.cities.includes(c))K.cities.push(c)}
addCity(S.places[0]);
// a new town already has a sawmill and a quarry at work, full baskets to empty, and room for more people
function headStart(){firstGuns();const c=cityOf(S.places[0]);if(!c||!window.CityPlan||K.headStart)return;K.headStart=true;K.homes0=Economy.countIn(c,'House');for(const n of['Lumbermill','Quarry']){const clear=s=>{for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const q=c.tiles[s.i+y*c.w+x];if(q&&q.building)return false}return CityPlan.free(c,s.i%c.w,Math.floor(s.i/c.w),n).ok},m=(c.w-1)/2,far=s=>Math.hypot(s.i%c.w-m,Math.floor(s.i/c.w)-m),b=CityPlan.spots(c,n).filter(s=>s.bonus>0&&clear(s)).sort((p,q)=>q.bonus-p.bonus||far(p)-far(q))[0]||CityPlan.best(c,n);if(!b)continue;const t=c.tiles[b.i];t.building=n;t.level=1;t.basket=600;for(const k of['ox','oz','rot'])if(Number.isFinite(b[k])&&b[k])t[k]=b[k];Economy.touch(c)}for(const t of c.tiles)if(t.building==='Farm')t.basket=600;CityPlan.refresh(c);K.pop=Math.round((Economy.housing(K)+10)*.7)}
const fmtN=v=>{const a=Math.abs(v);return a>=1e6?(v/1e6).toFixed(1)+'M':a>=1e4?(v/1e3).toFixed(0)+'k':a>=1e3?(v/1e3).toFixed(1)+'k':String(Math.floor(v))};
function fmtTime(sec){sec=Math.ceil(sec);if(sec<60)return sec+'s';if(sec<3600)return Math.ceil(sec/60)+'m';const h=sec/3600;return h<48?(Math.round(h*10)/10)+'h':Math.round(h/24*10)/10+'d'}
const hudEl=$('clock');hudEl.addEventListener('click',e=>{if(!e.target.closest('#armiesbtn'))$('top').classList.toggle('full')});   // a narrow screen shows the stores; tap them for the rates, morale and builders
hudEl.style.cssText='display:flex;gap:10px;flex-wrap:wrap;font-size:13px';
function hud(){const r=Object.assign({},Economy.rates(K)),nr=nodeRates();for(const x in nr)r[x]=(r[x]||0)+nr[x];const cap=Economy.storage(K),ic={food:'🌾',wood:'🪵',stone:'🪨',iron:'⛏',gold:'🪙'};
  hudEl.innerHTML=Economy.RES.map(x=>'<span title="'+x+' (storage '+fmtN(cap)+')">'+ic[x]+' '+fmtN(K.res[x])+' <small style="color:'+(r[x]>=0?'#3f7a24':'#b02e1c')+'">'+(r[x]>=0?'+':'')+fmtN(r[x])+'/h</small></span>').join('')+'<span class="more" title="Mood">🙂 '+Math.round(Economy.morale(K)*100)+'%</span><span title="Soldiers in your armies and at the Barracks">⚔ '+fmtN(Economy.soldierCount(K))+'</span><span id="armiesbtn" role="button" tabindex="0" style="cursor:pointer;text-decoration:underline dotted" title="Armies: one for your castle plus one per place you hold. Tap to manage them">⚑ '+myArmies().length+'/'+armyCap()+'</span><span class="more">Builders '+Economy.busyBuilders(K)+'/'+Economy.builders(K)+'</span>'}
// the tile panel: tap a tile in a city to build, upgrade, or open the Town Hall and Academy
let fingerDown=false;addEventListener('pointerdown',()=>{fingerDown=true},true);for(const n of['pointerup','pointercancel'])addEventListener(n,()=>setTimeout(()=>{fingerDown=false},80),true);   // a panel is never redrawn under a finger, or the tap would be lost
let sel=null;const panel=document.createElement('div');panel.id='tilepanel';panel.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));max-height:46vh;overflow:auto;padding:10px 12px;border-radius:12px;background:#fbf0d4;border:2px solid #8a6a48;font-size:14px;display:none;z-index:8';document.body.append(panel);
const costStr=c=>Object.entries(c).filter(([,v])=>v).map(([k,v])=>({food:'\u{1F33E}',wood:'\u{1FAB5}',stone:'\u{1FAA8}',iron:'\u26CF',gold:'\u{1FA99}'}[k]||k)+'\u00a0'+fmtN(v)).join('  ');
const btn=(label,why,fn)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='margin:3px;padding:8px 12px;border-radius:8px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font-size:14px';if(why){b.disabled=true;b.style.opacity='.5';b.title=why;const s2=document.createElement('div');s2.style.cssText='font-size:13px;color:#b02e1c;margin:0 3px 4px';s2.textContent=why;const w2=document.createElement('span');w2.style.cssText='display:inline-block;vertical-align:top;max-width:46%';w2.append(b,s2);return w2}b.onclick=fn;return b};
// re-rendering the panel (every second, and after each tap) keeps its scroll position, so a long panel does not jump back to the top
let keepFocus=false,demo=null,moreAt=null;
function showTile(ti){const st=sel===ti&&panel.style.display==='block'?panel.scrollTop:0;showTileInner(ti);panel.scrollTop=st;ctRefresh()}
const BNAME={Hall:'Town Keep',Workshop:'Siege Workshop',Watchtower:'Tower'},bname=n=>BNAME[n]||n;
function showTileInner(ti){if(!inside)return;const city=cityOf(inside.pl);if(!city)return;if(sel!==ti)moreAt=null;sel=ti;const t=city.tiles[ti],r=Math.floor(ti/city.w),c=ti%city.w;panel.innerHTML='';panel.style.display='block';
  const h=(txt)=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 6px';d.innerHTML=txt;panel.append(d)};
  const close=document.createElement('button');close.textContent='✕';close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #8a6a48;background:#f6e2b3;color:#4a3222';close.onclick=()=>{sel=null;panel.style.display='none'};panel.append(close);
  if(keepFocus&&t.building==='Hall'&&inside.pl.owner==='you'){h('<b>🏰 Keep of '+(isCastle(inside.pl)?'your castle':inside.pl.name)+'</b>');keepSection(inside.pl,ti,h);
    panel.append(btn('Town Keep: tier, tax and upgrades',null,()=>{keepFocus=false;showTile(ti)}));return}
  const cmd=(o)=>Object.assign({city:city.id,tile:ti},o),run=o=>{const v=kcmds.dispatch(cmd(o));if(!v.ok)info(v.reason);inside.layout=layoutOf(inside.pl,true);showTile(ti);hud()};
  if(t.building){const def=Economy.BUILDINGS[t.building],lvl=t.level||1;h('<b>'+bname(t.building)+'</b> · tier '+lvl+(t.remaining>0?' · building… '+fmtTime(t.remaining):'')+'<br><small>'+CityPlan.effect(Economy,K,t.building,lvl,t.bonus)+(lvl<5&&!(t.remaining>0)&&CityPlan.effect(Economy,K,t.building,lvl+1,t.bonus)!==CityPlan.effect(Economy,K,t.building,lvl,t.bonus)?' \u2192 tier '+(lvl+1)+': '+CityPlan.effect(Economy,K,t.building,lvl+1,t.bonus):'')+(t.bonus?'<br><span style="color:#8a3b16">Good spot: +'+Math.round(t.bonus*100)+'% for '+CityPlan.site(city,ti,t.building).why+'</span>':'')+'</small>');
    {const job={Barracks:['\u2694 Train soldiers','train'],Tavern:['\u{1F396} Hire a commander','hire'],Academy:['\u{1F393} Choose research','research']}[t.building];if(job&&!(t.remaining>0)&&inside.pl.owner==='you'&&window.TownScreens){const b=btn(job[0],null,()=>TownScreens.open(job[1],()=>showTile(ti)));b.className='mainjob';b.dataset.job=job[1];panel.append(b)}}
    if(t.basket>=60&&inside.pl.owner==='you'&&Object.keys(Economy.harvest(K,t)).length)panel.append(btn('Collect '+Object.entries(Economy.harvest(K,t)).map(([q,n])=>n+' '+CityPlan.IC[q]).join(' '),null,()=>{collect(ti);showTile(ti)}));
    if(def&&t.building!=='Wall'&&t.building!=='Gate'||t.building==='Wall'||t.building==='Gate'){
      if(t.remaining>0){h('<i>'+(t.hurried?'They work double shifts.':'Under construction.')+'</i>');if(inside.pl.owner==='you'&&!t.quick&&!t.hurried&&t.remaining>=Economy.SHIFT.from){const o=Economy.costOf(t.building,t.pending||lvl),b=btn('Double shifts: done in '+fmtTime(t.remaining*Economy.SHIFT.left)+' ('+Object.entries(o).map(([q,n])=>n+' '+CityPlan.IC[q]).join(' ')+')',null,()=>run({type:'hurry'}));b.id='hurry';b.disabled=Object.entries(o).some(([q,n])=>K.res[q]<n);panel.append(b)}}
      else if(lvl<5&&def){const v=kcmds.can(cmd({type:'upgrade'})),cost=Economy.costOf(t.building,lvl+1);panel.append(btn('Upgrade to tier '+(lvl+1)+' · '+costStr(cost)+' · '+fmtTime(Economy.buildTime(K,t.building,lvl+1)),v.ok?null:v.reason,()=>run({type:'upgrade'})))}
      else if(lvl>=5)h('Top tier.')}
    if(inside.pl.owner==='you'&&!CityPlan.FIXED.has(t.building)&&!(t.remaining>0)&&moreAt!==ti){const b=btn('\u22EF',null,()=>{moreAt=ti;showTile(ti)});b.setAttribute('aria-label','Move or remove');b.title='Move or remove';b.id='tilemore';panel.append(b)}
    if(inside.pl.owner==='you'&&!CityPlan.FIXED.has(t.building)&&!(t.remaining>0)&&moreAt===ti){panel.append(btn('Move (free)',null,()=>window.Builder?Builder.place(t.building,ti):startPlace(t.building,ti)));const rm=btn('Remove',null,()=>{if(!demo||demo!==ti){demo=ti;setTimeout(()=>{demo=null},4000);showTile(ti);return}demo=null;run({type:'demolish'});CityPlan.refresh(city);sel=null;panel.style.display='none'});if(demo===ti)rm.textContent='Tap again to remove ('+(Economy.countIn(city,t.building)>Economy.limitOf(K,t.building)?'one too many: all its cost back)':'half its first cost back)');panel.append(rm)}
    if(t.building==='Platform'&&inside.pl.owner==='you')for(const[w2,l]of[['bolt','Bolt thrower: quick, hits one man hard'],['stone','Stone thrower: slow, hits a crowd']]){const b=btn(l,null,()=>{t.weapon=w2;organicCache.clear();showTile(ti)});if((t.weapon||'bolt')===w2)b.style.borderColor='#fff';panel.append(b)}
    if(CityPlan.DEFENCE.has(t.building)&&inside.pl.owner==='you')panel.append(btn('Edit the walls',null,()=>window.Builder?Builder.walls('Wall'):startPlace('Wall')));
    if(t.building==='Hall'&&inside.pl.owner==='you')panel.append(btn('\u{1F451} Family posts',null,familyPanel));
    if(t.building==='Hall'&&inside.pl.owner==='you'&&window.CourtUI)panel.append(btn('\u2696 Court',null,()=>CourtUI.panel()));
    if(t.building==='Hall'){const rt=Economy.rates(K);h('<b>Your town</b> · mood '+Math.round(Economy.morale(K)*100)+'% · housing '+Economy.housing(K)+' · soldiers '+Economy.soldierCount(K)+' · gold '+(rt.gold>=0?'+':'')+fmtN(rt.gold)+'/h');
      const row=document.createElement('div');row.innerHTML='Tax <input id="taxr" type="range" min="0" max="100" value="'+Math.round(K.tax*100)+'" style="width:55%;vertical-align:middle"> <span id="taxv">'+Math.round(K.tax*100)+'%</span> <small>(higher tax: more gold, lower mood)</small>';panel.append(row);
      row.querySelector('input').oninput=e=>{row.querySelector('#taxv').textContent=e.target.value+'%'};row.querySelector('input').onchange=e=>{kcmds.dispatch({type:'setTax',value:e.target.value/100});hud()};
      if(inside.pl.owner==='you')keepSection(inside.pl,ti,h)}
    if(t.building==='Barracks'&&!(t.remaining>0)&&inside.pl.owner==='you'){const q=K.training;h(q.length?'Training now: '+q.map(x=>x.count+' '+Economy.TROOPS[x.troop||x.type].label).join(', ')+' \u00b7 next in '+fmtTime((q[0].per-q[0].prog)/Math.max(.01,Economy.trainSpeed(K))):'Nobody is training.')}
    if(t.building==='Workshop'&&!(t.remaining>0)){const Q=K.forge||[],y=K.engines||{bolt:0,stone:0};h('<b>Siege Workshop</b> \u00b7 waiting in the yard: '+(y.bolt||0)+' ballista'+(y.bolt===1?'':'s')+', '+(y.stone||0)+' catapult'+(y.stone===1?'':'s')+(Q.length?'<br>Building: '+Q.map(q=>Economy.ENGINES[q.type].label).join(', ')+' \u00b7 next ready in '+fmtTime((Economy.ENGINES[Q[0].type].time-Q[0].prog)/Math.max(.01,Economy.forgeSpeed(K))):'')+'<br><small>Catapults break walls and gates. Ballistas shoot men, far and hard. Open an army at one of your towns to take them along. Lost ones have to be built again.</small>');
      for(const e of ['bolt','stone']){const v=kcmds.can({type:'forge',engine:e});panel.append(btn('Build a '+Economy.ENGINES[e].label+' \u00b7 '+costStr(Economy.ENGINES[e].cost),v.ok?null:v.reason,()=>{const r2=kcmds.dispatch({type:'forge',engine:e});if(!r2.ok)info(r2.reason);showTile(ti);hud()}))}}
    if(t.building==='Tavern'&&!(t.remaining>0)&&inside.pl.owner==='you'){const n=new Set(Commanders.offers(K).flatMap(s=>s.names)).size;h(n+(n===1?' commander is':' commanders are')+' waiting \u00b7 new faces in '+fmtTime(Commanders.nextSetIn(K)));panel.append(btn('Your commanders',null,()=>armyScreen('leaders')))}
    if(t.building==='Academy'&&!(t.remaining>0)&&inside.pl.owner==='you')h(K.researching.length?'Your scholars work on '+K.researching.map(q=>q.tech+' '+q.level+' ('+fmtTime(q.remaining)+')').join(', '):'Your scholars have nothing to do.')
  }else{const can=CityPlan.TABS.flatMap(x=>x[2]).filter(nm=>CityPlan.canPlace(city,ti,nm));
    if(CityPlan.wide(city)&&inside.pl.owner==='you'&&Economy.CLEAR[t.terrain]){h('<b>'+(t.terrain==='rock'?'Rock':'Trees')+'</b> \u00b7 '+(t.terrain==='rock'?'a Quarry or Mine':'a Lumbermill')+' beside it gives more.');const j=Economy.CLEAR[t.terrain],on=(K.clearing||[]).some(q=>q[0]===city.id&&q[1]===ti);panel.append(btn(on?'\u{1FA93} Will be cleared':'\u{1FA93} Clear it \u00b7 +'+j.n+' '+j.res+' \u00b7 '+j.time+' s',on?'The crew is on its way':null,()=>{run({type:'clear',city:city.id,tiles:[ti]})}));if(window.Builder)panel.append(btn('Clear more land',null,()=>Builder.clear()))}
    if(can.length&&inside.pl.owner==='you'){h(t.terrain==='grass'?'<b>Empty ground</b> \u00b7 choose a building':'Walls may stand here as it is:');panel.append(buildCards(can,nm=>{place={name:nm,spots:CityPlan.spots(city,nm)};putAt(ti)},nm=>CityPlan.site(city,ti,nm).bonus))}
    if(!can.length)h('<b>'+(t.terrain==='rock'?'Rock':t.terrain==='forest'?'Forest':'Open ground')+'</b> \u00b7 '+(t.terrain==='rock'?'a Quarry or Mine beside it gives more.':t.terrain==='forest'?'a Lumbermill beside it gives more.':'nothing can be built here.'))}}
// the painted picture of a building on a card; the pictures load the first time they are needed
function cardArt(p,nm,k){const W=p.width,H=p.height;if(!flatTown){const im=cardArt[nm]||(cardArt[nm]=Object.assign(new Image(),{src:'look/cards/'+nm+'.webp'+(window.__rel||'')})),put=()=>{const x=p.getContext('2d'),z=Math.max(W/im.width,H/im.height),w2=im.width*z,h2=im.height*z;x.clearRect(0,0,W,H);x.drawImage(im,(W-w2)/2,(H-h2)*.62,w2,h2)};if(im.complete&&im.width)put();else im.addEventListener('load',put,{once:true});return}const go=()=>{if(!window.BSprite)return;const x=p.getContext('2d'),spr={Wall:'wall',Gate:'gate',Platform:'watchtower'}[nm]||BSprite.NAME[nm];if(!spr)return;x.clearRect(0,0,W,H);BSprite.draw(x,spr,nm==='Wall'||nm==='Gate'?2:1,'ok',W/2,H*.8,H*.73/(BSprite.NOM[BSprite.NAME[nm]]||1));if(nm==='Platform'){x.font=H*.34+'px AscIcons,system-ui';x.textAlign='center';x.fillText('\u{1F3AF}',W*.78,H*.4)}};if(window.BSprite&&!BSprite.ready('ok')){let n=0;const t=setInterval(()=>{if(BSprite.loaded('ok')||++n>60){clearInterval(t);go()}},150)}else go()}
// a card for each building: its picture, what it does, what it costs and how long it takes
function buildCards(names,pick,bonusOf){const box=document.createElement('div');box.className='bcards';box.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin:6px 0;clear:both';const c=cityOf(inside.pl);
  for(const nm of names){const v=kcmds.can({type:'build',name:nm,city:c.id,tile:(CityPlan.best(c,nm)||{i:c.tiles.findIndex(t=>!t.building&&t.terrain==='grass')}).i}),cost=Economy.costOf(nm,1),have=Economy.allBuildings(K).filter(b=>b.building===nm).length,bn=bonusOf?bonusOf(nm):0,b=document.createElement('button');b.className='bcard';b.dataset.name=nm;b.disabled=!v.ok;
    b.style.cssText='display:block;text-align:left;padding:8px;border-radius:12px;border:2px solid '+(v.ok?'#c9a24a':'#5a4a2c')+';background:linear-gradient(#bcd37a,#bcd37a 58px,#fbf0d4 59px);color:#4a3222;font:13px/1.3 AscIcons,system-ui;overflow:hidden';
    const p=document.createElement('canvas'),k=Math.min(2,devicePixelRatio||1);p.width=130*k;p.height=52*k;p.style.cssText='position:static;display:block;width:130px;height:52px;margin:0 auto 6px'+(v.ok?'':';filter:grayscale(.6)');cardArt(p,nm,k);
    const d=document.createElement('div');d.innerHTML='<b style="font-size:15px">'+nm+'</b>'+(have?' <small style="color:#7a6146">\u00d7'+have+'</small>':'')+(bn?' <small style="color:#8a3b16">+'+Math.round(bn*100)+'% here</small>':'')+'<br><small>'+CityPlan.effect(Economy,K,nm,1,bn)+'</small><br><small style="color:#8a3b16">'+Object.entries(cost).map(([q,n])=>'<span'+((K.res[q]||0)<n?' style="color:#b02e1c"':'')+'>'+CT_IC[q]+n+'</span>').join(' ')+' \u00b7 '+fmtTime(Economy.TIER_TIME_H[0]*3600)+'</small>'+(v.ok?'':'<br><small style="color:#b02e1c">'+v.reason+'</small>');b.append(p,d);b.onclick=()=>pick(nm);box.append(b)}return box}
// ---- manage armies (game/army-manage.js): one list of every army you have: where it is, who leads it, what it holds. Rename, locate,
// halt, send home, split in two and hand soldiers to another army. Splits and hand-overs are keep actions (troops move by hand at a keep).
const keepOfArmy=a=>S.places.find(p=>p.owner==='you'&&p.kind!=='camp'&&armiesAt(p).includes(a))||null;
const armyName=a=>ArmyManage.nameOf(a,commanderOf(a),myArmies().indexOf(a));
const arrives=a=>a.takes&&isMarching(a)?' Arrives in about '+a.takes+'.':'';   // said with every order to march
const isMarching=a=>!!(a.path&&a.prog&&!a.prog.done);
function armyStatus(a){if(inFight(a))return'In battle';if(a.in){const p=S.places.find(p=>p.id===a.in);if(p&&p.owner!=='you')return'Inside '+p.name}const k=keepOfArmy(a);if(a.in&&k)return'Inside '+(isCastle(k)?'your castle':k.name);if(a.into){const p=S.places.find(p=>p.id===a.into);if(p&&isMarching(a))return'Marching to '+p.name}if(isMarching(a))return'Marching'+(Warbook.tiredWord(a)?', '+Warbook.tiredWord(a):'');if(Warbook.tiredWord(a))return'Resting, still '+Warbook.tiredWord(a);if(k)return'Outside '+(isCastle(k)?'your castle':k.name);return'Standing in the field'}
function splitArmy(a,cmId){const k=keepOfArmy(a);if(!k)return{ok:false,reason:'Armies are split at a keep: march this one to a place you hold'};
  const plan=ArmyManage.splitPlan(troopsOf(a),FORM_MIN,1);if(!plan.ok)return plan;
  const cm=(K.commanders||[]).find(c=>!c.army&&!c.guest&&(!cmId||c.id===cmId))||Commanders.captain(K);
  if(myArmies().length>=armyCap())return{ok:false,reason:'Armies '+myArmies().length+'/'+armyCap()+': take another place to field one more'};
  const out=transfer(k,a,plan.take,'out');if(!out.ok)return out;
  const f=formArmy(k,cm.id,plan.take);if(!f.ok){transfer(k,a,plan.take,'in');return{ok:false,reason:f.reason||'Could not form the new army'}}
  f.army.wins=a.wins||0;f.army.vet=f.army.count;
  return{ok:true,army:f.army,cm,left:a.count,kept:ArmyManage.sum(plan.take)-f.army.count}}
function handOverTo(a,b,n){const k=keepOfArmy(a);if(!k||keepOfArmy(b)!==k)return{ok:false,reason:'Both armies must be at the same keep'};
  const cmB=commanderOf(b),cap=cmB?Commanders.mods(cmB).size:b.count,hv=ArmyManage.handOver(troopsOf(a),b.count,cap,n);if(hv.move<=0)return{ok:false,reason:b.count>=cap?armyName(b)+' is full ('+cap+')':'Nothing to hand over'};
  const old=b.count,wa=a.wins||0,out=transfer(k,a,hv.take,'out');if(!out.ok)return out;const inn=transfer(k,b,hv.take,'in');
  if(!inn.ok){transfer(k,a,hv.take,'in');return inn}if(b.count>0)b.wins=Math.round(((b.wins||0)*old+wa*inn.moved)/b.count*100)/100;b.vet=b.count;return{ok:true,moved:inn.moved,disbanded:!!out.disbanded}}
// ---- armies inside a town: a.in = the place it is in, a.into = the place it is marching to and will enter.
// Inside, it is off the map, no patrol can catch it, and it fights with the garrison. Any marching order takes it out again.
const armiesIn=pl=>myArmies().filter(a=>a.in===pl.id),canHouse=pl=>!!pl&&pl.owner==='you'&&pl.kind!=='camp',friendly=pl=>!!pl&&pl.owner!=='you'&&pl.kind!=='camp'&&pl.kind!=='den'&&!!pl.kingdom&&peaceful(kingOf(pl.kingdom)),canStay=pl=>canHouse(pl)||friendly(pl);   // allies and fellow clans take your army in as a guest
function enterTown(a,pl){a.in=pl.id;a.into=null;a.attack=null;a.path=null;a.prog=null;a.x=pl.x;a.y=pl.y;if(S.selected===a.id)S.selected=null}
function garrisonIn(a,pl){if(!canStay(pl)||inFight(a)||a.in===pl.id)return false;
  if(!isMarching(a)&&!a.in&&Math.hypot(a.x-pl.x,a.y-pl.y)<AT_KEEP){enterTown(a,pl);toast(armyName(a)+' moves into '+pl.name,'\u{1F6E1}');return true}
  order(a,{x:Math.round(pl.x),y:Math.round(pl.y)});if(!isMarching(a))return false;a.into=pl.id;return true}
function marchOut(a){picked=a.id;const pl=S.places.find(p=>p.id===a.in);if(!pl)return;a.in=null;const at=besidePlace(pl);a.x=at.x;a.y=at.y;a.path=null;a.prog=null}
function garrisonTick(){vetTick();for(const a of S.armies){if(a.owner!=='you'||!a.in&&!a.into)continue;
  if(a.in){const pl=S.places.find(p=>p.id===a.in);if(isMarching(a))a.in=null;else if(!canStay(pl)){marchOut(a);toast(armyName(a)+' has to leave '+pl.name,'\u{1F6E1}')}else{a.x=pl.x;a.y=pl.y}continue}
  const pl=S.places.find(p=>p.id===a.into);if(!canStay(pl)||a.attack){a.into=null;continue}
  if(inFight(a))continue;const d=Math.hypot(a.x-pl.x,a.y-pl.y);if(d<2||!isMarching(a)&&d<AT_KEEP){enterTown(a,pl);toast(armyName(a)+(canHouse(pl)?' moves into '+pl.name+' and guards it':' is a guest in '+pl.name),'\u{1F6E1}')}else if(!isMarching(a))a.into=null}}
// the armies of a town in one block: who is inside, who stands outside, who could come
function locateArmy(a){S.selected=a.id;const home=a.in&&S.places.find(p=>p.id===a.in);panel.style.display='none';if(inside)leavePlace();centerOn(a);info(armyName(a)+' is selected: '+a.count+' soldiers'+(home?', inside '+home.name:'')+'. Tap a place to send it.')}
// one Army screen (army-screen.js): armies, training and commanders in one place
const armyScreen=tab=>{panel.style.display='none';sel=null;if(window.TownScreens)TownScreens.open(tab||'armies')};
hudEl.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#armiesbtn'))armyScreen()});
// ---- city tabs (game/city-tabs.js): a bottom bar inside a town you hold, one switchable panel above it (Build, Citizens, Army, Economy, Kingdom).
// Badges show what needs a look without opening each tab: idle builders with something affordable, low mood or full homes, a starving army, resources running out.
const CT_H=56,CT_IC={food:'\u{1F33E}',wood:'\u{1FAB5}',stone:'\u{1FAA8}',iron:'\u26CF',gold:'\u{1FA99}'};let ctBar=null,ctShown=null,buildTab='work';
function ctMake(){ctBar=document.createElement('div');ctBar.id='citytabs';ctBar.setAttribute('role','tablist');ctBar.style.cssText='position:fixed;left:0;right:0;bottom:0;box-sizing:border-box;height:calc('+CT_H+'px + env(safe-area-inset-bottom));padding:0 4px env(safe-area-inset-bottom);display:none;gap:2px;z-index:9;background:linear-gradient(#f6e2b3,#fbf0d4);border-top:2px solid #8a6a48';
  for(const[id,icon,label]of CityTabs.TABS){const b=document.createElement('button');b.dataset.tab=id;b.setAttribute('role','tab');b.setAttribute('aria-label',label);b.style.cssText='position:relative;flex:1 1 0;min-width:0;min-height:48px;padding:2px 0;border:0;border-radius:8px;background:transparent;color:#4a3222;font:600 11px AscIcons,system-ui;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px';
    b.innerHTML='<span style="font-size:20px;line-height:1">'+icon+'</span><span>'+label+'</span><i class="ctbadge" style="display:none;position:absolute;top:2px;right:calc(50% - 24px);min-width:16px;height:16px;border-radius:8px;padding:0 3px;box-sizing:border-box;font:700 11px/16px AscIcons,system-ui;font-style:normal;text-align:center;color:#4a3222"></i>';
    b.onclick=()=>{const cur=panel.querySelector('#tabpanel');if(cur&&panel.style.display==='block'&&cur.dataset.tab===id){panel.style.display='none';ctRefresh()}else cityTab(id)};ctBar.append(b)}
  document.body.append(ctBar)}
function ctSync(){const show=!!(inside&&inside.pl.owner==='you'&&!battle&&!offer&&!atlas);if(show===ctShown)return;ctShown=show;if(!ctBar)ctMake();ctBar.style.display=show?'flex':'none';
  const lift=show?'calc('+(CT_H+8)+'px + env(safe-area-inset-bottom))':'';panel.style.bottom=lift||'calc(8px + env(safe-area-inset-bottom))';$('info').style.bottom=lift||'';if(show)ctRefresh()}
function ctRefresh(){if(!ctBar||!ctShown)return;const cur=panel.style.display==='block'&&panel.querySelector('#tabpanel'),bd=CityTabs.badges(Economy,K);
  for(const b of ctBar.children){const id=b.dataset.tab,on=!!cur&&cur.dataset.tab===id;b.style.background=on?'#f3cf86':'transparent';b.style.boxShadow=on?'inset 0 0 0 2px #8a6a48':'none';b.setAttribute('aria-selected',String(on));
    const x=bd[id],el=b.querySelector('.ctbadge');el.style.display=x.text?'block':'none';el.textContent=x.text;el.style.background=x.level==='warn'?'#c0392b':'#2e8b57'}}
function cityTab(id){if(id==='army'){armyScreen();ctRefresh();return}const st=panel.scrollTop;sel=null;keepFocus=false;realmOpen=false;panel.innerHTML='';panel.style.display='block';
  const root=document.createElement('div');root.id='tabpanel';root.dataset.tab=id;panel.append(root);
  const close=document.createElement('button');close.textContent='\u2715';close.setAttribute('aria-label','Close');close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #8a6a48;background:#f6e2b3;color:#4a3222';close.onclick=()=>{panel.style.display='none';ctRefresh()};root.append(close);
  const h=t=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 6px';d.innerHTML=t;root.append(d);return d};
  const cost=c=>Object.keys(c).map(r=>CT_IC[r]+' '+c[r]).join(' \u00b7 ');
  const bar=(f,col)=>'<div style="height:8px;background:#fbf0d4;border-radius:4px;margin:3px 0"><div style="height:8px;border-radius:4px;background:'+col+';width:'+Math.round(Math.max(0,Math.min(1,f))*100)+'%"></div></div>';
  const rb=(label,fn,off)=>{const b=document.createElement('button');b.textContent=label;b.disabled=!!off;b.style.cssText='margin:3px;padding:9px 12px;min-height:44px;border-radius:8px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font-size:14px'+(off?';opacity:.5':'');b.onclick=fn;root.append(b);return b};
  if(id==='build'&&window.Builder&&!window.__oldBuild){panel.style.display='none';Builder.open();return}if(id==='build'){const q=CityTabs.buildQueue(Economy,K);
    h('<b>\u{1F528} Build</b> \u00b7 builders '+q.busy+'/'+q.builders+(q.busy<q.builders?' <span style="color:#3f7a24">('+(q.builders-q.busy)+' idle)</span>':''));
    if(q.items.length){h('<b>Under construction</b>');for(const i of q.items)h('\u{1F6A7} '+i.name+' \u00b7 '+(i.upgrade?'upgrade to ':'')+'tier '+i.tier+' \u00b7 <b>'+fmtTime(i.remaining)+'</b>')}else h('<small>Nothing is being built.</small>');
    const row=document.createElement('div');row.style.cssText='display:flex;gap:6px';root.append(row);for(const[k2,label]of CityPlan.TABS){const b=document.createElement('button');b.textContent=label;b.dataset.group=k2;b.style.cssText='flex:1;min-height:44px;border-radius:10px;border:2px solid '+(k2===buildTab?'#c97b2e':'#cdb283')+';background:'+(k2===buildTab?'#f3cf86':'#fbf0d4')+';color:#4a3222;font:600 14px AscIcons,system-ui';b.onclick=()=>{buildTab=k2;cityTab('build')};row.append(b)}
    root.append(buildCards(CityPlan.TABS.find(x=>x[0]===buildTab)[2],nm=>startPlace(nm)))}
  else if(id==='citizens'){const z=CityTabs.citizens(Economy,K);
    h('<b>\u{1F465} Citizens</b> \u00b7 '+Math.floor(z.pop)+' of '+z.cap+' homes<div style="margin-right:58px">'+bar(z.pop/z.cap,'#7fb0e6')+'</div>Mood <b>'+z.moodWord+' ('+z.moodPct+'%)</b> \u00b7 your people work at '+z.outputPct+'%'+bar(Math.min(1,z.mood),z.moodPct<60?'#d86a5a':'#7fd67a'));
    h('Tax <b>'+z.taxPct+'%</b> \u00b7 about '+fmtN(z.taxGold)+' gold an hour <small>(higher tax lowers the mood)</small>');
    rb('\u2212 5%',()=>{kcmds.dispatch({type:'setTax',value:Math.max(0,Math.round((K.tax-.05)*100)/100)});hud();cityTab(id)},K.tax<=0);rb('+ 5%',()=>{kcmds.dispatch({type:'setTax',value:Math.min(1,Math.round((K.tax+.05)*100)/100)});hud();cityTab(id)},K.tax>=1);
    h('<b>Advice</b>');for(const a of z.advice)h('\u2022 '+a)}
  else if(id==='economy'){h('<b>\u{1FA99} Economy</b> \u00b7 per real hour, after upkeep');
    for(const r of CityTabs.economyRows(Economy,K)){const col=r.rate>=0?'#3f7a24':'#b02e1c',eta=r.etaSec!=null?(r.rate<0?' \u00b7 empty in '+fmtTime(r.etaSec):' \u00b7 full in '+fmtTime(r.etaSec)):(r.status==='full'?' \u00b7 store full':'');
      h(CT_IC[r.res]+' <b>'+r.res+'</b> '+fmtN(r.stock)+(r.cap?' / '+fmtN(r.cap):'')+' <span style="color:'+col+'">'+(r.rate>=0?'+':'')+fmtN(r.rate)+'/h</span><small>'+eta+'</small>'+(r.cap?bar(r.fill,r.status==='full'?'#e0b040':'#c9a24a'):''))}
    h('<small>Storage caps what the farms and mines add; a Warehouse raises it. Gold has no cap.</small>');
    if(window.TradeUI)TradeUI.section(root);if(window.WildsUI)WildsUI.section(root);
    {const acc=CityTabs.hubAccess(S.places,S.armies);h('<b>\u{1F4B0} Hub markets</b>');
      if(!acc.length)h('<small>Trade hubs buy and sell food, wood, stone and iron for gold. Take a trade hub, or park an army beside one, to open its market.</small>');
      for(const a of acc){const t=CityTabs.tradeRows(AdaptMarket,Market,Economy,K,a.hub);h('<b>'+a.hub.name+'</b> <small>(hub treasury '+fmtN(t.gold)+' gold \u00b7 5% handling fee)</small>');
        if(!t.warehouse){h('<small>Build a Warehouse to trade here.</small>');continue}
        for(const r of t.rows){h(CT_IC[r.key]+' <b>'+r.key+'</b> \u00b7 hub has '+fmtN(r.stock)+' \u00b7 about '+r.price+' gold each');const line=document.createElement('div');line.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:0 0 8px';root.append(line);
          for(const c of r.cells){const b=document.createElement('button');b.textContent=(c.side==='buy'?'Buy ':'Sell ')+c.n;b.disabled=!c.ok;b.title=c.ok?(c.side==='buy'?'Costs ':'Earns ')+Math.abs(c.net)+' gold':'Not possible now';b.setAttribute('aria-label',b.textContent+' '+r.key+(c.ok?' for '+Math.abs(c.net)+' gold':''));
            b.style.cssText='margin:0;padding:6px 2px;min-height:44px;border-radius:8px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font-size:13px'+(c.ok?'':';opacity:.5');
            b.onclick=()=>{const q=AdaptMarket.quote(K,a.hub,c.side,r.key,c.n,false);if(!q){info('The trade fell through: prices moved.');cityTab(id);return}Object.assign(K,q.patch);info((c.side==='buy'?'Bought ':'Sold ')+c.n+' '+r.key+' at '+a.hub.name+' for '+(c.side==='buy'?q.gross+q.fee:q.gross-q.fee)+' gold.');hud();cityTab(id)};line.append(b)}}}}}
  else{const places=S.places.filter(p=>p.owner==='you'),z=CityTabs.citizens(Economy,K);
    h('<b>\u{1F451} Kingdom</b> \u00b7 '+inside.pl.name+'<br><small>Keep tier '+Economy.keepTier(K)+' \u00b7 mood '+z.moodPct+'% \u00b7 '+places.length+(S.places.filter(p=>p.owner==='you').length===1?' place held':' places held')+' \u00b7 armies '+myArmies().length+'/'+armyCap()+' \u00b7 commanders '+(K.commanders||[]).length+'</small>');
     if(window.TownScreens)rb('\u{1F393} Research',()=>TownScreens.open('research',()=>cityTab('kingdom'))).className='mainjob';
     {const rn=CityTabs.renownInfo(Renown,K);h('<b>\u{1F396} '+rn.title+'</b> \u00b7 renown '+rn.points+(rn.next?' \u00b7 '+rn.need+' more for '+rn.next:' \u00b7 highest rank')+'<br><small>Renown comes from battles you win. '+(window.Court?(Court.perks(rn.points).map(p=>'<br>\u2714 '+p.rank+': '+p.text).join('')+(rn.next&&Court.PERKS[rn.next]?'<br>Next, '+rn.next+': '+Court.PERKS[rn.next].text:'')):'')+'</small>');if(window.CourtUI)rb('\u2696 Court: laws, feasts, captives',()=>CourtUI.panel());if(window.RealmLife){rb('\u{1F3C5} Honours',()=>{RealmLife.honourPanel();ctRefresh()}).dataset.life='honours'}}
    rb('\u{1F451} Family posts',()=>familyPanel());rb('Realms and envoys',()=>{realmPanel();ctRefresh()});rb('\u2694 Your armies',()=>armyScreen());rb('Leave to the map',()=>{leavePlace();ctSync();ctRefresh()})}
  panel.scrollTop=st;ctRefresh()}
// show two places at once, as close as they allow
let frameLater=null;function frameBoth(a,b){if(!W3()){frameLater=[a,b];centerOn(b);return !flatMap}const d=Math.max(26,Math.min(80,Math.hypot((a.x-b.x)*1.9,a.y-b.y)*1.25+14));const far=Math.abs(a.x-b.x)*1.35>d*cv.width/cv.height*.8,n=Math.hypot(b.x-a.x,b.y-a.y)||1;cam.s=World3D.smax(cv.height)*13/(far?30:d);centerOn(far?{x:a.x+(b.x-a.x)/n*3,y:a.y+(b.y-a.y)/n*4+1}:{x:(a.x+b.x)/2,y:(a.y+b.y)/2+1});return far}
function centerOn(a){const[sx,sy]=toScreen(a.x,a.y);if(W3()){cam.x=a.x+.5-cv.width/cam.s/2;cam.y=(a.y+.5)*TILT-cv.height/cam.s/2;clamp();return}cam.x+=(sx-cv.width/2)/cam.s;cam.y+=(sy-cv.height/2)/cam.s;clamp()}
{const cb=document.createElement('button');cb.id='cbtn';cb.dataset.n='Army';cb.textContent='\u2694';cb.title='Army';cb.setAttribute('aria-label','Army');cb.style.cssText='margin-left:auto;flex:none;min-width:44px;min-height:40px;padding:4px 10px;border-radius:10px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font-size:20px';
  cb.onclick=()=>armyScreen();$('top').append(cb)}
// ---- realms: diplomacy with the rival kingdoms (relations, envoys, trade, war). Rules follow the live game's factions.js.
let realmOpen=false,openRealm=null;const RSTAT={Ally:'#4caf6a',Neutral:'#b9a77a',War:'#d24a3c'};
function metKingdom(k){if(!k.met&&(S.places.some(p=>p.owner===k.id&&Fog.explored(FG,p.x,p.y))||S.armies.some(a=>a.kid===k.id&&Fog.visible(FG,a.x,a.y)))){k.met=true;toast('You have met '+k.name+' ('+k.style.toLowerCase()+' ruler)','\u{1F3F3}')}return!!k.met}
const knownKingdom=k=>metKingdom(k)||!!k.kin||!fogOn;   // with the fog off every realm is on the map already
function treatyDay(){return Math.floor(S.time/Kingdoms.TREATY_DAY)}
// how an empire fights, and the faults of its lords. You learn the faults by meeting them in battle, by spies, or once you trade as friends
function warLine(k){const d=Warbook.DOCTRINE[k.empire],known=k.spied||(k.beaten||0)>0||Kingdoms.statusOf(k)==='Ally'||k.kin,f=(k.lords||[]).map(l=>[l,Warbook.faultOf(l.personality)]).filter(x=>x[1]);
  return (d?'<br><small>\u2694 <b>'+d.name+'</b>: '+d.plus.charAt(0).toLowerCase()+d.plus.slice(1)+', but '+d.minus.charAt(0).toLowerCase()+d.minus.slice(1)+'.</small>':'')+(!f.length?'':known?f.slice(0,3).map(([l,x])=>'<br><small data-fault>'+l.name+' is <b>'+Warbook.FAULTS[x].name+'</b>. '+Warbook.FAULTS[x].use+'.</small>').join(''):'<br><small>Beat them once or send a spy to learn what their lords do wrong.</small>')}
function signPact(k,kind){const o=Kingdoms.pactOffer(k,kind,K.res.gold);if(!o.ok){info(o.reason);return false}K.res.gold-=o.cost;const day=treatyDay();k.pact=AdaptTreaties.propose(k,kind,day);Object.assign(k,AdaptTreaties.step(k,day,'accept',k.id).patch);
  info(k.name+' signs a '+Kingdoms.PACTS[kind].label.toLowerCase()+' with you for '+(k.pact.until-day)+' days. '+Kingdoms.PACTS[kind].what+'.');toast(Kingdoms.PACTS[kind].label+' with '+k.name,'\u{1F4DC}');hud();return true}
function tickPacts(){for(const k of S.kingdoms.kingdoms){if(!Kingdoms.pactActive(k))continue;const r=AdaptTreaties.step(k,treatyDay());Object.assign(k,r.patch);if(k.pact.status==='expired')toast('Your '+Kingdoms.PACTS[k.pact.kind].label.toLowerCase()+' with '+k.name+' has ended','\u{1F4DC}')}}
function breakPact(k){if(!Kingdoms.pactActive(k))return;const kind=k.pact.kind,r=AdaptTreaties.step(k,treatyDay(),'attack','you');Object.assign(k,r.patch);toast('You broke the '+Kingdoms.PACTS[kind].label.toLowerCase()+' with '+k.name+': relations '+k.relation,'\u{1F4DC}')}
function realmPanel(){const st=panel.scrollTop;realmOpen=true;sel=null;panel.innerHTML='';panel.style.display='block';
  const close=document.createElement('button');close.textContent='\u2715';close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #8a6a48;background:#f6e2b3;color:#4a3222';close.onclick=()=>{realmOpen=false;panel.style.display='none'};panel.append(close);
  const h=t=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 6px';d.innerHTML=t;panel.append(d)};
  const al=S.kingdoms.kingdoms.filter(k=>!k.fallen&&Kingdoms.statusOf(k)==='Ally').length;
  const sm=Kingdoms.summary(S.kingdoms);
  h('<b data-realm>Realms</b> \u00b7 <span style="color:#3f7a24">'+sm.allies+(sm.allies===1?' ally':' allies')+'</span> \u00b7 <span style="color:#b02e1c">'+sm.wars+' at war</span>'+(sm.fallen?' \u00b7 '+sm.fallen+' fallen':'')+(sm.income?' \u00b7 \u{1FA99} +'+Math.round(sm.income)+'/min from allies':'')+'<br><small>Friends trade with you. Allies come when you call.</small>');
  if(window.RealmLife){const b=btn('\u{1F5DD} Spies',null,()=>RealmLife.spyPanel());b.dataset.life='spies';panel.append(b)}
  const farOf=k=>Math.hypot(k.capital.x-S.places[0].x,k.capital.y-S.places[0].y);
  for(const k of S.kingdoms.kingdoms.slice().sort((a,b)=>(b.kin?1:0)-(a.kin?1:0)||farOf(a)-farOf(b))){const card=document.createElement('div'),met=knownKingdom(k),stt=Kingdoms.statusOf(k),r=k.relation||0,col='rgb('+k.color.join(',')+')';
    card.style.cssText='border:1px solid #cdb283;border-left:6px solid '+(met?col:'#555')+';border-radius:10px;padding:8px 10px;margin:6px 0;background:rgba(138,106,72,0.11)';
    if(!met){card.innerHTML='<b>An unknown kingdom</b><br><small>Explore the map to meet it.</small>';panel.append(card);continue}
    const held=Kingdoms.heldBy(S.places,k).length,arms=Kingdoms.myArmies(S.armies,k).length,wars=S.kingdoms.kingdoms.filter(o=>o!==k&&!o.fallen&&Kingdoms.relBetween(k,o)<=Kingdoms.WAR_AT&&o.met).map(o=>o.name);
    const sg=Kingdoms.strength(k,S.places,S.armies),pen='<span aria-hidden="true" style="float:right;width:34px;height:44px;margin:0 0 4px 8px;background:'+col+';clip-path:polygon(0 0,100% 0,100% 78%,50% 100%,0 78%);border-top:3px solid rgba(255,255,255,.35);display:flex;align-items:center;justify-content:center;font-size:18px;text-shadow:0 1px 2px #000">'+Kingdoms.STYLE_ICON[k.style]+'</span>';
    card.innerHTML=pen+(Kingdoms.pactActive(k)?' <span style="background:#c9a24a;color:#111;border-radius:6px;padding:0 6px;font-size:12px;font-weight:700">'+Kingdoms.PACTS[k.pact.kind].label+' \u00b7 '+Kingdoms.pactDaysLeft(k,treatyDay())+' days left</span>':'')+'<br><small>'+k.style+' ruler \u00b7 '+k.alignment+' \u00b7 '+held+' place'+(held===1?'':'s')+(sg.capital?'':' (capital lost)')+' \u00b7 '+arms+' arm'+(arms===1?'y':'ies')+(wars.length?' \u00b7 at war with '+wars.join(', '):'')+'</small><br><small>\u2694 '+sg.soldiers+' soldiers in the field \u00b7 \u{1F6E1} '+sg.garrison+' in garrisons \u00b7 \u{1FA99} treasury '+Math.round(k.gold)+'</small>'+(k.lords&&k.lords.length?'<br><small>Lords: '+lordLine(k)+'</small>':'')+warLine(k)+
      '<div style="position:relative;height:10px;border-radius:5px;background:linear-gradient(90deg,#b5412c 0%,#b5412c 35%,#f6e2b3 35%,#f6e2b3 80%,#5f8f3c 80%);margin:6px 0 2px"><div style="position:absolute;top:-3px;left:calc('+((r+100)/2)+'% - 3px);width:6px;height:16px;border-radius:3px;background:#fff"></div></div><small>Relations '+r+' \u00b7 '+Kingdoms.outlook(k)+'</small>';
    if(!k.fallen){const row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';
      const btn=(t,ok,fn,why)=>{const b=document.createElement('button');b.textContent=t;b.disabled=!ok;b.title=why||'';b.style.cssText='flex:1 1 auto;min-height:40px;padding:6px 10px;border-radius:9px;border:2px solid #8a6a48;background:'+(ok?'#f6e2b3':'#eadcb8')+';color:'+(ok?'#4a3222':'#a08a68')+';font-size:14px';b.onclick=fn;row.append(b);return b};
      const table=!k.kin&&!!window.AllianceScreen;   // gifts and soldiers of the other realms are asked for at the Round Table (alliance-screen.js)
      if(!table)btn('Envoy +'+Kingdoms.ENVOY_GAIN+' (\u{1FA99} '+Kingdoms.ENVOY_GOLD+')',K.res.gold>=Kingdoms.ENVOY_GOLD&&r<100,()=>{if(K.res.gold<Kingdoms.ENVOY_GOLD)return;K.res.gold-=Kingdoms.ENVOY_GOLD;const was=Kingdoms.statusOf(k);Kingdoms.sendEnvoy(k);if(window.Court)k.relation=Math.min(100,(k.relation||0)+Math.round(Kingdoms.ENVOY_GAIN*(Court.envoyBonus(points())-1)));K.envoys=(K.envoys||0)+1;const now=Kingdoms.statusOf(k);info('Your envoy brings gifts to '+k.name+'. Relations '+k.relation+'.'+(was!==now?' You are now '+(now==='Ally'?'allies':now==='Neutral'?'at peace':'at war')+'.':''));if(was!==now)toast(now==='Ally'?k.name+' is now your ally':now==='Neutral'?'Peace with '+k.name:'War with '+k.name,'\u{1F3F3}');hud();realmPanel()});
      btn('Trade \u{1F33E} '+Kingdoms.TRADE_FOOD+' \u2192 \u{1FA99} '+Kingdoms.TRADE_GOLD,Kingdoms.canTrade(k)&&K.res.food>=Kingdoms.TRADE_FOOD,()=>{if(K.res.food<Kingdoms.TRADE_FOOD||!Kingdoms.trade(k))return;const got=Math.round(Kingdoms.TRADE_GOLD*Kingdoms.tradeBonus(k));K.res.food-=Kingdoms.TRADE_FOOD;K.res.gold+=got;info('You sold '+Kingdoms.TRADE_FOOD+' food to '+k.name+' for '+got+' gold.');hud();realmPanel()},Kingdoms.tradeBlock(k,K.res.food)||'Sell food for gold');
      {const why=Kingdoms.tradeBlock(k,K.res.food);if(why){const n=document.createElement('div');n.style.cssText='flex:1 0 100%;font-size:12px;color:#7a6146';n.textContent='Trade: '+why;row.append(n)}}
      for(const kind of(stt==='War'?['truce']:['peace','trade-pact'])){const o=Kingdoms.pactOffer(k,kind,K.res.gold),d=Kingdoms.PACTS[kind];btn(d.label+' (\u{1FA99} '+d.gold+')',o.ok,()=>{signPact(k,kind);realmPanel()},o.reason||d.what);
        if(!o.ok&&!Kingdoms.pactActive(k)){const n=document.createElement('div');n.style.cssText='flex:1 0 100%;font-size:12px;color:#7a6146';n.textContent=d.label+': '+o.reason;row.append(n)}}
      if(Kingdoms.pactActive(k)){const n=document.createElement('div');n.style.cssText='flex:1 0 100%;font-size:12px;color:#7a6146';n.textContent='Treaty: '+Kingdoms.PACTS[k.pact.kind].what+'. Attacking them breaks it and costs relations.';row.append(n)}
      if(window.CourtUI&&!table&&(k.kin||stt==='Ally')){const c=CourtUI.callable(k);btn('Call them to arms (\u{1FA99} '+c.gold+')',!c.why,()=>{CourtUI.call(k);realmPanel()},c.why);if(c.why){const n=document.createElement('div');n.style.cssText='flex:1 0 100%;font-size:12px;color:#7a6146';n.textContent='Call to arms: '+c.why;row.append(n)}}
      {const no=Warbook.provokable(k,S.time),near=S.places.filter(p=>p.owner==='you'&&p.kind!=='castle').sort((a,b)=>(b.garrison||0)*(Kingdoms.WALLED[b.kind]||1)-(a.garrison||0)*(Kingdoms.WALLED[a.kind]||1))[0]||S.places[0];
        if(!no){const pb=btn('Insult their lord (\u{1FA99} '+Warbook.PROVOKE.gold+')',K.res.gold>=Warbook.PROVOKE.gold,()=>{if(!pb.dataset.sure){pb.dataset.sure='1';pb.textContent='Tap again: he will march on '+near.name;return}K.res.gold-=Warbook.PROVOKE.gold;if(Kingdoms.pactActive(k))breakPact(k);Warbook.provoke(k,S.time,near);k.met=true;{const r=K.story&&K.story.rival;if(r&&(k.lords||[]).some(l=>l.id===r)&&window.StoryUI)StoryUI.remember(r,'insult')}info('Your messenger insults '+k.name+' before the whole court. The hot heads there will march on '+near.name+', strong walls or not. Be ready.');toast(k.name+' is furious and will come to '+near.name,'\u{1F4DC}');hud();realmPanel()},'Make a hot-headed lord attack the place where you are strongest')}}
      if(stt!=='War'){const wb=btn('Declare war',true,()=>{if(!wb.dataset.sure){wb.dataset.sure='1';wb.textContent=window.Alliance&&Alliance.on(k)?'Tap again: break your word to '+k.name:'Tap again: war on '+k.name;return}Kingdoms.declareWar(k);info('You declared war on '+k.name+'. Every style of ruler will now march on your places.');toast('War with '+k.name,'\u2694');realmPanel()})}
      card.append(row)}
    // short first: a face, a name, how they feel about you, one thing to do. Everything else waits behind More
    {const rl=(k.lords||[]).find(l=>l.ruler)||(k.lords||[])[0],more=document.createElement('div'),top=document.createElement('div');more.className='realmmore';while(card.firstChild)more.append(card.firstChild);more.hidden=openRealm!==k.id;let face='';try{if(rl&&Portraits.known(rl.id))face=Portraits.portraitSVG(rl.id,64)}catch(e){}
      top.className='realmtop';top.innerHTML='<div class="rf">'+face+'</div><div class="rt"><b style="color:'+col+'">'+k.name+'</b> <span style="background:'+RSTAT[stt]+'">'+(k.fallen?'Fallen':stt==='War'?'At war':stt==='Ally'?'Ally':r>=20?'Friendly':r<=-15?'Cold':'Neutral')+'</span><br><small>'+(rl?rl.name:k.style+' ruler')+(k.kin?' \u00b7 your empire':'')+'</small><div class="rb"><i style="left:'+((r+100)/2)+'%"></i></div><small>'+Kingdoms.outlook(k)+'</small>'+(window.Raids&&Raids.risk?Raids.risk(k):'')+'</div>';
      const acts=document.createElement('div');acts.className='ra';if(!k.fallen){const gift=[...more.querySelectorAll('button')].find(b=>/^Envoy/.test(b.textContent)),peace=[...more.querySelectorAll('button')].find(b=>/^Truce/.test(b.textContent)),b=stt==='War'&&peace&&!peace.disabled?peace:gift;if(!b&&!k.kin&&window.AllianceScreen){const g=document.createElement('button');g.className='rgo';g.textContent='\u{1F4DC} Write to them';g.dataset.write=k.id;g.onclick=()=>{realmOpen=false;panel.style.display='none';AllianceScreen.open(k.id)};acts.append(g)}else if(b){const g=document.createElement('button');g.className='rgo';g.textContent=b===gift?'Send gifts \u00b7 \u{1FA99} '+Kingdoms.ENVOY_GOLD:b.textContent;g.disabled=b.disabled;g.onclick=()=>b.onclick();acts.append(g)}}
      const mb=document.createElement('button');mb.dataset.more=k.id;mb.textContent=openRealm===k.id?'Less':'More';mb.setAttribute('aria-expanded',String(openRealm===k.id));mb.onclick=()=>{openRealm=openRealm===k.id?null:k.id;realmPanel()};acts.append(mb);card.append(top,acts,more)}
    panel.append(card)}
  panel.scrollTop=st}
{const rb=document.createElement('button');rb.id='rbtn';rb.dataset.n='Realms';rb.textContent='\u{1F3F3}';rb.title='Realms';rb.setAttribute('aria-label','Realms');rb.style.cssText='margin-left:6px;flex:none;min-width:44px;min-height:40px;padding:4px 10px;border-radius:10px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font-size:20px';
  rb.onclick=()=>{if(realmOpen){realmOpen=false;panel.style.display='none'}else realmPanel()};$('cbtn').after(rb)}
setInterval(()=>{tickPacts();for(const k of S.kingdoms.kingdoms)metKingdom(k);if(realmOpen&&!fingerDown&&panel.style.display==='block'&&panel.querySelector('[data-realm]')&&!panel.matches(':hover')&&!(panel.querySelector('[data-sure]')))realmPanel();else if(!panel.querySelector('[data-realm]'))realmOpen=false},2000);
// screen position (CSS px) of a tile's centre in the open city view: used by tests and the tutorial
// screen position (CSS px) of a tile's picture in the open city view (a building's footprint centre, else the spot): for tests and the tutorial
// (it first brings the tile into view, and for open ground picks a point that is not covered by a neighbour's picture)
function tileScreen(i){if(D3()){const c=cityOf(inside.pl);Town3D.look(c,i);Town3D.settle();for(const h of[Town3D.heightOf(i)*.4,.1,Town3D.heightOf(i)*.8])for(const f of[0,.25,.4,-.3]){const q=Town3D.screen(c,i,h,f);if(Town3D.pick(c,q[0],q[1])===i)return[q[0],q[1]]}return Town3D.screen(c,i,0).slice(0,2)}peaceView(inside.pl);showInView(i);const B=insideBox(),v=inside.pv.vis.get(i),city=cityOf(inside.pl),k=devicePixelRatio,up=upright(),pv=inside.pv;let x,y;
  if(v&&city.tiles[i].building){x=v.x+v.w/2;y=v.y+v.h*.6;for(const fy of[.6,.4,.2,0,-.3,-.6,.8]){for(const fx of[.5,.3,.7]){const tx=v.x+v.w*fx,ty=v.y+v.h*fy;if(insideHit(B.ox+tx*B.u,B.oy+ty*B.u)===i){x=tx;y=ty;break}}if(insideHit(B.ox+x*B.u,B.oy+y*B.u)===i)break}}else{const q=City.tileCenter(city,i,{upright:up});x=q.x;y=q.y;
    for(const[fx,fy]of[[0,0],[0,.35],[.3,.3],[-.3,.3],[.3,0],[-.3,0],[0,-.3],[.3,-.3],[-.3,-.3]]){const tx=q.x+fx*pv.tw,ty=q.y+fy*pv.th;if(insideHit(B.ox+tx*B.u,B.oy+ty*B.u)===i){x=tx;y=ty;break}}}
  return[(B.ox+x*B.u)/k,(B.oy+y*B.u)/k]}
// bring a tile into view (the panel can cover the lower screen, so it goes in the upper middle)
function showInView(i){peaceView(inside.pl);skipIntro();touched=performance.now();if(D3())Town3D.look(cityOf(inside.pl),i);const v=inside.pv.vis.get(i),q=v?{x:v.x+v.w/2,y:v.y+v.h/2}:City.tileCenter(cityOf(inside.pl),i,{upright:upright()}),B=insideBox();inside.cam.cx=q.x;inside.cam.cy=q.y+B.A.h*.2/B.u;clampCam(inside.cam)}  // a third of the way down, clear of the panel
addEventListener('resize',()=>{if(inside){inside.layout=layoutOf(inside.pl,true);inside.pv=null;peaceView(inside.pl);inside.cam=fitTown();placeButtons()}});
setInterval(()=>{for(const id in S.cities)for(const i of Economy.built(S.cities[id])){const t=S.cities[id].tiles[i];if(t.gateWear>0)t.gateWear=Math.max(0,t.gateWear-1/3600)} // a damaged gate is repaired over an hour
  hud();if(fingerDown)return;if(panel.style.display==='block'&&panel.querySelector('#tabpanel'))cityTab(panel.querySelector('#tabpanel').dataset.tab);ctSync();ctRefresh();if(inside){inside.layout=layoutOf(inside.pl,true);if(sel!=null&&panel.style.display==='block'&&!panel.querySelector('input:focus'))showTile(sel)}},1000);hud();
// ---- notifications: a short toast when something you started finishes (a building, a tier, research, soldiers, new Tavern candidates)
const toastBox=document.createElement('div');toastBox.id='toasts';toastBox.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 64px);z-index:20;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(92vw,420px)';document.body.append(toastBox);
const toastLog=[];
function note(r){return Reports.add(K,r,Date.now())}   // keep it in the reports list (game/reports.js)
function toast(text,icon){toastBox.style.top=(barY()+(battle&&battle.view?60:8))+'px';   // in a battle: below its score and hint lines
    // below the top bar, which wraps to several lines on a phone
  toastLog.push({t:Date.now(),text});if(toastLog.length>40)toastLog.shift();note({kind:Reports.kindOf(icon),icon,title:text});const d=document.createElement('div');d.className='toast';
  d.style.cssText='background:rgba(251,240,212,0.94);border:2px solid #8a6a48;color:#8a3b16;border-radius:10px;padding:8px 12px;font:600 14px AscIcons,system-ui;box-shadow:0 4px 14px rgba(0,0,0,.4);opacity:0;transform:translateY(-8px);transition:opacity .25s,transform .25s;max-width:100%';
  d.textContent=(icon?icon+' ':'')+text;toastBox.append(d);while(toastBox.children.length>3)toastBox.firstChild.remove();
  requestAnimationFrame(()=>{d.style.opacity='1';d.style.transform='none'});setTimeout(()=>{d.style.opacity='0';setTimeout(()=>d.remove(),300)},4200)}
// what is running now, so a tick can tell what finished
function econSnap(){const sites=[];for(const c of K.cities)c.tiles.forEach((t,i)=>{if(t.remaining>0&&t.building&&!t.quick)sites.push({c,i,name:t.building,to:t.pending||t.level||1})});
  return{sites,research:K.researching.map(q=>q.tech+'|'+q.level),reserve:Object.assign({},K.reserve),slot:Math.floor((K.t||0)/Commanders.SLOT)}}
function econEvents(before){const out=[],L=t=>Economy.TROOPS[t]?Economy.TROOPS[t].label:t;
  for(const s of before.sites){const t=s.c.tiles[s.i];if(t.building===s.name&&!(t.remaining>0)){const pl=S.places.find(p=>p.id===s.c.id);out.push({icon:'🏗',text:bname(s.name)+(s.to>1?' reached tier '+s.to:' is built')+(pl&&pl!==S.places[0]?' in '+pl.name:'')})}}
  const now=new Set(K.researching.map(q=>q.tech+'|'+q.level));for(const r of before.research)if(!now.has(r)){const[tech,lv]=r.split('|');out.push({icon:'📜',text:'Research done: '+tech+' '+lv})}
  const got=Object.keys(K.reserve).map(t=>[t,Math.floor((K.reserve[t]||0)-(before.reserve[t]||0))]).filter(x=>x[1]>0);if(got.length)out.push({icon:'⚔',text:got.map(([t,n])=>n+' '+L(t)).join(', ')+' trained · waiting in the castle keep'});
  if(Math.floor((K.t||0)/Commanders.SLOT)>before.slot&&Commanders.tavernTier(K))out.push({icon:'🍺',text:'New commanders at the Tavern'});
  return out}
let trainAgg=null;
// resource sites: claimed by parking an army beside them, they pay every hour (game/landmarks.js). Rivals raid them too (not allies).
const NODE_IC={iron:'⛏',harbor:'⚓'};
function nodeArmies(){return S.armies.filter(a=>a.owner==='you'||(a.role==='kingdom'&&kingOf(a.kid)&&Kingdoms.statusOf(kingOf(a.kid))!=='Ally'))}
function nodeRates(){const r=Object.assign({},Landmarks.rates(S.nodes||[],'you')),h=Wilds.hutRates(K);for(const x in h)r[x]=(r[x]||0)+h[x];return r}   // iron, harbors and your fishing huts
function nodeTick(dt){const nd=S.nodes||[];if(!nd.length)return;
  for(const ch of Landmarks.tick(nd,nodeArmies().filter(a=>!inFight(a)),dt,a=>a.owner==='you'?'you':a.kid)){
    if(ch.to==='you'){const pay=Landmarks.pays(ch.node),t=Object.entries(pay).map(([r,v])=>LOOT_IC[r]+' '+v+'/h').join(' ');info('Your army claims the '+ch.node.name+'. It pays '+t+' while you hold it.');toast('Claimed the '+ch.node.name,NODE_IC[ch.node.kind])}
    else if(ch.from==='you'){const k=kingOf(ch.to);info((k?k.name:'A rival')+' takes the '+ch.node.name+' from you. Park an army beside it to take it back.');toast('Lost the '+ch.node.name,'⚠')}}
  const r=nodeRates(),cap=Economy.storage(K);for(const x in r){const v=r[x]*dt/3600;K.res[x]=x==='gold'?K.res[x]+v:Math.max(K.res[x],Math.min(cap,K.res[x]+v))}}
let trainAgg2=null;
function econTick(dt){const b=econSnap();Economy.tick(K,dt);for(const e of econEvents(b)){
    if(e.icon==='⚔'){const now=Date.now(),got=Object.keys(K.reserve).map(t=>[t,Math.floor((K.reserve[t]||0)-(b.reserve[t]||0))]).filter(x=>x[1]>0);
      if(K.training&&K.training.length&&got.every(([t])=>K.training[0].type===t)){trainAgg2=trainAgg2||{};for(const[t,n]of got)trainAgg2[t]=(trainAgg2[t]||0)+n;continue}   // one message for the whole group, not one per man
      if(trainAgg2){for(const t in trainAgg2){const g=got.find(x=>x[0]===t);if(g)g[1]+=trainAgg2[t];else got.push([t,trainAgg2[t]])}trainAgg2=null;e.text=got.map(([t,n])=>n+' '+Economy.TROOPS[t].label).join(', ')+' trained · waiting in the castle keep'}
      if(trainAgg&&now<trainAgg.until&&trainAgg.el.isConnected){for(const[t,n]of got)trainAgg.counts[t]=(trainAgg.counts[t]||0)+n;trainAgg.until=now+3000;
        const txt=Object.entries(trainAgg.counts).map(([t,n])=>n+' '+Economy.TROOPS[t].label).join(', ')+' trained · waiting in the castle keep';trainAgg.el.textContent='⚔ '+txt;{const l=K.reports&&K.reports[K.reports.length-1];if(l&&/trained/.test(l.title)){l.title=txt;l.t=now}}toastLog[toastLog.length-1]={t:now,text:txt};continue}
      toast(e.text,e.icon);trainAgg={until:now+3000,counts:Object.fromEntries(got),el:toastBox.lastChild};continue}
    toast(e.text,e.icon)}}
// ---- saves: the world and kingdom are kept on this device and restored when you come back. The map itself is rebuilt from its seed.
// The campaign stands still while you are not playing (owner, 2026-12-24): no income, no building, no marches. It goes on from the same moment when you
// come back. `savedAt` only says when you last played.
// SAVE_V 2: the map grew from 128 x 128 to 192 x 192 (2026-12-19); saves also record N so a size change never loads a mismatched world
// 2026-12-21: 384 x 384. A save made on another map size is kept whole under its own key (ascension-redesign-save-192), never deleted and never overwritten, and a new game starts
const SAVE_KEY='ascension-redesign-save',SAVE_V=2,AUTOSAVE_S=15;
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
function saveData(){const cities={};for(const id in S.cities)cities[id]=City.pack(S.cities[id]);
  return{v:SAVE_V,N,start:START||undefined,savedAt:Date.now(),ids:ids.save(),S:{time:S.time,speed:S.speed,places:S.places,armies:S.armies,cities,ruins:S.ruins||[],sites:S.sites||[],nodes:S.nodes||[],coolUntil:S.coolUntil||0,life:S.life,kingdoms:S.kingdoms,scouts:S.scouts},fog:Fog.encode(FG),K:Object.assign({},K,{cities:undefined,cityIds:K.cities.map(c=>c.id)})}}
let lastSave=0;
function saveGame(why){if(battle||offer||contact||window.__noSave)return false;accounts();/* __noSave: tests that edit the stored save by hand */try{const ok=store.set(SAVE_KEY,JSON.stringify(saveData()));if(ok)lastSave=Date.now();return ok}catch(e){return false}}
// a destroyed camp leaves the list shorter, and a save from before dens/ruins has none: both are fine
function validSave(d){return!!(d&&d.v===SAVE_V&&d.N===N&&d.S&&Array.isArray(d.S.places)&&d.S.places.length>=1&&d.S.places[0].kind==='castle'&&d.S.places.every(p=>p&&typeof p.id==='string'&&Places.KINDS[p.kind])&&d.K&&d.K.res)}
function loadGame(){const raw=store.get(SAVE_KEY);if(!raw)return null;let d;try{d=JSON.parse(raw)}catch(e){d=null}
  if(!validSave(d)&&!(d&&d.N&&d.N!==N)){let q=null;try{q=JSON.parse(store.get(SAVE_KEY+'-copy'))}catch(e){}if(validSave(q)){store.set(SAVE_KEY+'-unreadable',raw);d=q;setTimeout(()=>{info('Your save was damaged, so an earlier copy was used.');toast('Damaged save: an earlier copy was used','\u{1F4BE}')},900)}}   // the copy made at the start of a session (keepCopy)
  if(!validSave(d)){const old=d&&d.S&&d.K&&d.N&&d.N!==N?d.N:0,k=SAVE_KEY+(old?'-'+old:'-unreadable');
    if(!(old&&store.get(k))&&!store.set(k,raw)){window.__noSave=true;return{bad:true,full:true}}   // no room to put it aside: leave the old save where it is and do not write over it
    store.del(SAVE_KEY);return{bad:true,old}}
  // restore (in place: other code holds S, K and the city objects)
  S.time=d.S.time||0;S.speed=d.S.speed||1;S.places=d.S.places;S.armies=d.S.armies;S.cities=d.S.cities||{};for(const id in S.cities)City.unpack(S.cities[id]);S.ruins=d.S.ruins||[];{const D=freshDiscoveries();for(const den of D.dens)if(!S.places.some(p=>p.id===den.id)){Places.init(den);S.places.push(den)}S.sites=Array.isArray(d.S.sites)?d.S.sites:D.ruins}if(Array.isArray(d.S.nodes))S.nodes=d.S.nodes;else{const G=freshLandmarks();S.nodes=G.nodes;for(const p of G.places)if(!S.places.some(q=>q.id===p.id)){Places.init(p);S.places.push(p)}}S.coolUntil=d.S.coolUntil||0;S.life=d.S.life&&d.S.life.nextPatrol?d.S.life:Life.state();S.scouts=Scouts.restore(d.S.scouts);
  if(d.S.kingdoms&&Array.isArray(d.S.kingdoms.kingdoms))S.kingdoms=d.S.kingdoms;else{S.kingdoms=Kingdoms.state();const G=freshKingdoms();S.kingdoms.kingdoms=G.kingdoms;for(const p of G.places)if(!S.places.some(q=>q.id===p.id)){Places.init(p);S.places.push(p)}}
  giveLords();
  for(const a of S.armies)if(a.held){a.target=a.held;a.held=null}   // a defence left open when the page closed: the rival comes again
  ownerColors();S.selected=null;if(!Fog.decode(FG,d.fog)){FG.seen.fill(0);FG.rev++}fogSnap=true;
  for(const k of Object.keys(K))delete K[k];Object.assign(K,d.K);K.cities=(d.K.cityIds||[]).map(id=>S.cities[id]).filter(Boolean);delete K.cityIds;S.kingdom=K;
  for(const kind in d.ids||{})ids.claim(kind+'-'+d.ids[kind]);
  return{d,away:Math.max(0,(Date.now()-d.savedAt)/1000)}}
// once a session, and then every half hour, a second copy of a good save is kept in case the first is ever damaged
let copyAt=0;function keepCopy(){if(window.__noSave||Date.now()-copyAt<1800e3)return;const raw=store.get(SAVE_KEY);if(!raw)return;try{if(validSave(JSON.parse(raw))){copyAt=Date.now();store.set(SAVE_KEY+'-copy',raw)}}catch(e){}}
setInterval(keepCopy,60000);setTimeout(keepCopy,20000);
function exportSave(){saveGame('export');const raw=store.get(SAVE_KEY);if(!raw)return false;if(window.InApp){InApp.save(raw);return true}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download='ascension-save-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return true}
// a chosen file replaces this game only when it is a good save for this world; the game you had is kept as the second copy
function importSave(text){let d;try{d=JSON.parse(text)}catch(e){return'That file is not a save'}if(!validSave(d))return'That save does not fit this version of the game';saveGame('import');const now=store.get(SAVE_KEY);if(now)store.set(SAVE_KEY+'-copy',now);if(!store.set(SAVE_KEY,text))return'There is no room to store it on this device';window.__noSave=true;location.reload();return null}
// the ⚙ menu: when it last saved, save now, start a new game
function gameMenu(){sel=null;panel.innerHTML='';panel.style.display='block';let at=panel;const h=t=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 8px';d.innerHTML=t;at.append(d);return d},busy=battle||offer||contact?'Not during a battle':null;
  const close=document.createElement('button');close.textContent='✕';close.setAttribute('aria-label','Close');close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #8a6a48;background:#f6e2b3;color:#4a3222';close.onclick=()=>{panel.style.display='none'};panel.append(close);
  h('<b>Game</b>');const part=(id,title)=>{at=document.createElement('section');at.dataset.part=id;at.className='setpart';panel.append(at);const t=document.createElement('h3');t.textContent=title;at.append(t)},add=(t,why,f,id)=>{const b=btn(t,why,f);if(id)(b.tagName==='BUTTON'?b:b.querySelector('button')).dataset.life=id;at.append(b);return b},keepSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  part('hub','Main menu');add('Back to the main menu',busy,()=>{if(!saveGame('hub')&&!confirm('Your game could not be saved. Leave anyway?'))return;try{sessionStorage.setItem('ascension-in','1')}catch(e){}location.reload()},'hub');
  part('saves','Your saved game');h('<small>Saved by itself every '+AUTOSAVE_S+' seconds and when you leave. '+(lastSave?'Last saved '+fmtTime((Date.now()-lastSave)/1000)+' ago. ':'')+(window.KeepSafe?KeepSafe.line():'')+'</small>');
  const said=h('');said.setAttribute('role','status');const say=t=>{said.textContent=t};
  add('Save now',busy,()=>say(saveGame('menu')?'Saved.':'Could not save on this device (storage is blocked or full).'));
  add('Save to a file',busy,async()=>say(window.KeepSafe?await KeepSafe.file():exportSave()?'The file is on its way to your downloads.':'Nothing to save yet.'));
  add('Load from a file',busy,()=>{const f=document.createElement('input');f.type='file';f.accept='.json,application/json';f.onchange=()=>{const x=f.files[0];if(x)x.text().then(t=>{const e=importSave(t);if(e)say(e)})};f.click()});
  if(window.KeepSafe&&!KeepSafe.app())add('How to keep it safe',busy,()=>{panel.style.display='none';KeepSafe.advice()});
  part('sound','Sound');if(window.SFX&&SFX.setPart)for(const[k,t]of[['music','Music'],['effects','Effects']]){const l=document.createElement('label'),r=document.createElement('input');l.className='setrow';l.textContent=t;r.type='range';r.min=0;r.max=100;r.value=Math.round(100*SFX.settings()[k]);r.setAttribute('aria-label',t+' volume');r.oninput=()=>SFX.setPart(k,r.value/100);r.onchange=()=>{if(k==='effects')SFX.play('coin')};l.append(r);at.append(l)}
  part('look','Picture and text');
  add('Text: '+(document.body.classList.contains('bigtext')?'large':'normal'),null,()=>{const big=!document.body.classList.contains('bigtext');keepSet('ascension-text',big?'big':'normal');document.body.classList.toggle('bigtext',big);gameMenu()},'text');
  if(window.Ease){add('Picture: '+(Ease.light?'light and fast':'full'),null,()=>{Ease.setLight(!Ease.light);touched=performance.now();gameMenu()},'light');add('Motion: '+(Ease.calm?'calm':'full'),null,()=>{Ease.setCalm(!Ease.calm);gameMenu()},'calm');h('<small>Light is softer, but faster, and saves battery. Calm stops shaking, flashing and camera flights.</small>')}
  add('Colors of the realms: '+(clearOn?'easy to tell apart':'normal'),null,()=>{clearOn=!clearOn;keepSet('ascension-colors',clearOn?'clear':'normal');rebake();if(typeof miniKey!=='undefined')miniKey='';gameMenu()},'colors');
  add('Unexplored land: '+(fogOn?'a sketch':'shown'),null,()=>{fogOn=!fogOn;fogDirty=true;fogSnap=true;keepSet('ascension-sketch',fogOn?'1':'0');if(typeof miniKey!=='undefined')miniKey='';gameMenu()});
  add('Small map in the corner: '+(miniOpen?'on':'off'),null,()=>{setMini(!miniOpen);gameMenu()},'minimap');
  if(window.Town3D&&Town3D.state()!=='no')add('Town: '+(flatTown?'painted':'3D'),null,()=>{flatTown=!flatTown;keepSet('ascension-town',flatTown?'flat':'3d');if(flatTown){if(W3())Town3D.drop();else Town3D.release()}else Town3D.start();gameMenu()});
  if(window.World3D&&World3D.state()!=='no')add('Map: '+(flatMap?'painted':World3D.state()==='ready'?'3D':'3D is being built'),null,()=>{flatMap=!flatMap;keepSet('ascension-map',flatMap?'flat':'3d');cam.s=Math.min(cam.s,S_MAX());clamp();fogSnap=true;if(!flatMap)map3Start();gameMenu()});
  part('level','Difficulty');{const now=K.level||'normal';for(const[k,t]of[['easy','Easy'],['normal','Normal'],['hard','Hard']]){const b=add(t,null,()=>{if(k==='normal')delete K.level;else K.level=k;saveGame('level');gameMenu()});b.setAttribute('aria-pressed',String(k===now));if(k===now)b.classList.add('seton')}h('<small>'+({easy:'Enemies hit softer.',normal:'The game as it was made.',hard:'Enemies hit harder.'})[now]+' You can change this at any time.</small>')}
  part('help','Your story and your opinion');add('Watch the opening film',busy,()=>{const L=window.Lore,l=L&&L.lords.find(l=>l.id===K.playerLordId);if(!l)return;const c=L.clans.find(c=>c.id===l.clan),was=S.speed,part=f=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=f+(window.__rel||'');s.onload=ok;s.onerror=no;document.head.append(s)});panel.style.display='none';S.speed=0;(window.Opening?Promise.resolve():part('film-lines.js').then(()=>part('opening.js'))).then(()=>Opening.play({lord:l,clan:c,empire:L.empires.find(e=>e.id===c.empire)})).catch(()=>toast('The film could not be loaded','\u{1F4DC}')).then(()=>{S.speed=was||1})},'film');if(window.RealmLife)add('Your game so far',null,()=>RealmLife.logPanel(),'log');if(window.Feedback)add('\u{1F4DC} Tell us what you think',null,()=>Feedback.open(false));if(window.Support)add('Help and support',null,()=>{const was=S.speed;S.speed=0;panel.style.display='none';Support.open('campaign',()=>{S.speed=was||1})},'support');
  part('new','Start again');h('<small>This erases the kingdom on this device.</small>');add('New game (erases this save)',null,()=>{if(!confirm('Start a new game? Your current kingdom on this device will be erased.'))return;try{window.Hub&&Hub.retire({K,S})}catch(e){}store.del(SAVE_KEY);newGame=true;location.reload()}).classList.add('setbad');
}
let newGame=false;
{const gb=document.createElement('button');gb.id='gbtn';gb.dataset.n='Game';gb.textContent='⚙';gb.title='Game: save, new game';gb.setAttribute('aria-label','Game menu');gb.style.cssText='margin-left:auto;flex:none;min-width:44px;min-height:40px;padding:4px 10px;border-radius:10px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font-size:20px';
  gb.onclick=()=>{if(panel.style.display==='block'&&panel.querySelector('b')&&panel.querySelector('b').textContent==='Game')panel.style.display='none';else gameMenu()};
  const cb=document.getElementById('cbtn'),box=document.createElement('div');box.id='topbtns';cb.before(box);const rb=document.getElementById('rbtn');box.append(gb,cb);if(rb){box.append(rb);rb.style.marginLeft='0'}gb.style.marginLeft='0';cb.style.marginLeft='0';
  const lay=()=>{const narrow=innerWidth<560;box.style.cssText='margin-left:auto;flex:none;display:flex;gap:6px;flex-direction:row';for(const b of[gb,cb,rb].filter(Boolean)){b.style.minHeight='40px';b.style.minWidth='44px';b.style.fontSize=narrow?'18px':'20px';b.style.padding=narrow?'2px 8px':'4px 10px'}};lay();addEventListener('resize',lay)}
// ---- the reports list: battles, letters, city news and world news, newest first, kept with the save
let repKind='all';function reportsPanel(){const old=panel.querySelector('#reportspanel'),st=old&&old.dataset.kind===repKind?panel.scrollTop:0,sx=old?old.querySelector('.repkinds').scrollLeft:0;realmOpen=false;sel=null;place=null;panel.innerHTML='';panel.style.display='block';const root=document.createElement('div');root.id='reportspanel';root.dataset.kind=repKind;panel.append(root);
  const close=btn('\u2715',null,()=>{panel.style.display='none'});close.style.float='right';close.setAttribute('aria-label','Close');root.append(close);const t=document.createElement('div');t.innerHTML='<b style="font-size:17px">\u{1F4DC} Reports</b>';t.style.cssText='min-height:44px;display:flex;align-items:center';root.append(t);
  const row=document.createElement('div');row.className='repkinds';row.style.cssText='clear:both;display:flex;gap:6px;overflow-x:auto;margin:2px 0 8px;padding-bottom:2px';root.append(row);
  const fresh=WhatsNew.unseen(K),kinds=Reports.KINDS.slice();kinds.splice(1,0,['new','What\u2019s new']);
  for(const[k2,label]of kinds){const n=k2==='new'?fresh:Reports.unread(K,k2),b=document.createElement('button');b.dataset.kind=k2;b.textContent=label+(n?' '+n:'');b.style.cssText='flex:none;padding:6px 12px;border-radius:20px;border:2px solid '+(k2===repKind?'#c97b2e':'#cdb283')+';background:'+(k2===repKind?'#f3cf86':'#fbf0d4')+';color:#4a3222;font-size:14px';b.onclick=()=>{repKind=k2;reportsPanel()};row.append(b)}
  row.scrollLeft=sx;if(repKind==='new'){newsList(root,fresh);WhatsNew.see(K);panel.scrollTop=st;repBadge();ctRefresh();return}
  if(repKind==='all'&&fresh){const e=WhatsNew.NEWS[0],b=btn('\u2728 What\u2019s new: '+e.title,null,()=>{repKind='new';reportsPanel()});b.id='newsline';b.style.cssText+=';display:block;width:100%;margin:0 0 8px;text-align:left';root.append(b)}
  const L=Reports.list(K,repKind);if(!L.length){const d=document.createElement('div');d.textContent='Nothing here yet.';root.append(d)}
  for(const r of L){const d=document.createElement('div');d.className='report';d.style.cssText='display:flex;gap:10px;align-items:flex-start;padding:9px 4px;border-top:1px solid #cdb283'+(r.read?'':';background:rgba(201,162,74,.26)');const ic=document.createElement('span');ic.textContent=r.icon||'\u{1F4DC}';ic.style.cssText='font-size:20px;width:26px;flex:none;text-align:center';
    const x=document.createElement('div');x.style.cssText='flex:1;min-width:0;line-height:1.35';const ti=document.createElement('b');ti.textContent=r.title+(r.n>1?' (\u00d7'+r.n+')':'');x.append(ti);if(r.text){const p=document.createElement('div');p.textContent=r.text;p.style.color='#4a3222';x.append(p)}const w2=document.createElement('small');w2.textContent=Reports.ago(Date.now()-r.t);w2.style.cssText='display:block;color:#7a6146';x.append(w2);d.append(ic,x);
    if(r.place){const b=btn('Show',null,()=>{slice.locate(r.place)});b.style.margin='0';d.append(b)}root.append(d)}
  Reports.markRead(K,repKind);panel.scrollTop=st;repBadge();ctRefresh()}
// the updates of the game itself (game/whats-new.js); the ones this save has not shown yet are marked
function newsList(root,fresh){let day='';WhatsNew.NEWS.forEach((e,i)=>{if(e.day!==day){day=e.day;const h=document.createElement('div');h.textContent=WhatsNew.date(day);h.style.cssText='margin:10px 4px 4px;color:#7a6146;font-size:14px';root.append(h)}
  const d=document.createElement('div');d.className='newsitem'+(i<fresh?' fresh':'');d.style.cssText='display:flex;gap:10px;align-items:flex-start;padding:9px 4px;border-top:1px solid #cdb283'+(i<fresh?';background:rgba(201,162,74,.26)':'');const ic=document.createElement('span');ic.textContent=e.icon;ic.style.cssText='font-size:20px;width:26px;flex:none;text-align:center';
  const x=document.createElement('div');x.style.cssText='flex:1;min-width:0;line-height:1.35';const t=document.createElement('b');t.textContent=e.title;const u=document.createElement('ul');u.style.cssText='margin:4px 0 0;padding-left:18px;color:#4a3222';for(const l of e.lines){const li=document.createElement('li');li.textContent=l;li.style.marginBottom='3px';u.append(li)}x.append(t,u);d.append(ic,x);root.append(d)})}
WhatsNew.begin(K,S.time);
function repBadge(){const b=document.getElementById('pbtn');if(!b)return;WhatsNew.begin(K,S.time);const n=Reports.unread(K,'battle')+Reports.unread(K,'letter')+WhatsNew.unseen(K),i=b.lastChild;i.style.display=n?'block':'none';i.textContent=n>99?'99+':n}
{const pb=document.createElement('button');pb.id='pbtn';pb.dataset.n='Reports';pb.title='Reports';pb.setAttribute('aria-label','Reports');pb.style.cssText='position:relative;flex:none;min-width:44px;min-height:40px;padding:2px 8px;border-radius:10px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font-size:18px';pb.innerHTML='\u{1F4DC}<i style="display:none;position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;border-radius:9px;padding:0 4px;box-sizing:border-box;background:#b5412c;color:#fffaf0;font:700 11px/18px AscIcons,system-ui;text-align:center"></i>';
  pb.onclick=()=>{if(panel.style.display==='block'&&panel.querySelector('#reportspanel'))panel.style.display='none';else{repKind='all';reportsPanel()}};document.getElementById('topbtns').prepend(pb);setInterval(repBadge,1000)}
setInterval(()=>{if(!newGame)saveGame('auto')},AUTOSAVE_S*1000);
addEventListener('pagehide',()=>{if(!newGame)saveGame('leave')});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&!newGame)saveGame('hidden')});
{const r=loadGame();if(r&&r.bad)setTimeout(()=>info(r.full?'Your old save does not fit this version, and there is no room on this device to set it aside. It has been left untouched; this game will not be saved.':r.old?'The world is four times bigger now, with eight empires, so a new game has started. Your old kingdom is kept safe on this device.':'Your save could not be read, so a new game has started. (The old save is kept on this device.)'),50);
  else if(r){firstGuns();setTimeout(rebake,30);hud();if(r.away>1800)setTimeout(()=>toast('Welcome back. Your realm waited for you','\u{1F3F0}'),1500)}else if(HOMEP&&!window.__noStory){headStart();hud()}}
const baseFrame=frame;
if(flatMap)Sprites.init(()=>{});   // the 3D map draws its own men; the painted one asks for these when it needs them
// ---- 7z-2 minimap: the whole N x N world (384 x 384 since 2026-12-21) in a corner. One pixel per map cell (hillshaded biome colours, territory tint, fog),
// scaled up with smoothing; places, sites, armies and the camera frame are drawn live on top. Tap or drag on it to jump the view.
const miniBox=document.createElement('div');miniBox.id='mini';
miniBox.style.cssText='position:fixed;right:8px;z-index:6;display:none;border:2px solid #8a6a48;border-radius:10px;background:#fbf0d4;box-shadow:0 2px 8px rgba(0,0,0,.5);overflow:hidden;touch-action:none;user-select:none';
const miniCv=document.createElement('canvas');miniCv.style.cssText='display:block;width:100%;height:100%;image-rendering:auto;touch-action:none';miniBox.append(miniCv);
// 🔭 Scout: shown while one of your armies is selected on the map; tap it, then tap where the scouts should ride
const scoutBtn=document.createElement('button');scoutBtn.id='scoutBtn';scoutBtn.setAttribute('aria-label','Send scouts');
scoutBtn.style.cssText='position:fixed;z-index:8;right:10px;display:none;min-height:44px;padding:6px 12px;border-radius:10px;border:2px solid #8a6a48;background:#f6e2b3;color:#4a3222;font:600 15px AscIcons,system-ui';
document.body.append(scoutBtn);
scoutBtn.addEventListener('click',e=>{e.stopPropagation();const a=army();if(!a)return;if(scoutMode){scoutMode=false;scoutSync();info('Scouting cancelled.');return}
  const why=Scouts.cannot(S.scouts,a);if(why){info('Cannot send scouts: '+why+'.');return}scoutMode=true;scoutSync();info('Tap the map where the scouts should ride.')});
function scoutSync(){const a=army(),show=!!a&&!inside&&!battle&&!offer&&!contact&&!atlas&&panel.style.display!=='block';scoutBtn.style.display=show?'':'none';if(!show){scoutMode=false;return}
  const out=Scouts.outOf(S.scouts,a.id);scoutBtn.textContent=scoutMode?'\u2715 Cancel scout':out?'\u{1F52D} Scouts out':'\u{1F52D} Scout';scoutBtn.disabled=!!out&&!scoutMode;scoutBtn.style.opacity=out&&!scoutMode?'.6':'1';
  const n=performance.now();if(n-(scoutSync.at||-1e9)>250){scoutSync.at=n;const b=Math.round($('info').getBoundingClientRect().height+18)+'px';if(scoutBtn.style.bottom!==b)scoutBtn.style.bottom=b}}
document.body.append(miniBox);
let miniOpen=false,miniKey='',miniBase=document.createElement('canvas'),miniDrag=false,miniSize=0,miniTop=-1;miniBase.width=miniBase.height=N;
try{miniOpen=localStorage.getItem('ascension-corner-map')==='1'}catch(e){}   // off until you want it (Game, Picture and text); the old key was written without asking
function setMini(on){miniOpen=on;try{localStorage.setItem('ascension-corner-map',on?'1':'0')}catch(e){}miniKey=''}
function miniRebuild(){const mc=miniBase.getContext('2d'),id=mc.createImageData(N,N),d=id.data;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,nm=T.NAMES[w.biome[i]];let c=COL[nm]||[120,120,120];
    // hillshade: light from the upper left, slope from the neighbouring heights
    const e=w.elev,eL=e[y*N+Math.max(0,x-1)],eR=e[y*N+Math.min(N-1,x+1)],eU=e[Math.max(0,y-1)*N+x],eD=e[Math.min(N-1,y+1)*N+x],sh=Math.max(-.28,Math.min(.28,((eL-eR)+(eU-eD))*2.2));
    let r=c[0]*(1+sh),g=c[1]*(1+sh),b=c[2]*(1+sh);
    if(nm==='mountain'){const k=Math.max(0,(e[i]-1)*5);r+=(236-r)*Math.min(.5,k);g+=(240-g)*Math.min(.5,k);b+=(244-b)*Math.min(.5,k)}
    const k0=y*TGN+x,ta=TAl[k0]*1.9;     // territory tint (about 2x stronger than on the map)
    if(ta>.02){r+=(TR[k0]-r)*ta;g+=(TGc[k0]-g)*ta;b+=(TB[k0]-b)*ta}
    const st=fogOn?Fog.state(FG,x,y):2;                    // fog: hidden = nearly black, remembered = dimmed
    if(st===0){const wat=nm==='ocean'||nm==='river',v=wat?212:246,o=i*4;d[o]=v;d[o+1]=v-6;d[o+2]=v-(wat?6:28);d[o+3]=255;continue}r=r*1.12+14;g=g*1.12+14;b=b*1.02+6;const f=st===1?.86:1,o=i*4;d[o]=Math.max(0,Math.min(255,r*f+(st===0?10:0)));d[o+1]=Math.max(0,Math.min(255,g*f+(st===0?12:0)));d[o+2]=Math.max(0,Math.min(255,b*f+(st===0?18:0)));d[o+3]=255}
  mc.putImageData(id,0,0)}
function miniLayout(){const portrait=innerHeight>innerWidth,sz=Math.round(Math.max(96,Math.min(portrait?124:150,innerWidth*.34,innerHeight*.36)));
  const top=barY()+8;if(sz!==miniSize||top!==miniTop){miniSize=sz;miniTop=top;miniBox.style.width=miniBox.style.height=sz+'px';miniBox.style.top=top+'px';const px=Math.round(sz*devicePixelRatio);if(miniCv.width!==px||miniCv.height!==px){miniCv.width=miniCv.height=px}}}
let miniPen=null;function miniInk(S0){if(miniPen&&miniPen.width===S0)return miniPen;miniPen=document.createElement('canvas');miniPen.width=miniPen.height=S0;const c=miniPen.getContext('2d'),I=atlasInk(),k=S0/N;c.save();c.scale(k,k);c.strokeStyle='rgba(74,58,44,.75)';c.lineWidth=1.1*devicePixelRatio/k;c.stroke(I.shore);c.restore();c.globalAlpha=.62;
  for(const q of I.art){if(q.lv||q.soft||q.text||q.k==='tufts'||q.k==='rose')continue;const s=q.s*k*1.12;c.drawImage(Scribble.get(q.k,false,s,null,q.hand),q.x*k-s/2,q.y*k-s*.87,s,s)}return miniPen}
function miniDraw(){const c=miniCv.getContext('2d'),S0=miniCv.width,k=S0/N;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.clearRect(0,0,S0,S0);c.drawImage(miniBase,0,0,S0,S0);c.drawImage(miniInk(S0),0,0);
  const dot=(x,y,r,fill,stroke)=>{c.beginPath();c.arc((x+.5)*k,(y+.5)*k,r*devicePixelRatio,0,7);c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=1.2*devicePixelRatio;c.strokeStyle=stroke;c.stroke()}};
  const rgb=o=>{const q=OWNER_RGB[o]||[200,200,200];return 'rgb('+q.join(',')+')'};
  if(VOLC&&known(VOLC.x,VOLC.y)){c.save();c.translate((VOLC.x+.5)*k,(VOLC.y+.5)*k);const q=3.6*devicePixelRatio;c.beginPath();c.moveTo(0,-q);c.lineTo(q,q*.8);c.lineTo(-q,q*.8);c.closePath();c.fillStyle='#e0572a';c.strokeStyle='#2a1208';c.lineWidth=1.2*devicePixelRatio;c.fill();c.stroke();c.restore()}   // volcano marker
  if(!BIGW)for(const n of S.nodes||[])if(known(n.x,n.y))dot(n.x,n.y,1.6,n.kind==='iron'?'#b8c0c8':'#6fd0e8','#15120c');
  for(const pl of S.places){if(!seePlace(pl))continue;const big=pl.kind==='castle'||pl.kind==='town'||pl.kind==='hub',sq=pl.kind==='den';if(BIGW&&(sq||pl.kind==='camp'||pl.owner==='neutral'&&!big))continue;   // a big world has 160 places on a thumb-sized picture: only towns, markets and held places are marked
    const col=sq?'#9a5ac0':(pl.owner==='neutral'?'#d8cfb4':rgb(pl.kingdom||pl.owner));
    if(pl.kind==='castle'||isCastle(pl)){c.save();c.translate((pl.x+.5)*k,(pl.y+.5)*k);c.fillStyle=col;c.strokeStyle='#fff';c.lineWidth=1.4*devicePixelRatio;const s=4.6*devicePixelRatio;c.beginPath();c.rect(-s,-s,2*s,2*s);c.fill();c.stroke();c.restore()}
    else dot(pl.x,pl.y,BIGW?pl.capitalOf?3.4:big?1.9:1.5:big?3.6:2.6,col,'#15120c')}
  for(const a of S.armies){if(a.in||a.owner!=='you'&&!seeFoe(a))continue;if(a.owner!=='you'&&a.role==='caravan'&&!a.trade)continue;const you=a.owner==='you'||a.trade&&a.role==='caravan';dot(a.x,a.y,you?3.2:2.4,you?'#5aa0ff':'#e0463c','#fff')}
  // the screen frame: the ground rectangle you can see (the map is tilted, so the box is the flat footprint of the screen)
  const x0=cam.x,x1=cam.x+cv.width/cam.s,y0=cam.y/TILT,y1=(cam.y+cv.height/cam.s)/TILT;
  c.lineWidth=1.8*devicePixelRatio;c.strokeStyle='#a3241c';c.shadowColor='rgba(255,250,235,.9)';c.shadowBlur=2*devicePixelRatio;c.strokeRect(Math.max(0,x0)*k,Math.max(0,y0)*k,(Math.min(N,x1)-Math.max(0,x0))*k,(Math.min(N,y1)-Math.max(0,y0))*k);c.shadowBlur=0}
let miniLast=0,miniBuilt=0;
function miniSync(now){const on=!battle&&!inside&&!offer&&!atlas;miniBox.style.display=on&&miniOpen?'block':'none';if(miniSync.was!==miniOpen){miniSync.was=miniOpen;document.body.style.setProperty('--maproom',miniOpen?'178px':'116px')}if(!on)return;
  if(now-(miniSync.at||-1e9)>250||!miniSize){miniSync.at=now;miniLayout()}if(!miniOpen)return;
  const army=S.armies.reduce((s,a)=>s+((a.owner==='you'||seeFoe(a))?1:0),0);
  const key=FG.rev+':'+FG.visRev+':'+fogOn+':'+S.places.map(p=>p.owner).join('')+':'+miniSize;if(key!==miniKey&&now-miniBuilt>250){miniKey=key;miniBuilt=now;miniRebuild();miniLast=0}
  if(now-miniLast>90){miniLast=now;miniDraw()}}
function miniGo(e){const r=miniBox.getBoundingClientRect(),fx=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),fy=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
  cam.x=fx*N-cv.width/cam.s/2;cam.y=fy*N*TILT-cv.height/cam.s/2;clamp();miniLast=0}
miniBox.addEventListener('pointerdown',e=>{e.stopPropagation();miniDrag=true;miniBox.setPointerCapture(e.pointerId);miniGo(e)});
miniBox.addEventListener('pointermove',e=>{if(miniDrag){e.stopPropagation();miniGo(e)}});
miniBox.addEventListener('pointerup',e=>{miniDrag=false});miniBox.addEventListener('pointercancel',()=>{miniDrag=false});
miniBox.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
window.slice={visitPanel,whatAt,routeFor,oddsOf,engage,friendly,canHouse,canStay,peaceful,known,placeLine:pl=>cityOf(pl)?wallLine(pl):'',LOOT_IC,fmtTime,describeFoe,insideCount,chaseOff,get picked(){return picked},set picked(v){picked=v},openWorld(){if(inside)leavePlace();panel.style.display='none';const a=army()||S.places[0];enterAtlas(a.x+.5,a.y+.5,mapMinS());atlasFit()},saveText(){saveGame('export');return store.get(SAVE_KEY)},loadGun,gunsOf,frameBoth,glideTo,you(){const id=START&&(START.lord||START)||window.ASCENSION_LORD&&(window.ASCENSION_LORD.lord||window.ASCENSION_LORD),l=window.RivalLore&&RivalLore.lords.find(l=>l.id===id);return l?{id:l.id,name:l.name}:null},centreFlat(i,right){showInView(i);const B=insideBox();inside.cam.cy-=B.A.h*.12/B.u;inside.cam.cx+=B.A.w*right/B.u;clampCam(inside.cam)},cardArt,drill,ctRefresh,insideHit,get City(){return City},defendersOf:pl=>Object.values(defenceTroops(pl)).reduce((a,b)=>a+b,0),refreshTown(){if(!inside)return;Economy.touch(cityOf(inside.pl));CityPlan.refresh(cityOf(inside.pl));marks.at=-1e9;organicCache.clear();inside.layout=layoutOf(inside.pl,true)},poolOf,transfer,keepOfArmy,armyStatus,locateArmy,myArmies,garrisonIn,marchOut,armiesIn,enterTown,tapHome,tapForeign,labelAt,get labelBoxes(){return labelBoxes},garrisonTick,addCity,exportSave,importSave,keepCopy,hud,info,points,armyCap,looks3,W3,map3Start,S_MAX,D3,spotAt,get flatTown(){return flatTown},note,reportsPanel,repBadge,panel,btn,startPlace,putAt,get place(){return place},cityMarks,collect,collectAll,familyPanel,kinsfolk,buildCards,locate:p=>{if(inside)leavePlace();panel.style.display='none';centerOn(p)},kingEnv,rebakeTerritory:()=>{rebakeSoon=true},holdMark:null,GR,atlasBuild,miniCv,groundFlush:ms=>GR.flush(cam,cv.width,cv.height,ms),signPact,breakPact,tickPacts,treatyDay,cityTab,ctSync,ctRefresh,armyScreen,homeBase,inFight,isMarching,troopsOf,besidePlace,splitArmy,handOverTo,armyName,keepOfArmy,ROAD,get BASE(){return BASE},report,roadShare,get RINGS(){return window.__ringC},get FALLS(){if(!FALLS)FALLS=buildFalls();return FALLS},miniBase,get atlas(){return atlas},enterAtlas,leaveAtlas,atlasFit,atlasToScreen,atlasToWorld,atlasMarks,atlasTap,mapMinS,atlasMinK,zoom,get GLINTS(){return GLINTS},deco,Scouts,sendScout,scoutBtn,get scoutMode(){return scoutMode},VOLC,CANY,hAt:(x,y)=>{GR.ensure(x,y);return hAt(x,y)},miniRebuild,miniDraw,get miniOpen(){return miniOpen},set miniOpen(v){miniOpen=!!v;miniKey=''},miniBox,Landmarks,realmPanel,metKingdom,get realmOpen(){return realmOpen},offerDefence,startDefence,defenceTroops,defendersAt,resolveRaid,Kingdoms,kingEnv,kingOf,rivalText,Life,lifeEnv,Discoveries,freshDiscoveries,grantLoot,poiAt,poiText,get fogOn(){return fogOn},set fogOn(v){fogOn=v},FG,Fog,FA,fogTick,fogBuild,fogSources,fogRuns,get fogSnap(){return fogSnap},set fogSnap(v){fogSnap=v},get FRUN(){return FRUN},fgC,seeFoe,seePlace,saveGame,loadGame,saveData,econSnap,econEvents,toast,get toastLog(){return toastLog},SAVE_KEY,gameMenu,skipIntro,startIntro,INTRO,get intro(){return inside&&inside.intro},clampCam,miniRect,insidePointer,get insideCam(){return inside&&inside.cam},insideBox,peaceView,insideHit,showInView,fitTown,formArmy,formBlock,transfer,poolOf,armiesAt,picks,pickOf,keepSection,centerOn,armyCap,holdings,myArmies,S,w,T,cmds,ids,cam,draw,order,tap,army,get contact(){return contact},get battle(){return battle},Squads,get offer(){return offer},endOffer,offerBattle,finishBattle,toScreen,toWorld,tileScreen,lineupOf:lineup,fieldBox,viewSize,upright,Places,City,layoutOf,cityOf,K,kcmds,Economy,Commanders,commanderOf,showTile,rebake,enterPlace,fitBattle,battleBox,bpos,leavePlace,get inside(){return inside}};
requestAnimationFrame(frame);
})();
