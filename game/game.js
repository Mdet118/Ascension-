// Ascension (redesign): a painted world, free movement, terrain speed, finger-drawn paths, contact options.
(function(){
'use strict';
const T=Terrain,N=192,w=T.generate(7,N);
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
const castle=pick('plains',{x:N*.35,y:N*.55},0,'castle'),village=pick('plains',{x:N*.6,y:N*.48},10,'village'),hub=pick('plains',{x:N*.2,y:N*.32},0,'hub'),
  town=pick('plains',{x:N*.76,y:N*.3},0,'town'),village2=pick('plains',{x:N*.58,y:N*.7},0,'village'),camp=pick('forest',{x:N*.42,y:N*.8},0,'camp');
T.connect(w,castle,village);T.connect(w,castle,camp);T.connect(w,castle,hub);T.connect(w,castle,town);T.connect(w,castle,village2);
S.places=[{id:ids.make('place'),kind:'castle',x:castle.x,y:castle.y,owner:'you',name:'Your castle'},
  {id:ids.make('place'),kind:'village',x:village.x,y:village.y,owner:'neutral',name:'Village'},
  {id:ids.make('place'),kind:'camp',x:camp.x,y:camp.y,owner:'bandit',name:'Bandit camp'},
  {id:ids.make('place'),kind:'hub',x:hub.x,y:hub.y,owner:'neutral',name:'Trade hub'},
  {id:ids.make('place'),kind:'town',x:town.x,y:town.y,owner:'neutral',name:'Redwall'},
  {id:ids.make('place'),kind:'village',x:village2.x,y:village2.y,owner:'neutral',name:'Millbrook'}];
S.places[1].name='Ashford';for(const pl of S.places)Places.init(pl);S.places[0].garrison=S.places[0].max;
// things to find in the fog (game/discoveries.js): monster dens are places (fought like a camp), ruins are searched by parking an army beside them
const BASE_PLACES=S.places.map(p=>({x:p.x,y:p.y}));   // spacing is judged against the starting places only, so a destroyed camp never changes where dens are
function freshDiscoveries(){return Discoveries.generate(w,T,castle,BASE_PLACES,w.seed)}
{const D=freshDiscoveries();for(const d of D.dens){Places.init(d);S.places.push(d)}S.sites=D.ruins}
// rival AI kingdoms (game/kingdoms.js): each holds a capital town and two villages far from your castle; placed from the world seed
function freshKingdoms(){return Kingdoms.generate(w,T,castle,BASE_PLACES.concat(S.places.filter(p=>p.kind==='den'),S.sites||[]).map(p=>({x:p.x,y:p.y})),w.seed)}
S.kingdoms=Kingdoms.state();{const G=freshKingdoms();S.kingdoms.kingdoms=G.kingdoms;for(const p of G.places){Places.init(p);S.places.push(p)}}
// individual lords: every rival kingdom takes a lore empire and a roster of named lords, one per army (old saves get one too)
function giveLords(){if(window.RivalLords&&window.RivalLore)RivalLords.assign(S.kingdoms,RivalLore,w.seed,{rename:true,places:S.places})}
giveLords();
const lordLine=k=>!k.lords?'':k.lords.map(l=>(l.ruler?'\u265B ':'')+l.name+(S.armies.some(a=>a.role==='kingdom'&&a.lord===l.id&&a.kid===k.id)?' \u2694':'')).join(' \u00b7 ');
// more places and resource sites (game/landmarks.js): placed from the world seed after everything else, so nothing else moves
function freshLandmarks(){return Landmarks.generate(w,T,castle,S.places.map(p=>({x:p.x,y:p.y})).concat((S.sites||[]).map(p=>({x:p.x,y:p.y}))),w.seed)}
{const G=freshLandmarks();for(const p of G.places){Places.init(p);S.places.push(p)}S.nodes=G.nodes}
const kingOf=id=>S.kingdoms.kingdoms.find(k=>k.id===id)||null;
S.armies=[{id:ids.make('army'),owner:'you',x:castle.x+4,y:castle.y+3,count:200,troops:{infantry:84,archers:66,cavalry:50},path:null,prog:null},
  {id:ids.make('army'),owner:'foe',x:camp.x,y:camp.y,count:160,path:null,prog:null,home:camp}];
const BASE=.9;
S.life=Life.state();S.scouts=Scouts.state();
let rebakeSoon=false;
if(window.AdaptLord)Kingdoms.useLord(window.AdaptLord);   // rival armies pick targets with the lord-decide adapter (falls back to pickTarget when nothing legal)
function kingEnv(){return{kingdoms:S.kingdoms.kingdoms,T,w,places:S.places,armies:S.armies,makeId:k=>ids.make(k),time:S.time,isHeld:p=>p.owner==='you',
  capture(p,o){Places.capture(p,o);p.kingdom=o;rebakeSoon=true},
  attackYou:attackedByKingdom,
  onEvent(e){const k=e.kingdom;
    if(e.type==='incoming'){const m=Math.max(1,Math.round(e.eta/60));toast('\u26A0 '+k.name+' ('+e.army.count+' soldiers) marches on '+e.place.name+'. Arrives in about '+(e.eta<90?Math.round(e.eta)+' s':m+' min'),'\u2694');info(k.name+' sends an army against '+e.place.name+'. Move an army there to help defend it.')}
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
  offer={defend:pl,me:{id:'def-'+pl.id,owner:'you',count:n,troops:t,x:pl.x,y:pl.y},foe:army,left:12};
  const el=$('contact');el.style.display='block';$('cmsg').textContent=(k?k.name:'A rival')+' ('+army.count+') attacks '+pl.name+'! Defend it yourself, or let your '+n+' defenders fight on their own.';
  el.querySelector('div:nth-child(2)').textContent='';el.querySelectorAll('button').forEach(b=>{b.style.display=b.dataset.c==='enter'||b.dataset.c==='auto'?'':'none'});
  if(!el.querySelector('[data-c=enter]')){const b=document.createElement('button');b.dataset.c='enter';el.append(b)}
  if(!el.querySelector('[data-c=auto]')){const b=document.createElement('button');b.dataset.c='auto';el.append(b)}
  el.querySelector('[data-c=enter]').textContent='Defend it';el.querySelector('[data-c=auto]').textContent='Let them fight';el.querySelector('[data-c=enter]').style.display='';el.querySelector('[data-c=auto]').style.display='';
  info('Your '+n+' defenders at '+pl.name+' face '+army.count+'. Enter to place your squads behind the walls.');toast((k?k.name:'A rival')+' attacks '+pl.name+'!','\u2694')}
// your squads start inside the walls next to the hall; the attackers form up outside the gate (west)
function startDefence(o,enter){const pl=o.defend,blocks=siegeLayout(pl),keep=blocks.find(r=>r.t==='keep'),inX=keep?Math.max(20,Math.min(36,keep.x-2.5)):30;
  battle=Squads.create(lineup(o.me,'you'),lineup(o.foe,'foe'),undefined,blocks,{mode:'engage',siege:true,attacker:'foe',auto:enter?['foe']:['foe','you'],youX:inX,foeX:5});
  for(const q of battle.squads)if(q.side==='you'&&!q.onWall){const sp=Squads.freeSpot?Squads.freeSpot(battle,q.x,q.y):null;if(sp){q.x=sp.x;q.y=sp.y}}
  battle.me=o.me;battle.foe=o.foe;battle.defend=pl;battle.view=enter;battle.sel=null;battle.biome=T.NAMES[w.biome[Math.round(pl.y)*N+Math.round(pl.x)]];battle.site=pl.kind;battle.startYou=Squads.total(battle,'you');
  if(cityOf(pl))battle.roads=organic(pl,false).roads;
  {const cmA=defendersAt(pl).find(a=>commanderOf(a)),cm=cmA&&commanderOf(cmA);if(cm){const m=Commanders.mods(cm);for(const q of battle.squads)if(q.side==='you'){q.mult=m.dmg*m.type[q.type];q.armor=m.armor;q.moraleMul=m.morale;if(q.type==='archers')q.rangeMul=m.range;q.wallMul=m.wall;if(q.type==='cavalry'){q.chargeMul=m.charge;q.charges=m.charges}if(m.moraleFloor)q.moraleFloor=m.moraleFloor}battle.cmd=cm}}
  if(enter)toastBox.replaceChildren();   // the attack toast is said; keep the battle header clear
  if(enter)info('Defend '+pl.name+': your archers man the walls. Place your squads, then hold the gate. The enemy will batter it and pour in through any breach.');
  if(!enter){while(!battle.over&&battle.t<600)Squads.step(battle,.1);finishBattle()}}
function finishDefence(b){const pl=b.defend,army=b.foe,won=b.over&&b.over.winner==='you',left=Squads.total(b,'you'),keep=b.startYou>0?Math.max(0,Math.min(1,left/b.startYou)):0,k=kingOf(army.kid);
  {const c=cityOf(pl);if(c)for(const r of b.blocks)if(r.t==='gate'&&r.ti!=null&&c.tiles[r.ti]){const wr=r.max>0?Math.min(.9,1-r.hp/r.max):0;c.tiles[r.ti].gateWear=Math.max(c.tiles[r.ti].gateWear||0,wr)}}
  // losses fall on everyone who defended, in the same share
  for(const a of defendersAt(pl)){a.count=Math.max(0,Math.round(a.count*keep));if(a.troops)for(const t in a.troops)a.troops[t]=Math.round(a.troops[t]*keep);if(a.count<1)S.armies=S.armies.filter(z=>z!==a)}
  if(isCastle(pl)&&K.reserve)for(const t of TROOP_TYPES)K.reserve[t]=Math.round((K.reserve[t]||0)*keep);
  if(pl.troops&&!isCastle(pl))for(const t of TROOP_TYPES)pl.troops[t]=Math.round((pl.troops[t]||0)*keep);
  pl.garrison=Math.max(won?1:0,Math.round(pl.garrison*keep));
  {const cm=b.cmd;if(cm){const foeLost=b.squads.filter(q=>q.side==='foe').reduce((n,q)=>n+(q.start-q.count),0);Commanders.addXp(cm,Math.round(foeLost*(won?3:1.2)+(won?40:10)))}}
  army.held=null;
  if(won)awardRenown({id:'defence-'+pl.id+'-'+army.id+'-'+Math.round(S.time*10),kind:'battle',confirmed:true,won:true,army:{id:'defence-'+pl.id,owner:'you'},foe:army,lost:army});
  if(won){S.armies=S.armies.filter(a=>a!==army);info('Victory! '+pl.name+' held. '+(k?k.name:'The rival')+'\'s army is broken.');toast(pl.name+' held against '+(k?k.name:'the rival'),'\u{1F6E1}')}
  else{army.count=Math.max(1,Squads.total(b,'foe'));army.troops=Kingdoms.troopsFor(army.count,k?k.style:'Aggressive');army.target='home';army.wait=6;
    lostPlace(pl,army.kid)}
  hud();battle=null;S.selected=null}
// A place you held falls to a rival. Its city leaves your economy (buildings stop working for you; they stay on the tile and come
// back if you retake it). Losing the castle also loses the soldiers waiting in its keep and the Barracks queue there.
function lostPlace(pl,kid){const k=kingOf(kid),c=S.cities[pl.id],kn=k?k.name:'the rival';Places.capture(pl,kid);pl.kingdom=kid;pl.troops=null;rebakeSoon=true;
  if(c)K.cities=K.cities.filter(x=>x!==c);
  if(isCastle(pl)){K.reserve={infantry:0,archers:0,cavalry:0};K.training=[];pl.name='Fallen castle';
    for(const a of S.armies)if(a.owner==='you'&&!a.path&&Math.hypot(a.x-pl.x,a.y-pl.y)<5){const h=homeBase();if(h)order(a,{x:h.x+3,y:h.y+2})}
    const left=S.places.filter(p=>p.owner==='you').length,arms=S.armies.filter(a=>a.owner==='you').length;
    info('Your castle has fallen to '+kn+'! The soldiers in its keep are lost and its buildings no longer work for you. '+(left?'Fall back to your other places and retake it with an army.':arms?'You hold no place now: retake the castle with your army.':'Your kingdom has fallen. Start a new game from the \u2699 menu.'));
    toast('Your castle has fallen to '+kn+'!','\u{1F525}')}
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
cmds.register('move',{
  check:(s,c)=>{const a=s.armies.find(a=>a.id===c.army);if(!a)return 'No such army';
    const p=c.path||T.findPath(w,{x:a.x,y:a.y},c.to,ROAD,{snapTo:!!c.chase});return p?null:'Cannot reach that place'},
  apply:(s,c)=>{const a=s.armies.find(a=>a.id===c.army);
    a.path=c.path||T.findPath(w,{x:a.x,y:a.y},c.to,ROAD,{snapTo:!!c.chase});a.path[0]={x:a.x,y:a.y};a.prog={seg:0,f:0};return a.path}});
cmds.register('halt',{check:(s,c)=>s.armies.some(a=>a.id===c.army)?null:'No such army',apply:(s,c)=>{const a=s.armies.find(a=>a.id===c.army);a.path=null;a.prog=null;a.attack=null;a.rush=false}});
cmds.register('setSpeed',{apply:(s,c)=>{s.speed=c.value}});

// ---- painted ground: elevation shading, soft biome colours, drawn once to a small canvas
const COL={ocean:[40,92,126],coast:[196,184,132],plains:[116,154,84],forest:[64,110,70],desert:[214,178,104],snow:[236,240,244],hills:[132,138,88],mountain:[150,118,92],river:[80,140,190],swamp:[78,100,72],badlands:[178,100,68],tundra:[148,160,134]};
const RES=8,GW=N*RES,g=document.createElement('canvas');g.width=GW;g.height=GW;const gc=g.getContext('2d'),im=gc.createImageData(GW,GW);
const COLB=T.NAMES.map(n=>COL[n]),cellCol=(x,y)=>COLB[w.biome[(y<0?0:y>N-1?N-1:y)*N+(x<0?0:x>N-1?N-1:x)]];
const elevAt=(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,e=(i,j)=>w.elev[Math.min(N-1,Math.max(0,j))*N+Math.min(N-1,Math.max(0,i))];
  return e(x0,y0)*(1-fx)*(1-fy)+e(x0+1,y0)*fx*(1-fy)+e(x0,y0+1)*(1-fx)*fy+e(x0+1,y0+1)*fx*fy};
const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>13))*1274126177|0;return((h^(h>>16))&1023)/1023};
// smooth value noise (no hard blocks): used to warp biome edges and add soft ground texture
const vnoise=(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
  return(hash(x0,y0)*(1-sx)+hash(x0+1,y0)*sx)*(1-sy)+(hash(x0,y0+1)*(1-sx)+hash(x0+1,y0+1)*sx)*sy};
const HF=new Float32Array(GW*GW),WM=new Uint8Array(GW*GW); // WM: 1 where the ground is water
// volcano (7z-5, scenery): of the candidates from terrain.js, the one that can be biggest while its foot keeps 3 cells clear of every
// place, site and ruin and its blend zone stays off rivers (radius 4.5 at least). Its cone is added to the drawn height only (HF), so movement and the world stay exactly as they were.
const VOLC=(()=>{const all=S.places.concat(S.nodes||[],S.sites||[]);let best=null;
  for(const v of(w.volcanoes||[])){const cl=Math.min(...all.map(p=>Math.hypot(p.x+.5-v.x,p.y+.5-v.y))),rd=Math.min(...(w.riverChains||[]).flat().map(k=>Math.hypot(k%N+.5-v.x,(k/N|0)+.5-v.y))),r=Math.min(v.r,cl-3,rd/1.3-.5);if(r>=4.5&&(!best||r>best.r))best={x:v.x,y:v.y,r}}
  return best})();
const volcAt=(x,y)=>VOLC?Math.hypot(x-VOLC.x,(y-VOLC.y)*1.08)/VOLC.r:9;   // 0 at the crater, 1 at the foot
// canyons (7z-6, scenery): the terrain.js gorges minus any stretch within 4 cells of a place, site or ruin (or on the volcano),
// rounded by corner cutting and densified. CD holds, per ground pixel, the distance to the nearest canyon centre divided by that
// canyon's half-width (0 on the floor line, 1 at the rim), so the paint pass and the height pass read the same shape.
const CANY=(()=>{const all=S.places.concat(S.nodes||[],S.sites||[]),out=[];
  for(const c of(w.canyons||[])){let run=[];const flush=()=>{if(run.length>=10)out.push({pts:run,w:c.w});run=[]};
    for(const p of c.pts){if(all.some(q=>Math.hypot(q.x+.5-p[0],q.y+.5-p[1])<4+c.w)||volcAt(p[0],p[1])<1.4)flush();else run.push(p)}flush()}
  for(const c of out){let P=c.pts;for(let r=0;r<2;r++){const Q=[P[0]];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];Q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}Q.push(P[P.length-1]);P=Q}c.pts=P}
  return out})();
const CD=new Float32Array(GW*GW).fill(9),CS=new Uint8Array(GW*GW);
for(const c of CANY){const P=c.pts,ext=Math.ceil(c.w*1.6*RES);
  for(let i=0;i<P.length-1;i++){const[ax,ay]=P[i],[bx,by]=P[i+1],x0=Math.max(0,Math.floor(Math.min(ax,bx)*RES)-ext),x1=Math.min(GW-1,Math.ceil(Math.max(ax,bx)*RES)+ext),y0=Math.max(0,Math.floor(Math.min(ay,by)*RES)-ext),y1=Math.min(GW-1,Math.ceil(Math.max(ay,by)*RES)+ext);
    const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1,taper=k=>Math.min(1,.35+Math.min(k,P.length-1-k)/10);   // narrow at both ends so it opens out of the ground
    for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){const x=(px+.5)/RES,y=(py+.5)/RES,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/L2)),
      wob=1+(vnoise(x*.9+77,y*.9)-.5)*.5,ex=x-ax-dx*t,ey=y-ay-dy*t,hy=Math.hypot(ex,ey)||1e-6,so=Math.max(0,ey/hy),
      d=hy/(c.w*wob*taper(i+t))*(1-.7*so),j=py*GW+px;if(d<CD[j]){CD[j]=d;CS[j]=so>.3?1:0}}}}   // the near (south) side is stretched into a long slope you can see down; the far side stays a cliff
 // height above sea level per ground pixel, for the 2.5D projection
const seaD=new Float32Array(N*N).fill(99);{const q=[];for(let i=0;i<N*N;i++)if(T.NAMES[w.biome[i]]!=='ocean'){seaD[i]=0;q.push(i)}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%N,y=(i/N)|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<N&&ny<N&&seaD[ny*N+nx]>seaD[i]+1){seaD[ny*N+nx]=seaD[i]+1;q.push(ny*N+nx)}}}}
const seaAt=(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,e=(i,j)=>seaD[Math.min(N-1,Math.max(0,j))*N+Math.min(N-1,Math.max(0,i))];
  return e(x0,y0)*(1-fx)*(1-fy)+e(x0+1,y0)*fx*(1-fy)+e(x0,y0+1)*(1-fx)*fy+e(x0+1,y0+1)*fx*fy};
// the hollow/crest term needs the mean height 1.6 cells away on four sides; sampled once per grid point and interpolated
// (four height lookups per ground pixel were a large share of start-up on the 192 x 192 map)
const AOG=new Float32Array((N+1)*(N+1));for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)AOG[j*(N+1)+i]=(elevAt(i-1.6,j)+elevAt(i+1.6,j)+elevAt(i,j-1.6)+elevAt(i,j+1.6))/4;
const aoAt=(x,y)=>{const fx=Math.max(0,Math.min(N-1e-6,x)),fy=Math.max(0,Math.min(N-1e-6,y)),x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,i=y0*(N+1)+x0;return(AOG[i]*(1-tx)+AOG[i+1]*tx)*(1-ty)+(AOG[i+N+1]*(1-tx)+AOG[i+N+2]*tx)*ty};
const IMD=im.data;
const PH=new Float32Array(GW*GW);  // plateau height, kept apart so it can be blurred far less than the land (steep rock walls)
const ROCKW=new Float32Array(N*N);{for(let i=0;i<N*N;i++){const nm=T.NAMES[w.biome[i]];ROCKW[i]=nm==='mountain'?1:nm==='hills'?.18:0}}  // how rocky each cell is (7z-14 mountain rock)
const GRASSW=new Float32Array(N*N);{const gwn={plains:1,forest:.8,hills:.7,swamp:.45,tundra:.3};for(let i=0;i<N*N;i++)GRASSW[i]=gwn[T.NAMES[w.biome[i]]]||0}  // how grassy each cell is (7z-8 grain)
for(let py=0;py<GW;py++)for(let px=0;px<GW;px++){
  const u0=(px+.5)/RES-.5,v0=(py+.5)/RES-.5,u=u0+(vnoise(u0*1.7+11,v0*1.7)-.5)*.9,v=v0+(vnoise(u0*1.7,v0*1.7+37)-.5)*.9,x0=Math.floor(u),y0=Math.floor(v),fx=u-x0,fy=v-y0;
  // blend the four nearest cells' colours so biome edges are soft, not blocky
  const c00=cellCol(x0,y0),c10=cellCol(x0+1,y0),c01=cellCol(x0,y0+1),c11=cellCol(x0+1,y0+1);
  const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);const w00=(1-sx)*(1-sy),w10=sx*(1-sy),w01=(1-sx)*sy,w11=sx*sy;let col=[c00[0]*w00+c10[0]*w10+c01[0]*w01+c11[0]*w11,c00[1]*w00+c10[1]*w10+c01[1]*w01+c11[1]*w11,c00[2]*w00+c10[2]*w10+c01[2]*w01+c11[2]*w11];
  const e1=elevAt(u-.5,v-.5),e2=elevAt(u+.5,v+.5),sh=Math.max(-.55,Math.min(.55,(e1-e2)*6)),ec=elevAt(u,v),ao=aoAt(u,v)-ec; // light from the north-west; ao darkens hollows and brightens crests
  const n=(vnoise(u0*6,v0*6)-.5)*.07+(vnoise(u0*2.2,v0*2.2)-.5)*.1+(vnoise(u0*18,v0*18)-.5)*.03;
  const isSea=ec<w.sea-.004;WM[py*GW+px]=isSea?1:0; // water is decided from the smooth height, not from whole cells, so shores curve
  // sea: long soft wave streaks and a little depth variation instead of flat colour
  const wave=isSea?((hash(px*7+3,py*13+5)>.988?.15:0)+(hash(px,py)-.5)*.05+Math.abs(vnoise(u0*4+3,v0*9)-.5)*.34+Math.abs(vnoise(u0*9,v0*3+8)-.5)*.22-.09+(vnoise(u0*.9,v0*.9)-.5)*.16):0;
  let lakeT=1;for(const L of w.lakes){const lr=L.r*2.8;if(Math.abs(u0+.5-L.x)>lr||Math.abs(v0+.5-L.y)>lr)continue;const d=Math.hypot(u0+.5-L.x,v0+.5-L.y)/(L.r*2.8);if(d<1)lakeT=Math.min(lakeT,d*d*(3-2*d))}
  if(isSea)col=COL.ocean.slice();
  let grn=0;
  if(!isSea){const xa=Math.max(0,Math.min(N-1,x0)),ya=Math.max(0,Math.min(N-1,y0)),xb=Math.min(N-1,xa+1),yb=Math.min(N-1,ya+1),
      gw8=(GRASSW[ya*N+xa]*(1-sx)+GRASSW[ya*N+xb]*sx)*(1-sy)+(GRASSW[yb*N+xa]*(1-sx)+GRASSW[yb*N+xb]*sx)*sy;
    if(gw8>.02){ // painted grass: broad olive / golden / fresh-green patches, darker moist clumps, short upright blade strokes and bright flecks
      const pa=vnoise(u0*.55+31,v0*.55+7)-.5,pb=vnoise(u0*1.5+3,v0*1.5+19)-.5,cl=Math.max(0,Math.min(1,(vnoise(u0*6.5+9,v0*3.8+2)-.55)*5)),
        bl=vnoise(u0*44+5,v0*8.5)-.5,fl=hash(px*3+1,py*5+2);
      col=[col[0]+(pa*36+pb*12)*gw8,col[1]+(pa*14-pb*10+pb*pb*0)*gw8,col[2]-(pa*20)*gw8];
      grn=gw8*(bl*.26-cl*.07+(fl>.982?.13:0)+(fl<.018?-.09:0)+pb*.05)}}
  if(!isSea){const xa=Math.max(0,Math.min(N-1,x0)),ya=Math.max(0,Math.min(N-1,y0)),xb=Math.min(N-1,xa+1),yb=Math.min(N-1,ya+1),
      rw=(ROCKW[ya*N+xa]*(1-sx)+ROCKW[ya*N+xb]*sx)*(1-sy)+(ROCKW[yb*N+xa]*(1-sx)+ROCKW[yb*N+xb]*sx)*sy;
    if(rw>.02){ // mountain rock (7z-14): warm and cool brown-grey patches, contour strata, ridged cracks, dark crevice pockets and pale scree flecks
      const wc=vnoise(u0*.45+71,v0*.45+5),tone=vnoise(u0*1.6+13,v0*1.6+2)-.5,
        st=Math.sin((ec*26+vnoise(u0*2.4,v0*2.4)*1.6)*6.283)*.5+.5,
        rd=1-Math.abs(2*vnoise(u0*3.1+21,v0*3.1+33)-1),rd2=1-Math.abs(2*vnoise(u0*7.3+5,v0*7.3+9)-1),
        crack=rd>.935?-.2:rd2>.95?-.1:0,fl=hash(px*5+7,py*3+1);
      const mix=Math.max(0,Math.min(1,(wc-.3)*2.2)),tg=[134,124,116],tw=[152,124,96];   // cool grey-brown vs warm sandstone brown
      const rc=[tg[0]+(tw[0]-tg[0])*mix+tone*34,tg[1]+(tw[1]-tg[1])*mix+tone*30,tg[2]+(tw[2]-tg[2])*mix+tone*24],lg=1+(st-.5)*.13+crack+(fl>.985?.18:fl<.012?-.16:0);
      col=[col[0]+(rc[0]*lg-col[0])*rw,col[1]+(rc[1]*lg-col[1])*rw,col[2]+(rc[2]*lg-col[2])*rw]}}
  {const cd=CD[py*GW+px];if(cd<1.35&&!isSea){let c;                                                               // canyon: sandy floor, dry bed, banded red walls, pale rim
    if(cd<.45){const g=(vnoise(u0*7,v0*7)-.5)*24,bed=Math.abs(cd-.04*Math.sin(u0*1.7+v0))<.09;c=bed?[150,118,88]:[196,160,114].map(v=>v+g)}
    else if(cd<1){const band=Math.floor((cd-.45)/.55*5+vnoise(u0*2,v0*2)*.8)%3,B=[[176,92,62],[198,122,80],[150,74,52]][band];c=B}
    else c=[212,156,108];
    const m=cd<1?1:(1.35-cd)/.35;col=col.map((v,i)=>v*(1-m)+c[i]*m)}}
  if(VOLC&&!isSea&&volcAt(u0+.5,v0+.5)<1.6){const vt=volcAt(u0+.5+(vnoise(u0*1.3,v0*1.3)-.5)*.8,v0+.5+(vnoise(u0*1.3+9,v0*1.3)-.5)*.8);
    if(vt<1.25){const wg=vt<.85?1:Math.max(0,(1.25-vt)/.4),dx=u0+.5-VOLC.x,dy=v0+.5-VOLC.y,dd=Math.hypot(dx,dy)||1,lit=-(dx+dy)/(dd*1.414);   // light from the north-west
      const ash=vt>.7?(vt-.7)/.55:0,base=[74+ash*40,64+ash*36,60+ash*24],an0=Math.atan2(dy,dx),gul=vt>.22&&vt<1?Math.pow(Math.abs(Math.sin(an0*11+(vnoise(dd*1.4,an0*3)-.5)*2.2)),.6)*Math.min(1,(vt-.22)*5)*Math.min(1,(1-vt)*4):0,sl=1+lit*.42*Math.min(1,vt*3)+(vnoise(u0*5,v0*5)-.5)*.18-gul*.22;   // radial gullies on the slopes
      let c=[base[0]*sl,base[1]*sl,base[2]*sl];
      const an=Math.atan2(dy,dx),chan=Math.pow(Math.max(0,Math.cos(an*3+1.3+(vnoise(dd*.9,an*2)-.5)*1.6)),26)*Math.max(0,1-vt/.8);   // three winding lava channels
      const lava=Math.max(vt<.17?1:0,chan);if(lava>0){const hot=[255,150+90*(1-vt),60*(1-vt)];c=c.map((v,i)=>v*(1-lava)+hot[i]*lava)}
      if(vt>=.17&&vt<.24)c=c.map(v=>v*.6);                                                                                    // the crater lip
      col=col.map((v,i)=>v*(1-wg)+c[i]*wg)}}
  if(isSea){const dp=Math.max(0,w.sea-ec),t=Math.pow(1-Math.min(1,dp/.09),1.3)*.85;col=[col[0]+(112-col[0])*t,col[1]+(190-col[1])*t,col[2]+(196-col[2])*t]} // shallow, clear water along the shore (smooth: from elevation)
  const depth=isSea?-Math.min(.34,seaAt(u0,v0)*.045):0,f=1+(isSea?depth:(sh+Math.max(-.12,Math.min(.14,ao*1.1)))*lakeT+Math.max(0,ec-.55)*.25)+n+wave+grn,k=(py*GW+px)*4;
  {let hh=isSea?0:Math.max(0,ec-w.sea),pl=0;
    if(!isSea){const t=Math.max(0,Math.min(1,(ec-.62)/.4)),m=t*t*(3-2*t);
      if(m>0){const r1=1-Math.abs(2*vnoise(u0*.9+5,v0*.9+9)-1),r2=1-Math.abs(2*vnoise(u0*2.3+17,v0*2.3+3)-1);
        hh+=m*(Math.pow(r1,1.5)*.6+Math.pow(r2,1.7)*.22)}}
    if(!isSea){const bn=T.NAMES[w.biome[Math.min(N-1,Math.max(0,Math.round(v0)))*N+Math.min(N-1,Math.max(0,Math.round(u0)))]];
      if(bn==='desert'){const d1=vnoise(u0*.7+40,v0*2.6),d2=vnoise(u0*1.5+8,v0*5.5+3);hh+=(Math.sin((d1*5+d2*2)*3.14)*.5+.5)*.14}                    // rolling dunes
      else if((bn==='plains'||bn==='forest'||bn==='hills'||bn==='tundra')&&!w.river[Math.min(N-1,Math.max(0,Math.round(v0)))*N+Math.min(N-1,Math.max(0,Math.round(u0)))]){
        const pp=vnoise(u0*.2+60,v0*.2+30),m=Math.max(0,Math.min(1,(pp-.64)/.025));pl=m*m*(3-2*m)*.24}                                 // grassy plateaus with rock walls
      else if(bn==='badlands'){const t=vnoise(u0*.32+2,v0*.32+9),m=Math.max(0,Math.min(1,(t-.56)/.03)),t2=vnoise(u0*.9+5,v0*.9+1),m2=Math.max(0,Math.min(1,(t2-.6)/.03));
        hh+=m*m*(3-2*m)*.17+m2*m2*(3-2*m2)*m*.1+(vnoise(u0*3,v0*3)-.5)*.015}}                                                                 // flat-topped mesas with sheer sides
    if(hh>0)for(const L of w.lakes){const lr=L.r*2.8;if(Math.abs(u0+.5-L.x)>lr||Math.abs(v0+.5-L.y)>lr)continue;const d=Math.hypot(u0+.5-L.x,v0+.5-L.y)/(L.r*2.8);if(d<1){const t=d*d*(3-2*d);hh*=t;pl*=t}} // land around a lake lies flat, so the lake is not a pit
    HF[py*GW+px]=hh;PH[py*GW+px]=pl}
  IMD[k]=col[0]*f;IMD[k+1]=col[1]*f;IMD[k+2]=col[2]*f;IMD[k+3]=255}   // a clamped array: no Math.min needed
