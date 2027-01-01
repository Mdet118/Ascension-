// Adapter for manually entered campaign battles. Unattended fights keep the synchronous resolver.
(function(root){
'use strict';
const Rules=typeof module!=='undefined'?require('./rules'):root.BattleRules,Land=typeof module!=='undefined'?require('./field'):root.BattleField,War=typeof module!=='undefined'?require('../warbook'):root.Warbook;
// GUESS: at most two support armies per side within 90 battle seconds.
function routes(game,b,site){
 if(!game.S?.armies||!game.T)return [];
 const occupied=new Set(b.defend?game.defendersAt(b.defend):[]);
 const enemy=b.foe.kid||b.foe.place?.kingdom, list=[];
 for(const a of game.S.armies){
  if(a===b.me||a===b.foe||a.id==null||a.id===b.me.id||a.id===b.foe.id||occupied.has(a)||a.held||a.rush||!(a.count>0))continue;
  const own=a.owner==='you',k=a.kid&&game.kingOf(a.kid);
  const rival=enemy&&enemy===a.kid;
  if(!own&&(a.role!=='kingdom'||!k||k.fallen||(!rival&&game.Kingdoms.statusOf(k)!=='Ally')))continue;
  const dest=a.path&&!a.prog?.done&&a.path.at(-1);
  const inbound=a.attack===b.foe.id&&a.attack!=null||dest&&Math.hypot(dest.x-site.x,dest.y-site.y)<3;
  if(own&&!inbound&&(dest||a.attack))continue;
  if(Math.hypot(a.x-site.x,a.y-site.y)>160)continue;
  const path=game.T.findPath(game.w,a,site,game.ROAD,{snapTo:true});
  if(!path?.length||Math.hypot(path.at(-1).x-site.x,path.at(-1).y-site.y)>2)continue;
  if(path.length>1)path[0]={x:a.x,y:a.y};
  const cmd=own&&game.commanderOf?.(a);
  const speed=game.BASE*(own?1:a.speed||.8)*(a.slow>0?.55:1)*(cmd?game.Commanders.mods(cmd).speed:1);
  const eta=Math.max(1,Math.ceil(game.T.travelTime(game.w,path,speed,game.ROAD).seconds));
  if(!(eta<=90))continue;
  const troops={infantry:0,archers:0,cavalry:0};
  let left=a.count;
  for(const t in troops){troops[t]=Math.min(left,Math.max(0,Math.floor(a.troops?.[t]||0)));left-=troops[t];}
  troops.infantry+=left;
  list.push({id:a.id,name:a.lordName||(own?game.armyName?.(a):k.name)||String(a.id),team:Number(rival?!b.defend:!!b.defend),
   manual:own&&!inbound,eta,path,speed,troops,count:a.count});
 }
 list.sort((a,b)=>Number(a.manual)-Number(b.manual)||a.eta-b.eta);
 const used=[0,0];
 return list.filter(r=>used[r.team]++<2);
}
function send(s,r){
 if(s.winner||!s.available.includes(r))return false;
 s.available.splice(s.available.indexOf(r),1);
 const march={...r,at:s.time+r.eta,sent:s.time,index:s.marches.length};
 s.marches.push(march);s.pending.push(march);s.pending.sort((a,b)=>a.at-b.at);
 return true;
}
function settle(game,r){
 for(const m of r.marches){
  const a=game.S.armies.find(a=>a.id===m.id);
  if(!a||m.elapsed<=0)continue;
  const p=game.T.advance(game.w,m.path,{seg:0,f:0},m.elapsed,m.speed,game.ROAD);
  const pos=m.joined?m.path.at(-1):p;
  Object.assign(a,{x:pos.x,y:pos.y,path:m.joined?null:m.path,prog:m.joined?null:p,attack:null});
  if(a.role==='kingdom'){a.target='home';a.wait=0;}
  if(!m.joined)continue;
  a.count=Object.values(m.left).reduce((n,v)=>n+v,0);
  if(a.troops||a.owner==='you')a.troops=m.left;
  if(!a.count){game.S.armies=game.S.armies.filter(u=>u!==a);continue;}
  if(m.lost&&m.path.length>1){a.path=m.path.slice().reverse();a.prog={seg:0,f:0};a.rush=true;}
 }
}
// Who leads the other side decides how it fights in the open: bold charges, careful waits for you, cunning goes round.
// your rival when he is beside himself (grudge.js): he charges, and he wants you himself
const furious=(game,id)=>!!id&&game.K?.story?.rival===id&&!!root.Grudge?.furious(game.K.story);
function styleOf(game,b){
 const f=b.foe,k=f.kid&&game.kingOf?.(f.kid),lord=k?.lords?.find(l=>l.id===f.lord),p=lord?.personality;
 if(p&&furious(game,f.lord))return 'bold';
 if(p)return p.C>=4?'cunning':p.B>=4?'bold':p.B<=2?'careful':'bold';
 return f.role==='kingdom'?({Aggressive:'bold',Defensive:'careful',Expansionist:'cunning'})[k?.style]||'bold':'bold';
}
function abilityFor(b,R){return b.cmd&&R?R.abilityOf(b.cmd.skills?.[0]):null;}
// whose soldiers stand on each side (0 attacks, 1 defends): every empire dresses and arms its men in its own way (view.js, DRESS)
function lookOf(game,b,defending){const you=game.K?.playerEmpireId||game.S?.kingdom?.playerEmpireId||'aldmere',f=b.foe||{},k=f.kid&&game.kingOf?.(f.kid)||f.place?.kingdom&&game.kingOf?.(f.place.kingdom),foe=k?.empire||(f.role==='bandit'||['camp','den'].includes(f.place?.kind)?'bandit':f.place?.empire||'bandit');return defending?[foe,you]:[you,foe]}
// the lords themselves: your commander, and the lord who leads the other army. [attacker, defender]
// In a siege the lord of the place is one who leads no army; at your own castle you lead yourself.
function lordsOf(game,b,defending){const f=b.foe,place=b.defend||f.place,k=(f.kid||place?.kingdom)&&game.kingOf?.(f.kid||place.kingdom),strong=b.siege&&!defending&&(place?.capitalOf||['castle','town','fort'].includes(place?.kind)),l=k?.lords?.find(l=>l.id===f.lord)||(strong?(place.capitalOf&&k?.lords?.find(l=>l.ruler)||k?.lords?.find(l=>!game.S?.armies?.some(a=>a.lord===l.id))):null)||null,self=b.siege&&defending&&!b.cmd&&place===game.S?.places?.[0]?game.you?.():null;if(l&&b.siege&&!defending)b.host={lord:l.id,kid:k.id};
 const you=self?{name:self.name,id:self.id,might:3}:b.cmd?{name:b.cmd.name,id:b.cmd.lord||b.cmd.id,might:3+(b.cmd.level>=6?1:0)}:null,foe=l||f.lordName?{name:f.lordName||l.name,id:l?.id||f.lord,p:furious(game,l?.id||f.lord)?Object.assign({},l?.personality,{B:5}):l?.personality,might:(l?.personality?.B||3)>=4?4:3,bold:(l?.personality?.B||3)>=4||furious(game,l?.id||f.lord)}:null;
 const o=defending?[foe,you]:[you,foe];o.seed=Math.round(b.me.x*31+b.me.y*17);return o}
// rank of each kind of soldier, for the second skill (veterans.js): yours from the army screen, theirs from how strong the lord has grown
function ranksOf(game,b,defending){const mine=b.ranks||{},f=b.foe,place=f.place,t=(game.S?.time||0)/3600,n=Math.round(f.count||0),r=f.kid||place?.kingdom?1+(n>=120?1:0)+(t>1.5?1:0)+(t>5?1:0)+(place?.capitalOf?1:0):1,foe={infantry:r,archers:r,cavalry:r};return defending?[foe,mine]:[mine,foe]}
// siege engines on the field: yours are the ones your army brought (built in the Siege Workshop); a realm brings some with a big army. [attacker, defender]. GUESS
const gunners=(game,b)=>b.defend?(game.defendersAt?.(b.defend)||[]):[b.me];
function enginesOf(game,b,defending){const mine={bolt:0,stone:0},n=Math.round(b.foe.count||0);for(const a of gunners(game,b))for(const t in mine)mine[t]+=a?.engines?.[t]||0;for(const t in mine)mine[t]=Math.min(2,mine[t]);
 const foe=b.siege?defending?{bolt:1,stone:n>=180?2:1}:{}:b.foe.role==='kingdom'?{bolt:n>=100?1:0,stone:n>=180?1:0}:{};return defending?[foe,mine]:[mine,foe]}
// lost engines are gone; the others go on with the army
function keepGuns(game,b,left){const now={...left};for(const a of gunners(game,b))if(a?.engines)for(const t of ['bolt','stone']){const n=Math.min(a.engines[t]||0,now[t]||0),over=Math.max(0,(a.engines[t]||0)-2);now[t]=(now[t]||0)-n;a.engines[t]=n+over;}}
function arm(s,list){if(!list)return;for(const e of s.engines)if(s.field||!e.team)e.removed=true;
 list.forEach((o,team)=>{for(const type of ['bolt','stone'])for(let i=0;i<(o?.[type]||0);i++){const sg=type==='bolt'?-1:1,rock=type==='stone',x=s.field?sg*(11+i*11)*(team?-1:1):team?sg*(6+i*4):sg*(13+i*10),z=s.field?(team?-1:1)*70:team?-20-i*4:48;s.engines.push({id:s.engines.length,type,team,x,z,y:rock?2:1.6,hp:100,cool:2+s.engines.length*.3,period:rock?8:5,range:rock?64:50,angle:team?0:Math.PI,shots:0,mobile:true});}});}
const groundOf=(game,b,x,y)=>b.siege||!Land?null:Land.make(b.biome||'plains',(Math.imul(x+1,4457)^Math.imul(y+1,76543)^Math.imul(1+Math.floor((game.S?.time||0)/420),9176))>>>0);
// the weather of the map (weather.js) is the weather of the battle; night, sand and mist keep to the land
const skyOf=(game,g)=>{if(!Land)return'clear';const s=Land.sky(g,game.S?.time),W=root.Weather||root.parent?.Weather,C=root.Court||root.parent?.Court;if(!W||!C||!['clear','rain','snow'].includes(s))return s;const w=W.at(game.S?.time||0,C.seasonAt(game.S?.time||0));return w.kind==='dry'||w.k<.3?s==='rain'?'clear':s:w.kind==='rain'&&s==='clear'?'rain':s};
// your men do not storm a side without a gate when there is one round the corner
function approach(F,city,side){const ok=s=>{const f=F.front(city,s);return !f.solid};return [side,(side+1)%4,(side+3)%4,(side+2)%4].find(ok)??side}
function encounter(game,b){
 const place=b.defend||b.foe.place,defending=!!b.defend;
 const x=Math.round(place?.x??(b.me.x+b.foe.x)/2),y=Math.round(place?.y??(b.me.y+b.foe.y)/2);
 const city=place&&b.siege?game.cityOf(place):null,fort=defending&&city&&root.Fort?root.Fort.bonus(city):null;   // walls you designed yourself (fort.js)
 const sign=defending?-1:1,dx=(b.me.x-b.foe.x)*sign,dz=(b.me.y-b.foe.y)*sign;
 let side=Math.abs(dx)>Math.abs(dz)?(dx>0?1:3):(dz>0?0:2);
 if(city?.plan&&!defending&&root.Fort)side=approach(root.Fort,city,side);
 const enemy=b.foe.lordName||(defending?b.foe.kid&&game.kingOf?.(b.foe.kid)?.name:place?.name)||b.foe.name||'Rival';
 const names=defending?[enemy,'You']:['You',enemy],ground=place&&b.siege?null:groundOf(game,b,x,y),sky=skyOf(game,ground);if(ground)ground.sky=sky;   // night on the map is night in the battle; in a siege it is only light and fire
 const looks=lookOf(game,b,defending),own=(team,type)=>War?War.mods(looks[team],type,b.biome):{},scare=game.K?.wild?.cloak?root.Wilds?.CLOAK||.93:1,spirit=team=>{const mine=(team===0)===!defending;return(War?War.heart(mine?b.me:b.foe):1)*(mine?1:scare)};   // the bearskin cloak: enemies start with less courage
    // how each empire fights, and who is tired from the road
 return {sense:true,newcomer:root.navigator?.webdriver&&!root.__lessons?9:game.K?.led||9,ranks:ranksOf(game,b,defending),heroes:lordsOf(game,b,defending),engines:enginesOf(game,b,defending),ground,sky,support:routes(game,b,{x,y}),defending,city:city&&root.Fort&&(defending||city.own||city.plan)?Object.assign({},city,{fronted:true,dry:city.spoiled?.drain>(game.S?.time||0),jammed:city.spoiled?.ropes>(game.S?.time||0)}):city,side,names,x,y,biome:b.biome,empire:place?.empire,looks,id:place?.id,kind:place?.kind,
  groups:b.squads.map((q,index)=>{const team=Number((q.side==='you')===defending),m=own(team,q.type);return {index,team,type:q.type,
   count:Math.round(q.count),damage:(q.mult||1)*(m.damage||1),armor:(q.armor||1)*(m.armor||1)*(defending&&q.side==='you'&&fort?fort.armor:1),range:(q.rangeMul||1)*(m.range||1)*(defending&&q.side==='you'&&fort?fort.range:1),siege:q.siegeMul||1,morale:(q.moraleMul||1)*(m.morale||1)*spirit(team),floor:q.moraleFloor||0,charge:(q.chargeMul||1)*(m.charge||1),pace:m.pace||1,brace:m.brace||0,terror:m.terror||1}}),
  fort,foeLord:!!(b.foe.lord||place?.kingdom&&!defending),ability:abilityFor(b,Rules),style:styleOf(game,b)};
}
// In the open both armies stand in the same six blocks, face to face, so neither side starts with a better formation.
const TWIN={0:10,1:11,2:12,3:8,4:13,5:14};
function mirror(s){
 const ours=s.units.filter(u=>!u.team);
 s.units=ours.concat(ours.map((u,i)=>({...u,id:ours.length+i,team:1,squad:TWIN[u.squad],x:-u.x,z:-u.z,dx:-u.dx,angle:0,stage:'field',lane:0})));
}
// Bound render cost by grouping large formations. The sum of the stacks equals the real roster.
function populate(s,c,S){
 if(s.field){mirror(s);for(const e of s.engines)e.removed=true;}   // siege engines stay at sieges
 const original=s.units;s.units=[];s.pending=[];s.capacity={};s.score=[0,0];s.campaign=true;
 s.morale={};s.nerve={};s.rout={};s.struck={};s.breaks=[];s.deeds={};s.by=null;s.spent=[false,false];s.focus=s.focus||{};s.style=c.style||null;
 if(c.fort&&!s.field&&!s.front){s.gates[0]=Math.round(s.gates[0]*c.fort.gate);s.gateMax=[Math.round((s.gateMax?.[0]||100)*c.fort.gate),s.gateMax?.[1]||100];}
 s.foe=+!c.defending;s.sense=!!c.sense;s.lords=[null,null];s.lords[+!!c.defending]=c.ability||null;if(c.style&&c.foeLord)s.lords[s.foe]=c.foeAbility||{bold:'charge',cunning:'volley',careful:'shield'}[c.style]||null;
 for(const g of c.groups){
  if(!g.count)continue;
  const slots=original.filter(u=>u.team===g.team&&(u.bow?'archers':S.kind(u.squad)===2?'cavalry':'infantry')===g.type);
  if(!slots.length)throw Error('Unknown troop type');
  const n=Math.min(slots.length,g.count);
  for(let i=0;i<n;i++){
   const u=slots[Math.floor((i+.5)*slots.length/n)];
   const weight=Math.floor((i+1)*g.count/n)-Math.floor(i*g.count/n);
   const hp=(S.Rules?S.Rules.HP:u.hp)*weight*g.armor;
   s.units.push({...u,id:s.units.length,group:g.index,weight,baseHp:hp/weight,hp,damage:g.damage,rangeMul:g.range,siegeMul:g.siege,charge:g.charge||1,pace:g.pace||1,brace:g.brace||0,terror:g.terror||1});
   s.nerve[u.squad]=(g.morale||1)*(1+(g.floor||0));s.morale[u.squad]=(S.Rules?S.Rules.START:80)*(g.morale||1);
   s.capacity[u.squad]=(s.capacity[u.squad]||0)+hp;s.score[u.team]+=weight;
  }
 }
 s.initial=s.score.slice();if(S.Skills)S.Skills.setup(s,c.looks,S.kind);if(S.Vets)S.Vets.setup(s,c.ranks,u=>u.bow?'archers':S.kind(u.squad)===2?'cavalry':'infantry');if(s.field)s.land=c.ground||null;s.sky=c.sky||s.land?.sky||'clear';if(c.heroes&&S.Hero&&!(s.village&&!s.field&&!c.heroes[1]))S.Hero.setup(s,c.heroes);
 arm(s,c.engines);
 // the garrison stands together: behind the second wall when there is one, else behind the gate
 if(s.front)for(const u of s.units)if(u.team&&!u.high&&u.stage==='guard'){const to=s.front.second?2:1;if(u.zone!==to){u.z+=to===2?-34:30;u.zone=to;}}
 // a third wall: one block waits behind it, in front of the keep
 if(s.third)for(const u of s.units)if(u.team&&!u.high&&u.stage==='guard'&&u.squad===14){u.zone=3;u.z=-60.4-u.rank*1.3;}
 // a big army must not run through a drawn wall in a blink: its gates count in time, not in points (200 attackers is the measure)
 if(s.front&&!s.gateScale){const k=s.gateScale=Math.max(.5,s.score[0]/200);s.gates=s.gates.map(g=>g*k);s.gateMax=s.gateMax.map(g=>g*k);}
 s.available=[...(c.support||[])];s.marches=[];
 for(const r of c.support||[])if(!r.manual)send(s,r);
 // Engines are encounter equipment. No scripted trial reinforcements or extra troops.
 return s;
}
function result(s,c){
 const counts=c.groups.map(()=>0);
 for(const u of s.units)if(u.hp>0&&u.group!=null)counts[u.group]+=u.weight;
 const attackerWon=s.surrendered?c.defending:s.field?s.winner==='Merrow wins':s.winner==='Keep captured';
 const marches=s.marches.map(m=>{
  const left={infantry:0,archers:0,cavalry:0};
  for(const u of s.units)if(u.march===m.index&&u.hp>0)left[u.type]+=u.weight;
  return {...m,left,elapsed:s.time-m.sent,joined:!!m.joined,lost:!!m.team===attackerWon};
 });
 const guns=s.engines.some(e=>e.mobile)||c.engines?['bolt','stone'].reduce((o,t)=>(o[t]=s.engines.filter(e=>e.mobile&&e.team===+!!c.defending&&e.type===t&&e.hp>0).length,o),{}):null;
 return {guns,counts,marches,won:attackerWon!==c.defending,gate:s.front?s.gates[0]*100/s.gateMax[0]:s.village?s.gates[0]*100/55:s.gates[1],side:s.side,usedPower:!!(s.spent&&s.spent[+!!c.defending]),duel:s.duelWon==null?null:s.duelWon,lordDown:!!(s.heroes&&s.heroes[s.foe]&&s.heroes[s.foe].hp<=0)};
}
function apply(b,r){
 if(b.over||typeof r?.won!=='boolean'||!Array.isArray(r.counts)||r.counts.length!==b.squads.length||
  !b.squads.every((q,i)=>Number.isInteger(r.counts[i])&&r.counts[i]>=0&&r.counts[i]<=Math.round(q.start)))return false;
 b.squads.forEach((q,i)=>{q.count=r.counts[i];q.dead=!q.count;});
 if(b.siege&&Number.isFinite(r.gate)){
  const gates=b.blocks.filter(g=>g.t==='gate'&&g.max>0).sort((a,b)=>a.ti-b.ti);
  const gate=r.side===0?gates[gates.length-1]:r.side===2?gates[0]:null;
  if(gate)gate.hp=Math.min(gate.hp,gate.max*Math.max(0,r.gate)/100);
 }
 b.over={winner:r.won?'you':'foe'};return true;
}
// A fight nobody watches: the same battle, the same rules, without the pictures. Returns the result, or null when it cannot run.
function resolve(game,b,E){
 E=E||{S:root.Siege,L:root.Settlement};
 if(!E.S||!E.L)return null;
 const S=E.S,c=encounter(game,b),mine=+c.defending;let s;
 if(c.city){s=S.trial(S.create(c.side));E.L.initialize(s,c.city);populate(s,c,S);S.loadDefense(s,{});}
 else{s=S.field({biome:c.biome||'plains'});populate(s,c,S);}                  // a commander gives the orders you are not there to give; without one the men just go at them
 if(c.style&&!s.field)s.deputy=b.cmd?'careful':'bold';                          // in the open your men use their own good sense (siege.js, sense), just as when you lead them and say nothing
 for(let i=0;i<6000&&!s.winner;i++){
  S.tick(s,1/15);
  if(!s.field&&i%15===0&&s.lords[mine]&&!s.spent[mine]&&s.time>12){                      // the lord uses his one order when the line starts to give
   const m=Object.entries(s.lines||{}).filter(([,g])=>g.team===mine).map(([q])=>s.morale[q]);
   if(m.length&&m.reduce((x,y)=>x+y,0)/m.length<60)S.power(s,mine);
  }
 }
 if(!s.winner)s.winner=s.field?(s.score[0]>s.score[1]?'Merrow wins':'Ravenhost wins'):'Defenders hold';
 const r=result(s,c);r.time=s.time;
 if(!apply(b,r))return null;if(r.guns)keepGuns(game,b,r.guns);return r;
}
// Hand the result to the campaign, then place the armies that marched in.
function conclude(game,b,r){
 // The campaign owns XP, gate wear, ownership, retreats and casualties.
 game.finishBattle();
 // The base resolver floors victorious armies at one. A surviving support army
 // can win even when the original contingent was completely destroyed.
 const winner=r.won?b.me:b.foe;
 if(r.marches.some(m=>m.joined&&!m.lost)&&!b.squads.some(q=>q.side===b.over.winner&&q.count))
  game.S.armies=game.S.armies.filter(a=>a!==winner);
 settle(game,r);
}
function install(game){
 const engine=game.Squads,step=engine.step,legacy=new WeakSet();
 let active=null;
 engine.step=function(b,dt){
  if(!b.view||b!==game.battle||legacy.has(b)||b.over)return step(b,dt);
  if(active)return;
  const frame=document.createElement('iframe');
  frame.title='Ascension battle';frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#121b21';
  function detach(){clearTimeout(timeout);frame.remove();active=null;api.covers=false;}
  function fallback(){if(active!==frame)return;legacy.add(b);detach();}
  const timeout=setTimeout(fallback,20000);
  active=frame;api.covers=true;   // the game underneath stops drawing while this covers it
  try{
   frame.encounter=encounter(game,b);
   frame.ready=()=>clearTimeout(timeout);
   frame.failed=fallback;
   frame.complete=r=>{
    if(active!==frame||game.battle!==b)return;
    if(!apply(b,r)){fallback();return;}
    if(r.guns)keepGuns(game,b,r.guns);
    detach();b.usedPower=!!r.usedPower;b.duel=r.duel;b.lordDown=r.lordDown;
    conclude(game,b,r);game.saveGame('battle');
   };
   frame.src='siege/index.html?campaign=46';frame.onerror=fallback;document.body.append(frame);
  }catch{fallback();}
 };
}
// What your men did, for the results screen: per kind how many marched and how many still stand, and the squad that felled the most.
function deeds(s,c){const mine=+!!c.defending,r=result(s,c),kinds={};c.groups.forEach((g,i)=>{if(g.team!==mine||!g.count)return;const k=kinds[g.type]=kinds[g.type]||{from:0,left:0};k.from+=g.count;k.left+=r.counts[i]});let best=null;for(const q in s.deeds||{}){const u=s.units.find(u=>u.squad===+q);if(u&&u.team===mine&&(!best||s.deeds[q]>best.felled))best={squad:+q,felled:Math.round(s.deeds[q])}}
 return {kinds,best:best&&best.felled?best:null,broke:(s.breaks||[]).filter(b=>b.team!==mine).length,ran:(s.breaks||[]).filter(b=>b.team===mine).length}}
// one line after the battle: what decided it, and what to do about it next time
const BEAT={infantry:'cavalry',cavalry:'archers',archers:'infantry'},SAY={infantry:'guards',archers:'archers',cavalry:'cavalry'};
function why(s,c){const mine=+!!c.defending,r=result(s,c),d=deeds(s,c),n=[0,0],by=[{},{}];for(const g of c.groups){n[g.team]+=g.count;by[g.team][g.type]=(by[g.team][g.type]||0)+g.count}
 const me=n[mine],foe=n[1-mine],main=o=>Object.keys(o).sort((a,b)=>o[b]-o[a])[0],theirs=main(by[1-mine]),ours=main(by[mine]),answer=Object.keys(BEAT).find(k=>BEAT[k]===theirs),strong=t=>(by[mine][t]||0)>=me*.4;
 if(s.surrendered)return r.won?'They gave up before the end.':'You called your men back.';
 if(r.won)return foe>me*1.15?'You beat a bigger army.'+(d.broke?' Their line broke before yours did.':''):r.lordDown?'Their lord fell, and his men lost heart.':me>=foe*1.8?'You had far more men, and that settled it.':d.broke>=2?'You broke their nerve: '+d.broke+' squads ran.':answer&&strong(answer)?'The right men for the job: '+SAY[answer]+' beat '+SAY[theirs]+'.':'Your men stood longer than theirs.';
 if(foe>=me*1.5)return'They had far more men. Come back with a bigger army, or pick a weaker place.';if(c.city&&!c.defending&&(s.gates||[])[0]>25)return'You never got through the gate. Bring catapults, or send one group at the gate.';if(BEAT[theirs]===ours&&strong(ours))return'Their '+SAY[theirs]+' beat your '+SAY[ours]+'. Bring more '+SAY[answer]+' next time.';if(d.ran>=2)return d.ran+' of your squads ran. Let tired men rest, and keep your squads close together.';return'It was close. Use your skills and your lord\u2019s order at the right moment.'}
const api={lordsOf,why,deeds,resolve,conclude,routes,send,settle,encounter,populate,result,apply,install};
if(typeof module!=='undefined')module.exports=api;
else{root.CampaignBattle=api;if(root.slice)install(root.slice);}
})(globalThis);
