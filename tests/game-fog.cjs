// Fog of war: pure grid logic (sight, memory, high ground, saves).
const Fog=require('../game/fog.js'),Commanders=require('../game/commanders.js');let n=0;
const ok=(c,m)=>{if(!c)throw new Error('FAIL '+m);n++};
const N=64,f=Fog.create(N);
ok(Fog.exploredCount(f)===0&&Fog.state(f,10,10)===0,'a new map is all unseen');
ok(Fog.update(f,[{x:20,y:20,r:6}])===true,'first sight changes the map');
ok(Fog.state(f,20,20)===2&&Fog.state(f,24,20)===2&&Fog.state(f,26,20)===2,'inside the radius is in sight');
ok(Fog.state(f,27,20)===0&&Fog.state(f,20,30)===0,'outside the radius stays unseen');
ok(Fog.state(f,25,25)===0,'the corner past a circle is not in sight (round, not square)');
const c0=Fog.exploredCount(f);ok(c0>100&&c0<130,'explored area is about a circle of radius 6 ('+c0+')');
ok(Fog.update(f,[{x:20,y:20,r:6}])===false,'the same sight changes nothing (no redraw needed)');
Fog.update(f,[{x:40,y:40,r:5}]);
ok(Fog.state(f,20,20)===1,'where you were is remembered (seen before)');
ok(Fog.state(f,40,40)===2,'the new spot is in sight');
ok(Fog.visible(f,40,40)&&!Fog.visible(f,20,20)&&Fog.explored(f,20,20),'visible / explored helpers');
ok(Fog.exploredCount(f)>c0,'memory only grows');
Fog.update(f,[]);ok(Fog.state(f,40,40)===1,'no sources: everything seen is only remembered');
ok(Fog.state(f,-5,200)===0,'off-map reads are safe');
// several sources add up
Fog.update(f,[{x:5,y:5,r:3},{x:60,y:60,r:3}]);ok(Fog.visible(f,5,5)&&Fog.visible(f,60,60),'every source sees');
// map edge
Fog.update(f,[{x:0,y:0,r:5}]);ok(Fog.visible(f,0,0)&&Fog.visible(f,3,3),'sight at the corner of the map works');
// high ground sees further
const lowR=Fog.radiusOf(7,.3),midR=Fog.radiusOf(7,.6),hiR=Fog.radiusOf(7,1.05);
ok(lowR===midR&&hiR>midR*1.2,'high ground sees further, low ground is not penalised ('+midR+' -> '+hiR.toFixed(2)+')');
ok(Fog.radiusOf(7,.6,1.5)>Fog.radiusOf(7,.6)*1.4,'Scout bonus multiplies sight');
ok(Fog.SIGHT.castle>Fog.SIGHT.village&&Fog.SIGHT.village>Fog.SIGHT.camp,'bigger places see further');
// saves round trip
const g=Fog.create(N);Fog.update(g,[{x:30,y:30,r:9},{x:10,y:50,r:4}]);const enc=Fog.encode(g);
ok(Array.isArray(enc)&&enc.length<400,'encoded explored map is small ('+enc.length+' numbers)');
const h=Fog.create(N);ok(Fog.decode(h,enc),'decode accepts what encode wrote');
ok(h.seen.every((v,i)=>v===g.seen[i]),'round trip is exact');
ok(h.vis.every(v=>v===0),'sight now is not saved (recomputed on load)');
ok(!Fog.decode(Fog.create(N),[0,5]),'a truncated save is refused');ok(!Fog.decode(Fog.create(N),null)&&!Fog.decode(Fog.create(N),[0,1e9]),'garbage is refused');
const e=Fog.create(N);ok(Fog.decode(e,Fog.encode(e))&&Fog.exploredCount(e)===0,'an empty map round trips');
const full=Fog.create(N);Fog.revealAll(full);const f2=Fog.create(N);ok(Fog.decode(f2,Fog.encode(full))&&Fog.exploredCount(f2)===N*N,'a full map round trips');
// Scout skill on commanders
const mk=sk=>({name:'T',rarity:'Rare',level:10,skills:sk});
ok(Commanders.mods(mk(['Scout'])).sight>1.15,'Scout gives longer sight');
ok(Commanders.mods(mk(['~Scout'])).sight>1&&Commanders.mods(mk(['~Scout'])).sight<Commanders.mods(mk(['Scout'])).sight,'a minor Scout skill is weaker');
ok(Commanders.mods(mk(['Guard Master'])).sight===1&&Commanders.mods(null).sight===1,'others see normally');
ok(Commanders.SKILLS.Scout.active===true,'Scout is marked as working');
console.log('game-fog: '+n+' checks passed');