gc.putImageData(im,0,0);
// the volcano cone, raised on the drawn height after the ground pass: it stands on the mean height of its own foot (so it towers over
// high mountains too), steep sides, a dished crater. VW marks it so the snow tint of high ground skips the hot cone.
const VW=new Float32Array(GW*GW);
// canyons cut down: flat floor, two terraced wall steps, the rim eases into the ground. CW marks wall pixels so their cliff faces get red strata.
const CW=new Uint8Array(GW*GW);
for(let i=0;i<GW*GW;i++){const cd=CD[i];if(cd>=1.1||WM[i])continue;const p=cd<.45?1:cd<1?1-(cd-.45)/.55:0,st=Math.floor(p*2.999)/2,fr=p*2.999-Math.floor(p*2.999),sm=Math.pow(fr,4);  // steps: mostly flat ledges, sudden drops
  const cut=cd<.45?1:CS[i]?p*p*(3-2*p):Math.min(1,st*.5+sm*.5);HF[i]=Math.max(.01,HF[i]-.34*cut);if(cd<1.05&&!CS[i])CW[i]=1}
if(VOLC){let foot=0;for(let a=0;a<24;a++){const x=Math.round((VOLC.x+Math.cos(a*.2618)*VOLC.r*1.2)*RES),y=Math.round((VOLC.y+Math.sin(a*.2618)*VOLC.r*1.2/1.08)*RES);foot+=HF[Math.max(0,Math.min(GW-1,y))*GW+Math.max(0,Math.min(GW-1,x))]}foot/=24;
  const R2=Math.ceil(VOLC.r*1.35*RES);for(let py=Math.max(0,Math.round(VOLC.y*RES)-R2);py<Math.min(GW,Math.round(VOLC.y*RES)+R2);py++)for(let px=Math.max(0,Math.round(VOLC.x*RES)-R2);px<Math.min(GW,Math.round(VOLC.x*RES)+R2);px++){
    const vt=volcAt((px+.5)/RES,(py+.5)/RES);if(vt>=1.3||WM[py*GW+px])continue;const wg=vt<.9?1:(1.3-vt)/.4,sm=wg*wg*(3-2*wg);
    let cone=foot+.85*Math.pow(Math.max(0,1-vt),1.2)+.04;if(vt<.17)cone-=(.17-vt)/.17*.2;
    const i=py*GW+px;HF[i]=HF[i]*(1-sm)+cone*sm;VW[i]=sm}}
// rivers: bright turquoise ribbons with a darker bank and pale foam, drawn as ONE path per pass on a layer, then blurred once
// (blurring every little stroke separately made the first draw take many seconds)
gc.lineCap='round';gc.lineJoin='round';
const rc=[];for(let i=0;i<N*N;i++)if(w.river[i])rc.push(i);
const rj=i=>[(i%N+.5+(hash(i%N,(i/N|0))-.5)*.5)*RES,((i/N|0)+.5+(hash((i/N|0)+91,i%N)-.5)*.5)*RES];
const chainPts=(cells,wob)=>{let P=cells.map(i=>[(i%N+.5)*RES,((i/N|0)+.5)*RES]);
  for(let r=0;r<4;r++){const Q=P.map(q=>q.slice());for(let i=1;i<P.length-1;i++){const m=Math.min(3,i,P.length-1-i);let x=0,y=0;for(let j=-m;j<=m;j++){x+=P[i+j][0];y+=P[i+j][1]}Q[i]=[x/(2*m+1),y/(2*m+1)]}P=Q} // moving average first: long, even bends instead of grid zig-zags
  for(let r=0;r<3;r++){const Q=[P[0]];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];Q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}Q.push(P[P.length-1]);P=Q} // corner cutting rounds off the zig-zags
  return P.map(q=>[q[0]+(vnoise(q[0]/RES*.7,q[1]/RES*.7)-.5)*RES*wob,q[1]+(vnoise(q[0]/RES*.7+50,q[1]/RES*.7)-.5)*RES*wob])};
const drawChains=(chains,wob)=>{for(const ch of chains){const P=chainPts(ch,wob);lc.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length;i++)lc.lineTo(P[i][0],P[i][1])}};
const layer=document.createElement('canvas');layer.width=GW;layer.height=GW;const lc=layer.getContext('2d');lc.lineCap='round';lc.lineJoin='round';
function stamp(blur){gc.filter=blur?'blur('+blur+'px)':'none';gc.drawImage(layer,0,0);gc.filter='none';lc.clearRect(0,0,GW,GW)}
for(const pass of[[RES*2.1,'rgba(30,72,84,.42)',5],[RES*1.5,'rgba(64,160,182,.9)',3.5],[RES*.95,'rgba(110,194,210,.55)',3.5],[RES*.45,'rgba(205,238,244,.35)',3]]){
  lc.strokeStyle=pass[1];lc.fillStyle=pass[1];lc.lineWidth=pass[0];lc.beginPath();
  drawChains(w.riverChains,.35);
  lc.stroke();stamp(pass[2])}
// creeks never run over the volcano's cone: each chain is cut where it enters the cone and resumes below it
const STREAMS=[];for(const ch of w.streamChains){let run=[];for(const k of ch){if(volcAt(k%N+.5,(k/N|0)+.5)<1.15){if(run.length>1)STREAMS.push(run);run=[]}else run.push(k)}if(run.length>1)STREAMS.push(run)}
// streams: thin creeks off the mountains, waterfalls where they drop, little ponds, and dirt trails between places
for(const pass of[[RES*.55,'rgba(34,84,96,.45)',1.2],[RES*.32,'rgb(112,204,222)',.8],[RES*.1,'rgba(240,252,255,.7)',.5]]){
  lc.strokeStyle=pass[1];lc.lineWidth=pass[0];lc.beginPath();
  drawChains(STREAMS,.6);
  lc.stroke();stamp(pass[2])}
lc.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<N*N;i++)if(w.fall[i]&&volcAt(i%N+.5,(i/N|0)+.5)>=1.15){const[x,y]=rj(i);lc.beginPath();lc.ellipse(x,y,RES*.22,RES*.42,0,0,7);lc.fill()}
stamp(1.2);
for(const[col,sc,dx,dy,blur]of[['rgba(30,70,80,.5)',1.22,0,0,4],['rgba(70,168,192,.95)',1,0,0,3.5],['rgba(190,238,245,.4)',.55,-.2,-.2,4]]){
  lc.fillStyle=col;lc.beginPath();for(const pd of w.ponds){const x=(pd.x+dx*pd.r)*RES,y=(pd.y+dy*pd.r)*RES,r=pd.r*RES*sc;lc.moveTo(x+r,y);lc.ellipse(x,y,r,r*.8,0,0,7)}lc.fill();stamp(blur)}

const ROAD=new Uint8Array(N*N);   // cells a trail runs over: armies walk them at road speed (SPEED 1.25, the design doc's modest road bonus)
{// dirt trails: every peaceful place links to its two nearest peaceful neighbours (within 42 cells) along the walkable route, curved with
 // corner cutting so they wind like cart tracks instead of running in straight segments. Camps and dens get none (nobody travels there).
 const smoothTrail=(pth)=>{if(!pth||pth.length<2)return null;
   let P=pth.map((q,i)=>[(q.x+.5)*RES+Math.sin(i*1.7)*RES*.12,(q.y+.5)*RES+Math.cos(i*1.3)*RES*.12]);
   for(let r=0;r<3;r++){const Q=[P[0]];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];Q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}Q.push(P[P.length-1]);P=Q}
   return P};
 const peace=S.places.filter(p=>p.kind!=='camp'&&p.kind!=='den'&&p.owner!=='bandit'),seen=new Set(),links=[];
 for(const a of peace){const near=peace.filter(b=>b!==a).map(b=>({b,d:Math.hypot(a.x-b.x,a.y-b.y)})).filter(o=>o.d<=42).sort((u,v)=>u.d-v.d).slice(0,2);
   for(const o of near){const key=[a.id,o.b.id].sort().join('|');if(seen.has(key))continue;seen.add(key);links.push([a,o.b])}}
 const tr=links.map(([a,b])=>smoothTrail(T.findPath(w,{x:a.x,y:a.y},{x:b.x,y:b.y},false,{snapTo:true}))).filter(Boolean);
 for(const pass of[[RES*.7,'rgba(116,86,52,.5)',2],[RES*.45,'rgba(176,142,92,.88)',1.5],[RES*.2,'rgba(214,186,134,.7)',1]]){   // one path and one blur per pass for ALL trails (a blur per trail made start-up 2 s slower)
   lc.strokeStyle=pass[1];lc.lineWidth=pass[0];lc.beginPath();for(const P of tr){P.forEach((q,i)=>i?lc.lineTo(q[0],q[1]):lc.moveTo(q[0],q[1]))}lc.stroke();stamp(pass[2])}
 lc.fillStyle='rgba(96,70,44,.55)';for(const P of tr)for(let i=0;i<P.length;i+=2){const q=P[i];lc.beginPath();lc.arc(q[0]+(hash(i,P.length)-.5)*RES*.5,q[1]+(hash(P.length,i)-.5)*RES*.5,.6+hash(i,7)*.5,0,7);lc.fill()}stamp(0); // pebbles on the track
 for(const P of tr)for(let i=0;i<P.length;i++){const q=P[i],cx=Math.round(q[0]/RES-.5),cy=Math.round(q[1]/RES-.5);if(cx>=0&&cy>=0&&cx<N&&cy<N&&!w.river[cy*N+cx]&&T.cellSpeed(w,cx,cy)>0)ROAD[cy*N+cx]=1}
 w.trailCount=tr.length}
// frozen ponds (cold north): a snow bank, pale blue ice with a glassy sheen, cracks and a few glints. Skipped where a place stands.
// The banks and rims of all ponds share one blurred stamp each (a blur per pond cost a full-canvas blur ten times).
{const IP=(w.icePonds||[]).filter(pd=>!S.places.some(q=>Math.hypot(q.x+.5-pd.x,q.y+.5-pd.y)<pd.r+2));
 lc.fillStyle='rgba(246,250,252,.95)';lc.beginPath();for(const pd of IP){const cx=pd.x*RES,cy=pd.y*RES,rx=pd.r*RES*1.22,ry=pd.r*RES*.8*1.22;lc.moveTo(cx+rx,cy);lc.ellipse(cx,cy,rx,ry,0,0,7)}lc.fill();stamp(3.5);          // snow banks
 lc.fillStyle='rgba(88,128,150,.85)';lc.beginPath();for(const pd of IP){const cx=pd.x*RES,cy=pd.y*RES,rx=pd.r*RES*1.02,ry=pd.r*RES*.8*1.02;lc.moveTo(cx+rx,cy);lc.ellipse(cx,cy,rx,ry,0,0,7)}lc.fill();stamp(1.6);   // dark water rims under the ice edge
 for(const pd of IP){
  const cx=pd.x*RES,cy=pd.y*RES,rx=pd.r*RES,ry=pd.r*RES*.8,hr=n=>hash(Math.floor(pd.x*7)+n*13,Math.floor(pd.y*5)+n*31);
  const gr=gc.createRadialGradient(cx-rx*.3,cy-ry*.3,1,cx,cy,rx);gr.addColorStop(0,'rgba(226,244,250,.98)');gr.addColorStop(.7,'rgba(178,214,230,.96)');gr.addColorStop(1,'rgba(140,186,208,.96)');
  gc.fillStyle=gr;gc.beginPath();gc.ellipse(cx,cy,rx*.9,ry*.9,0,0,7);gc.fill();
  gc.save();gc.beginPath();gc.ellipse(cx,cy,rx*.9,ry*.9,0,0,7);gc.clip();gc.lineCap='round';
  for(let k=0;k<7;k++){const a0=hr(k)*6.28,len=.5+hr(k+9)*.9;gc.strokeStyle=k%2?'rgba(255,255,255,.75)':'rgba(96,146,176,.55)';gc.lineWidth=k%2?.9:.7;gc.beginPath();
    let x=cx+Math.cos(a0)*rx*.1,y=cy+Math.sin(a0)*ry*.1;gc.moveTo(x,y);for(let j=0;j<4;j++){const a1=a0+(hr(k*5+j+20)-.5)*1.2;x+=Math.cos(a1)*rx*len*.3;y+=Math.sin(a1)*ry*len*.3;gc.lineTo(x,y)}gc.stroke()} // cracks
  gc.fillStyle='rgba(255,255,255,.8)';for(let k=0;k<6;k++){gc.beginPath();gc.arc(cx+(hr(k+40)-.5)*rx*1.3,cy+(hr(k+50)-.5)*ry*1.3,.9,0,7);gc.fill()}
  gc.restore()}}
// plank bridges where a river can be crossed (the ford cells): drawn across the river's smoothed course, with a soft shadow,
// dark rails, plank lines and corner posts, so a ford reads as a crossing instead of invisible magic.
{const chP=w.riverChains.map(ch=>({ch,P:chainPts(ch,.35)})),placed=[];
 for(let k=0;k<N*N;k++){if(!w.ford[k]||!w.river[k])continue;if(placed.some(q=>Math.hypot(q[0]-k%N,q[1]-(k/N|0))<4))continue;placed.push([k%N,k/N|0]);
   const cx0=(k%N+.5)*RES,cy0=((k/N|0)+.5)*RES;let best=null,bd=1e9;
   for(const c of chP)for(let i=1;i<c.P.length-1;i++){const d=Math.hypot(c.P[i][0]-cx0,c.P[i][1]-cy0);if(d<bd){bd=d;best={P:c.P,i}}}
   if(!best||bd>RES*1.6)continue;
   const P=best.P,i0=Math.max(0,best.i-4),i1=Math.min(P.length-1,best.i+4),fx=P[i1][0]-P[i0][0],fy=P[i1][1]-P[i0][1],ang=Math.atan2(fy,fx)+Math.PI/2; // across the flow
   const bx=P[best.i][0],by=P[best.i][1],L=RES*1.55,Wd=RES*.62;
   gc.save();gc.translate(bx,by);gc.rotate(ang);
   gc.filter='blur(2px)';gc.fillStyle='rgba(16,40,52,.55)';gc.fillRect(-L/2+1.2,-Wd/2+1.6,L,Wd);gc.filter='none';                  // shadow on the water
   gc.fillStyle='#8a6238';gc.fillRect(-L/2,-Wd/2,L,Wd);gc.fillStyle='#a77a46';gc.fillRect(-L/2,-Wd/2,L,Wd*.45);                       // deck, lit on its upper half
   gc.strokeStyle='rgba(60,36,18,.8)';gc.lineWidth=.55;gc.beginPath();for(let x=-L/2+1.3;x<L/2;x+=1.3){gc.moveTo(x,-Wd/2);gc.lineTo(x,Wd/2)}gc.stroke(); // planks
   gc.strokeStyle='#4a2e18';gc.lineWidth=.9;gc.beginPath();gc.moveTo(-L/2,-Wd/2);gc.lineTo(L/2,-Wd/2);gc.moveTo(-L/2,Wd/2);gc.lineTo(L/2,Wd/2);gc.stroke(); // rails
   gc.fillStyle='#3a2412';for(const sx of[-1,1])for(const sy of[-1,1]){gc.beginPath();gc.arc(sx*(L/2-.6),sy*Wd/2,.95,0,7);gc.fill()}                 // posts
   gc.fillStyle='rgba(176,138,84,.7)';for(const sx of[-1,1])gc.fillRect(sx>0?L/2:-L/2-1.6,-Wd*.45,1.6,Wd*.9);                         // trodden approach
   gc.restore()}}
// sea edge: a soft pale foam line
lc.fillStyle='rgba(255,255,255,.34)';
for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(T.NAMES[w.biome[y*N+x]]!=='ocean')continue;
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<N&&ny<N&&T.NAMES[w.biome[ny*N+nx]]==='coast'){lc.fillRect((x+(dx>0?1:0))*RES-(dx?2:0),(y+(dy>0?1:0))*RES-(dy?2:0),dx?4:RES,dy?4:RES)}}}
stamp(4.5);
// ---- 2.5D: tilt the map and lift the land by its height (voxel-style projection baked once).
const TILT=.66,HGT=6.5,HMAX=HGT*1.25,GH=Math.ceil((N*TILT+HMAX+.5)*RES);
const g2=document.createElement('canvas');g2.width=GW;g2.height=GH;const g2c=g2.getContext('2d');
(function smoothHF(){const T2=new Float32Array(HF.length),R2=5;
  for(let y=0;y<GW;y++){let acc=0;const row=y*GW;for(let x=-R2;x<=R2;x++)acc+=HF[row+Math.max(0,Math.min(GW-1,x))];for(let x=0;x<GW;x++){T2[row+x]=acc/(2*R2+1);acc+=HF[row+Math.min(GW-1,x+R2+1)]-HF[row+Math.max(0,x-R2)]}}
  for(let x=0;x<GW;x++){let acc=0;for(let y=-R2;y<=R2;y++)acc+=T2[Math.max(0,Math.min(GW-1,y))*GW+x];for(let y=0;y<GW;y++){HF[y*GW+x]=acc/(2*R2+1);acc+=T2[Math.min(GW-1,y+R2+1)*GW+x]-T2[Math.max(0,y-R2)*GW+x]}}})();
{const T3=new Float32Array(PH.length),R3=1;   // plateau tops get only a light blur, then ride on the smoothed land: sheer walls instead of soft slopes
  for(let y=0;y<GW;y++){const row=y*GW;for(let x=0;x<GW;x++){let a=0;for(let k=-R3;k<=R3;k++)a+=PH[row+Math.max(0,Math.min(GW-1,x+k))];T3[row+x]=a/(2*R3+1)}}
  for(let x=0;x<GW;x++)for(let y=0;y<GW;y++){let a=0;for(let k=-R3;k<=R3;k++)a+=T3[Math.max(0,Math.min(GW-1,y+k))*GW+x];HF[y*GW+x]+=a/(2*R3+1)}}
// ---- territory: a soft colour wash from each owned place's pull (Places.influence), recomputed when a place changes hands
const TGN=N;   // one territory sample per cell (two per cell cost a second at start-up on the 192 map; the border is bilinear-smoothed anyway)
const _tgn=0,TR=new Float32Array(TGN*TGN),TGc=new Float32Array(TGN*TGN),TB=new Float32Array(TGN*TGN),TAl=new Float32Array(TGN*TGN);
const OWNER_RGB={you:[64,118,232],foe:[218,72,62],bandit:[130,70,70]};
function ownerColors(){for(const k of S.kingdoms.kingdoms)OWNER_RGB[k.id]=k.color}
function computeTerritory(){for(let gy=0;gy<TGN;gy++)for(let gx=0;gx<TGN;gx++){const x=(gx+.5)/TGN*N-.5,y=(gy+.5)/TGN*N-.5,inf=Places.influence(S.places,x,y),k=gy*TGN+gx;let tr=0,tg=0,tb=0;
  for(const o in inf.by){const c=OWNER_RGB[o]||[160,160,160];tr+=c[0]*inf.by[o];tg+=c[1]*inf.by[o];tb+=c[2]*inf.by[o]}
  const t=inf.total||1;TR[k]=tr/t;TGc[k]=tg/t;TB[k]=tb/t;const m=Math.max(0,Math.min(1,(inf.total-.35)/1.4));TAl[k]=.3*m*m*(3-2*m)}}
ownerColors();computeTerritory();
const FLAT=new Uint8Array(gc.getImageData(0,0,GW,GW).data);
function rebake(){computeTerritory();const src=FLAT,out=g2c.createImageData(GW,GH),od=new Uint8ClampedArray(GW*GH*4),off=HMAX*RES;
 const hAtPx=(px,py)=>HF[Math.min(GW-1,py)*GW+px];
 for(let px=0;px<GW;px++){
  for(let py=0;py<GW;py++){
    const y0=py*TILT-hAtPx(px,py)*HGT*RES+off,y1=(py+1<GW?(py+1)*TILT-hAtPx(px,py+1)*HGT*RES+off:y0+TILT);
    const k=(py*GW+px)*4;let r=src[k],gg=src[k+1],b=src[k+2];
    let hiG=0;   // 0 on low ground, 1 on high rock/snow: the territory wash fades there so caps stay white and rock stays brown
    {const hh=hAtPx(px,py);if(hh>.02){const sl=(hAtPx(Math.max(0,px-2),Math.max(0,py-2))-hAtPx(Math.min(GW-1,px+2),Math.min(GW-1,py+2)))*(hh>.85&&VW[py*GW+px]<.02?6:4.2),f=VW[py*GW+px]>=.02?Math.max(.5,Math.min(1.28,1+sl)):Math.max(.45,Math.min(1.34,1+sl));
      r=r*f;gg=gg*f;b=b*f;
      if(hh>1.02&&VW[py*GW+px]<.02){hiG=Math.min(1,(hh-1.02)/.35);
        // snow caps (7z-14): a noisy snow line near the top of the range, thinner on steep faces so rock shows through, bluish in the shade
        const u0=px/RES,v0=py/RES,nz=(vnoise(u0*1.3+3,v0*1.3+8)-.5)*.34+(vnoise(u0*5+1,v0*5+4)-.5)*.1,
          sn=Math.max(0,Math.min(1,(hh-1.24+nz)/.22))*(1-VW[py*GW+px]),st=Math.max(.3,Math.min(1,1.3-Math.abs(sl)*1.5)),sm=sn*sn*(3-2*sn)*st,
          lit=Math.max(0,Math.min(1,(sl+.25)/.5)),sr=204+lit*40,sg=216+lit*30,sb=234+lit*16;
        r+=(sr-r)*sm;gg+=(sg-gg)*sm;b+=(sb-b)*sm}}}
    if(!WM[py*GW+px]){const gx=Math.max(0,Math.min(TGN-1.001,(px/RES+.5)/N*TGN-.5)),gy=Math.max(0,Math.min(TGN-1.001,(py/RES+.5)/N*TGN-.5)),x0=gx|0,y0=gy|0,fx=gx-x0,fy=gy-y0,i0=y0*TGN+x0,
      w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy,ta=(TAl[i0]*w00+TAl[i0+1]*w10+TAl[i0+TGN]*w01+TAl[i0+TGN+1]*w11)*(1-.8*hiG); // soft territory colour
      if(ta>.004){const tr=TR[i0]*w00+TR[i0+1]*w10+TR[i0+TGN]*w01+TR[i0+TGN+1]*w11,tg=TGc[i0]*w00+TGc[i0+1]*w10+TGc[i0+TGN]*w01+TGc[i0+TGN+1]*w11,tb=TB[i0]*w00+TB[i0+1]*w10+TB[i0+TGN]*w01+TB[i0+TGN+1]*w11;
        r+=(tr-r)*ta;gg+=(tg-gg)*ta;b+=(tb-b)*ta}}
    const a=Math.max(0,Math.floor(y0)),z=Math.min(GH-1,Math.ceil(Math.max(y0+TILT,y1)));
    const gap=y1-y0,dropTop=gap>TILT+1.1?Math.max(0,hAtPx(px,Math.max(0,py-9))-hAtPx(px,py)):0; // positive and large: the ground drops toward the viewer, so we see a cliff face
    for(let y=a;y<=z;y++){
      const o=(y*GW+px)*4;let rr=r,g3=gg,bb=b;
      const t=Math.max(Math.max(0,Math.min(1,(gap-TILT)/(RES*.9))),Math.max(0,Math.min(1,(gap-TILT-.9)/2.4)));
      if(t>0){const d=Math.max(0,Math.min(1,(y-y0)/Math.max(1,gap))),m=.88*t;   // (no per-pixel gate: a 1 px on/off made a comb of dashes on steep faces) // cliff face: grey-brown rock, darker toward its foot, fading in smoothly with steepness
        if(CW[py*GW+px]){const B=[[170,86,58],[196,118,78],[142,70,50],[184,104,70]][Math.max(0,Math.floor((y-y0)/2.2))%4];rr=r*(1-m)+B[0]*m;g3=gg*(1-m)+B[1]*m;bb=b*(1-m)+B[2]*m;const sh=1-(.08+.26*d)*t;od[(y*GW+px)*4]=rr*sh;od[(y*GW+px)*4+1]=g3*sh;od[(y*GW+px)*4+2]=bb*sh;od[(y*GW+px)*4+3]=255;continue}  // canyon wall: banded red strata
        {const yy=dropTop*HGT*RES*3,wv=y+(vnoise(px*.12,7.3)-.5)*5+(vnoise(px*.03,3.1)-.5)*9,bi=Math.floor(wv/5.2),bf=wv/5.2-bi,bt=vnoise(px*.05+bi*13.7,bi*2.9+.5),warm=vnoise(px*.02+bi*5.1,bi+9.3)>.55?1:0,tn=bt-.5,  // layered rock: each course has its own tone, warm or cool, varying smoothly along the wall
          lg=bf<.16?.82:bf>.88?1.08:1,ck=hash(px>>1,bi+40)>.962?.78:hash((px+bi*5)>>1,bi+90)>.978?1.12:1,gn=1+(hash(px,y)-.5)*.1;  // shadowed under each ledge, lit on top, cracks and chips, grain
          let cr=146+tn*40+warm*12,cg=140+tn*36+warm*2,cb=130+tn*30-warm*8;const k2=lg*ck*gn;cr*=k2;cg*=k2;cb*=k2;
          const mo=Math.max(0,1-yy/(RES*.9+hash(px>>1,5)*RES*1.1))*(hash(px>>2,21)>.3?1:.25)*(vnoise(px*.07,bi*.9+3)>.4?1:.3);   // moss hangs from the lip in patches (the plateau's grass colour)
          rr=r*(1-m)+cr*m;g3=gg*(1-m)+cg*m;bb=b*(1-m)+cb*m;
          if(mo>0){const mm=Math.min(.85,mo)*m;rr=rr*(1-mm)+(r*.78)*mm;g3=g3*(1-mm)+(gg*.9+8)*mm;bb=bb*(1-mm)+(b*.7)*mm}
          if(yy<1.2){rr=rr*.55+r*.5;g3=g3*.55+gg*.5;bb=bb*.55+b*.5}}                                                          // grass lip right at the edge
        const sh=1-(.1+.22*d)*t;rr*=sh;g3*=sh;bb*=sh}
      od[o]=rr;od[o+1]=g3;od[o+2]=bb;od[o+3]=255}}}
 out.data.set(od);g2c.putImageData(out,0,0)}

rebake();
// height above sea at a map position (cells), smooth, used for placing everything on the tilted ground
const hAt=(x,y)=>{const fx=Math.max(0,Math.min(GW-2,x*RES)),fy=Math.max(0,Math.min(GW-2,y*RES)),x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,i=y0*GW+x0;return(HF[i]*(1-tx)+HF[i+1]*tx)*(1-ty)+(HF[i+GW]*(1-tx)+HF[i+GW+1]*tx)*ty};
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
{const PR=T.rng(w.seed*71+23),placeXY=S.places.concat(S.sites||[]),far=(x,y,d)=>!placeXY.some(p=>Math.hypot(p.x-x,p.y-y)<d),dry=(x,y)=>{const i=Math.min(N-1,Math.floor(y))*N+Math.min(N-1,Math.floor(x));return !w.river[i]&&!WM[Math.min(GW-1,Math.floor(y*RES))*GW+Math.min(GW-1,Math.floor(x*RES))]};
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
if(CANY.length){for(let i=deco.length-1;i>=0;i--){const d=deco[i];if(CD[Math.min(GW-1,Math.floor(d.y*RES))*GW+Math.min(GW-1,Math.floor(d.x*RES))]<1.2)deco.splice(i,1)}   // nothing stands in a gorge but a few fallen boulders
  const CR=T.rng(w.seed*37+3);for(const c of CANY)for(let i=4;i<c.pts.length-4;i+=7){const p=c.pts[i];deco.push({t:'rock',x:p[0]+(CR()-.5)*c.w*.5,y:p[1]+(CR()-.5)*c.w*.5,s:.35+CR()*.3})}}
if(VOLC){for(let i=deco.length-1;i>=0;i--)if(volcAt(deco[i].x,deco[i].y)<.95)deco.splice(i,1);                       // nothing grows on the cone...
  const VR=T.rng(w.seed*31+5);for(let k=0;k<14;k++){const a=VR()*6.28,r=VOLC.r*(.95+VR()*.35);deco.push({t:VR()<.6?'dead':'rock',x:VOLC.x+Math.cos(a)*r,y:VOLC.y+Math.sin(a)*r/1.08,s:.5+VR()*.4})}} // ...only charred trees and boulders at its foot
deco.sort((a,b)=>a.y-b.y);

// ---- camera
let cam={s:8,x:0,y:0};
function fit(){cv.width=innerWidth*devicePixelRatio;cv.height=innerHeight*devicePixelRatio;
  if(!cam.set){cam.s=Math.max(cv.width,cv.height)/(N*.5);cam.x=castle.x-cv.width/cam.s/2;cam.y=castle.y*TILT-cv.height/cam.s/2;cam.set=1}clamp()}
function clamp(){cam.s=Math.max(cam.s,Math.max(cv.width/N,cv.height/(N*TILT+HMAX)));cam.x=Math.max(0,Math.min(N-cv.width/cam.s,cam.x));cam.y=Math.max(-HMAX,Math.min(N*TILT-cv.height/cam.s,cam.y))}
addEventListener('resize',fit);fit();
const toWorld=(px,py)=>{const x=cam.x+px*devicePixelRatio/cam.s,Y=cam.y+py*devicePixelRatio/cam.s;// the visible ground under a screen point is the nearest surface that projects to it: scan from the front backwards (cliffs make the simple formula wobble)
  const g=yy=>yy*TILT-hAt(x,yy)*HGT;let hi=(Y+HGT*1.25)/TILT+.2,y=Y/TILT,prev=hi;
  for(let yy=hi;yy>=Y/TILT-.01;yy-=.12){const gy=g(yy);if(gy<=Y){const gp=g(prev),t=gp===gy?0:(Y-gy)/(gp-gy);y=yy+(prev-yy)*Math.max(0,Math.min(1,t));break}prev=yy}
  return{x,y}};
const toScreen=(x,y)=>[(x-cam.x)*cam.s,(y*TILT-hAt(x,y)*HGT-cam.y)*cam.s];

// ---- drawing
// ---- fog of war (game/fog.js): sight from your armies and the places you hold, drawn as a soft mist over the 2.5D ground.
// The mist is projected through the same height field as the ground picture (a heightfield painter, front to back), so it
// hugs plateaus and cliffs instead of floating flat above them. Each cell eases between hidden / remembered / in sight.
const FG=Fog.create(N),FA=new Float32Array(N*N).fill(.94),FAs=new Float32Array(N*N),FOG_A=[.94,.45,0],FS=4,FW=N*FS,FH=Math.ceil(GH/RES*FS);
const fgC=document.createElement('canvas');fgC.width=FW;fgC.height=FH;const fgx=fgC.getContext('2d'),fgI=fgx.createImageData(FW,FH);
const elevCell=(x,y)=>w.elev[Math.max(0,Math.min(N-1,Math.round(y)))*N+Math.max(0,Math.min(N-1,Math.round(x)))];
let FRUN=null;   // for every on-screen sample of the ground: its column, rows it covers, the cells around it and a mist tone (built once)
function fogRuns(){const col=[],r0=[],r1=[],ci=[],fx=[],fy=[],tone=[],ST=1/FS;
  for(let px=0;px<FW;px++){const x=(px+.5)/FS;let top=FH;
    for(let y=N-ST/2;y>0;y-=ST){const pr=Math.floor((y*TILT-hAt(x,y)*HGT+HMAX)*FS);if(pr<0)break;if(pr>=top)continue;
      const gx=Math.max(0,Math.min(N-1.001,x-.5)),gy=Math.max(0,Math.min(N-1.001,y-.5)),cx=Math.floor(gx),cy=Math.floor(gy);
      col.push(px);r0.push(pr);r1.push(Math.min(FH,top));ci.push(cy*N+cx);fx.push(gx-cx);fy.push(gy-cy);tone.push(vnoise(x*.55+3,y*.55+9)*.7+vnoise(x*1.7,y*1.7)*.3);top=pr;if(top<=0)break}}
  FRUN={n:col.length,col:Uint16Array.from(col),r0:Int16Array.from(r0),r1:Int16Array.from(r1),ci:Int32Array.from(ci),fx:Float32Array.from(fx),fy:Float32Array.from(fy),tone:Float32Array.from(tone)}}
function fogBuild(){if(!FRUN)fogRuns();
  // round the corners of the mist: two passes of a small blur over the per-cell opacity
  const tmp=fogBuild.t||(fogBuild.t=new Float32Array(N*N));FAs.set(FA);
  for(let pass=0;pass<2;pass++){const src=pass?tmp:FAs,dst=pass?FAs:tmp;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let t=0,c=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=Math.max(0,Math.min(N-1,x+dx)),Y=Math.max(0,Math.min(N-1,y+dy)),wt=(dx&&dy)?.5:(dx||dy)?.75:1;t+=src[Y*N+X]*wt;c+=wt}dst[y*N+x]=t/c}}
  const d=fgI.data,R=FRUN;d.fill(0);
  for(let i=0;i<R.n;i++){const c=R.ci[i],fx=R.fx[i],fy=R.fy[i],a=(FAs[c]*(1-fx)+FAs[c+1]*fx)*(1-fy)+(FAs[c+N]*(1-fx)+FAs[c+N+1]*fx)*fy;if(a<.01)continue;
    const t=R.tone[i],r=20+t*30,g=29+t*34,b=42+t*38,al=Math.round(a*255),px=R.col[i];
    for(let row=R.r0[i];row<R.r1[i];row++){const o=(row*FW+px)*4;d[o]=r;d[o+1]=g;d[o+2]=b;d[o+3]=al}}
  fgx.putImageData(fgI,0,0)}
// who may kill a scout (or start a fight): the same rule as contact, an enemy army that is not a caravan and not an ally
const hostileArmy=f=>f.owner==='foe'&&f.role!=='caravan'&&!(f.role==='kingdom'&&kingOf(f.kid)&&Kingdoms.statusOf(kingOf(f.kid))==='Ally');
function fogSources(){const out=[];
  for(const sc of Scouts.sight(S.scouts))out.push({x:sc.x,y:sc.y,r:Fog.radiusOf(sc.base,elevCell(sc.x,sc.y))});
  for(const p of S.places)if(p.owner==='you')out.push({x:p.x,y:p.y,r:Fog.radiusOf(Fog.SIGHT[p.kind]||8,elevCell(p.x,p.y))});
  for(const a of S.armies)if(a.owner==='you'){const cm=typeof commanderOf==='function'?commanderOf(a):null;out.push({x:a.x,y:a.y,r:Fog.radiusOf(Fog.SIGHT.army,elevCell(a.x,a.y),cm?Commanders.mods(cm).sight:1)})}
  return out}
let fogOn=(()=>{const q=/[?&]fog=([01])/.exec(location.search);if(q)return q[1]==='1';try{return localStorage.getItem('ascension-fog')==='1'}catch(e){return false}})(),fogClock=0,fogBuilt=0,fogDirty=true,fogSnap=true;
// every frame on the map: refresh sight a few times a second, ease the mist toward it, redraw it when it moved
function fogTick(rdt,force){fogClock+=rdt;
  if(force||fogClock>.15){fogClock=0;Fog.update(FG,fogSources())}
  const k=fogSnap?1:Math.min(1,rdt*5);let moving=false;
  for(let i=0;i<N*N;i++){const t=FOG_A[FG.vis[i]?2:FG.seen[i]?1:0],d=t-FA[i];if(d!==0){if(Math.abs(d)<.004)FA[i]=t;else{FA[i]+=d*k;moving=true}}}
  const now=performance.now();if(moving||fogSnap||fogDirty){if(fogSnap||now-fogBuilt>80){fogBuild();fogBuilt=now;fogDirty=moving}}
  fogSnap=false}
const seeFoe=a=>Fog.visible(FG,a.x,a.y),seePlace=p=>p.owner==='you'||Fog.explored(FG,p.x,p.y);
// ---- world atlas (owner, 2026-12-19: "how the map zooms out to the world view in the live game... I like that and want to keep it").
// Zoom out past the whole map and the tilted painted map turns into a flat political chart, as in the live game's political.js:
// paper relief, each realm's land as a tinted province with a dashed border, a banner and name for every realm seat you know,
// your armies and seen foes as dots, the unexplored world dark. A legend lists the realms (Locate zooms back in on one),
// Fit World shows the whole chart, Capital zooms in on your castle. Zoom in past the chart and you are back on the map.
let atlas=null,atlasKey='',atlasSel=null;
const AU=4,atlasCv=document.createElement('canvas');atlasCv.width=atlasCv.height=N*AU;const atx=atlasCv.getContext('2d');
const mapMinS=()=>Math.max(cv.width/N,cv.height/(N*TILT+HMAX));                                    // the smallest zoom of the painted map (it fills the screen)
function atlasArea(){const top=barY()*devicePixelRatio,bot=($('info').getBoundingClientRect().height+16)*devicePixelRatio,wide=cv.width>cv.height*1.2&&cv.width>=700*devicePixelRatio,side=wide?Math.min(300*devicePixelRatio,cv.width*.3):0;
  return{x:8*devicePixelRatio,y:top+8*devicePixelRatio,w:cv.width-side-16*devicePixelRatio,h:Math.max(60,cv.height-top-bot-(wide?16:(atlasUI.getBoundingClientRect().height||104)+14)*devicePixelRatio)}}
const atlasMinK=()=>{const A=atlasArea();return Math.min(A.w,A.h)/N*.96};
function atlasFit(){const A=atlasArea();atlas.k=atlasMinK();atlas.x=N/2-(A.x+A.w/2-cv.width/2)/atlas.k;atlas.y=N/2-(A.y+A.h/2-cv.height/2)/atlas.k}
function atlasClamp(){if(!atlas)return;atlas.k=Math.max(atlasMinK(),Math.min(mapMinS()*1.02,atlas.k));atlas.x=Math.max(-N*.1,Math.min(N*1.1,atlas.x));atlas.y=Math.max(-N*.1,Math.min(N*1.1,atlas.y))}
const atlasToScreen=(x,y)=>[(x-atlas.x)*atlas.k+cv.width/2,(y-atlas.y)*atlas.k+cv.height/2];
const atlasToWorld=(px,py)=>({x:atlas.x+(px*devicePixelRatio-cv.width/2)/atlas.k,y:atlas.y+(py*devicePixelRatio-cv.height/2)/atlas.k});
function enterAtlas(x,y,k){atlas={x,y,k};atlasClamp();atlasKey='';S.sel=null;if(scoutMode){scoutMode=false}
  info('The world atlas: every realm you know, its lands and banners. Tap a banner or a realm. Zoom in, or use Locate, to go back to the map.')}
function leaveAtlas(x,y,s){atlas=null;atlasSync();cam.s=s?Math.min(40,Math.max(mapMinS(),s)):Math.max(cv.width,cv.height)/(N*.5);clamp();
  cam.x=x-cv.width/cam.s/2;cam.y=y*TILT-hAt(Math.max(0,Math.min(N-1,x)),Math.max(0,Math.min(N-1,y)))*HGT-cv.height/cam.s/2;clamp()}
// who holds each cell, for the province fill and the dashed borders (the same soft-territory pull as the map, argmax per cell)
function atlasOwners(){const own=new Array(N*N).fill(null);for(let y=0;y<N;y++)for(let x=0;x<N;x++)own[y*N+x]=Places.ownerAt(S.places,x,y);return own}
const realmOf=o=>o==='you'?{name:'Your realm',color:OWNER_RGB.you}:kingOf(o)?{name:kingOf(o).name,color:kingOf(o).color}:o==='bandit'||o==='foe'?{name:'Outlaws',color:[120,70,60]}:{name:o,color:[160,160,160]};
function atlasBuild(){const own=atlasOwners(),img=atx.createImageData(N*AU,N*AU),D=img.data,ex=(x,y)=>!fogOn||Fog.explored(FG,x,y),pc=[216,201,160],W=N*AU;
  // per chart pixel: sea from the smooth height (round coasts, not cell steps), land tinted from its biome on paper, hill shade,
  // the realm colour from the same soft territory field as the map (stronger here), unexplored land a blank dim sheet
  for(let py=0;py<W;py++)for(let px=0;px<W;px++){const u=(px+.5)/AU-.5,v=(py+.5)/AU-.5,uw=u+(vnoise(u*1.7+11,v*1.7)-.5)*.9,vw=v+(vnoise(u*1.7,v*1.7+37)-.5)*.9,   // the same edge warp as the painted map, so biome edges are not cell steps
      cx=Math.min(N-1,Math.max(0,Math.round(uw))),cy=Math.min(N-1,Math.max(0,Math.round(vw))),k=cy*N+cx,
      e=elevAt(u,v),sea=e<w.sea,b=T.NAMES[w.biome[k]],bc=COL[b]||COL.plains,shade=1+Math.max(-.3,Math.min(.3,(elevAt(u-.7,v-.7)-e)*3)),seen=ex(cx,cy);
    let r,g,bl;
    if(sea){const d=Math.min(1,(w.sea-e)/.12);r=seen?52-d*16:30;g=seen?104-d*30:62;bl=seen?112-d*26:72}
    else if(!seen){r=pc[0]*.42*shade+20;g=pc[1]*.42*shade+20;bl=pc[2]*.42*shade+20}
    else{r=(pc[0]*.55+bc[0]*.45)*shade;g=(pc[1]*.55+bc[1]*.45)*shade;bl=(pc[2]*.55+bc[2]*.45)*shade;
      const tx=Math.max(0,Math.min(TGN-1.001,u)),ty=Math.max(0,Math.min(TGN-1.001,v)),x0=tx|0,y0=ty|0,fx=tx-x0,fy=ty-y0,i0=y0*TGN+x0,w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy,
        ta=(TAl[i0]*w00+TAl[i0+1]*w10+TAl[i0+TGN]*w01+TAl[i0+TGN+1]*w11)/.3*.55;
      if(ta>.01){r+=((TR[i0]*w00+TR[i0+1]*w10+TR[i0+TGN]*w01+TR[i0+TGN+1]*w11)-r)*ta;g+=((TGc[i0]*w00+TGc[i0+1]*w10+TGc[i0+TGN]*w01+TGc[i0+TGN+1]*w11)-g)*ta;bl+=((TB[i0]*w00+TB[i0+1]*w10+TB[i0+TGN]*w01+TB[i0+TGN+1]*w11)-bl)*ta}}
    const q=(py*W+px)*4,n=((px*7+py*13)%9)/9*8-4;D[q]=r+n;D[q+1]=g+n;D[q+2]=bl+n;D[q+3]=255}
  atx.putImageData(img,0,0);
  // rivers as fine blue lines, then dashed borders where the holder changes (only on explored land)
  atx.strokeStyle='rgba(60,120,150,.9)';atx.lineWidth=AU*.5;atx.lineCap='round';atx.lineJoin='round';atx.beginPath();   // rivers you have seen, on their smoothed course
  for(const ch of w.riverChains){const P=chainPts(ch,.35);let on=false;for(const q of P){const cx=q[0]/RES,cy=q[1]/RES,X=cx*AU,Y=cy*AU;if(ex(Math.floor(cx),Math.floor(cy))){on?atx.lineTo(X,Y):atx.moveTo(X,Y);on=true}else on=false}}atx.stroke();
  atx.filter='blur(0.7px)';atx.strokeStyle='rgba(40,28,16,.85)';atx.lineWidth=Math.max(1,AU*.35);atx.setLineDash([AU*1.2,AU*.8]);atx.beginPath();   // soft dashed borders
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=own[y*N+x];if(!ex(x,y))continue;
    if(x+1<N&&own[y*N+x+1]!==o&&ex(x+1,y)&&(o||own[y*N+x+1])){atx.moveTo((x+1)*AU,y*AU);atx.lineTo((x+1)*AU,(y+1)*AU)}
    if(y+1<N&&own[(y+1)*N+x]!==o&&ex(x,y+1)&&(o||own[(y+1)*N+x])){atx.moveTo(x*AU,(y+1)*AU);atx.lineTo((x+1)*AU,(y+1)*AU)}}
  atx.stroke();atx.setLineDash([]);atx.filter='none'}
function atlasMarks(){const out=[];
  for(const p of S.places){if(!seePlace(p)||p.kind==='den')continue;const seat=p.kind==='castle'&&p.owner==='you'&&p===S.places[0]||(p.kingdom&&kingOf(p.kingdom)&&kingOf(p.kingdom).capital&&kingOf(p.kingdom).capital.x===p.x&&kingOf(p.kingdom).capital.y===p.y);
    out.push({p,seat,label:seat?realmOf(p.owner==='you'?'you':p.kingdom).name:p.kind==='town'||p.kind==='hub'?p.name:''})}
  return out}
function drawAtlas(){atlasClamp();const k=atlas.k,dpr=devicePixelRatio;
  const g=ctx.createRadialGradient(cv.width/2,cv.height/2,0,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.7);g.addColorStop(0,'#294f56');g.addColorStop(1,'#0c202a');ctx.fillStyle=g;ctx.fillRect(0,0,cv.width,cv.height);
  const key=FG.rev+':'+fogOn+':'+S.places.map(p=>p.owner).join('');if(key!==atlasKey){atlasKey=key;atlasBuild()}
  const[x0,y0]=atlasToScreen(0,0);ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=18*dpr;ctx.fillStyle='#000';ctx.fillRect(x0,y0,N*k,N*k);ctx.restore();
  ctx.imageSmoothingEnabled=true;ctx.drawImage(atlasCv,x0,y0,N*k,N*k);
  ctx.strokeStyle='#c9a24a';ctx.lineWidth=2*dpr;ctx.strokeRect(x0,y0,N*k,N*k);
  // armies: yours always, foes only in sight
  for(const a of S.armies){if(a.owner!=='you'&&!seeFoe(a))continue;const[x,y]=atlasToScreen(a.x+.5,a.y+.5);ctx.fillStyle=a.owner==='you'?'#4f8cff':a.role==='caravan'?'#d8a640':'#d24a3a';ctx.strokeStyle='#fff';ctx.lineWidth=1.5*dpr;ctx.beginPath();ctx.arc(x,y,4*dpr,0,7);ctx.fill();ctx.stroke()}
  // places: a small keep or hut in the holder's colour; realm seats get a banner and a name plate
  const fs=Math.round(Math.max(11,Math.min(15,k/dpr*2.4))*dpr);ctx.font='600 '+fs+'px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const m of atlasMarks()){const p=m.p,[x,y]=atlasToScreen(p.x+.5,p.y+.5),m0x=x,R=realmOf(p.owner==='you'?'you':p.kingdom||p.owner),col=p.owner==='neutral'?'#b8b0a0':'rgb('+R.color.join(',')+')',sz=(m.seat?9:p.kind==='village'?4:6)*dpr;
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x+sz*.3,y+sz*.6,sz*1.1,sz*.4,0,0,7);ctx.fill();
    ctx.fillStyle=col;ctx.strokeStyle='#2a2013';ctx.lineWidth=1.5*dpr;ctx.beginPath();ctx.rect(x-sz*.7,y-sz*.9,sz*1.4,sz*1.3);ctx.fill();ctx.stroke();
    if(m.seat){ctx.beginPath();ctx.moveTo(x,y-sz*.9);ctx.lineTo(x,y-sz*2.4);ctx.stroke();ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y-sz*2.4);ctx.lineTo(x+sz*1.2,y-sz*2.05);ctx.lineTo(x,y-sz*1.7);ctx.fill();ctx.stroke()}
    if(m.label){const tw=ctx.measureText(m.label).width+10*dpr,ly=y+sz*1.4+fs*.7,x=Math.max(tw/2+2*dpr,Math.min(cv.width-tw/2-2*dpr,m0x));ctx.fillStyle=atlasSel===p.id?'rgba(90,62,20,.95)':'rgba(24,18,10,.82)';ctx.fillRect(x-tw/2,ly-fs*.65,tw,fs*1.3);ctx.strokeStyle=atlasSel===p.id?'#ffd978':'rgba(201,162,74,.8)';ctx.lineWidth=1*dpr;ctx.strokeRect(x-tw/2,ly-fs*.65,tw,fs*1.3);ctx.fillStyle='#f1e6c8';ctx.fillText(m.label,x,ly)}
    m.sx=x;m.sy=y}
  // title above the chart when there is room
  const top=atlasArea().y;if(y0-top>fs*2.2){ctx.fillStyle='#e4c889';ctx.font='bold '+Math.round(fs*1.3)+'px Georgia, serif';ctx.fillText('The Realms',cv.width/2,y0-fs*1.2)}}
function atlasTap(px,py){const sx=px*devicePixelRatio,sy=py*devicePixelRatio;let best=null,bd=26*devicePixelRatio;
  for(const m of atlasMarks()){const[x,y]=atlasToScreen(m.p.x+.5,m.p.y+.5),d=Math.hypot(x-sx,y-sy);if(d<bd){bd=d;best=m.p}}
  if(best){atlasSel=best.id;const o=best.owner==='you'?'you':best.kingdom||best.owner,R=realmOf(o),held=S.places.filter(q=>(q.owner==='you'?'you':q.kingdom||q.owner)===o).length;
    info(best.name+(best.owner==='neutral'?' (free, nobody holds it)':' ('+R.name+(o==='you'||o==='bandit'||o==='foe'?'':', holds '+held+' places')+')')+'. Tap Locate to zoom in on it.');atlasPanelSync();return}
  const wp=atlasToWorld(px,py);if(wp.x<0||wp.y<0||wp.x>=N||wp.y>=N){info('The sea. Zoom in, or tap Fit World to see every realm.');return}
  if(fogOn&&!Fog.explored(FG,wp.x,wp.y)){info('Unexplored land. Send an army or scouts to see it.');return}
  const o=Places.ownerAt(S.places,wp.x,wp.y);info(o?'Land of '+realmOf(o).name+'.':'Free land: no realm holds it.')}
// the legend and buttons (only in the atlas): realm picker + Locate, Fit World, Capital
const atlasUI=document.createElement('div');atlasUI.id='atlasUI';atlasUI.style.cssText='position:fixed;z-index:8;display:none;right:10px;padding:8px;border-radius:12px;background:rgba(32,24,14,.92);border:2px solid #c9a24a;color:#f1e6c8;font:14px system-ui;max-width:min(300px,calc(100vw - 20px));box-sizing:border-box';
atlasUI.innerHTML='<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><select id="atlasRealm" aria-label="Realms and places" style="flex:1 1 140px;min-height:40px;border-radius:8px;background:#2a2013;color:#f1e6c8;border:1px solid #c9a24a;font:14px system-ui"></select><button id="atlasLocate" style="min-height:40px;padding:6px 12px;border-radius:8px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font:600 14px system-ui">Locate</button></div><div style="display:flex;gap:6px;margin-top:6px"><button id="atlasFit" style="flex:1;min-height:40px;border-radius:8px;border:2px solid #c9a24a;background:#3a2a18;color:#fff;font:600 14px system-ui">Fit World</button><button id="atlasCap" style="flex:1;min-height:40px;border-radius:8px;border:2px solid #c9a24a;background:#3a2a18;color:#fff;font:600 14px system-ui">Capital</button></div>';
document.body.append(atlasUI);
function atlasPanelSync(){const sel=$('atlasRealm'),opts=[];
  for(const m of atlasMarks())if(m.seat||m.p.kind==='town'||m.p.kind==='hub')opts.push([m.p.id,(m.seat?'\u2691 ':'')+(m.label||m.p.name)]);
  for(const k of S.kingdoms.kingdoms)if(!k.met)opts.push(['',k.fallen?'A fallen kingdom':'An unknown kingdom']);
  const html=opts.map(([v,t])=>'<option value="'+v+'"'+(v===''?' disabled':'')+(v&&v===atlasSel?' selected':'')+'>'+t.replace(/</g,'&lt;')+'</option>').join('');if(sel.innerHTML!==html)sel.innerHTML=html;if(!atlasSel&&opts[0])atlasSel=opts[0][0]}
$('atlasRealm').addEventListener('change',e=>{atlasSel=e.target.value;const p=S.places.find(q=>q.id===atlasSel);if(p){atlas.x=p.x+.5;atlas.y=p.y+.5;atlasClamp()}});
$('atlasLocate').addEventListener('click',()=>{const p=S.places.find(q=>q.id===atlasSel)||S.places[0];leaveAtlas(p.x+.5,p.y+.5,null);info(p.name+'.')});
$('atlasFit').addEventListener('click',()=>{if(atlas)atlasFit()});
$('atlasCap').addEventListener('click',()=>{const c=S.places[0];leaveAtlas(c.x+.5,c.y+.5,null);info('Your castle.')});
function atlasSync(){const on=!!atlas;atlasUI.style.display=on?'block':'none';if(!on)return;
  const wide=innerWidth>innerHeight*1.2&&innerWidth>=700;   // wide screens: legend top right beside the chart; phones: a strip above the info bar
  if(wide){atlasUI.style.top=(barY()+8)+'px';atlasUI.style.bottom='';atlasUI.style.left='';atlasUI.style.width=''}else{atlasUI.style.top='';atlasUI.style.bottom=($('info').getBoundingClientRect().height+18)+'px';atlasUI.style.left='10px';atlasUI.style.width='calc(100vw - 20px)';atlasUI.style.maxWidth='none'}
  atlasPanelSync()}

// water glints (7z-7): little star sparkles that twinkle on the sea, lakes and rivers. Sampled once from the baked water mask and
// the smoothed river courses; each one flashes briefly on its own rhythm (a sharp power of a sine), so the water never twinkles in step.
let GLINTS=null;
function buildGlints(){const G=[],R=T.rng(w.seed*53+11);
  for(let n=0;n<40000&&G.length<4000;n++){const px=Math.floor(R()*GW),py=Math.floor(R()*GW);if(WM[py*GW+px])G.push({x:(px+.5)/RES,y:(py+.5)/RES,h:0,ph:R(),sp:.35+R()*.5,s:.7+R()*.6})}
  for(const ch of w.riverChains){const P=chainPts(ch,.35);for(let i=0;i<P.length;i+=4){const x=P[i][0]/RES+(R()-.5)*.6,y=P[i][1]/RES+(R()-.5)*.6;G.push({x,y,h:hAt(x,y),ph:R(),sp:.5+R()*.6,s:.55+R()*.4})}}
  return G}
// ---- 7z-10 waterfalls and rock stairs on the sheer plateau walls (live-drawn, few, hidden by the mist like the glints)
let FALLS=null;
function buildFalls(){const F=[],ST=[],R=T.rng(w.seed*61+17),ph=(x,y)=>PH[Math.min(GW-1,Math.max(0,Math.floor(y*RES)))*GW+Math.min(GW-1,Math.max(0,Math.floor(x*RES)))];
  const avoid=S.places.concat(S.sites||[],S.nodes||[]);
  const clear=(x,y,d)=>!avoid.some(p=>Math.hypot(p.x-x,p.y-y)<d)&&!(VOLC&&volcAt(x,y)<1.6)&&!(CANY.length&&CD[Math.min(GW-1,Math.floor(y*RES))*GW+Math.min(GW-1,Math.floor(x*RES))]<1.6);
  const C=[];   // sheer south-facing walls: a high top, a dry foot two cells lower, wall at least 3 cells wide
  for(let y=3;y<N-5;y++)for(let x=3;x<N-3;x++){const cx=x+.5,cy=y+.5;if(ph(cx,cy)<.2||ph(cx-1,cy)<.2||ph(cx+1,cy)<.2||ph(cx,cy+1.8)>.03||ph(cx-1,cy+1.8)>.03||ph(cx+1,cy+1.8)>.03)continue;
    let ry=cy;while(ry<cy+2&&ph(cx,ry)>.2)ry+=.05;let fy=ry;while(fy<cy+3&&ph(cx,fy)>.01)fy+=.05;if(fy-ry>1.6||fy-ry<.1)continue;
    if(w.river[Math.min(N-1,Math.floor(fy+.5))*N+x]||WM[Math.min(GW-1,Math.floor((fy+.4)*RES))*GW+Math.floor(cx*RES)])continue;
    let wd=99,wx=0,wy=0;for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=N||Y>=N)continue;if(w.river[Y*N+X]||T.NAMES[w.biome[Y*N+X]]==='ocean'){const d=Math.hypot(i,j);if(d<wd){wd=d;wx=X+.5;wy=Y+.5}}}
    C.push({x:cx,rim:ry,foot:fy,wd,wx,wy,hh:hAt(cx,ry)-hAt(cx,fy)})}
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
  for(const g of GLINTS){const a=Math.pow(Math.max(0,Math.sin(tm*g.sp*2+g.ph*6.283)),10);if(a<.06)continue;
    const x=(g.x-cam.x)*cam.s,y=(g.y*TILT-g.h*HGT-cam.y)*cam.s;if(x<-8||y<-8||x>cv.width+8||y>cv.height+8)continue;
    const r=sz*g.s*(.6+.4*a);ctx.strokeStyle='rgba(255,255,250,'+(a*.9).toFixed(3)+')';ctx.lineWidth=Math.max(1,r*.28);ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r*.7);ctx.lineTo(x,y+r*.7);ctx.stroke()}
  ctx.restore()}
function draw(){
  if(atlas){drawAtlas();return}
  ctx.fillStyle='#1b1a14';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(g2,0,0,GW,GH,-cam.x*cam.s,(-HMAX-cam.y)*cam.s,N*cam.s,GH/RES*cam.s);
  const u=cam.s;
  {const gr=ctx.createRadialGradient(cv.width/2,cv.height/2,Math.min(cv.width,cv.height)*.35,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.75);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(10,14,20,.38)');ctx.fillStyle=gr;ctx.fillRect(0,0,cv.width,cv.height)}
  drawGlints(u);drawFalls(u);
  for(const d of deco){const[x,y]=toScreen(d.x,d.y);if(x<-30||y<-30||x>cv.width+30||y>cv.height+30)continue;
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
  for(const r of S.ruins||[]){if(!Fog.explored(FG,r.x,r.y))continue;const[x,y]=toScreen(r.x+.5,r.y+.5);ctx.fillStyle='rgba(60,45,35,.55)';for(const[dx,dy,s2]of[[-.5,0,.5],[.3,.2,.4],[.0,-.3,.35]]){ctx.beginPath();ctx.ellipse(x+dx*u,y+dy*u,u*s2,u*s2*.5,0,0,7);ctx.fill()}}
  if(VOLC){const[vx,vy]=toScreen(VOLC.x,VOLC.y);if(vx>-u*8&&vy>-u*12&&vx<cv.width+u*8&&vy<cv.height+u*6){const tm=performance.now()/1000,pl=.75+.25*Math.sin(tm*2.1)+.08*Math.sin(tm*7.3);
    const g=ctx.createRadialGradient(vx,vy,0,vx,vy,u*2.4);g.addColorStop(0,'rgba(255,170,70,'+(.55*pl).toFixed(3)+')');g.addColorStop(.5,'rgba(255,90,30,'+(.22*pl).toFixed(3)+')');g.addColorStop(1,'rgba(255,60,20,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(vx,vy,u*2.4,u*1.6,0,0,7);ctx.fill();                                         // the crater glows and flickers
    for(let i=0;i<9;i++){const p=(tm*.07+i/9)%1,x=vx+p*u*1.8+Math.sin(tm*.6+i*2.3)*u*.25*p,y=vy-u*.3-p*u*5.5,r=u*(.35+p*1.3);   // smoke rises and drifts east
      ctx.fillStyle='rgba('+(46+p*120|0)+','+(40+p*116|0)+','+(40+p*112|0)+','+((1-p)*Math.min(1,p*6)*.62).toFixed(3)+')';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}}}
  {const q=ctx.imageSmoothingQuality,k=cam.s/FS,sx=Math.max(0,Math.floor(cam.x*FS)),sy=Math.max(0,Math.floor((HMAX+cam.y)*FS)),sw=Math.min(FW-sx,Math.ceil(cv.width/k)+2),sh=Math.min(FH-sy,Math.ceil(cv.height/k)+2);
   ctx.imageSmoothingQuality='low';if(fogOn&&sw>0&&sh>0)ctx.drawImage(fgC,sx,sy,sw,sh,sx*k-cam.x*cam.s,sy*k-(HMAX+cam.y)*cam.s,sw*k,sh*k);ctx.imageSmoothingQuality=q}   // the mist (only the part on screen)
  for(const p of S.places){if(!seePlace(p))continue;const[x,y]=toScreen(p.x+.5,p.y+.5);drawPlace(p,x,y,u)}
  for(const r of S.sites||[]){if(!Fog.explored(FG,r.x,r.y))continue;const[x,y]=toScreen(r.x+.5,r.y+.5);if(x<-80||y<-80||x>cv.width+80||y>cv.height+80)continue;drawRuin(r,x,y,u)}
  for(const r of S.nodes||[]){if(!Fog.explored(FG,r.x,r.y))continue;const[x,y]=toScreen(r.x+.5,r.y+.5);if(x<-90||y<-90||x>cv.width+90||y>cv.height+90)continue;drawNode(r,x,y,u)}
  // planned path as a big translucent arrow
  for(const a of S.armies)if(a.owner==='you'&&a.path&&a.prog&&!a.prog.done)arrow(a);
  if(S.sel&&S.sel.pts)arrowPts(S.sel.pts);
  for(const a of S.armies){if(a.owner==='foe'&&!seeFoe(a))continue;const[x,y]=toScreen(a.x+.5,a.y+.5);squad(a,x,y,u)}
  for(const sc of S.scouts.list){const[x,y]=toScreen(sc.x+.5,sc.y+.5),r=Math.max(7,u*.55);           // scouts: a small rider disc with a spyglass flag and the way they are heading
    if(sc.path&&sc.prog&&!sc.prog.done){const e=sc.phase==='out'?sc.to:(S.armies.find(a=>a.id===sc.army)||sc);const[ex,ey]=toScreen(e.x+.5,e.y+.5);ctx.save();ctx.setLineDash([u*.3,u*.3]);ctx.strokeStyle='rgba(255,236,170,.7)';ctx.lineWidth=Math.max(1.5,u*.08);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();ctx.restore()}
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(x+r*.4,y+r*.5,r*1.1,r*.4,0,0,7);ctx.fill();
    ctx.fillStyle='#3a73d6';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y-r*.3,r,0,7);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#4a3420';ctx.lineWidth=Math.max(1.5,r*.15);ctx.beginPath();ctx.moveTo(x+r*.6,y-r*.3);ctx.lineTo(x+r*.6,y-r*2.2);ctx.stroke();
    ctx.fillStyle='#ffd978';ctx.beginPath();ctx.moveTo(x+r*.6,y-r*2.2);ctx.lineTo(x+r*1.6,y-r*1.9);ctx.lineTo(x+r*.6,y-r*1.6);ctx.fill();
    ctx.font='bold '+Math.round(r*1.1)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('\u{1F52D}',x,y-r*.25)}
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
  ctx.font='bold '+(U*.8)+'px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.fillStyle='#fff';ctx.strokeText(r.name,x,y+U*1.9);ctx.fillText(r.name,x,y+U*1.9);
  ctx.font='bold '+(U*.62)+'px system-ui';const t2=r.searched?'searched':'unsearched · park an army here';ctx.strokeText(t2,x,y+U*2.65);ctx.fillStyle=r.searched?'#bdb7a8':'#ffe9b0';ctx.fillText(t2,x,y+U*2.65)}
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
  ctx.fillStyle='#fff';ctx.font='bold '+(u*.8)+'px system-ui';ctx.textAlign='center';ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=3;ctx.strokeText(p.name,x,y+u*2.5);ctx.fillText(p.name,x,y+u*2.5);
  // owner flag dot and garrison strength under the name
  const oc=OWNER_RGB[p.owner]&&p.kingdom?'rgb('+OWNER_RGB[p.owner].join(',')+')':p.owner==='you'?'#3a73d6':p.owner==='foe'?'#c63a34':p.owner==='bandit'?'#7a3a3a':p.kind==='den'?'#4f7a3a':'#9a9a9a';ctx.font='bold '+(u*.62)+'px system-ui';ctx.lineWidth=3;
  const g=Math.round(p.garrison),t2=p.kind==='den'?(g>=1?'pack '+g+(Discoveries.refillSeconds(p)>0?' · recovering':'')+' · tier '+p.tier:'cleared · ready in '+fmtTime(Math.max(1,Discoveries.refillSeconds(p)))):(p.unrest>0?'unrest · ':'')+'garrison '+g,tw=ctx.measureText(t2).width;ctx.strokeText(t2,x+u*.4,y+u*3.3);ctx.fillStyle='#ffe9b0';ctx.fillText(t2,x+u*.4,y+u*3.3);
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
  let drew=true;
  // back row first so front soldiers overlap them
  for(let i=n-1;i>=0;i--){const c=i%cols,r=Math.floor(i/cols),fx=x+(c-(cols-1)/2)*u*.62+(r?u*.3:0),fy=y+(r-.5)*u*.75;
    drew=Sprites.draw(ctx,'infantry',team,hd.x,hd.y,moving?'run':'idle',S.time+i*.37,fx,fy,size,1)&&drew}
  if(!drew){ctx.fillStyle=col;for(let i=0;i<n;i++){ctx.beginPath();ctx.arc(x+(i%cols-2)*u*.5,y+(Math.floor(i/cols)-.5)*u*.5,u*.18,0,7);ctx.fill()}}
  ctx.beginPath();ctx.arc(x,y-u*1.9,u*.62,0,7);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold '+(u*.6)+'px system-ui';ctx.textAlign='center';ctx.fillText(a.count,x,y-u*1.7);
  if(a.role==='patrol'){ctx.font=(u*.8)+'px system-ui';ctx.fillText('\u2694',x+u*.95,y-u*2.3)}
  if(S.selected===a.id){ctx.strokeStyle='#ffd978';ctx.lineWidth=3;ctx.strokeRect(x-u*2,y-u*1.1,u*4,u*2)}
  if(a.slow>0){ctx.fillStyle='#ffd978';ctx.font='bold '+(u*.6)+'px system-ui';ctx.fillText('slowed',x,y+u*1.6)}
  else if(a.role==='kingdom'&&a.lordName){const lab=RivalLords.firstName(a.lordName);ctx.font='bold '+Math.max(12,u*.62)+'px system-ui';ctx.strokeStyle='rgba(0,0,0,.75)';ctx.lineWidth=3;ctx.strokeText(lab,x,y+u*1.6);ctx.fillStyle='#ffd9c9';ctx.fillText(lab,x,y+u*1.6)}
  else if(team==='you'&&S.armies.filter(z=>z.owner==='you').length>1){const cm=commanderOf(a),lab=ArmyManage.cleanName(a.name)||(cm?cm.name.split(' ')[0]:'no commander');ctx.font='bold '+Math.max(10,u*.5)+'px system-ui';ctx.strokeStyle='rgba(0,0,0,.75)';ctx.lineWidth=3;ctx.strokeText(lab,x,y+u*1.6);ctx.fillStyle=cm?'#dfe9ff':'#ffb3a0';ctx.fillText(lab,x,y+u*1.6)}}
function arrow(a){const pts=[{x:a.x,y:a.y}];for(let i=a.prog.seg+1;i<a.path.length;i++)pts.push(a.path[i]);arrowPts(pts)}
function arrowPts(pts){if(pts.length<2)return;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(150,190,255,.65)';ctx.lineWidth=cam.s*.55;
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
  if(a&&Math.hypot(wp.x-a.x,wp.y-a.y)<Math.max(2.2,40/cam.s*devicePixelRatio))drag={mode:'draw',pts:[{x:a.x,y:a.y}],moved:0};
  else drag={mode:'pan',x:e.clientX,y:e.clientY,moved:0,start:wp}});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
  if(pinch&&ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoom(pinch.s*d/pinch.d,(a.x+b.x)/2,(a.y+b.y)/2);return}
  if(!drag)return;
  if(drag.mode==='pan'&&atlas){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);atlas.x-=dx*devicePixelRatio/atlas.k;atlas.y-=dy*devicePixelRatio/atlas.k;atlasClamp();drag.x=e.clientX;drag.y=e.clientY;return}
  if(drag.mode==='pan'){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);cam.x-=dx*devicePixelRatio/cam.s;cam.y-=dy*devicePixelRatio/cam.s;clamp();drag.x=e.clientX;drag.y=e.clientY}
  else{const wp=toWorld(e.clientX,e.clientY),l=drag.pts[drag.pts.length-1];if(Math.hypot(wp.x-l.x,wp.y-l.y)>.5){drag.pts.push({x:wp.x,y:wp.y});drag.moved+=1;S.sel={pts:drag.pts}}}});
cv.addEventListener('pointerup',e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!drag)return;const d=drag;drag=null;
  if(d.mode==='draw'&&d.moved>3){S.sel=null;drawnPath(d.pts);return}
  S.sel=null;if(d.mode==='pan'&&d.moved<8){if(atlas)atlasTap(d.sx,d.sy);else if(d.start)tap(d.start)}});
cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);drag=null;pinch=null});
cv.addEventListener('wheel',e=>{e.preventDefault();zoom((atlas?atlas.k:cam.s)*(e.deltaY<0?1.12:.89),e.clientX,e.clientY)},{passive:false});
function zoom(s,px,py){
  if(atlas){const b=atlasToWorld(px,py);if(s>mapMinS()*1.02){leaveAtlas(atlas.x,atlas.y,s);return}atlas.k=Math.max(atlasMinK(),s);const a2=atlasToWorld(px,py);atlas.x+=b.x-a2.x;atlas.y+=b.y-a2.y;atlasClamp();return}
  if(s<mapMinS()*.98&&!inside&&!battle&&!offer&&!contact){const c=toWorld(cv.width/2/devicePixelRatio,cv.height/2/devicePixelRatio);enterAtlas(c.x,c.y,mapMinS());return}   // zoomed out past the whole map: the world atlas
  const before=toWorld(px,py);cam.s=Math.min(40,s);const after=toWorld(px,py);cam.x+=before.x-after.x;cam.y+=(before.y-after.y)*TILT;clamp()}
// dens and ruins that have been seen: what the player may tap to read about
function poiAt(wp){const hit=(o,r)=>Math.hypot(wp.x-o.x,wp.y-o.y)<r&&Fog.explored(FG,o.x,o.y);return S.places.find(pl=>pl.kind==='den'&&hit(pl,2.6))||(S.sites||[]).find(r=>hit(r,2.4))||(S.nodes||[]).find(r=>hit(r,2.6))||null}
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
  info(Scouts.SIZE+' riders gallop out. They see far through the mist, turn round at the spot and ride back to the army. An enemy army that catches them kills them.');return true}
function tap(wp){if(scoutMode){const a=army();if(a){sendScout(a,wp);return}scoutMode=false;scoutSync()}
const hit=S.armies.find(a=>a.owner==='you'&&Math.hypot(wp.x-a.x,wp.y-a.y)<2.4);
  if(hit){S.selected=hit.id;info('Army selected: '+hit.count+' soldiers'+(commanderOf(hit)?' led by '+commanderOf(hit).name+' (level '+commanderOf(hit).level+', '+commanderOf(hit).rarity+')':' with NO commander: hire one at a Tavern')+'. Tap the map to send it, tap an enemy army to attack it, or drag from it to draw a route.');return}
  const ph=S.places.find(pl=>pl.owner==='you'&&Math.hypot(wp.x-pl.x,wp.y-pl.y)<2.4);if(ph){enterPlace(ph);return}
  const poi=poiAt(wp);if(poi&&!army()){info(poiText(poi));return}
  {const rp=S.places.find(pl=>pl.kingdom&&Math.hypot(wp.x-pl.x,wp.y-pl.y)<2.4&&seePlace(pl));if(rp&&!army()){info(rivalText(rp));return}}
  const a=army();if(!a){info('Tap your blue army first.');return}
  if(poi){order(a,{x:poi.x,y:poi.y});return}
  const foeHit=S.armies.find(f=>f.owner==='foe'&&seeFoe(f)&&Math.hypot(wp.x-f.x,wp.y-f.y)<2.4);
  if(foeHit){engage(a,foeHit);return}
  order(a,{x:Math.round(wp.x),y:Math.round(wp.y)})}
function nearFoe(a,d){return S.armies.some(f=>f.owner==='foe'&&Math.hypot(f.x-a.x,f.y-a.y)<d)}
function engage(a,foe){a.attack=foe.id;const r=cmds.dispatch({type:'move',army:a.id,to:{x:foe.x,y:foe.y},chase:true},{tick:Math.floor(S.time)});
  if(!r.ok){a.attack=null;info('Cannot reach that army: '+r.reason+'.');return}info('Attacking the '+describeFoe(foe).replace(/ \(.*/,'')+'. Your army will engage it on contact.')}
function order(a,to){if(a.owner==='you'&&!commanderOf(a)){info('This army has no commander. Hire one at a Tavern and assign them first.');return}a.rush=false;if(nearFoe(a,3.5)&&!a.attack)a.slow=5;else if(a.attack)a.attack=null;const r=cmds.dispatch({type:'move',army:a.id,to},{tick:Math.floor(S.time)});
  if(!r.ok){info('Order refused: '+r.reason+'.');return}report(a)}
function drawnPath(pts){const a=army();if(!a)return;if(nearFoe(a,3.5))a.slow=5;a.attack=null;
  // use the drawn line where it is walkable, otherwise route to where the finger ended
  const cells=[];for(const p of pts){const c={x:Math.round(p.x),y:Math.round(p.y)};if(T.cellSpeed(w,c.x,c.y)<=0){order(a,{x:c.x,y:c.y});return}cells.push(p)}
  const path=[{x:a.x,y:a.y},...cells.filter((_,i)=>i%2===0),pts[pts.length-1]];
  const r=cmds.dispatch({type:'move',army:a.id,path},{tick:Math.floor(S.time)});if(!r.ok){info('Order refused: '+r.reason+'.');return}report(a)}
function report(a){const sp=a.owner==='you'&&commanderOf(a)?Commanders.mods(commanderOf(a)).speed:1,t=T.travelTime(w,a.path,BASE*sp,ROAD),parts=Object.entries(t.byTerrain).sort((x,y)=>y[1]-x[1]).slice(0,4).map(([k,v])=>k+' '+Math.round(v/t.seconds*100)+'%').join(', '),sec=Math.max(1,Math.round(t.seconds)),on=roadShare(a.path);
  info('Marching. Arrives in about '+(sec>=60?Math.floor(sec/60)+' min '+String(sec%60).padStart(2,'0')+' s':sec+' s')+'. Time by terrain: '+parts+'.'+(on>.1?' '+Math.round(on*100)+'% of the way is on a trail (faster).':''))}
// the share of a route that runs over trail cells
function roadShare(path){let n=0,r=0;for(let i=1;i<path.length;i++){const A=path[i-1],B=path[i],st=Math.max(1,Math.ceil(Math.hypot(B.x-A.x,B.y-A.y)*4));for(let k=0;k<st;k++){const f=(k+.5)/st,x=Math.round(A.x+(B.x-A.x)*f),y=Math.round(A.y+(B.y-A.y)*f);n++;if(ROAD[y*N+x])r++}}return n?r/n:0}
function info(t){$('info').textContent=t}

// ---- time, movement, the foe, and contact options with a 10-second window
let contact=null,last=performance.now();
function frame(now){ctSync();if(atlas&&(battle||inside||offer||contact))leaveAtlas(atlas.x,atlas.y,null);clamp();syncFit();miniSync(now);scoutSync();atlasSync();const dt=Math.max(0,Math.min(.1,(now-last)/1000))*S.speed;last=now;S.time+=dt;
  if(!battle)Places.tick(S.places,dt);
  if(!(contact||offer||battle)&&S.scouts.list.length)for(const e of Scouts.tick(S.scouts,{T,w,armies:S.armies,hostile:hostileArmy,base:BASE},dt)){
    if(e.type==='turned')info('Your scouts reached the spot and are riding back.');
    else if(e.type==='back')toast('Scouts are back with their army','\u{1F52D}');
    else if(e.type==='killed')toast('Your scouts were caught and killed ('+Scouts.SIZE+' riders lost)','\u{1F480}');
    else if(e.type==='lost')toast('Your scouts lost their army and scattered','\u{1F52D}')}
  if(typeof K!=='undefined'){K.fielded=S.armies.filter(a=>a.owner==='you').reduce((n,a)=>n+a.count*(commanderOf(a)?Commanders.mods(commanderOf(a)).upkeep:1),0);econTick(dt);K.res.gold+=Kingdoms.allyIncome(S.kingdoms)*dt;nodeTick(dt);
    for(const pl of S.places)syncPool(pl);K.soldiers=S.places.filter(pl=>pl.owner==='you'&&!isCastle(pl)&&pl.kind!=='camp').reduce((n,pl)=>n+poolSum(poolOf(pl)),0); // troops at held places are soldiers too (upkeep)
    for(const cm of K.commanders||[])if(cm.army&&!S.armies.some(z=>z.id===cm.army))cm.army=null;   // a commander whose army was destroyed is free again
    }
  // an army that stops beside an unsearched ruin searches it once
  for(const me0 of S.armies.filter(a=>a.owner==='you')){if(!(!me0.path||(me0.prog&&me0.prog.done)))continue;const ru=Discoveries.ruinNear(S.sites||[],me0.x,me0.y);
    if(ru&&!inFight(me0)){const loot=Discoveries.searchRuin(ru),got=grantLoot(loot);info('Your army searches the '+ru.name+' and finds '+got+'.');toast('Searched the '+ru.name+': '+got,'🏺')}}
  // an army that stops beside a place it does not own has to beat the garrison
  for(const me0 of S.armies.filter(a=>a.owner==='you')){                    // every one of your armies: stopping beside a place you do not own starts its fight
   if(!contact&&!offer&&!battle&&S.time>(S.coolUntil||0)&&S.time>2&&(!me0.path||(me0.prog&&me0.prog.done))){
     const pl=S.places.find(q=>q.owner!=='you'&&Math.hypot(q.x-me0.x,q.y-me0.y)<2.8);
     if(pl&&pl.garrison>=1){me0.attack=null;offerBattle(me0,{id:'garrison-'+pl.id,owner:'foe',x:pl.x,y:pl.y,count:Math.max(10,Math.round(pl.garrison)),place:pl,path:null})}}}
  if(S.time>2)Life.tick(lifeEnv(),S.life,dt,!!(contact||offer||battle));
  if(S.time>2){Kingdoms.tick(kingEnv(),S.kingdoms,dt,!!(contact||offer||battle));if(rebakeSoon&&!battle&&!inside){rebakeSoon=false;rebake()}}
  for(const a of S.armies){if(a.owner==='foe'&&!a.role&&(!a.path||a.prog.done)&&!contact){const to=Math.random()<.5?{x:S.places[0].x+3,y:S.places[0].y+2}:{x:S.places[1].x,y:S.places[1].y};
      const p=T.findPath(w,{x:a.x,y:a.y},to);if(p){a.path=p;a.path[0]={x:a.x,y:a.y};a.prog={seg:0,f:0}}}
    if(a.path&&a.prog&&!a.prog.done&&!(contact||offer||battle)){const px=a.x,py=a.y,r=T.advance(w,a.path,a.prog,dt,BASE*(a.owner==='foe'?(a.speed||.8):1)*(a.slow>0?.55:1)*(a.rush?2.2:1)*(a.owner==='you'&&typeof commanderOf==='function'&&commanderOf(a)?Commanders.mods(commanderOf(a)).speed:1),ROAD);a.prog=r;if(r.done)a.rush=false;a.x=r.x;a.y=r.y;if(Math.hypot(a.x-px,a.y-py)>1e-4)a.heading={x:a.x-px,y:a.y-py}}
    if(a.slow>0)a.slow=Math.max(0,a.slow-dt)}
  // an attack order: keep heading for the enemy (it moves too), and fight on contact without asking
  // an army never rests inside water: if its position rounds into a river or the sea, step it to dry land
  for(const a of S.armies){if(T.cellSpeed(w,Math.round(a.x),Math.round(a.y))<=0){const n=T.nearestWalkable(w,a);if(n){a.x=n.x;a.y=n.y;if(a.path)a.path[a.prog.seg]={x:a.x,y:a.y}}}}
  for(const hunter of S.armies.filter(a=>a.owner==='you'&&a.attack)){const prey=S.armies.find(f=>f.id===hunter.attack);
  if(!prey){hunter.attack=null;continue}
  if(!offer&&!battle){hunter.rep=(hunter.rep||0)+dt;if(hunter.rep>1){hunter.rep=0;const p=T.findPath(w,{x:hunter.x,y:hunter.y},{x:prey.x,y:prey.y},undefined,{snapTo:true});if(p){hunter.path=p;hunter.path[0]={x:hunter.x,y:hunter.y};hunter.prog={seg:0,f:0}}}
    if(Math.hypot(hunter.x-prey.x,hunter.y-prey.y)<2.6){hunter.attack=null;hunter.path=null;offerBattle(hunter,prey)}}}
  let me=null,foe=null;for(const a of S.armies)if(a.owner==='you')for(const f of S.armies)if(f.owner==='foe'&&f.role!=='caravan'&&!(f.role==='kingdom'&&kingOf(f.kid)&&Kingdoms.statusOf(kingOf(f.kid))==='Ally')&&!me&&Math.hypot(a.x-f.x,a.y-f.y)<2.6){me=a;foe=f}  // the first of your armies an enemy army reaches
  if(me&&foe&&!contact&&!offer&&!battle&&S.time>(S.coolUntil||0)&&Math.hypot(me.x-foe.x,me.y-foe.y)<2.6&&S.time>2)startContact(me,foe);
  if(contact){contact.left-=dt/Math.max(S.speed,1)*(S.speed?1:0);$('ctime').textContent=Math.max(0,Math.ceil(contact.left))+' s';if(contact.left<=0)resolveContact(null)}
  if(offer){offer.left-=dt/Math.max(S.speed,1);$('ctime').textContent=Math.max(0,Math.ceil(offer.left))+' s';if(offer.left<=0)endOffer(false)}
  if(battle&&battle.view){Squads.step(battle,Math.min(.1,(now-(frame.l||now))/1000)*(battle.slow?.3:1));if(battle.over)finishBattle()}
  frame.l=now;
  if(!battle&&!inside&&typeof fogTick==='function')fogTick(Math.min(.1,Math.max(0,(now-(frame.f||now))/1000)));frame.f=now;
  if(battle&&battle.view)drawBattle(battle);else if(inside)drawInside();else draw();requestAnimationFrame(frame)}
function describeFoe(f){if(f.role==='kingdom'){const k=kingOf(f.kid);return(f.lordName?f.lordName+' \u00b7 ':'')+(k?k.name:'Rival')+' army ('+f.count+')'}return Life.describe(f)}
function startContact(me,foe){contact={left:10,me,foe,cool:0};$('cmsg').textContent=''+describeFoe(foe)+' is in reach. What do you do?';$('contact').style.display='block'}
function resolveContact(choice){const c=contact;$('contact').style.display='none';
  if(choice==='attack')offerBattle(c.me,c.foe);
  else if(choice==='withdraw'){const h=homeBase(c.me);if(h){info('You pull back toward '+(isCastle(h)?'the castle':h.name)+'.');order(c.me,{x:h.x+4,y:h.y+3})}else{info('You have no place to fall back to. You hold position.');c.me.path=null}}
  else if(choice==='hold'){info('You hold position.');c.me.path=null}
  else info('No decision made. The armies move past each other.');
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
function offerBattle(me,foe){offer={me,foe,left:10};{const kv=foe.role==='kingdom'?kingOf(foe.kid):foe.place&&foe.place.kingdom?kingOf(foe.place.kingdom):null;if(kv&&me.owner==='you'){breakPact(kv);const was=Kingdoms.statusOf(kv);Kingdoms.hostile(kv,Kingdoms.ATTACK_HIT);kv.met=true;if(was!=='War')toast('You attacked '+kv.name+': relations fall to '+kv.relation+(Kingdoms.statusOf(kv)==='War'?' (war)':''),'\u{1F4DC}')}}const el=$('contact');el.style.display='block';$('cmsg').textContent='Battle begins! Enter it to command your squads, or it will simulate itself.';
  el.querySelector('div:nth-child(2)').textContent='';el.querySelectorAll('button').forEach(b=>{b.style.display=b.dataset.c==='enter'?'':'none'});
  if(!el.querySelector('[data-c=enter]')){const b=document.createElement('button');b.dataset.c='enter';b.textContent='Enter battle';el.append(b)}else el.querySelector('[data-c=enter]').style.display=''}
function endOffer(enter){const el=$('contact');el.style.display='none';el.querySelectorAll('button').forEach(b=>{b.style.display=b.dataset.c==='enter'||b.dataset.c==='auto'?'none':''});
  const o=offer;offer=null;if(o.defend){startDefence(o,enter);return}battle=o.foe.place?Squads.create(lineup(o.me,'you'),lineup(o.foe,'foe'),undefined,siegeLayout(o.foe.place),(o.foe.place.kind!=='camp'&&o.foe.place.kind!=='den')?{mode:'engage',siege:true,attacker:'you',auto:enter?['foe']:['foe','you']}:{mode:'engage'}):Squads.create(lineup(o.me,'you'),lineup(o.foe,'foe'),FIELD,undefined,Object.assign({},FIELD_OPTS,{mode:'engage'}));battle.me=o.me;battle.foe=o.foe;battle.view=enter;battle.sel=null;battle.biome=T.NAMES[w.biome[Math.round(o.me.y)*N+Math.round(o.me.x)]];battle.site=o.foe.place?o.foe.place.kind:null;if(battle.site&&cityOf(o.foe.place)){battle.roads=organic(o.foe.place,false).roads;if(enter&&battle.siege)info('Siege of '+o.foe.place.name+': place your squads, then select one and tap the gate or a wall to batter it. Archers can shoot the defenders on the walls.')}if(!battle.site){setupField(battle,o.me,o.foe);fitBattle(battle,false);if(enter)info('Drag the ground to look around · pinch or wheel to zoom · ⤢ whole field')}else{const fs=battle.squads.filter(q=>q.side==='foe'&&!q.onWall),hall=(battle.blocks||[]).find(r=>r.t==='keep');fs.forEach((q,i)=>{const tx=hall?hall.x-3.2:28,ty=(hall?hall.y+hall.h/2:12)+(i-(fs.length-1)/2)*3.4,o=Squads.openNear(battle,tx,ty);q.x=o.x;q.y=o.y})}
  {const cm=commanderOf(o.me);if(o.me.owner==='you'&&cm){const m=Commanders.mods(cm);for(const q of battle.squads)if(q.side==='you'){q.mult=m.dmg*m.type[q.type];q.armor=m.armor;q.moraleMul=m.morale;if(q.type==='archers')q.rangeMul=m.range;q.siegeMul=m.siege;q.wallMul=m.wall;if(q.type==='cavalry'){q.chargeMul=m.charge;q.charges=m.charges}if(m.moraleFloor)q.moraleFloor=m.moraleFloor}battle.cmd=cm}}
  if(!enter){while(!battle.over&&battle.t<600)Squads.step(battle,.1);finishBattle()}}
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
const bfit=document.createElement('button');bfit.id='bfit';bfit.style.cssText='position:fixed;right:10px;top:calc(100px + env(safe-area-inset-top,0px));z-index:7;display:none;min-height:40px;padding:6px 12px;border-radius:10px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font-size:14px';
bfit.onclick=()=>{const b=battle;if(!b||!b.cam)return;fitBattle(b,b.cam.z>BZ_MIN+.01)};document.body.append(bfit);
function syncFit(){syncMode();const on=!!(battle&&battle.view&&battle.cam);bfit.style.display=on?'block':'none';if(on){const tp=(barY()+38)+'px';if(bfit.style.top!==tp)bfit.style.top=tp;const t=battle.cam.z>BZ_MIN+.01?'⤢ Whole field':'⤡ Close up';if(bfit.textContent!==t)bfit.textContent=t}}
// ⚔ All engage / ✋ All hold: a stance for every squad of yours (setup included). The default at the start of every battle is engage, so your squads
// attack the moment the countdown ends; hold keeps them standing and shooting; any order you give a squad still wins.
const bmode=document.createElement('div');bmode.id='bmode';bmode.style.cssText='position:fixed;right:10px;top:calc(148px + env(safe-area-inset-top,0px));z-index:7;display:none;flex-direction:column;gap:6px;align-items:stretch';
for(const[m,t]of[['engage','⚔ All engage'],['hold','✋ All hold']]){const e=document.createElement('button');e.dataset.mode=m;e.textContent=t;e.style.cssText='min-height:40px;padding:6px 10px;border-radius:10px;border:2px solid #c9a24a;color:#fff;font-size:14px;background:#5b3b1a';
  e.onclick=()=>{const b=battle;if(!b||b.over)return;Squads.setMode(b,'you',m);info(m==='engage'?'All squads engage: they attack the nearest enemy and keep fighting until you tell them to hold.':'All squads hold: they stand where they are and shoot anything in range. Tap a squad then the map to move it.');syncFit()};bmode.append(e)}
document.body.append(bmode);
function syncMode(){const on=!!(battle&&battle.view&&battle.cam&&!battle.over);bmode.style.display=on?'flex':'none';if(on){const nar=innerWidth<520,tp=(barY()+(nar?38:86))+'px';if(bmode.style.top!==tp)bmode.style.top=tp;const fd=nar?'row':'column',lf=nar?'10px':'auto',rt=nar?'auto':'10px';if(bmode.style.flexDirection!==fd){bmode.style.flexDirection=fd;bmode.style.left=lf;bmode.style.right=rt}const cur=Squads.modeOf(battle,'you');for(const e of bmode.children){const a=e.dataset.mode===cur;e.style.background=a?'#2f6b3a':'#5b3b1a';e.style.borderColor=a?'#9be08a':'#c9a24a'}}}
// the battle/city field (40 x 24) is drawn with one scale for both axes and centred, so nothing stretches on a tall phone
// the strip under the top bar (it wraps to more lines on a narrow phone, so measure it)
const barY=()=>Math.max(56,Math.round($('top').getBoundingClientRect().bottom));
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
function cityOf(pl){if(pl.kind==='camp'||pl.kind==='den')return null;return S.cities[pl.id]||(S.cities[pl.id]=City.create(pl.kind,Math.round(pl.x*31+pl.y*17)))}
const upright=()=>innerHeight>innerWidth*1.1;            // tall screen: show a city upright, as in the main game, so it fills the phone
function layoutOf(pl,view){const c=cityOf(pl);return c?City.toLayout(c,40,24,{upright:!!view&&upright()}):Places.layout(pl)}
// a siege is fought in the same gridless town you see in peace (turned so its gate faces the attackers), roads and gardens included
function siegeLayout(pl){return cityOf(pl)?organic(pl,false).blocks.map(b=>Object.assign({},b)):Places.layout(pl)}
function viewSize(pl){const c=cityOf(pl);return c?City.fieldSize(c,{upright:upright()}):{w:40,h:24}}
// ---- inside a place you own: the same layout the fight uses, in peacetime (city management arrives with the economy stage)
let inside=null;
function enterPlace(pl){inside={pl,layout:layoutOf(pl,true)};let b=document.getElementById('leave');if(!b){b=document.createElement('button');b.id='leave';b.textContent='Leave';b.style.cssText='position:fixed;right:12px;top:100px;z-index:9;padding:10px 18px;font:bold 16px system-ui;border-radius:8px;border:2px solid #ffd978;background:#3a2a18;color:#ffd978';document.body.append(b);b.onclick=leavePlace}b.style.display='block';
  let kb=document.getElementById('keepbtn');if(!kb){kb=document.createElement('button');kb.id='keepbtn';kb.textContent='🏰 Keep';kb.style.cssText='position:fixed;right:112px;top:100px;z-index:9;padding:10px 14px;font:bold 16px system-ui;border-radius:8px;border:2px solid #ffd978;background:#3a2a18;color:#ffd978';document.body.append(kb);
    kb.onclick=()=>{const c=inside&&cityOf(inside.pl),i=c?c.tiles.findIndex(t=>t.building==='Hall'):-1;if(i>=0){keepFocus=true;sel=null;showInView(i);showTile(i)}}}kb.style.display=pl.owner==='you'?'block':'none';
  let fb2=document.getElementById('fitbtn');if(!fb2){fb2=document.createElement('button');fb2.id='fitbtn';fb2.textContent='⤢';fb2.title='Show the whole town';fb2.setAttribute('aria-label','Show the whole town');fb2.style.cssText='position:fixed;z-index:9;width:44px;height:44px;font:bold 20px system-ui;border-radius:8px;border:2px solid #ffd978;background:#3a2a18;color:#ffd978';document.body.append(fb2);fb2.onclick=()=>{if(inside){skipIntro();inside.cam=fitTown()}}}fb2.style.display='block';
  peaceView(pl);inside.cam=fitTown();startIntro();placeButtons();info(pl.name+': drag to look around, pinch or wheel to zoom, tap a building or open ground. The small map jumps to a spot.')}
// Leave and Keep sit just under the place's name bar, whatever height the top bar has on this screen
function placeButtons(){const y=(barY()+38)+'px';for(const id of['leave','keepbtn','fitbtn']){const e=document.getElementById(id);if(e)e.style.top=y}const kb=document.getElementById('keepbtn'),fb=document.getElementById('fitbtn');if(fb)fb.style.right=(kb&&kb.style.display!=='none'?212:112)+'px'}
function leavePlace(){inside=null;if(typeof panel!=='undefined'){sel=null;panel.style.display='none'};const b=document.getElementById('leave');if(b)b.style.display='none';const kb=document.getElementById('keepbtn');if(kb)kb.style.display='none';const fb=document.getElementById('fitbtn');if(fb)fb.style.display='none'}
// ---- the city view: a close-up of the town you drag and zoom (like the live game's city), with a small city map in the corner.
// There is a 12 x 24 layout underneath (the same as the live game's), but it is never shown: buildings are set off their cells,
// sized a little differently, with yards, fields and props on the open ground beside them and winding roads from the gates.
const PEACE_JIT={house:[.34,.3,.25],work:[.26,.24,.15],barracks:[.2,.2,.1],warehouse:[.22,.2,.12],site:[.2,.2,0],farm:[.12,.12,0],garden:[.3,.28,.1],well:[.3,.3,0],tree:[.7,.6,.4],rock:[.6,.5,.3],keep:[.06,.05,0]};
// the gridless town for a place, drawn either way up (upright on a tall phone; turned, gate to the west, for a siege): the same seeds
// give the same town in peace and in war. Decorations (fields, gardens, props, extra trees) never block movement.
const organicCache=new Map();
function organic(pl,up){const city=cityOf(pl),L=City.toLayout(city,40,24,{upright:up}),key=up+'|'+L.map(b=>b.t+(b.lvl||'')+(b.ti??'')).join(';'),ck=pl.id+'|'+up,hit=organicCache.get(ck);
  if(hit&&hit.key===key)return hit;
  const VS=City.fieldSize(city,{upright:up}),tw=up?VS.w/city.w:VS.w/city.rows,th=up?VS.h/city.rows:VS.h/city.w,R=City.roads(city),blocks=[],vis=new Map();
  for(const b of L){const j=PEACE_JIT[b.t];if(!j||b.ti==null){blocks.push(b);continue}const i=b.ti,sc=1+(hash(i,3)-.5)*j[2],w=b.w*sc,h=b.h*sc;
    const v=Object.assign({},b,{x:b.x+(b.w-w)/2+(hash(i,1)-.5)*tw*j[0],y:b.y+(b.h-h)/2+(hash(i,2)-.5)*th*j[1],w,h});blocks.push(v);vis.set(i,v)}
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
  T.forEach((t,i)=>{if(t.building||used.has(i)||t.terrain!=='grass'||hash(i,19)>.18)return;const r=rect(i);if(L.some(b=>(b.t==='wall'||b.t==='palisade'||b.t==='tower')&&r.x+tw>b.x-1&&r.x<b.x+b.w+1&&r.y+th>b.y-1&&r.y<b.y+b.h+1))return;
    const inTown=(()=>{const f=L.filter(b=>b.t==='wall'||b.t==='palisade');if(!f.length)return false;const x0=Math.min(...f.map(b=>b.x)),x1=Math.max(...f.map(b=>b.x+b.w)),y0=Math.min(...f.map(b=>b.y)),y1=Math.max(...f.map(b=>b.y+b.h));return r.x>x0&&r.x<x1&&r.y>y0&&r.y<y1})();
    if(!inTown)blocks.push({t:'tree',open:true,x:r.x+tw*hash(i,21)*.6,y:r.y+th*hash(i,23)*.6,w:tw*.5,h:th*.5})});
  // winding roads: through the cells' centres, nudged sideways a little, and into each building's door (its jittered front)
  const doorOf=i=>{const v=vis.get(i);return v?{x:v.x+v.w/2,y:v.y+v.h}:null},roads=R.paths.map((p,n)=>({main:p.main,pts:p.tiles.map((i,k)=>{const d=(k===0||k===p.tiles.length-1)&&doorOf(i);if(d)return d;
    const q=City.tileCenter(city,i,{upright:up});return{x:q.x+(hash(i,25)-.5)*tw*.35,y:q.y+(hash(i,27)-.5)*th*.3}})}));
  const fort=L.filter(b=>['wall','palisade','tower','gate'].includes(b.t)),town=fort.length?{x0:Math.min(...fort.map(b=>b.x))-1.2,y0:Math.min(...fort.map(b=>b.y))-1.6,x1:Math.max(...fort.map(b=>b.x+b.w))+1.2,y1:Math.max(...fort.map(b=>b.y+b.h))+1.2}:{x0:0,y0:0,x1:VS.w,y1:VS.h};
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
function fitTown(){const pv=inside.pv||peaceView(inside.pl),A=insideArea(),VS=pv.VS,u0=Math.min(A.w/VS.w,A.h/VS.h),t=pv.town,z=Math.max(zMin(VS,A),Math.min(5,Math.min(A.w/((t.x1-t.x0)*u0),A.h/((t.y1-t.y0)*u0))));
  return clampCam({z,cx:(t.x0+t.x1)/2,cy:(t.y0+t.y1)/2})}
function clampCam(c){const pv=inside.pv,VS=pv?pv.VS:viewSize(inside.pl),A=insideArea();c.z=Math.max(zMin(VS,A),Math.min(6,c.z));const u=Math.min(A.w/VS.w,A.h/VS.h)*c.z,hw=A.w/2/u,hh=A.h/2/u;
  c.cx=hw*2>=VS.w?VS.w/2:Math.max(hw,Math.min(VS.w-hw,c.cx));c.cy=hh*2>=VS.h?VS.h/2:Math.max(hh,Math.min(VS.h-hh,c.cy));return c}
function insideZoom(f,px,py){const c=inside.cam,B=insideBox(),fx=(px-B.ox)/B.u,fy=(py-B.oy)/B.u;c.z=Math.max(zMin(B.VS,B.A),Math.min(6,c.z*f));const u=B.u0*c.z;c.cx=fx-(px-B.A.w/2)/u;c.cy=fy-(py-B.A.top-B.A.h/2)/u;clampCam(c);inside.zoomAt=performance.now()}
// the screen rectangle of the small city map (top left, under the name bar)
function miniRect(){const k=devicePixelRatio,VS=inside.pv?inside.pv.VS:viewSize(inside.pl);let mh=Math.min(150,(insideArea().h/k)*.34),mw=mh*VS.w/VS.h;if(mw>130){mw=130;mh=mw*VS.h/VS.w}return{x:12*k,y:(barY()+54)*k,w:mw*k,h:mh*k}}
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
function drawInside(){inside.layout=layoutOf(inside.pl,true);const pl=inside.pl,pv=peaceView(pl),tnow0=performance.now()/1000;let introE=1,introRot=0;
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
    try{const items=[];siteItems(fb,(x,y)=>[x*ub,y*ub],ub,ub,items,0);items.sort((a,z)=>a.y-z.y);for(const it of items)it.draw()}finally{ctx=main}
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
    CityArt.glow(ctx,cx,cy,rx,ry,tnow);if(v&&v.lvl){ctx.font='bold '+Math.max(11,u*.55)+'px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#3a2a18';ctx.fillStyle='#ffe28a';ctx.strokeText('Tier '+v.lvl,cx,cy+ry+u*.55);ctx.fillText('Tier '+v.lvl,cx,cy+ry+u*.55)}}
  if(introRot)ctx.restore();
  if(introE<1){introOverlay(introE,tnow);ctx.fillStyle='rgba(32,24,14,.85)';ctx.fillRect(0,barY()*k,W,30*k);ctx.fillStyle='#fff';ctx.font='bold '+16*k+'px system-ui';ctx.textAlign='left';ctx.fillText(pl.name,14*k,(barY()+22)*k);return}
  // the small city map: the whole town, with the part you are looking at outlined
  const M=miniRect();ctx.fillStyle='rgba(20,15,8,.8)';ctx.fillRect(M.x-3*k,M.y-16*k,M.w+6*k,M.h+19*k);ctx.drawImage(bk.cv,M.x,M.y,M.w,M.h);ctx.fillStyle='#e8d6a8';ctx.font='bold '+9*k+'px system-ui';ctx.textAlign='left';ctx.fillText('CITY MAP',M.x,M.y-5*k);
  const mx=v=>M.x+(v-B.ox)/u*M.w/VS.w,my=v=>M.y+(v-B.oy)/u*M.h/VS.h,vx0=Math.max(M.x,mx(0)),vy0=Math.max(M.y,my(B.A.top)),vx1=Math.min(M.x+M.w,mx(W)),vy1=Math.min(M.y+M.h,my(B.A.top+B.A.h));
  ctx.strokeStyle='#ffe28a';ctx.lineWidth=1.5*k;ctx.strokeRect(vx0,vy0,Math.max(2,vx1-vx0),Math.max(2,vy1-vy0));ctx.strokeStyle='rgba(201,162,74,.8)';ctx.lineWidth=1*k;ctx.strokeRect(M.x-3*k,M.y-16*k,M.w+6*k,M.h+19*k);
  ctx.fillStyle='rgba(32,24,14,.85)';ctx.fillRect(0,barY()*k,W,30*k);ctx.fillStyle='#fff';ctx.font='bold '+16*k+'px system-ui';ctx.textAlign='left';
  ctx.fillText(pl.name+' · '+Places.KINDS[pl.kind].label+' · garrison '+Math.round(pl.garrison)+(pl.unrest>0?' · unrest':''),14*k,(barY()+22)*k)}
// tap: the building whose picture (footprint and the walls and roof standing above it) is under the finger, else the open spot there
function insideHit(px,py){const B=insideBox(),u=B.u,fx=(px-B.ox)/u,fy=(py-B.oy)/u,pv=inside.pv,city=cityOf(inside.pl);if(!pv||!city)return -1;let best=-1,by=-1e9;
  for(const[i,v]of pv.vis){if(!city.tiles[i].building)continue;const tall=v.t==='keep'?(v.lvl>1?2.4+.4*(v.lvl-2):1.2):v.t==='tree'||v.t==='rock'?0:v.t==='farm'||v.t==='garden'?0:.55+.13*((v.lvl||1)-1)+.3;if(fx>=v.x-.1&&fx<=v.x+v.w+.1&&fy>=v.y-tall&&fy<=v.y+v.h+.1&&v.y+v.h>by){by=v.y+v.h;best=i}}
  if(best>=0)return best;if(fx<0||fy<0||fx>B.VS.w||fy>B.VS.h)return -1;return City.tileAt(city,fx,fy,40,24,{upright:upright()})}
let ipt=new Map(),ipan=null,ipinch=null;
function insidePointer(type,e){const k=devicePixelRatio,px=e.clientX*k,py=e.clientY*k;if(type==='down'&&inside.intro){skipIntro();return}
  if(type==='down'){ipt.set(e.pointerId,{x:px,y:py});const M=miniRect();
    if(ipt.size===1&&px>=M.x&&px<=M.x+M.w&&py>=M.y&&py<=M.y+M.h){const VS=inside.pv.VS;inside.cam.cx=(px-M.x)/M.w*VS.w;inside.cam.cy=(py-M.y)/M.h*VS.h;clampCam(inside.cam);ipan={mini:true,moved:99};return}
    if(ipt.size===2){const[a,b]=[...ipt.values()];ipinch={d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};ipan=null}else ipan={x:px,y:py,moved:0}}
  else if(type==='move'){const p=ipt.get(e.pointerId);if(p){p.x=px;p.y=py}
    if(ipinch&&ipt.size===2){const[a,b]=[...ipt.values()],d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,B=insideBox();inside.cam.cx-=(mx-ipinch.mx)/B.u;inside.cam.cy-=(my-ipinch.my)/B.u;insideZoom(d/Math.max(1,ipinch.d),mx,my);ipinch.d=d;ipinch.mx=mx;ipinch.my=my;return}
    if(ipan&&!ipan.mini&&p){const dx=px-ipan.x,dy=py-ipan.y;ipan.moved+=Math.abs(dx)+Math.abs(dy);ipan.x=px;ipan.y=py;if(ipan.moved>8*k){const B=insideBox();inside.cam.cx-=dx/B.u;inside.cam.cy-=dy/B.u;clampCam(inside.cam)}}}
  else if(type==='up'){ipt.delete(e.pointerId);if(ipt.size<2)ipinch=null;if(ipan&&ipan.moved<=8*k&&e.target===cv){const ti=insideHit(px,py);if(ti>=0){keepFocus=false;showTile(ti)}}ipan=null}}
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
    ctx.fillStyle='#fff';ctx.font='bold '+bz*.8+'px system-ui';ctx.textAlign='center';ctx.fillText(Math.round(q.count),x,y-sy*1.75+bz*.28);
    if(sx<9*k)continue; // zoomed far out: the number badges stay, the type labels would overlap
    ctx.font=bz*.62+'px system-ui';ctx.strokeStyle='rgba(0,0,0,.7)';ctx.lineWidth=3;const lab=Squads.TYPES[q.type].label+(q.routed?' (routed)':q.onWall?' (on the wall)':q.battering?' (battering)':q.slow>0?' (slowed)':'');ctx.strokeText(lab,x,y+sy*1.9);ctx.fillText(lab,x,y+sy*1.9)}
  if(b.cam)edgeMarkers(b,P);
  ctx.fillStyle='rgba(32,24,14,.85)';ctx.fillRect(0,barY()*k,W,30*k);ctx.fillStyle='#fff';ctx.font='bold '+(W/k<520?13:16)*k+'px system-ui';ctx.textAlign='left';
  ctx.fillText(b.defend?'Defending '+b.defend.name+'  ·  You '+Squads.total(b,'you')+'   vs   '+((kingOf(b.foe.kid)||{}).name||'Enemy')+' '+Squads.total(b,'foe'):(b.site==='den'?b.foe.place.name+'  ·  ':b.site?(b.foe.place?b.foe.place.name+' · ':'')+'inside the walls  ·  ':'')+'You '+Squads.total(b,'you')+'   vs   '+(b.site==='den'?'Pack ':b.site?'Garrison ':'Enemy ')+Squads.total(b,'foe')+(b.hfn&&Math.abs(b.high)>.05?'   ·   High ground: '+(b.high>0?'you':'enemy')+' +'+Math.round(Math.min(20,Math.abs(b.high)*50))+'%':''),14*k,(barY()+22)*k);
  if(b.siege&&b.setup<=0){const gs=b.blocks.filter(r=>r.t==='gate'&&r.max>0),ws=b.blocks.filter(r=>r.seg),gt=gs.length?gs.some(g=>g.broken)?'gate broken':'gate '+Math.round(100*Math.min(...gs.map(g=>g.hp/g.max)))+'%':'';
    const txt=(gt?gt+'  ·  ':'')+'walls '+ws.filter(r=>r.broken).length+'/'+ws.length+' down'+(!b.over?(b.defend?(b.breaches?'  ·  breach! send infantry to plug it':'  ·  hold the gate · tap an enemy to attack it'):(!b.breaches?'  ·  select a squad, tap the gate or a wall to batter it':'')):'');ctx.textAlign='left';ctx.font='bold '+(W/k<520?11:13)*k+'px system-ui';ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=4*k;ctx.fillStyle='#ffe9b0';ctx.strokeText(txt,14*k,(barY()+44)*k);ctx.fillText(txt,14*k,(barY()+44)*k)}
  // setup countdown sits under the banner (not over the armies), on a dark pill so it reads on any ground; the hint fits phone widths
  if(b.setup>0){if(H/k<500){const msg=Math.ceil(b.setup)+' · Set up: drag your squads into place';ctx.font='bold '+14*k+'px system-ui';const tw=ctx.measureText(msg).width,x0=10*k,y0=(barY()+38)*k; // short screen: one compact line at the top left
      ctx.fillStyle='rgba(20,15,8,.78)';ctx.beginPath();ctx.roundRect?ctx.roundRect(x0,y0,tw+24*k,30*k,10*k):ctx.rect(x0,y0,tw+24*k,30*k);ctx.fill();ctx.fillStyle='rgba(255,217,120,.97)';ctx.textAlign='left';ctx.fillText(msg,x0+12*k,y0+20*k)}
    else{const y0=(barY()+40+(b.cam&&W/k<520?52:0))*k,msg=W/k<520?'Set up: drag your squads into place':'Set up: drag your squads into place (your side only) before the timer ends';ctx.textAlign='center';ctx.font=15*k+'px system-ui';const tw=ctx.measureText(msg).width;
    ctx.fillStyle='rgba(20,15,8,.72)';ctx.beginPath();ctx.roundRect?ctx.roundRect(W/2-tw/2-16*k,y0,tw+32*k,66*k,12*k):ctx.rect(W/2-tw/2-16*k,y0,tw+32*k,66*k);ctx.fill();
    ctx.font='bold '+32*k+'px system-ui';ctx.fillStyle='rgba(255,217,120,.97)';ctx.fillText(Math.ceil(b.setup),W/2,y0+34*k);ctx.font=15*k+'px system-ui';ctx.fillStyle='#f1e6c8';ctx.fillText(msg,W/2,y0+56*k)}}}
function saveGateWear(b){const c=b.foe&&b.foe.place&&cityOf(b.foe.place);if(!c||!b.siege)return;for(const r of b.blocks)if(r.t==='gate'&&r.ti!=null&&c.tiles[r.ti]){const w=r.max>0?Math.min(.9,1-r.hp/r.max):0;c.tiles[r.ti].gateWear=Math.max(c.tiles[r.ti].gateWear||0,w)}}  // gate damage persists on the real city tile, like the main game
const LOOT_IC={food:'🌾',wood:'🪵',stone:'🪨',iron:'⛏',gold:'🪙'};
// loot goes into the stores like any other income: storage caps it (never destroying what you hold), gold has no cap
function grantLoot(pay){const cap=Economy.storage(K),parts=[];for(const r in pay){const v=pay[r];if(!(v>0))continue;K.res[r]=r==='gold'?K.res[r]+v:Math.max(K.res[r],Math.min(cap,K.res[r]+v));parts.push(LOOT_IC[r]+' '+v)}hud();return parts.join('  ')}
// ---- renown (wires ChatGPT's renown.js + adapt-renown.js): a confirmed win of yours earns renown once (the ledger keeps every event id,
// so a replayed or double-delivered event cannot pay twice). Rank-ups are toasted. Perks (retinue slots, influence) are NOT active yet.
function awardRenown(ev){if(!ev)return null;const r=AdaptRenown.award(K,ev);if(!r)return null;K.renownLedger=r.renownLedger;
  for(const p of r.promotions||[])setTimeout(()=>{toast('Rank: '+p.title+'!','\u{1F396}');info('Your renown has grown: you are now a '+p.title+'.')},1800);return r}
function renownEventId(b,tag){return tag+'-'+(b.me&&b.me.id||'def')+'-'+(b.foe&&b.foe.id||(b.foe&&b.foe.place&&b.foe.place.id)||'foe')+'-'+Math.round(S.time*10)}
function finishBattle(){const b=battle;if(b.defend){finishDefence(b);return}saveGateWear(b);const won=b.over&&b.over.winner==='you';
  if(won)awardRenown(AdaptRenown.battle(renownEventId(b,'battle'),b));
  // the winner holds the field; the beaten side's survivors (its routed squads) fall back to their garrison fast
  const lost=won?b.foe:b.me,winner=won?b.me:b.foe,sideKey=won?'foe':'you';
  winner.count=Math.max(1,Squads.total(b,won?'you':'foe'));winner.rush=false;
  {const o={infantry:0,archers:0,cavalry:0};for(const q of b.squads)if(q.side==='you'&&!q.dead)o[q.type]+=Math.round(q.count);if(b.me&&b.me.owner==='you')b.me.troops=o}
  {const cm=b.me&&commanderOf(b.me);if(cm){const foeLost=b.squads.filter(q=>q.side==='foe').reduce((n,q)=>n+(q.start-q.count),0),lv=cm.level;Commanders.addXp(cm,Math.round(foeLost*(won?3:1.2)+(won?40:10)));if(cm.level>lv)setTimeout(()=>info(cm.name+' reached level '+cm.level+'! The army can hold '+Commanders.mods(cm).size+' soldiers now.'),1600)}} // your army keeps the soldiers that survived, by type
  const left=Math.round(b.squads.filter(q=>q.side===sideKey&&!q.dead).reduce((n,q)=>n+q.count,0)),home=lost.home||(lost.owner==='you'?homeBase(lost):null);
  const pl=b.foe.place;
  if(pl){ // a garrison fight: win and the place is yours, lose and the garrison keeps what it has left
    if(won&&pl.kind==='den'){const r=Discoveries.clearDen(pl,S.time),got=grantLoot(r.pay);info('Victory! The '+pl.name+' is cleared'+(got?'. Loot: '+got+(r.share<.99?' ('+Math.round(r.share*100)+'% of its strength had returned)':'')+'.':'. It had not recovered enough to hold any loot.')+' It will fill up again slowly.');if(got)toast('Loot from the '+pl.name+': '+got,'🏆')}
    else if(won&&pl.kind==='camp'){S.places=S.places.filter(z=>z!==pl);S.ruins=(S.ruins||[]).concat([{x:pl.x,y:pl.y}]);info('Victory! The '+pl.name+' is destroyed. Bandits will not rebuild it.');setTimeout(rebake,60)}
    else if(won){const was=pl.owner;Places.capture(pl,'you');pl.kingdom=undefined;if(isCastle(pl)){pl.name='Your castle';toast('You retook your castle!','\u{1F451}')}addCity(pl);info('Victory! '+pl.name+' is yours. A small garrison holds it and will grow; the town is restless for a while.');if(was!==pl.owner)setTimeout(rebake,60)}
    else{pl.garrison=Math.max(1,Math.round(b.squads.filter(q=>q.side==='foe'&&!q.dead).reduce((n,q)=>n+q.count,0)));
      const hb=homeBase(lost)||{x:lost.x,y:lost.y};if(left>=1){lost.count=left;lost.rush=true;lost.attack=null;cmds.dispatch({type:'move',army:lost.id,to:{x:hb.x+4,y:hb.y+3},chase:true},{tick:Math.floor(S.time)});lost.slow=0}else S.armies=S.armies.filter(a=>a!==lost);
      info('Defeat at '+pl.name+'. '+(left?'Your survivors ('+left+') fall back.':'Your army was broken.'))}
    battle=null;S.selected=null;return}
  if(won&&(lost.role==='caravan'||lost.role==='patrol')){const loot=Life.lootOf(lost),got=loot?grantLoot(loot):'';S.armies=S.armies.filter(a=>a!==lost);
    info(lost.role==='caravan'?'Victory! The caravan guards fall and you take the cargo'+(got?': '+got:'')+'.':'Victory! The bandit patrol is scattered'+(got?'. Loot: '+got:'')+'.');if(got)toast((lost.role==='caravan'?'Caravan cargo: ':'Patrol loot: ')+got,lost.role==='caravan'?'🛒':'🏴');
    battle=null;S.selected=null;return}
  if(lost.role==='kingdom'){lost.target='home';lost.wait=0}
  if(left>=1&&home){lost.count=left;lost.rush=true;lost.attack=null;cmds.dispatch({type:'move',army:lost.id,to:{x:home.x+(lost.owner==='you'?4:0),y:home.y+(lost.owner==='you'?3:0)},chase:true},{tick:Math.floor(S.time)});lost.slow=0}
  else S.armies=S.armies.filter(a=>a!==lost);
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
cv.addEventListener('wheel',e=>{if(inside&&!battle){e.preventDefault();e.stopImmediatePropagation();skipIntro();insideZoom(e.deltaY<0?1.15:.87,e.clientX*devicePixelRatio,e.clientY*devicePixelRatio);return}if(battle&&battle.view&&battle.cam){e.preventDefault();e.stopImmediatePropagation();zoomBattle(battle,battle.cam.z*(e.deltaY<0?1.15:.87),e.clientX,e.clientY)}},{capture:true,passive:false});
for(const[t,n]of[['down','pointerdown'],['move','pointermove'],['up','pointerup']])cv.addEventListener(n,e=>{if(inside&&!battle){e.stopImmediatePropagation();insidePointer(t,e);return}if(battle&&battle.view){battlePointer(t,e);e.stopImmediatePropagation()}},true);
// ---- the kingdom: resources, builders, research and your cities (economy.js), shown in the top bar and the city view
const K=Economy.newKingdom(),kcmds=Sim.createCommands(()=>K);Economy.install(kcmds);Commanders.install(kcmds);S.kingdom=K;K.seed=7;
// every army needs a commander: your first army starts with a Common one from the Tavern pool
K.commanders=[Commanders.make(Commanders.POOL[0])];K.hired=[Commanders.POOL[0][0]];K.commanders[0].army=S.armies.find(a=>a.owner==='you').id;
function commanderOf(a){return a&&(K.commanders||[]).find(c=>c.army===a.id)||null}
// ---- more armies: one for your castle plus one for every other place you hold, up to 8 (design doc). A new army is raised at the castle
// from the soldiers waiting at the Barracks, under a commander who leads no army yet.
const myArmies=()=>S.armies.filter(a=>a.owner==='you');
const holdings=()=>S.places.filter(p=>p.owner==='you'&&p!==S.places[0]&&p.kind!=='camp').length;
const armyCap=()=>Commanders.armiesAllowed(holdings());
// ---- the keep: soldiers stay at the place they are in until you move them by hand. At the castle they are the ones the Barracks trained;
// at any other place you hold they are its garrison. Armies are formed, filled and emptied at a keep (tap the hall in a place you own).
const TROOP_TYPES=['infantry','archers','cavalry'],MIX={infantry:.5,archers:.3,cavalry:.2},FORM_MIN=20,AT_KEEP=6.5;
const isCastle=pl=>pl===S.places[0];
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
function transfer(pl,a,pick,dir){const why=keepBlock(pl,a);if(why)return{ok:false,reason:why,moved:0};if(!armiesAt(pl).includes(a))return{ok:false,reason:'That army is not at this keep',moved:0};
  const cm=commanderOf(a),cap=cm?Commanders.mods(cm).size:a.count;a.troops=troopsOf(a);let room=cap-a.count,moved=0;
  for(const t of TROOP_TYPES){const p=poolOf(pl);let m=dir==='in'?Math.min(Math.floor(pick[t]||0),Math.floor(p[t]),Math.max(0,room)):Math.min(Math.floor(pick[t]||0),Math.floor(a.troops[t]||0));if(m<=0)continue;
    if(dir==='in'){a.troops[t]=(a.troops[t]||0)+m;setPool(pl,t,p[t]-m);room-=m}else{a.troops[t]-=m;setPool(pl,t,p[t]+m)}moved+=m}
  a.count=TROOP_TYPES.reduce((n,t)=>n+(a.troops[t]||0),0);
  if(a.count<=0){S.armies.splice(S.armies.indexOf(a),1);if(cm)cm.army=null;if(S.selected===a.id)S.selected=null;return{ok:true,moved,disbanded:true}}
  if(!moved)return{ok:false,moved:0,reason:dir==='in'?(room<=0?'The army is full ('+cap+')':'Pick soldiers that are here first'):'The army has none of the picked soldiers'};
  return{ok:true,moved}}
function formBlock(pl,cm,pick){const why=keepBlock(pl);if(why)return why;if(!cm||cm.army)return'This commander already leads an army';
  if(myArmies().length>=armyCap())return'Armies '+myArmies().length+'/'+armyCap()+': take another place to field one more';
  const p=poolOf(pl),n=Math.min(Commanders.mods(cm).size,TROOP_TYPES.reduce((x,t)=>x+Math.min(Math.floor(pick[t]||0),Math.floor(p[t])),0));
  if(n<FORM_MIN)return'Pick at least '+FORM_MIN+' soldiers from this keep ('+n+' picked)';return null}
function formArmy(pl,cmId,pick){const cm=(K.commanders||[]).find(c=>c.id===cmId),why=formBlock(pl,cm,pick);if(why)return{ok:false,reason:why};
  const cap=Commanders.mods(cm).size,troops={infantry:0,archers:0,cavalry:0};let room=cap;
  for(const t of TROOP_TYPES){const p=poolOf(pl),m=Math.min(room,Math.floor(pick[t]||0),Math.floor(p[t]));troops[t]=m;setPool(pl,t,p[t]-m);room-=m}
  const spots=[[-5,-2],[4,-3],[-4,3],[-4,-3],[0,5],[0,-5],[5,0],[-5,0],[4,4],[-5,5]];let at=null;
  for(const[dx,dy]of spots){const x=Math.round(pl.x+dx),y=Math.round(pl.y+dy);if(T.cellSpeed(w,x,y)>0&&!S.armies.some(z=>Math.hypot(z.x-x,z.y-y)<2.2)){at={x,y};break}}
  if(!at)at=T.nearestWalkable(w,{x:pl.x+3,y:pl.y+3})||{x:pl.x+3,y:pl.y+3};
  const a={id:ids.make('army'),owner:'you',x:at.x,y:at.y,count:troops.infantry+troops.archers+troops.cavalry,troops,path:null,prog:null};S.armies.push(a);
  const r=kcmds.dispatch({type:'assign',commander:cm.id,army:a.id});S.selected=a.id;return{ok:r.ok,army:a,reason:r.reason}}
// the keep panel (inside the hall): what is here, which armies are here, pick soldiers, fill or empty an army, form a new one
function keepSection(pl,ti,h){const pool=poolOf(pl),pk=pickOf(pl),here=armiesAt(pl),L=t=>Economy.TROOPS[t].label,re=()=>{showTile(ti);hud()};
  for(const t of TROOP_TYPES)pk[t]=Math.max(0,Math.floor(pk[t]));
  h((keepFocus?'':'<b>The keep · armies and troops</b><br>')+'<small>'+(isCastle(pl)?'Soldiers trained at the Barracks wait here.':'The garrison here is its troops. Taking them leaves '+pl.name+' weaker; it regrows over time.')+' Nobody joins an army on their own: pick soldiers, then add them to an army that is here, or form a new army.</small>');
  h('<b>In the keep:</b> '+TROOP_TYPES.map(t=>Math.floor(pool[t])+' '+L(t)).join(' · '));
  const mini=(label,fn,off)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='margin:2px;padding:6px 9px;min-width:40px;border-radius:7px;border:1px solid #c9a24a;background:#5b3b1a;color:#fff;font-size:13px'+(off?';opacity:.45':'');b.disabled=!!off;b.onclick=fn;return b};
  for(const t of TROOP_TYPES){const row=document.createElement('div');row.className='pickrow';row.dataset.t=t;row.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:2px;margin:2px 0';
    const lab=document.createElement('span');lab.style.cssText='min-width:118px';lab.innerHTML='Pick '+L(t)+' <b class="pickv">'+pk[t]+'</b>';row.append(lab,
      mini('−10',()=>{pk[t]=Math.max(0,pk[t]-10);re()},pk[t]<=0),mini('+10',()=>{pk[t]+=10;re()}),mini('All here',()=>{pk[t]=Math.floor(pool[t]);re()},Math.floor(pool[t])<=0),mini('Clear',()=>{pk[t]=0;re()}));panel.append(row)}
  h('<small>Picked: '+pickSum(pk)+'</small>');
  if(here.length)h('<b>Armies at '+(isCastle(pl)?'the castle':pl.name)+'</b>');
  for(const a of here){const cm=commanderOf(a),cap=cm?Commanders.mods(cm).size:a.count,tr=troopsOf(a);
    h((cm?cm.name:'No commander')+' · '+a.count+'/'+cap+' · '+TROOP_TYPES.map(t=>Math.floor(tr[t]||0)+' '+L(t)).join(', '));
    const go=(dir,label,pick)=>btn(label,null,()=>{const r=transfer(pl,a,pick,dir);info(r.ok?(r.disbanded?(cm?cm.name+'\'s':'The')+' army is disbanded; its soldiers are back in the keep.':r.moved+' soldiers '+(dir==='in'?'join '+(cm?cm.name+'\'s':'the')+' army ('+a.count+'/'+cap+').':'go back to the keep.')):r.reason);if(r.ok&&dir==='in')for(const t of TROOP_TYPES)pk[t]=0;re()});
    panel.append(go('in','Add picked to '+(cm?cm.name.split(' ')[0]+'\'s':'this')+' army',pk),go('out','Send picked back to the keep',pk),go('out','Send all back (disband)',troopsOf(a)))}
  if(!here.length)h('<small>No army of yours is at '+(isCastle(pl)?'the castle':pl.name)+'. March one here to fill it, or form a new one.</small>');
  const free=(K.commanders||[]).filter(c=>!c.army);
  h('<b>Form a new army</b> <small>(armies '+myArmies().length+'/'+armyCap()+' · one for your castle and one more per place you hold, up to '+Commanders.ARMY_CAP+')</small>');
  if(!free.length)h('<small>Every commander already leads an army. Hire one at a Tavern.</small>');
  for(const cm of free)panel.append(btn('Form an army with '+cm.name+' (up to '+Commanders.mods(cm).size+')',formBlock(pl,cm,pk),()=>{const r=formArmy(pl,cm.id,pk);info(r.ok?cm.name+' forms an army of '+r.army.count+' at '+(isCastle(pl)?'your castle':pl.name)+'. It is selected: leave and tap the map to send it.':r.reason);if(r.ok)for(const t of TROOP_TYPES)pk[t]=0;re()}))}
function addCity(pl){const c=cityOf(pl);if(!c)return;c.id=pl.id;if(!K.cities.includes(c))K.cities.push(c)}
addCity(S.places[0]);
const fmtN=v=>{const a=Math.abs(v);return a>=1e6?(v/1e6).toFixed(1)+'M':a>=1e4?(v/1e3).toFixed(0)+'k':a>=1e3?(v/1e3).toFixed(1)+'k':String(Math.floor(v))};
function fmtTime(sec){sec=Math.ceil(sec);if(sec<60)return sec+'s';if(sec<3600)return Math.ceil(sec/60)+'m';const h=sec/3600;return h<48?(Math.round(h*10)/10)+'h':Math.round(h/24*10)/10+'d'}
const hudEl=$('clock');hudEl.style.cssText='display:flex;gap:10px;flex-wrap:wrap;font-size:13px';
function hud(){const r=Object.assign({},Economy.rates(K)),nr=nodeRates();for(const x in nr)r[x]=(r[x]||0)+nr[x];const cap=Economy.storage(K),ic={food:'🌾',wood:'🪵',stone:'🪨',iron:'⛏',gold:'🪙'};
  hudEl.innerHTML=Economy.RES.map(x=>'<span title="'+x+' (storage '+fmtN(cap)+')">'+ic[x]+' '+fmtN(K.res[x])+' <small style="color:'+(r[x]>=0?'#9fe08a':'#ff8a7a')+'">'+(r[x]>=0?'+':'')+fmtN(r[x])+'/h</small></span>').join('')+'<span title="Morale">🙂 '+Math.round(Economy.morale(K)*100)+'%</span><span title="Soldiers in your armies and at the Barracks">⚔ '+fmtN(Economy.soldierCount(K))+'</span><span id="armiesbtn" role="button" tabindex="0" style="cursor:pointer;text-decoration:underline dotted" title="Armies: one for your castle plus one per place you hold. Tap to manage them">⚑ '+myArmies().length+'/'+armyCap()+'</span><span>Builders '+Economy.allBuildings(K).filter(b=>b.remaining>0).length+'/'+Economy.builders(K)+'</span>'}
// the tile panel: tap a tile in a city to build, upgrade, or open the Town Hall and Academy
let sel=null;const panel=document.createElement('div');panel.id='tilepanel';panel.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));max-height:46vh;overflow:auto;padding:10px 12px;border-radius:12px;background:#20180e;border:2px solid #c9a24a;font-size:14px;display:none;z-index:8';document.body.append(panel);
const costStr=c=>Object.entries(c).map(([k,v])=>fmtN(v)+' '+k).join(', ');
const btn=(label,why,fn)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='margin:3px;padding:8px 12px;border-radius:8px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font-size:14px';if(why){b.disabled=true;b.style.opacity='.5';b.title=why;const s2=document.createElement('div');s2.style.cssText='font-size:11px;color:#ffb3a0;margin:0 3px 4px';s2.textContent=why;const w2=document.createElement('span');w2.style.cssText='display:inline-block;vertical-align:top;max-width:46%';w2.append(b,s2);return w2}b.onclick=fn;return b};
// re-rendering the panel (every second, and after each tap) keeps its scroll position, so a long panel does not jump back to the top
let keepFocus=false;
function showTile(ti){const st=sel===ti&&panel.style.display==='block'?panel.scrollTop:0;showTileInner(ti);panel.scrollTop=st;ctRefresh()}
function showTileInner(ti){if(!inside)return;rosterOpen=false;const city=cityOf(inside.pl);if(!city)return;sel=ti;const t=city.tiles[ti],r=Math.floor(ti/city.w),c=ti%city.w;panel.innerHTML='';panel.style.display='block';
  const h=(txt)=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 6px';d.innerHTML=txt;panel.append(d)};
  const close=document.createElement('button');close.textContent='✕';close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #c9a24a;background:#3a2a18;color:#fff';close.onclick=()=>{sel=null;panel.style.display='none'};panel.append(close);
  if(keepFocus&&t.building==='Hall'&&inside.pl.owner==='you'){h('<b>🏰 Keep of '+(isCastle(inside.pl)?'your castle':inside.pl.name)+'</b>');keepSection(inside.pl,ti,h);
    panel.append(btn('Town Hall: tier, tax and upgrades',null,()=>{keepFocus=false;showTile(ti)}));return}
  const cmd=(o)=>Object.assign({city:city.id,tile:ti},o),run=o=>{const v=kcmds.dispatch(cmd(o));if(!v.ok)info(v.reason);inside.layout=layoutOf(inside.pl,true);showTile(ti);hud()};
  if(t.building){const def=Economy.BUILDINGS[t.building],lvl=t.level||1;h('<b>'+t.building+'</b> · tier '+lvl+(t.remaining>0?' · building… '+fmtTime(t.remaining):''));
    if(def&&t.building!=='Wall'&&t.building!=='Gate'||t.building==='Wall'||t.building==='Gate'){
      if(t.remaining>0)h('<i>Under construction.</i>');
      else if(lvl<5&&def){const v=kcmds.can(cmd({type:'upgrade'})),cost=Economy.costOf(t.building,lvl+1);panel.append(btn('Upgrade to tier '+(lvl+1)+' · '+costStr(cost)+' · '+fmtTime(Economy.TIER_TIME_H[lvl]*3600),v.ok?null:v.reason,()=>run({type:'upgrade'})))}
      else if(lvl>=5)h('Top tier.')}
    if(t.building==='Hall'){const rt=Economy.rates(K);h('<b>Town Hall</b> · morale '+Math.round(Economy.morale(K)*100)+'% · housing '+Economy.housing(K)+' · soldiers '+Economy.soldierCount(K)+' · gold '+(rt.gold>=0?'+':'')+fmtN(rt.gold)+'/h');
      const row=document.createElement('div');row.innerHTML='Tax <input id="taxr" type="range" min="0" max="100" value="'+Math.round(K.tax*100)+'" style="width:55%;vertical-align:middle"> <span id="taxv">'+Math.round(K.tax*100)+'%</span> <small>(higher tax: more gold, lower morale)</small>';panel.append(row);
      row.querySelector('input').oninput=e=>{row.querySelector('#taxv').textContent=e.target.value+'%'};row.querySelector('input').onchange=e=>{kcmds.dispatch({type:'setTax',value:e.target.value/100});hud()};
      if(inside.pl.owner==='you')keepSection(inside.pl,ti,h)}
    if(t.building==='Barracks'&&!(t.remaining>0)){const rs=K.reserve,q=K.training;h('<b>Barracks</b> · trains '+(Economy.trainSpeed(K)).toFixed(2)+'× speed · queue '+Economy.queued(K)+'/'+Economy.queueCap(K)+(q.length?' · now: '+q.map(x=>x.count+' '+Economy.TROOPS[x.troop||x.type].label).join(', ')+' (next in '+fmtTime((q[0].per-q[0].prog)/Math.max(.01,Economy.trainSpeed(K)))+')':'')+'<br>Waiting at the castle: '+Object.entries(rs).map(([k2,v])=>v+' '+Economy.TROOPS[k2].label).join(', ')+' · they wait in the keep (tap the hall) until you put them in an army.');
      for(const tr in Economy.TROOPS)for(const n of[5,20]){const v=kcmds.can({type:'train',troop:tr,count:n});panel.append(btn('Train '+n+' '+Economy.TROOPS[tr].label+' · '+costStr(Economy.trainCost(tr,n)),v.ok?null:v.reason,()=>{const r2=kcmds.dispatch({type:'train',troop:tr,count:n});if(!r2.ok)info(r2.reason);showTile(ti);hud()}))}}
    if(t.building==='Tavern'&&!(t.remaining>0)){h('<b>Tavern</b> · new commanders in '+fmtTime(Commanders.nextSetIn(K))+' · the last '+Commanders.KEEP_SETS+' sets stay');
      for(const set of Commanders.offers(K)){if(!set.names.length)continue;h('<small>Set leaves in '+fmtTime(set.leaves-K.t)+'</small>');
        for(const nm of set.names){const e=Commanders.entryOf(nm),v=kcmds.can({type:'hire',name:nm}),sk=e[2].map(x=>x[0]==='~'?'minor '+x.slice(1):x).join(', ')+(e[3]?' · unique: '+e[3]:'');
          panel.append(btn('Hire '+nm+' · '+e[1]+' · '+sk+' · '+fmtN(Commanders.RARITY[e[1]].cost)+' gold',v.ok?null:v.reason,()=>{const r2=kcmds.dispatch({type:'hire',name:nm});info(r2.ok?nm+' joins you. Assign them to an army below.':r2.reason);showTile(ti);hud()}))}}
      h('<b>Your commanders</b>');for(const cm of K.commanders){const a=S.armies.find(z=>z.id===cm.army),m=Commanders.mods(cm);
        h(cm.name+' · '+cm.rarity+' · level '+cm.level+' ('+cm.xp+'/'+Commanders.xpFor(cm.level+1)+' xp) · army size '+m.size+' · '+cm.skills.map(x=>{const n2=x[0]==='~'?x.slice(1):x;return n2+(Commanders.SKILLS[n2].active?'':' (coming)')}).join(', ')+' · '+(a?'leads your army':'waiting'));
        const mine=S.armies.find(z=>z.owner==='you');if(mine&&cm.army!==mine.id)panel.append(btn('Make '+cm.name+' lead your army',null,()=>{kcmds.dispatch({type:'assign',commander:cm.id,army:mine.id});info(cm.name+' now leads your army.');showTile(ti)}))}}
    if(t.building==='Academy'){h('<b>Research</b> · slots '+K.researching.length+'/'+Economy.slots(K));if(K.researching.length)h(K.researching.map(q=>q.tech+' → '+q.level+' ('+fmtTime(q.remaining)+')').join(', '));
      for(const tech in Economy.TECHS){const v=kcmds.can({type:'research',tech}),lv=K.tech[tech]||0;panel.append(btn(tech+' '+lv+'/5'+(lv<5?' → '+(lv+1):''),v.ok||lv>=5?null:v.reason,()=>{const q=kcmds.dispatch({type:'research',tech});if(!q.ok)info(q.reason);showTile(ti);hud()}))}}
  }else if(t.terrain==='grass'&&!(r<2||r>10||c<2||c>10)){h('<b>Empty ground</b> · choose a building');
    for(const nm in Economy.BUILDINGS){if(nm==='Hall'||nm==='Wall'||nm==='Gate'||nm==='Watchtower')continue;const v=kcmds.can(cmd({type:'build',name:nm}));panel.append(btn(nm+' · '+costStr(Economy.costOf(nm,1)),v.ok?null:v.reason,()=>run({type:'build',name:nm})))}}
  else h('<b>'+(t.terrain==='rock'?'Rock':t.terrain==='forest'?'Forest':'Open ground outside the walls')+'</b> · nothing can be built here.')}
// ---- manage armies (game/army-manage.js): one list of every army you have: where it is, who leads it, what it holds. Rename, locate,
// halt, send home, split in two and hand soldiers to another army. Splits and hand-overs are keep actions (troops move by hand at a keep).
const keepOfArmy=a=>S.places.find(p=>p.owner==='you'&&p.kind!=='camp'&&armiesAt(p).includes(a))||null;
const armyName=a=>ArmyManage.nameOf(a,commanderOf(a),myArmies().indexOf(a));
const isMarching=a=>!!(a.path&&a.prog&&!a.prog.done);
function armyStatus(a){if(inFight(a))return'In battle';if(isMarching(a))return'Marching';const k=keepOfArmy(a);if(k)return'At '+(isCastle(k)?'your castle':k.name);return'Standing in the field'}
function splitArmy(a){const k=keepOfArmy(a);if(!k)return{ok:false,reason:'Armies are split at a keep: march this one to a place you hold'};
  const plan=ArmyManage.splitPlan(troopsOf(a),FORM_MIN,1);if(!plan.ok)return plan;
  const cm=(K.commanders||[]).find(c=>!c.army);if(!cm)return{ok:false,reason:'Every commander already leads an army. Hire one at a Tavern'};
  if(myArmies().length>=armyCap())return{ok:false,reason:'Armies '+myArmies().length+'/'+armyCap()+': take another place to field one more'};
  const out=transfer(k,a,plan.take,'out');if(!out.ok)return out;
  const f=formArmy(k,cm.id,plan.take);if(!f.ok){transfer(k,a,plan.take,'in');return{ok:false,reason:f.reason||'Could not form the new army'}}
  return{ok:true,army:f.army,cm,left:a.count,kept:ArmyManage.sum(plan.take)-f.army.count}}
function handOverTo(a,b,n){const k=keepOfArmy(a);if(!k||keepOfArmy(b)!==k)return{ok:false,reason:'Both armies must be at the same keep'};
  const cmB=commanderOf(b),cap=cmB?Commanders.mods(cmB).size:b.count,hv=ArmyManage.handOver(troopsOf(a),b.count,cap,n);if(hv.move<=0)return{ok:false,reason:b.count>=cap?armyName(b)+' is full ('+cap+')':'Nothing to hand over'};
  const out=transfer(k,a,hv.take,'out');if(!out.ok)return out;const inn=transfer(k,b,hv.take,'in');
  if(!inn.ok){transfer(k,a,hv.take,'in');return inn}return{ok:true,moved:inn.moved,disbanded:!!out.disbanded}}
function locateArmy(a){S.selected=a.id;panel.style.display='none';if(inside)leavePlace();centerOn(a);info(armyName(a)+' is selected: '+a.count+' soldiers. Tap the map to send it.')}
function armiesPanel(renameId){const st=panel.scrollTop,keepRename=renameId||(panel.querySelector('#armiespanel')?panel.querySelector('#armiespanel').dataset.rename:'')||'';
  rosterOpen=false;realmOpen=false;sel=null;panel.innerHTML='';panel.style.display='block';
  const root=document.createElement('div');root.id='armiespanel';root.dataset.rename=keepRename||'';panel.append(root);
  const close=document.createElement('button');close.textContent='\u2715';close.setAttribute('aria-label','Close');close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #c9a24a;background:#3a2a18;color:#fff';close.onclick=()=>{panel.style.display='none'};root.append(close);
  const h=t=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 6px';d.innerHTML=t;root.append(d);return d};
  const all=myArmies();h('<b>Your armies</b> ('+all.length+'/'+armyCap()+')<br><small>Rename, find, halt or send home any army. Splitting an army and handing soldiers to another happen at a keep, with both armies there.</small>');
  const mini=(label,fn,off,why)=>{const b=document.createElement('button');b.textContent=label;b.disabled=!!off;if(why)b.title=why;b.style.cssText='margin:2px;padding:7px 10px;min-height:36px;border-radius:8px;border:1px solid #c9a24a;background:#5b3b1a;color:#fff;font-size:13px'+(off?';opacity:.45':'');b.onclick=fn;return b};
  all.forEach((a,i)=>{const cm=commanderOf(a),cap=cm?Commanders.mods(cm).size:a.count,tr=troopsOf(a),here=keepOfArmy(a),card=document.createElement('div');card.className='armycard';card.dataset.id=a.id;
    card.style.cssText='border:1px solid '+(S.selected===a.id?'#ffd36b':'#c9a24a')+';border-radius:10px;padding:6px 8px;margin:5px 0;background:rgba(0,0,0,.25)';
    const head=document.createElement('div');
    if(keepRename===a.id){const inp=document.createElement('input');inp.type='text';inp.maxLength=ArmyManage.NAME_MAX;inp.value=a.name||'';inp.placeholder=armyName(a);inp.setAttribute('aria-label','Army name');inp.style.cssText='width:min(220px,60%);padding:6px;border-radius:6px;border:1px solid #c9a24a;background:#2a2113;color:#fff;font-size:15px';
      const save=()=>{a.name=ArmyManage.cleanName(inp.value)||undefined;if(!a.name)delete a.name;root.dataset.rename='';armiesPanel();info(a.name?'Army named '+a.name+'.':'Army name cleared.')};
      inp.onkeydown=e=>{if(e.key==='Enter')save();if(e.key==='Escape'){root.dataset.rename='';armiesPanel()}};head.append(inp,mini('Save',save),mini('Cancel',()=>{root.dataset.rename='';armiesPanel()}));setTimeout(()=>inp.focus(),0)}
    else{const nm=document.createElement('b');nm.className='aname';nm.textContent=armyName(a);head.append(nm);if(S.selected===a.id){const t=document.createElement('small');t.textContent=' \u00b7 selected';head.append(t)}}
    const line=document.createElement('div');line.className='ainfo';line.innerHTML='<small>'+(cm?'Led by '+cm.name:'<b style="color:#ffb3a0">No commander</b>')+' \u00b7 '+a.count+'/'+cap+' soldiers<br>'+TROOP_TYPES.map(t=>Math.floor(tr[t]||0)+' '+Economy.TROOPS[t].label).join(' \u00b7 ')+'<br><span class="astat">'+armyStatus(a)+'</span></small>';
    const row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap';
    row.append(mini('Locate',()=>locateArmy(a)),mini('Rename',()=>{root.dataset.rename=a.id;armiesPanel()}),
      mini('Halt',()=>{cmds.dispatch({type:'halt',army:a.id},{tick:Math.floor(S.time)});info(armyName(a)+' halts.');armiesPanel()},!isMarching(a)||inFight(a),'Stop a marching army where it stands'),
      mini('Send home',()=>{const hb=homeBase(a);if(hb){order(a,{x:hb.x+3,y:hb.y+2});armiesPanel()}},inFight(a)||!homeBase(a)||(here&&isCastle(here)&&!isMarching(a)),'March to your nearest keep'),
      mini('Split in two',()=>{const r=splitArmy(a);info(r.ok?armyName(a)+' splits: '+r.army.count+' soldiers form a new army under '+r.cm.name+'.'+(r.kept>0?' '+r.kept+' did not fit and wait in the keep.':''):r.reason);armiesPanel();hud()},!here||inFight(a),here?'Half the soldiers form a new army under a free commander':'Only at a keep'));
    card.append(head,line,row);
    if(here){for(const b of all)if(b!==a&&keepOfArmy(b)===here){const r2=document.createElement('div');r2.className='hand';r2.style.cssText='display:flex;flex-wrap:wrap;align-items:center;margin-top:3px';const lab=document.createElement('small');lab.textContent='Hand to '+armyName(b)+':';lab.style.marginRight='4px';r2.append(lab);
      for(const[label,n]of[['10',10],['half',Math.ceil(a.count/2)],['all',a.count]])r2.append(mini(label,()=>{const r=handOverTo(a,b,n);info(r.ok?r.moved+' soldiers go to '+armyName(b)+'.'+(r.disbanded?' '+armyName(a)+' is disbanded.':''):r.reason);armiesPanel();hud()},inFight(a)||inFight(b)));card.append(r2)}}
    root.append(card)});
  if(!all.length)h('<b>You have no armies.</b> Form one at a keep: open a place you hold and tap its hall.');
  panel.scrollTop=st}
hudEl.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#armiesbtn')){if(panel.style.display==='block'&&panel.querySelector('#armiespanel'))panel.style.display='none';else armiesPanel()}});
// ---- city tabs (game/city-tabs.js): a bottom bar inside a town you hold, one switchable panel above it (Build, Citizens, Army, Economy, Kingdom).
// Badges show what needs a look without opening each tab: idle builders with something affordable, low mood or full homes, a starving army, resources running out.
const CT_H=56,CT_IC={food:'\u{1F33E}',wood:'\u{1FAB5}',stone:'\u{1FAA8}',iron:'\u26CF',gold:'\u{1FA99}'};let ctBar=null,ctShown=null;
function ctMake(){ctBar=document.createElement('div');ctBar.id='citytabs';ctBar.setAttribute('role','tablist');ctBar.style.cssText='position:fixed;left:0;right:0;bottom:0;box-sizing:border-box;height:calc('+CT_H+'px + env(safe-area-inset-bottom));padding:0 4px env(safe-area-inset-bottom);display:none;gap:2px;z-index:9;background:linear-gradient(#3a2d1a,#2a2013);border-top:2px solid #c9a24a';
  for(const[id,icon,label]of CityTabs.TABS){const b=document.createElement('button');b.dataset.tab=id;b.setAttribute('role','tab');b.setAttribute('aria-label',label);b.style.cssText='position:relative;flex:1 1 0;min-width:0;min-height:48px;padding:2px 0;border:0;border-radius:8px;background:transparent;color:#f1e6c8;font:600 11px system-ui;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px';
    b.innerHTML='<span style="font-size:20px;line-height:1">'+icon+'</span><span>'+label+'</span><i class="ctbadge" style="display:none;position:absolute;top:2px;right:calc(50% - 24px);min-width:16px;height:16px;border-radius:8px;padding:0 3px;box-sizing:border-box;font:700 11px/16px system-ui;font-style:normal;text-align:center;color:#fff"></i>';
    b.onclick=()=>{const cur=panel.querySelector('#tabpanel');if(cur&&panel.style.display==='block'&&cur.dataset.tab===id){panel.style.display='none';ctRefresh()}else cityTab(id)};ctBar.append(b)}
  document.body.append(ctBar)}
function ctSync(){const show=!!(inside&&inside.pl.owner==='you'&&!battle&&!offer&&!atlas);if(show===ctShown)return;ctShown=show;if(!ctBar)ctMake();ctBar.style.display=show?'flex':'none';
  const lift=show?'calc('+(CT_H+8)+'px + env(safe-area-inset-bottom))':'';panel.style.bottom=lift||'calc(8px + env(safe-area-inset-bottom))';$('info').style.bottom=lift||'';if(show)ctRefresh()}
function ctRefresh(){if(!ctBar||!ctShown)return;const cur=panel.style.display==='block'&&panel.querySelector('#tabpanel'),bd=CityTabs.badges(Economy,K);
  for(const b of ctBar.children){const id=b.dataset.tab,on=!!cur&&cur.dataset.tab===id;b.style.background=on?'#5b3b1a':'transparent';b.style.boxShadow=on?'inset 0 0 0 2px #c9a24a':'none';b.setAttribute('aria-selected',String(on));
    const x=bd[id],el=b.querySelector('.ctbadge');el.style.display=x.text?'block':'none';el.textContent=x.text;el.style.background=x.level==='warn'?'#c0392b':'#2e8b57'}}
function cityTab(id){const st=panel.scrollTop;sel=null;keepFocus=false;rosterOpen=false;realmOpen=false;panel.innerHTML='';panel.style.display='block';
  const root=document.createElement('div');root.id='tabpanel';root.dataset.tab=id;panel.append(root);
  const close=document.createElement('button');close.textContent='\u2715';close.setAttribute('aria-label','Close');close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #c9a24a;background:#3a2a18;color:#fff';close.onclick=()=>{panel.style.display='none';ctRefresh()};root.append(close);
  const h=t=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 6px';d.innerHTML=t;root.append(d);return d};
  const cost=c=>Object.keys(c).map(r=>CT_IC[r]+' '+c[r]).join(' \u00b7 ');
  const bar=(f,col)=>'<div style="height:8px;background:#2a2113;border-radius:4px;margin:3px 0"><div style="height:8px;border-radius:4px;background:'+col+';width:'+Math.round(Math.max(0,Math.min(1,f))*100)+'%"></div></div>';
  const rb=(label,fn,off)=>{const b=document.createElement('button');b.textContent=label;b.disabled=!!off;b.style.cssText='margin:3px;padding:9px 12px;min-height:44px;border-radius:8px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font-size:14px'+(off?';opacity:.5':'');b.onclick=fn;root.append(b);return b};
  if(id==='build'){const q=CityTabs.buildQueue(Economy,K),cat=CityTabs.catalog(Economy,K);
    h('<b>\u{1F528} Build</b> \u00b7 builders '+q.busy+'/'+q.builders+(q.busy<q.builders?' <span style="color:#9fe08a">('+(q.builders-q.busy)+' idle)</span>':'')+'<br><small>Tap an empty tile in the town to place a building, or a building to upgrade it.</small>');
    if(q.items.length){h('<b>Under construction</b>');for(const i of q.items)h('\u{1F6A7} '+i.name+' \u00b7 '+(i.upgrade?'upgrade to ':'')+'tier '+i.tier+' \u00b7 <b>'+fmtTime(i.remaining)+'</b>')}else h('<small>Nothing is being built.</small>');
    h('<b>What you can build</b>');for(const c of cat)h('<span style="color:'+(c.affordable?'#f1e6c8':'#ffb3a0')+'"><b>'+c.name+'</b> \u00d7'+c.done+(c.going?' (+'+c.going+' building)':'')+'</span><br><small>'+cost(c.cost)+(c.lack?' \u00b7 <span style="color:#ffb3a0">'+c.lack+'</span>':'')+'</small>')}
  else if(id==='citizens'){const z=CityTabs.citizens(Economy,K);
    h('<b>\u{1F465} Citizens</b> \u00b7 '+z.pop+' of '+z.cap+' homes'+bar(z.pop/z.cap,'#7fb0e6')+'Mood <b>'+z.moodWord+' ('+z.moodPct+'%)</b> \u00b7 your people work at '+z.outputPct+'%'+bar(Math.min(1,z.mood),z.moodPct<60?'#d86a5a':'#7fd67a'));
    h('Tax <b>'+z.taxPct+'%</b> \u00b7 about '+fmtN(z.taxGold)+' gold an hour <small>(a guess; higher tax lowers mood)</small>');
    rb('\u2212 5%',()=>{kcmds.dispatch({type:'setTax',value:Math.max(0,Math.round((K.tax-.05)*100)/100)});hud();cityTab(id)},K.tax<=0);rb('+ 5%',()=>{kcmds.dispatch({type:'setTax',value:Math.min(1,Math.round((K.tax+.05)*100)/100)});hud();cityTab(id)},K.tax>=1);
    h('<b>Advice</b>');for(const a of z.advice)h('\u2022 '+a)}
  else if(id==='army'){const a=CityTabs.army(Economy,K),L=t=>Economy.TROOPS[t].label;
    h('<b>\u2694 Army</b> \u00b7 '+a.total+' soldiers<br><small>Waiting in the castle keep: '+TROOP_TYPES.map(t=>Math.floor(a.inKeep[t]||0)+' '+L(t)).join(' \u00b7 ')+' \u00b7 in your armies: '+Math.floor(a.fielded)+'</small>');
    h(a.barracks?'Barracks tier '+a.barracks+' \u00b7 training queue '+a.queued+'/'+a.cap:'<small>Build a Barracks to train soldiers.</small>');
    for(const t of a.queue)h('\u{1F6E1} '+t.count+' '+L(t.type)+' \u00b7 next in about '+fmtTime(t.left/Math.max(1,t.count)));
    h('Upkeep: '+CT_IC.food+' '+a.upkeep.food.toFixed(1)+' food and '+CT_IC.gold+' '+a.upkeep.gold.toFixed(1)+' gold an hour'+(a.unpaid>0?'<br><b style="color:#ffb3a0">Unpaid: soldiers will desert if this goes on.</b>':''));
    const c=cityOf(inside.pl),hi=c?c.tiles.findIndex(t=>t.building==='Hall'):-1;rb('\u{1F3F0} Open the keep',()=>{if(hi>=0){keepFocus=true;sel=null;showInView(hi);showTile(hi);ctRefresh()}},hi<0);rb('Manage armies',()=>armiesPanel())}
  else if(id==='economy'){h('<b>\u{1FA99} Economy</b> \u00b7 per real hour, after upkeep');
    for(const r of CityTabs.economyRows(Economy,K)){const col=r.rate>=0?'#9fe08a':'#ff8a7a',eta=r.etaSec!=null?(r.rate<0?' \u00b7 empty in '+fmtTime(r.etaSec):' \u00b7 full in '+fmtTime(r.etaSec)):(r.status==='full'?' \u00b7 store full':'');
      h(CT_IC[r.res]+' <b>'+r.res+'</b> '+fmtN(r.stock)+(r.cap?' / '+fmtN(r.cap):'')+' <span style="color:'+col+'">'+(r.rate>=0?'+':'')+fmtN(r.rate)+'/h</span><small>'+eta+'</small>'+(r.cap?bar(r.fill,r.status==='full'?'#e0b040':'#c9a24a'):''))}
    h('<small>Storage caps what the farms and mines add; a Warehouse raises it. Gold has no cap.</small>');
    {const acc=CityTabs.hubAccess(S.places,S.armies);h('<b>\u{1F4B0} Trade</b>');
      if(!acc.length)h('<small>Trade hubs buy and sell food, wood, stone and iron for gold. Take a trade hub, or park an army beside one, to open its market.</small>');
      for(const a of acc){const t=CityTabs.tradeRows(AdaptMarket,Market,Economy,K,a.hub);h('<b>'+a.hub.name+'</b> <small>(hub treasury '+fmtN(t.gold)+' gold \u00b7 5% handling fee)</small>');
        if(!t.warehouse){h('<small>Build a Warehouse to trade here.</small>');continue}
        for(const r of t.rows){h(CT_IC[r.key]+' <b>'+r.key+'</b> \u00b7 hub has '+fmtN(r.stock)+' \u00b7 about '+r.price+' gold each');const line=document.createElement('div');line.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:0 0 8px';root.append(line);
          for(const c of r.cells){const b=document.createElement('button');b.textContent=(c.side==='buy'?'Buy ':'Sell ')+c.n;b.disabled=!c.ok;b.title=c.ok?(c.side==='buy'?'Costs ':'Earns ')+Math.abs(c.net)+' gold':'Not possible now';b.setAttribute('aria-label',b.textContent+' '+r.key+(c.ok?' for '+Math.abs(c.net)+' gold':''));
            b.style.cssText='margin:0;padding:6px 2px;min-height:44px;border-radius:8px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font-size:13px'+(c.ok?'':';opacity:.5');
            b.onclick=()=>{const q=AdaptMarket.quote(K,a.hub,c.side,r.key,c.n,false);if(!q){info('The trade fell through: prices moved.');cityTab(id);return}Object.assign(K,q.patch);info((c.side==='buy'?'Bought ':'Sold ')+c.n+' '+r.key+' at '+a.hub.name+' for '+(c.side==='buy'?q.gross+q.fee:q.gross-q.fee)+' gold.');hud();cityTab(id)};line.append(b)}}}}}
  else{const places=S.places.filter(p=>p.owner==='you'),z=CityTabs.citizens(Economy,K);
    h('<b>\u{1F451} Kingdom</b> \u00b7 '+inside.pl.name+'<br><small>Keep tier '+Economy.keepTier(K)+' \u00b7 mood '+z.moodPct+'% \u00b7 '+places.length+' places held \u00b7 armies '+myArmies().length+'/'+armyCap()+' \u00b7 commanders '+(K.commanders||[]).length+'</small>');
     {const rn=CityTabs.renownInfo(Renown,K);h('<b>\u{1F396} '+rn.title+'</b> \u00b7 renown '+rn.points+(rn.next?' \u00b7 '+rn.need+' more for '+rn.next:' \u00b7 highest rank')+'<br><small>Renown comes from battles you win. Rank perks are not active yet.</small>')}
    rb('Realms and envoys',()=>{realmPanel();ctRefresh()});rb('Commanders',()=>{rosterPanel();ctRefresh()});rb('Manage armies',()=>{armiesPanel();ctRefresh()});rb('Leave to the map',()=>{leavePlace();ctSync();ctRefresh()})}
  panel.scrollTop=st;ctRefresh()}
// ---- commanders roster: the crown button in the top bar opens it from anywhere (map, city or after a battle)
const RCOL={Common:'#d8d8cc',Uncommon:'#7fd67a',Rare:'#6ab0ff',Epic:'#c996ff',Legendary:'#ffb040'};let rosterOpen=false;
const pctOf=v=>(v>=0?'+':'')+Math.round(v*100)+'%';
function rosterCard(cm){const d=document.createElement('div'),m=Commanders.mods(cm),need=Commanders.xpFor(cm.level+1),all=myArmies(),mine=all.length>1?army():all[0],led=all.find(z=>z.id===cm.army),leads=!!led&&(all.length===1||led===mine);
  d.style.cssText='border:1px solid '+RCOL[cm.rarity]+';border-radius:10px;padding:6px 8px;margin:4px 0;background:rgba(0,0,0,.25)';
  const sk=cm.skills.map(x=>{const minor=x[0]==='~',n2=minor?x.slice(1):x,info2=Commanders.SKILLS[n2];return n2+(minor?' (minor)':'')+' · '+info2.text.toLowerCase()+(info2.active?'':' <i>(coming)</i>')}).join('<br>');
  const uq=cm.unique?'<br><b>'+cm.unique+'</b>'+(Commanders.UNIQUE_ACTIVE[cm.name]?'':' <i>(coming)</i>'):'';
  d.innerHTML='<b style="color:'+RCOL[cm.rarity]+'">'+cm.name+'</b> <small>'+cm.rarity+' · level '+cm.level+(cm.level<Commanders.MAX_LEVEL?' · '+Math.round(cm.xp)+'/'+need+' xp':' · top level')+(led?' · <b>leads '+(all.length>1?'an army of '+led.count:'your army')+'</b>':' · <i>free</i>')+'</small>'+
    '<br><small>'+sk+uq+'<br>Leads up to '+m.size+' soldiers'+([['damage',m.dmg],['armor',m.armor],['morale',m.morale],['march',m.speed],['upkeep',m.upkeep]].filter(x=>Math.round((x[1]-1)*100)!==0).map(x=>' · '+x[0]+' '+pctOf(x[1]-1)).join('')||' · level bonuses start at level 2')+'</small>';
  if(cm.level<Commanders.MAX_LEVEL){const bar=document.createElement('div');bar.style.cssText='height:4px;background:#2a2113;border-radius:2px;margin:4px 0';bar.innerHTML='<div style="height:4px;border-radius:2px;background:#c9a24a;width:'+Math.min(100,Math.round(cm.xp/need*100))+'%"></div>';d.append(bar)}
  if(led){const tr=troopsOf(led),sub=document.createElement('div');sub.innerHTML='<small>Army: '+led.count+'/'+m.size+' · '+TROOP_TYPES.map(t=>Math.floor(tr[t]||0)+' '+Economy.TROOPS[t].label).join(', ')+(led.path&&led.prog&&!led.prog.done?' · marching':'')+'</small>';d.append(sub);
    d.append(btn(S.selected===led.id?'Selected · show on map':'Select · show on map',null,()=>{S.selected=led.id;rosterOpen=false;panel.style.display='none';if(inside)leavePlace();centerOn(led);info(cm.name+'\'s army is selected: '+led.count+' soldiers. Tap the map to send it.')}))}
  else d.append(Object.assign(document.createElement('div'),{innerHTML:'<small>Free. Form an army with '+cm.name.split(' ')[0]+' at a keep: open a place you hold and tap its hall.</small>'}));
  if(all.length>1&&!mine&&!led)d.append(btn('Lead the selected army','Select one of your armies on the map first',()=>{}));
  else if(mine&&!leads)d.append(btn(all.length>1?'Lead the selected army':'Lead your army',null,()=>{const r=kcmds.dispatch({type:'assign',commander:cm.id,army:mine.id});info(r.ok?cm.name+' now leads your army (up to '+m.size+' soldiers).':r.reason);rosterPanel();hud()}));
  return d}
function centerOn(a){const[sx,sy]=toScreen(a.x,a.y);cam.x+=(sx-cv.width/2)/cam.s;cam.y+=(sy-cv.height/2)/cam.s;clamp()}
function rosterPanel(){const st=panel.scrollTop;rosterOpen=true;sel=null;panel.innerHTML='';panel.style.display='block';
  const close=document.createElement('button');close.textContent='✕';close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #c9a24a;background:#3a2a18;color:#fff';close.onclick=()=>{rosterOpen=false;panel.style.display='none'};panel.append(close);
  const h=t=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 6px';d.innerHTML=t;panel.append(d)};
  h('<b>Your commanders</b> ('+(K.commanders||[]).length+') · every army needs one; a higher level leads a bigger, tougher army. Experience comes from battles.');
  h('<small><b>Armies '+myArmies().length+'/'+armyCap()+'</b> · one for your castle and one more for each place you hold (up to '+Commanders.ARMY_CAP+'). Armies are formed and filled at a keep: open a place you hold and tap its hall.</small>');
  for(const cm of K.commanders||[])panel.append(rosterCard(cm));
  h(Commanders.tavernTier(K)?'<small>New candidates at your Tavern in '+fmtTime(Commanders.nextSetIn(K))+'. Tap the Tavern in your castle to hire.</small>':'<small>Build a Tavern in your castle to hire more commanders.</small>');
  panel.scrollTop=st}
{const cb=document.createElement('button');cb.id='cbtn';cb.textContent='👑';cb.title='Commanders';cb.setAttribute('aria-label','Commanders');cb.style.cssText='margin-left:auto;flex:none;min-width:44px;min-height:40px;padding:4px 10px;border-radius:10px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font-size:20px';
  cb.onclick=()=>{if(rosterOpen){rosterOpen=false;panel.style.display='none'}else rosterPanel()};$('top').append(cb)}
// ---- realms: diplomacy with the rival kingdoms (relations, envoys, trade, war). Rules follow the live game's factions.js.
let realmOpen=false;const RSTAT={Ally:'#4caf6a',Neutral:'#b9a77a',War:'#d24a3c'};
function metKingdom(k){if(!k.met&&(S.places.some(p=>p.owner===k.id&&Fog.explored(FG,p.x,p.y))||S.armies.some(a=>a.kid===k.id&&seeFoe(a)))){k.met=true;toast('You have met '+k.name+' ('+k.style.toLowerCase()+' ruler)','\u{1F3F3}')}return!!k.met}
function treatyDay(){return Math.floor(S.time/Kingdoms.TREATY_DAY)}
function signPact(k,kind){const o=Kingdoms.pactOffer(k,kind,K.res.gold);if(!o.ok){info(o.reason);return false}K.res.gold-=o.cost;const day=treatyDay();k.pact=AdaptTreaties.propose(k,kind,day);Object.assign(k,AdaptTreaties.step(k,day,'accept',k.id).patch);
  info(k.name+' signs a '+Kingdoms.PACTS[kind].label.toLowerCase()+' with you for '+(k.pact.until-day)+' days. '+Kingdoms.PACTS[kind].what+'.');toast(Kingdoms.PACTS[kind].label+' with '+k.name,'\u{1F4DC}');hud();return true}
function tickPacts(){for(const k of S.kingdoms.kingdoms){if(!Kingdoms.pactActive(k))continue;const r=AdaptTreaties.step(k,treatyDay());Object.assign(k,r.patch);if(k.pact.status==='expired')toast('Your '+Kingdoms.PACTS[k.pact.kind].label.toLowerCase()+' with '+k.name+' has ended','\u{1F4DC}')}}
function breakPact(k){if(!Kingdoms.pactActive(k))return;const kind=k.pact.kind,r=AdaptTreaties.step(k,treatyDay(),'attack','you');Object.assign(k,r.patch);toast('You broke the '+Kingdoms.PACTS[kind].label.toLowerCase()+' with '+k.name+': relations '+k.relation,'\u{1F4DC}')}
function realmPanel(){const st=panel.scrollTop;realmOpen=true;rosterOpen=false;sel=null;panel.innerHTML='';panel.style.display='block';
  const close=document.createElement('button');close.textContent='\u2715';close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #c9a24a;background:#3a2a18;color:#fff';close.onclick=()=>{realmOpen=false;panel.style.display='none'};panel.append(close);
  const h=t=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 6px';d.innerHTML=t;panel.append(d)};
  const al=S.kingdoms.kingdoms.filter(k=>!k.fallen&&Kingdoms.statusOf(k)==='Ally').length;
  const sm=Kingdoms.summary(S.kingdoms);
  h('<b data-realm>Realms</b> \u00b7 <span style="color:#4caf6a">'+sm.allies+(sm.allies===1?' ally':' allies')+'</span> \u00b7 <span style="color:#d24a3c">'+sm.wars+' at war</span>'+(sm.fallen?' \u00b7 '+sm.fallen+' fallen':'')+(sm.income?' \u00b7 \u{1FA99} +'+Math.round(sm.income)+'/min from allies':'')+'<br><small>Relations run from -100 (war at '+Kingdoms.WAR_AT+') to 100 (ally at '+Kingdoms.ALLY_AT+'). Each envoy adds '+Kingdoms.ENVOY_GAIN+'. Feelings drift slowly back to each ruler\'s nature ('+Kingdoms.BASE_REL.Good+' good, 0 neutral, '+Kingdoms.BASE_REL.Evil+' evil).</small>');
  for(const k of S.kingdoms.kingdoms){const card=document.createElement('div'),met=metKingdom(k),stt=Kingdoms.statusOf(k),r=k.relation||0,col='rgb('+k.color.join(',')+')';
    card.style.cssText='border:1px solid #6b5530;border-left:6px solid '+(met?col:'#555')+';border-radius:10px;padding:8px 10px;margin:6px 0;background:rgba(0,0,0,.18)';
    if(!met){card.innerHTML='<b>An unknown kingdom</b><br><small>Explore the map to meet it.</small>';panel.append(card);continue}
    const held=Kingdoms.heldBy(S.places,k).length,arms=Kingdoms.myArmies(S.armies,k).length,wars=S.kingdoms.kingdoms.filter(o=>o!==k&&!o.fallen&&Kingdoms.relBetween(k,o)<=Kingdoms.WAR_AT&&o.met).map(o=>o.name);
    const sg=Kingdoms.strength(k,S.places,S.armies),pen='<span aria-hidden="true" style="float:right;width:34px;height:44px;margin:0 0 4px 8px;background:'+col+';clip-path:polygon(0 0,100% 0,100% 78%,50% 100%,0 78%);border-top:3px solid rgba(255,255,255,.35);display:flex;align-items:center;justify-content:center;font-size:18px;text-shadow:0 1px 2px #000">'+Kingdoms.STYLE_ICON[k.style]+'</span>';
    card.innerHTML=pen+'<b style="color:'+col+'">'+k.name+'</b> <span style="background:'+RSTAT[stt]+';color:#111;border-radius:6px;padding:0 6px;font-size:12px;font-weight:700">'+(k.fallen?'Fallen':stt)+'</span>'+(Kingdoms.pactActive(k)?' <span style="background:#c9a24a;color:#111;border-radius:6px;padding:0 6px;font-size:12px;font-weight:700">'+Kingdoms.PACTS[k.pact.kind].label+' \u00b7 '+Kingdoms.pactDaysLeft(k,treatyDay())+' days left</span>':'')+'<br><small>'+k.style+' ruler \u00b7 '+k.alignment+' \u00b7 '+held+' place'+(held===1?'':'s')+(sg.capital?'':' (capital lost)')+' \u00b7 '+arms+' arm'+(arms===1?'y':'ies')+(wars.length?' \u00b7 at war with '+wars.join(', '):'')+'</small><br><small>\u2694 '+sg.soldiers+' soldiers in the field \u00b7 \u{1F6E1} '+sg.garrison+' in garrisons \u00b7 \u{1FA99} treasury '+Math.round(k.gold)+'</small>'+(k.lords&&k.lords.length?'<br><small>Lords: '+lordLine(k)+'</small>':'')+
      '<div style="position:relative;height:10px;border-radius:5px;background:linear-gradient(90deg,#7a2a22 0%,#7a2a22 35%,#5a5040 35%,#5a5040 80%,#2f6a3c 80%);margin:6px 0 2px"><div style="position:absolute;top:-3px;left:calc('+((r+100)/2)+'% - 3px);width:6px;height:16px;border-radius:3px;background:#fff"></div></div><small>Relations '+r+' \u00b7 '+Kingdoms.outlook(k)+'</small>';
    if(!k.fallen){const row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';
      const btn=(t,ok,fn,why)=>{const b=document.createElement('button');b.textContent=t;b.disabled=!ok;b.title=why||'';b.style.cssText='flex:1 1 auto;min-height:40px;padding:6px 10px;border-radius:9px;border:2px solid #c9a24a;background:'+(ok?'#5b3b1a':'#3a3226')+';color:'+(ok?'#fff':'#998')+';font-size:14px';b.onclick=fn;row.append(b);return b};
      btn('Envoy +'+Kingdoms.ENVOY_GAIN+' (\u{1FA99} '+Kingdoms.ENVOY_GOLD+')',K.res.gold>=Kingdoms.ENVOY_GOLD&&r<100,()=>{if(K.res.gold<Kingdoms.ENVOY_GOLD)return;K.res.gold-=Kingdoms.ENVOY_GOLD;const was=Kingdoms.statusOf(k);Kingdoms.sendEnvoy(k);const now=Kingdoms.statusOf(k);info('Your envoy brings gifts to '+k.name+'. Relations '+k.relation+'.'+(was!==now?' You are now '+(now==='Ally'?'allies':now==='Neutral'?'at peace':'at war')+'.':''));if(was!==now)toast(now==='Ally'?k.name+' is now your ally':now==='Neutral'?'Peace with '+k.name:'War with '+k.name,'\u{1F3F3}');hud();realmPanel()});
      btn('Trade \u{1F33E} '+Kingdoms.TRADE_FOOD+' \u2192 \u{1FA99} '+Kingdoms.TRADE_GOLD,Kingdoms.canTrade(k)&&K.res.food>=Kingdoms.TRADE_FOOD,()=>{if(K.res.food<Kingdoms.TRADE_FOOD||!Kingdoms.trade(k))return;const got=Math.round(Kingdoms.TRADE_GOLD*Kingdoms.tradeBonus(k));K.res.food-=Kingdoms.TRADE_FOOD;K.res.gold+=got;info('You sold '+Kingdoms.TRADE_FOOD+' food to '+k.name+' for '+got+' gold.');hud();realmPanel()},Kingdoms.tradeBlock(k,K.res.food)||'Sell food for gold');
      {const why=Kingdoms.tradeBlock(k,K.res.food);if(why){const n=document.createElement('div');n.style.cssText='flex:1 0 100%;font-size:12px;color:#b9a77a';n.textContent='Trade: '+why;row.append(n)}}
      for(const kind of(stt==='War'?['truce']:['peace','trade-pact'])){const o=Kingdoms.pactOffer(k,kind,K.res.gold),d=Kingdoms.PACTS[kind];btn(d.label+' (\u{1FA99} '+d.gold+')',o.ok,()=>{signPact(k,kind);realmPanel()},o.reason||d.what);
        if(!o.ok&&!Kingdoms.pactActive(k)){const n=document.createElement('div');n.style.cssText='flex:1 0 100%;font-size:12px;color:#b9a77a';n.textContent=d.label+': '+o.reason;row.append(n)}}
      if(Kingdoms.pactActive(k)){const n=document.createElement('div');n.style.cssText='flex:1 0 100%;font-size:12px;color:#b9a77a';n.textContent='Treaty: '+Kingdoms.PACTS[k.pact.kind].what+'. Attacking them breaks it and costs relations.';row.append(n)}
      if(stt!=='War'){const wb=btn('Declare war',true,()=>{if(!wb.dataset.sure){wb.dataset.sure='1';wb.textContent='Tap again: war on '+k.name;return}Kingdoms.declareWar(k);info('You declared war on '+k.name+'. Every style of ruler will now march on your places.');toast('War with '+k.name,'\u2694');realmPanel()})}
      card.append(row)}
    panel.append(card)}
  panel.scrollTop=st}
{const rb=document.createElement('button');rb.id='rbtn';rb.textContent='\u{1F3F3}';rb.title='Realms';rb.setAttribute('aria-label','Realms');rb.style.cssText='margin-left:6px;flex:none;min-width:44px;min-height:40px;padding:4px 10px;border-radius:10px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font-size:20px';
  rb.onclick=()=>{if(realmOpen){realmOpen=false;panel.style.display='none'}else realmPanel()};$('cbtn').after(rb)}
setInterval(()=>{tickPacts();for(const k of S.kingdoms.kingdoms)metKingdom(k);if(realmOpen&&panel.style.display==='block'&&panel.querySelector('[data-realm]')&&!panel.matches(':hover')&&!(panel.querySelector('[data-sure]')))realmPanel();else if(!panel.querySelector('[data-realm]'))realmOpen=false},2000);
// screen position (CSS px) of a tile's centre in the open city view: used by tests and the tutorial
// screen position (CSS px) of a tile's picture in the open city view (a building's footprint centre, else the spot): for tests and the tutorial
// (it first brings the tile into view, and for open ground picks a point that is not covered by a neighbour's picture)
function tileScreen(i){peaceView(inside.pl);showInView(i);const B=insideBox(),v=inside.pv.vis.get(i),city=cityOf(inside.pl),k=devicePixelRatio,up=upright(),pv=inside.pv;let x,y;
  if(v&&city.tiles[i].building){x=v.x+v.w/2;y=v.y+v.h*.6;for(const fy of[.6,.4,.2,0,-.3,-.6,.8]){for(const fx of[.5,.3,.7]){const tx=v.x+v.w*fx,ty=v.y+v.h*fy;if(insideHit(B.ox+tx*B.u,B.oy+ty*B.u)===i){x=tx;y=ty;break}}if(insideHit(B.ox+x*B.u,B.oy+y*B.u)===i)break}}else{const q=City.tileCenter(city,i,{upright:up});x=q.x;y=q.y;
    for(const[fx,fy]of[[0,0],[0,.35],[.3,.3],[-.3,.3],[.3,0],[-.3,0],[0,-.3],[.3,-.3],[-.3,-.3]]){const tx=q.x+fx*pv.tw,ty=q.y+fy*pv.th;if(insideHit(B.ox+tx*B.u,B.oy+ty*B.u)===i){x=tx;y=ty;break}}}
  return[(B.ox+x*B.u)/k,(B.oy+y*B.u)/k]}
// bring a tile into view (the panel can cover the lower screen, so it goes in the upper middle)
function showInView(i){peaceView(inside.pl);skipIntro();const v=inside.pv.vis.get(i),q=v?{x:v.x+v.w/2,y:v.y+v.h/2}:City.tileCenter(cityOf(inside.pl),i,{upright:upright()}),B=insideBox();inside.cam.cx=q.x;inside.cam.cy=q.y+B.A.h*.2/B.u;clampCam(inside.cam)}  // a third of the way down, clear of the panel
addEventListener('resize',()=>{if(inside){inside.layout=layoutOf(inside.pl,true);inside.pv=null;peaceView(inside.pl);inside.cam=fitTown();placeButtons()}});
setInterval(()=>{for(const id in S.cities)for(const t of S.cities[id].tiles)if(t.gateWear>0)t.gateWear=Math.max(0,t.gateWear-1/3600); // a damaged gate is repaired over an hour
  hud();if(rosterOpen&&panel.style.display==='block')rosterPanel();if(panel.style.display==='block'&&panel.querySelector('#armiespanel')&&!panel.querySelector('input:focus'))armiesPanel();if(panel.style.display==='block'&&panel.querySelector('#tabpanel'))cityTab(panel.querySelector('#tabpanel').dataset.tab);ctSync();ctRefresh();if(inside){inside.layout=layoutOf(inside.pl,true);if(sel!=null&&panel.style.display==='block'&&!panel.querySelector('input:focus'))showTile(sel)}},1000);hud();
// ---- notifications: a short toast when something you started finishes (a building, a tier, research, soldiers, new Tavern candidates)
const toastBox=document.createElement('div');toastBox.id='toasts';toastBox.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 64px);z-index:20;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(92vw,420px)';document.body.append(toastBox);
const toastLog=[];
function toast(text,icon){toastBox.style.top=(barY()+(battle&&battle.view?60:8))+'px';   // in a battle: below its score and hint lines
    // below the top bar, which wraps to several lines on a phone
  toastLog.push({t:Date.now(),text});if(toastLog.length>40)toastLog.shift();const d=document.createElement('div');d.className='toast';
  d.style.cssText='background:rgba(32,24,14,.94);border:2px solid #c9a24a;color:#ffe9b0;border-radius:10px;padding:8px 12px;font:600 14px system-ui;box-shadow:0 4px 14px rgba(0,0,0,.4);opacity:0;transform:translateY(-8px);transition:opacity .25s,transform .25s;max-width:100%';
  d.textContent=(icon?icon+' ':'')+text;toastBox.append(d);while(toastBox.children.length>3)toastBox.firstChild.remove();
  requestAnimationFrame(()=>{d.style.opacity='1';d.style.transform='none'});setTimeout(()=>{d.style.opacity='0';setTimeout(()=>d.remove(),300)},4200)}
// what is running now, so a tick can tell what finished
function econSnap(){const sites=[];for(const c of K.cities)c.tiles.forEach((t,i)=>{if(t.remaining>0&&t.building)sites.push({c,i,name:t.building,to:t.pending||t.level||1})});
  return{sites,research:K.researching.map(q=>q.tech+'|'+q.level),reserve:Object.assign({},K.reserve),slot:Math.floor((K.t||0)/Commanders.SLOT)}}
function econEvents(before){const out=[],L=t=>Economy.TROOPS[t]?Economy.TROOPS[t].label:t;
  for(const s of before.sites){const t=s.c.tiles[s.i];if(t.building===s.name&&!(t.remaining>0)){const pl=S.places.find(p=>p.id===s.c.id);out.push({icon:'🏗',text:s.name+(s.to>1?' reached tier '+s.to:' is built')+(pl&&pl!==S.places[0]?' in '+pl.name:'')})}}
  const now=new Set(K.researching.map(q=>q.tech+'|'+q.level));for(const r of before.research)if(!now.has(r)){const[tech,lv]=r.split('|');out.push({icon:'📜',text:'Research done: '+tech+' '+lv})}
  const got=Object.keys(K.reserve).map(t=>[t,Math.floor((K.reserve[t]||0)-(before.reserve[t]||0))]).filter(x=>x[1]>0);if(got.length)out.push({icon:'⚔',text:got.map(([t,n])=>n+' '+L(t)).join(', ')+' trained · waiting in the castle keep'});
  if(Commanders.tavernTier(K)&&Math.floor((K.t||0)/Commanders.SLOT)>before.slot)out.push({icon:'🍺',text:'New commanders at the Tavern'});
  return out}
let trainAgg=null;
// resource sites: claimed by parking an army beside them, they pay every hour (game/landmarks.js). Rivals raid them too (not allies).
const NODE_IC={iron:'⛏',harbor:'⚓'};
function nodeArmies(){return S.armies.filter(a=>a.owner==='you'||(a.role==='kingdom'&&kingOf(a.kid)&&Kingdoms.statusOf(kingOf(a.kid))!=='Ally'))}
function nodeRates(){return Landmarks.rates(S.nodes||[],'you')}
function nodeTick(dt){const nd=S.nodes||[];if(!nd.length)return;
  for(const ch of Landmarks.tick(nd,nodeArmies().filter(a=>!inFight(a)),dt,a=>a.owner==='you'?'you':a.kid)){
    if(ch.to==='you'){const pay=Landmarks.pays(ch.node),t=Object.entries(pay).map(([r,v])=>LOOT_IC[r]+' '+v+'/h').join(' ');info('Your army claims the '+ch.node.name+'. It pays '+t+' while you hold it.');toast('Claimed the '+ch.node.name,NODE_IC[ch.node.kind])}
    else if(ch.from==='you'){const k=kingOf(ch.to);info((k?k.name:'A rival')+' takes the '+ch.node.name+' from you. Park an army beside it to take it back.');toast('Lost the '+ch.node.name,'⚠')}}
  const r=nodeRates(),cap=Economy.storage(K);for(const x in r){const v=r[x]*dt/3600;K.res[x]=x==='gold'?K.res[x]+v:Math.max(K.res[x],Math.min(cap,K.res[x]+v))}}
function econTick(dt){const b=econSnap();Economy.tick(K,dt);for(const e of econEvents(b)){
    if(e.icon==='⚔'){const now=Date.now(),got=Object.keys(K.reserve).map(t=>[t,Math.floor((K.reserve[t]||0)-(b.reserve[t]||0))]).filter(x=>x[1]>0);
      if(trainAgg&&now<trainAgg.until&&trainAgg.el.isConnected){for(const[t,n]of got)trainAgg.counts[t]=(trainAgg.counts[t]||0)+n;trainAgg.until=now+3000;
        const txt=Object.entries(trainAgg.counts).map(([t,n])=>n+' '+Economy.TROOPS[t].label).join(', ')+' trained · waiting in the castle keep';trainAgg.el.textContent='⚔ '+txt;toastLog[toastLog.length-1]={t:now,text:txt};continue}
      toast(e.text,e.icon);trainAgg={until:now+3000,counts:Object.fromEntries(got),el:toastBox.lastChild};continue}
    toast(e.text,e.icon)}}
// ---- saves: the world and kingdom are kept on this device and restored when you come back. The map itself is rebuilt from its seed.
// Time keeps running while you are away (up to 14 days): buildings finish, research completes, soldiers train, garrisons regrow,
// and a "while you were away" summary says what happened.
// SAVE_V 2: the map grew from 128 x 128 to 192 x 192 (2026-12-19); saves also record N so a size change never loads a mismatched world
const SAVE_KEY='ascension-redesign-save',SAVE_V=2,AUTOSAVE_S=15;
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
function saveData(){const cities={};for(const id in S.cities)cities[id]=S.cities[id];
  return{v:SAVE_V,N,savedAt:Date.now(),ids:ids.save(),S:{time:S.time,speed:S.speed,places:S.places,armies:S.armies,cities,ruins:S.ruins||[],sites:S.sites||[],nodes:S.nodes||[],coolUntil:S.coolUntil||0,life:S.life,kingdoms:S.kingdoms,scouts:S.scouts},fog:Fog.encode(FG),K:Object.assign({},K,{cities:undefined,cityIds:K.cities.map(c=>c.id)})}}
let lastSave=0;
function saveGame(why){if(battle||offer||contact||window.__noSave)return false;/* __noSave: tests that edit the stored save by hand */try{const ok=store.set(SAVE_KEY,JSON.stringify(saveData()));if(ok)lastSave=Date.now();return ok}catch(e){return false}}
// a destroyed camp leaves the list shorter, and a save from before dens/ruins has none: both are fine
function validSave(d){return!!(d&&d.v===SAVE_V&&d.N===N&&d.S&&Array.isArray(d.S.places)&&d.S.places.length>=1&&d.S.places[0].kind==='castle'&&d.S.places.every(p=>p&&typeof p.id==='string'&&Places.KINDS[p.kind])&&d.K&&d.K.res)}
function loadGame(){const raw=store.get(SAVE_KEY);if(!raw)return null;let d;try{d=JSON.parse(raw)}catch(e){d=null}
  if(!validSave(d)){store.set(SAVE_KEY+'-unreadable',raw);store.del(SAVE_KEY);return{bad:true}}
  // restore (in place: other code holds S, K and the city objects)
  S.time=d.S.time||0;S.speed=d.S.speed||1;S.places=d.S.places;S.armies=d.S.armies;S.cities=d.S.cities||{};S.ruins=d.S.ruins||[];{const D=freshDiscoveries();for(const den of D.dens)if(!S.places.some(p=>p.id===den.id)){Places.init(den);S.places.push(den)}S.sites=Array.isArray(d.S.sites)?d.S.sites:D.ruins}if(Array.isArray(d.S.nodes))S.nodes=d.S.nodes;else{const G=freshLandmarks();S.nodes=G.nodes;for(const p of G.places)if(!S.places.some(q=>q.id===p.id)){Places.init(p);S.places.push(p)}}S.coolUntil=d.S.coolUntil||0;S.life=d.S.life&&d.S.life.nextPatrol?d.S.life:Life.state();S.scouts=Scouts.restore(d.S.scouts);
  if(d.S.kingdoms&&Array.isArray(d.S.kingdoms.kingdoms))S.kingdoms=d.S.kingdoms;else{S.kingdoms=Kingdoms.state();const G=freshKingdoms();S.kingdoms.kingdoms=G.kingdoms;for(const p of G.places)if(!S.places.some(q=>q.id===p.id)){Places.init(p);S.places.push(p)}}
  giveLords();
  for(const a of S.armies)if(a.held){a.target=a.held;a.held=null}   // a defence left open when the page closed: the rival comes again
  ownerColors();S.selected=null;if(!Fog.decode(FG,d.fog)){FG.seen.fill(0);FG.rev++}fogSnap=true;
  for(const k of Object.keys(K))delete K[k];Object.assign(K,d.K);K.cities=(d.K.cityIds||[]).map(id=>S.cities[id]).filter(Boolean);delete K.cityIds;S.kingdom=K;
  for(const kind in d.ids||{})ids.claim(kind+'-'+d.ids[kind]);
  return{d,away:Math.max(0,(Date.now()-d.savedAt)/1000)}}
function catchUpAway(seconds){seconds=Math.min(seconds,14*24*3600);if(seconds<30)return null;const r0=Object.assign({},K.res),ev=[];let left=seconds;
  while(left>0){const d=Math.min(60,left),b=econSnap();Economy.tick(K,d);Places.tick(S.places,d);{const r=nodeRates(),cap=Economy.storage(K);for(const x in r){const v=r[x]*d/3600;K.res[x]=x==='gold'?K.res[x]+v:Math.max(K.res[x],Math.min(cap,K.res[x]+v))}}ev.push(...econEvents(b));left-=d}
  const gain=Economy.RES.map(r=>[r,Math.floor(K.res[r]-r0[r])]).filter(x=>x[1]!==0);return{seconds,ev,gain}}
function awayPanel(sum){const d=document.createElement('div');d.id='away';d.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:21;width:min(90vw,380px);max-height:70vh;overflow:auto;background:#20180e;border:2px solid #c9a24a;border-radius:14px;padding:14px;color:#f1e6c8;font:14px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.5)';
  const ic={food:'🌾',wood:'🪵',stone:'🪨',iron:'⛏',gold:'🪙'},ev=sum.ev.slice(0,10);
  d.innerHTML='<b style="color:#ffd978;font-size:16px">While you were away · '+fmtTime(sum.seconds)+'</b>'+(sum.seconds>=14*24*3600?'<br><small>(time away counts up to 14 days)</small>':'')+
    '<div style="margin:8px 0">'+(sum.gain.length?sum.gain.map(([r,v])=>ic[r]+' '+(v>0?'+':'')+fmtN(v)).join(' &nbsp; '):'Your stores did not change.')+'</div>'+
    (ev.length?ev.map(e=>'<div>'+e.icon+' '+e.text+'</div>').join('')+(sum.ev.length>ev.length?'<div><small>and '+(sum.ev.length-ev.length)+' more</small></div>':''):'<div>Nothing finished.</div>');
  const ok=document.createElement('button');ok.textContent='Continue';ok.style.cssText='margin-top:10px;width:100%;padding:10px;border-radius:10px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font:bold 15px system-ui';ok.onclick=()=>d.remove();d.append(ok);document.body.append(d)}
// the ⚙ menu: when it last saved, save now, start a new game
function gameMenu(){rosterOpen=false;sel=null;panel.innerHTML='';panel.style.display='block';const h=t=>{const d=document.createElement('div');d.style.cssText='margin:2px 0 8px';d.innerHTML=t;panel.append(d)};
  const close=document.createElement('button');close.textContent='✕';close.style.cssText='float:right;padding:4px 10px;border-radius:8px;border:1px solid #c9a24a;background:#3a2a18;color:#fff';close.onclick=()=>{panel.style.display='none'};panel.append(close);
  h('<b>Game</b><br><small>Your game saves itself on this device every '+AUTOSAVE_S+' seconds and when you leave the page. '+(lastSave?'Last saved '+fmtTime((Date.now()-lastSave)/1000)+' ago.':'Not saved yet.')+' Time keeps running while you are away (up to 14 days).</small>');
  panel.append(btn('Save now',battle||offer||contact?'Not during a battle':null,()=>{h(saveGame('menu')?'Saved.':'Could not save on this device (storage is blocked or full).')}));
  panel.append(btn('Fog of war: '+(fogOn?'ON (tap to turn off)':'OFF (tap to turn on)'),null,()=>{fogOn=!fogOn;fogDirty=true;fogSnap=true;try{localStorage.setItem('ascension-fog',fogOn?'1':'0')}catch(e){}if(typeof miniKey!=='undefined')miniKey='';gameMenu()}));
  panel.append(btn('New game (erases this save)',null,()=>{if(!confirm('Start a new game? Your current kingdom on this device will be erased.'))return;store.del(SAVE_KEY);newGame=true;location.reload()}));
  if(toastLog.length)h('<b>Recent</b><br><small>'+toastLog.slice(-8).reverse().map(x=>x.text).join('<br>')+'</small>')}
let newGame=false;
{const gb=document.createElement('button');gb.id='gbtn';gb.textContent='⚙';gb.title='Game: save, new game';gb.setAttribute('aria-label','Game menu');gb.style.cssText='margin-left:auto;flex:none;min-width:44px;min-height:40px;padding:4px 10px;border-radius:10px;border:2px solid #c9a24a;background:#3a2a18;color:#fff;font-size:20px';
  gb.onclick=()=>{if(panel.style.display==='block'&&panel.querySelector('b')&&panel.querySelector('b').textContent==='Game')panel.style.display='none';else gameMenu()};
  const cb=document.getElementById('cbtn'),box=document.createElement('div');box.id='topbtns';cb.before(box);const rb=document.getElementById('rbtn');box.append(gb,cb);if(rb){box.append(rb);rb.style.marginLeft='0'}gb.style.marginLeft='0';cb.style.marginLeft='0';
  const lay=()=>{const narrow=innerWidth<560;box.style.cssText='margin-left:auto;flex:none;display:flex;gap:6px;flex-direction:'+(narrow?'column':'row');for(const b of[gb,cb,rb].filter(Boolean)){b.style.minHeight='40px';b.style.minWidth='44px';b.style.fontSize=narrow?'18px':'20px';b.style.padding=narrow?'2px 8px':'4px 10px'}};lay();addEventListener('resize',lay)}
setInterval(()=>{if(!newGame)saveGame('auto')},AUTOSAVE_S*1000);
addEventListener('pagehide',()=>{if(!newGame)saveGame('leave')});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&!newGame)saveGame('hidden')});
{const r=loadGame();if(r&&r.bad)setTimeout(()=>info('The world has grown since your last save, or the save could not be read, so a new game has started. (The old save is kept on this device.)'),50);
  else if(r){setTimeout(rebake,30);const sum=catchUpAway(r.away);if(sum)awayPanel(sum);hud()}}
const baseFrame=frame;
Sprites.init(()=>{});
// ---- 7z-2 minimap: the whole N x N world (192 x 192 since 2026-12-19) in a corner. One pixel per map cell (hillshaded biome colours, territory tint, fog),
// scaled up with smoothing; places, sites, armies and the camera frame are drawn live on top. Tap or drag on it to jump the view.
const miniBox=document.createElement('div');miniBox.id='mini';
miniBox.style.cssText='position:fixed;right:8px;z-index:6;display:none;border:2px solid #c9a24a;border-radius:10px;background:#12100b;box-shadow:0 2px 8px rgba(0,0,0,.5);overflow:hidden;touch-action:none;user-select:none';
const miniCv=document.createElement('canvas');miniCv.style.cssText='display:block;width:100%;height:100%;image-rendering:auto;touch-action:none';miniBox.append(miniCv);
// 🔭 Scout: shown while one of your armies is selected on the map; tap it, then tap where the scouts should ride
const scoutBtn=document.createElement('button');scoutBtn.id='scoutBtn';scoutBtn.setAttribute('aria-label','Send scouts');
scoutBtn.style.cssText='position:fixed;z-index:8;right:10px;display:none;min-height:44px;padding:6px 12px;border-radius:10px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font:600 15px system-ui';
document.body.append(scoutBtn);
scoutBtn.addEventListener('click',e=>{e.stopPropagation();const a=army();if(!a)return;if(scoutMode){scoutMode=false;scoutSync();info('Scouting cancelled.');return}
  const why=Scouts.cannot(S.scouts,a);if(why){info('Cannot send scouts: '+why+'.');return}scoutMode=true;scoutSync();info('Tap the map where the scouts should ride.')});
function scoutSync(){const a=army(),show=!!a&&!inside&&!battle&&!offer&&!contact&&!atlas&&panel.style.display!=='block';scoutBtn.style.display=show?'':'none';if(!show){scoutMode=false;return}
  const out=Scouts.outOf(S.scouts,a.id);scoutBtn.textContent=scoutMode?'\u2715 Cancel scout':out?'\u{1F52D} Scouts out':'\u{1F52D} Scout';scoutBtn.disabled=!!out&&!scoutMode;scoutBtn.style.opacity=out&&!scoutMode?'.6':'1';
  scoutBtn.style.bottom=($('info').getBoundingClientRect().height+18)+'px'}
const miniBtn=document.createElement('button');miniBtn.id='miniBtn';miniBtn.textContent='\u{1F5FA}';miniBtn.setAttribute('aria-label','Toggle minimap');
miniBtn.style.cssText='position:fixed;right:8px;z-index:6;display:none;width:40px;height:40px;border-radius:10px;border:2px solid #c9a24a;background:#5b3b1a;color:#fff;font-size:20px;padding:0';
document.body.append(miniBox,miniBtn);
let miniOpen=true,miniKey='',miniBase=document.createElement('canvas'),miniDrag=false,miniSize=0,miniTop=-1;miniBase.width=miniBase.height=N;
try{if(localStorage.getItem('ascension-minimap')==='0')miniOpen=false}catch(e){}
miniBtn.onclick=()=>{miniOpen=!miniOpen;try{localStorage.setItem('ascension-minimap',miniOpen?'1':'0')}catch(e){}miniKey=''};
function miniRebuild(){const mc=miniBase.getContext('2d'),id=mc.createImageData(N,N),d=id.data;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,nm=T.NAMES[w.biome[i]];let c=COL[nm]||[120,120,120];
    // hillshade: light from the upper left, slope from the neighbouring heights
    const e=w.elev,eL=e[y*N+Math.max(0,x-1)],eR=e[y*N+Math.min(N-1,x+1)],eU=e[Math.max(0,y-1)*N+x],eD=e[Math.min(N-1,y+1)*N+x],sh=Math.max(-.28,Math.min(.28,((eL-eR)+(eU-eD))*2.2));
    let r=c[0]*(1+sh),g=c[1]*(1+sh),b=c[2]*(1+sh);
    if(nm==='mountain'){const k=Math.max(0,(e[i]-1)*5);r+=(236-r)*Math.min(.5,k);g+=(240-g)*Math.min(.5,k);b+=(244-b)*Math.min(.5,k)}
    const k0=y*TGN+x,ta=TAl[k0]*1.9;     // territory tint (about 2x stronger than on the map)
    if(ta>.02){r+=(TR[k0]-r)*ta;g+=(TGc[k0]-g)*ta;b+=(TB[k0]-b)*ta}
    const st=fogOn?Fog.state(FG,x,y):2;                    // fog: hidden = nearly black, remembered = dimmed
    const f=st===0?.08:st===1?.62:1,o=i*4;d[o]=Math.max(0,Math.min(255,r*f+(st===0?10:0)));d[o+1]=Math.max(0,Math.min(255,g*f+(st===0?12:0)));d[o+2]=Math.max(0,Math.min(255,b*f+(st===0?18:0)));d[o+3]=255}
  mc.putImageData(id,0,0)}
function miniLayout(){const portrait=innerHeight>innerWidth,sz=Math.round(Math.max(96,Math.min(portrait?124:150,innerWidth*.34,innerHeight*.36)));
  const top=barY()+8;if(sz!==miniSize||top!==miniTop){miniSize=sz;miniTop=top;miniBox.style.width=miniBox.style.height=sz+'px';miniBox.style.top=top+'px';miniBtn.style.top=top+'px';const px=Math.round(sz*devicePixelRatio);if(miniCv.width!==px){miniCv.width=miniCv.height=px}}}
function miniDraw(){const c=miniCv.getContext('2d'),S0=miniCv.width,k=S0/N;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.clearRect(0,0,S0,S0);c.drawImage(miniBase,0,0,S0,S0);
  const dot=(x,y,r,fill,stroke)=>{c.beginPath();c.arc((x+.5)*k,(y+.5)*k,r*devicePixelRatio,0,7);c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=1.2*devicePixelRatio;c.strokeStyle=stroke;c.stroke()}};
  const rgb=o=>{const q=OWNER_RGB[o]||[200,200,200];return 'rgb('+q.join(',')+')'};
  if(VOLC&&Fog.explored(FG,VOLC.x,VOLC.y)){c.save();c.translate((VOLC.x+.5)*k,(VOLC.y+.5)*k);const q=3.6*devicePixelRatio;c.beginPath();c.moveTo(0,-q);c.lineTo(q,q*.8);c.lineTo(-q,q*.8);c.closePath();c.fillStyle='#e0572a';c.strokeStyle='#2a1208';c.lineWidth=1.2*devicePixelRatio;c.fill();c.stroke();c.restore()}   // volcano marker
  for(const n of S.nodes||[])if(Fog.explored(FG,n.x,n.y))dot(n.x,n.y,1.6,n.kind==='iron'?'#b8c0c8':'#6fd0e8','#15120c');
  for(const pl of S.places){if(!seePlace(pl))continue;const big=pl.kind==='castle'||pl.kind==='town'||pl.kind==='hub',sq=pl.kind==='den';const col=sq?'#9a5ac0':(pl.owner==='neutral'?'#d8cfb4':rgb(pl.kingdom||pl.owner));
    if(pl.kind==='castle'||isCastle(pl)){c.save();c.translate((pl.x+.5)*k,(pl.y+.5)*k);c.fillStyle=col;c.strokeStyle='#fff';c.lineWidth=1.4*devicePixelRatio;const s=4.6*devicePixelRatio;c.beginPath();c.rect(-s,-s,2*s,2*s);c.fill();c.stroke();c.restore()}
    else dot(pl.x,pl.y,big?3.6:2.6,col,'#15120c')}
  for(const a of S.armies){if(a.owner!=='you'&&!seeFoe(a))continue;if(a.owner!=='you'&&a.role==='caravan')continue;const you=a.owner==='you';dot(a.x,a.y,you?3.2:2.4,you?'#5aa0ff':'#e0463c','#fff')}
  // the screen frame: the ground rectangle you can see (the map is tilted, so the box is the flat footprint of the screen)
  const x0=cam.x,x1=cam.x+cv.width/cam.s,y0=cam.y/TILT,y1=(cam.y+cv.height/cam.s)/TILT;
  c.lineWidth=1.8*devicePixelRatio;c.strokeStyle='#ffe9a0';c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=2*devicePixelRatio;c.strokeRect(Math.max(0,x0)*k,Math.max(0,y0)*k,(Math.min(N,x1)-Math.max(0,x0))*k,(Math.min(N,y1)-Math.max(0,y0))*k);c.shadowBlur=0}
let miniLast=0,miniBuilt=0;
function miniSync(now){const on=!battle&&!inside&&!offer&&!atlas;miniBtn.style.display=on&&!miniOpen?'block':'none';miniBox.style.display=on&&miniOpen?'block':'none';if(!on)return;
  miniLayout();if(!miniOpen)return;
  const army=S.armies.reduce((s,a)=>s+((a.owner==='you'||seeFoe(a))?1:0),0);
  const key=FG.rev+':'+FG.visRev+':'+fogOn+':'+S.places.map(p=>p.owner).join('')+':'+miniSize;if(key!==miniKey&&now-miniBuilt>250){miniKey=key;miniBuilt=now;miniRebuild();miniLast=0}
  if(now-miniLast>90){miniLast=now;miniDraw()}}
function miniGo(e){const r=miniBox.getBoundingClientRect(),fx=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),fy=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
  cam.x=fx*N-cv.width/cam.s/2;cam.y=fy*N*TILT-cv.height/cam.s/2;clamp();miniLast=0}
miniBox.addEventListener('pointerdown',e=>{e.stopPropagation();miniDrag=true;miniBox.setPointerCapture(e.pointerId);miniGo(e)});
miniBox.addEventListener('pointermove',e=>{if(miniDrag){e.stopPropagation();miniGo(e)}});
miniBox.addEventListener('pointerup',e=>{miniDrag=false});miniBox.addEventListener('pointercancel',()=>{miniDrag=false});
miniBox.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
window.slice={signPact,breakPact,tickPacts,treatyDay,cityTab,ctSync,ctRefresh,armiesPanel,splitArmy,handOverTo,armyName,keepOfArmy,ROAD,get BASE(){return BASE},report,roadShare,get RINGS(){return window.__ringC},get FALLS(){if(!FALLS)FALLS=buildFalls();return FALLS},miniBase,get atlas(){return atlas},enterAtlas,leaveAtlas,atlasFit,atlasToScreen,atlasToWorld,atlasMarks,atlasTap,mapMinS,atlasMinK,zoom,get GLINTS(){return GLINTS},deco,Scouts,sendScout,scoutBtn,get scoutMode(){return scoutMode},VOLC,CANY,CD,hAt,miniRebuild,miniDraw,get miniOpen(){return miniOpen},set miniOpen(v){miniOpen=!!v;miniKey=''},miniBox,miniBtn,miniCv,Landmarks,realmPanel,metKingdom,get realmOpen(){return realmOpen},offerDefence,startDefence,defenceTroops,defendersAt,resolveRaid,Kingdoms,kingEnv,kingOf,rivalText,Life,lifeEnv,Discoveries,freshDiscoveries,grantLoot,poiAt,poiText,get fogOn(){return fogOn},set fogOn(v){fogOn=v},FG,Fog,FA,fogTick,fogBuild,fogSources,fogRuns,get fogSnap(){return fogSnap},set fogSnap(v){fogSnap=v},get FRUN(){return FRUN},fgC,seeFoe,seePlace,saveGame,loadGame,saveData,catchUpAway,econSnap,econEvents,toast,get toastLog(){return toastLog},SAVE_KEY,gameMenu,skipIntro,startIntro,INTRO,get intro(){return inside&&inside.intro},clampCam,miniRect,insidePointer,get insideCam(){return inside&&inside.cam},insideBox,peaceView,insideHit,showInView,fitTown,formArmy,formBlock,transfer,poolOf,armiesAt,picks,pickOf,keepSection,centerOn,armyCap,holdings,myArmies,S,w,T,cmds,ids,cam,draw,order,tap,army,get contact(){return contact},get battle(){return battle},Squads,get offer(){return offer},endOffer,offerBattle,finishBattle,toScreen,toWorld,tileScreen,lineupOf:lineup,fieldBox,viewSize,upright,Places,City,layoutOf,cityOf,K,kcmds,Economy,rosterPanel,Commanders,commanderOf,showTile,rebake,enterPlace,fitBattle,battleBox,bpos,leavePlace,get inside(){return inside}};
requestAnimationFrame(frame);
})();
