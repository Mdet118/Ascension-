// every research subject in the Academy has to do something (until 2026-12-23 eight of the sixteen did nothing at all)
const assert=require('assert'),fs=require('fs'),path=require('path'),load=f=>{const m={exports:{}};return require(path.join(__dirname,'..',f))};
const E=load('game/economy.js');
const names=Object.keys(E.TECHS);assert.strictEqual(names.length,16);
for(const n of names)assert(E.TECH_DOES[n],'no words for '+n);
const town=()=>{const k=E.newKingdom();const T=['Hall','Farm','Lumbermill','Quarry','Mine','House','House','Warehouse','Barracks','Workshop'].map(b=>({terrain:'grass',building:b,level:1}));while(T.length<16)T.push({terrain:'grass'});k.cities=[{id:'a',w:4,h:4,tiles:T}];return k};
const read=k=>{const q=()=>['infantry','archers','cavalry'].map(type=>({side:'you',type,count:50})).concat({side:'foe',type:'infantry',count:50}),a=q(),b=q();E.learned(k,a,false);E.learned(k,b,true);
  return JSON.stringify([E.rates(k),E.storage(k),E.morale(k),E.trainSpeed(k),E.forgeSpeed(k),a,b])};
const base=read(town()),game=fs.readFileSync(path.join(__dirname,'../game/game.js'),'utf8');
for(const n of names){const k=town();k.tech[n]=3;
  if(n==='Medicine'||n==='Watchcraft'){assert(game.includes("techLevel(K,'"+n+"')"),n+' is not used by the game');continue}
  if(n==='Engineering'){const a=town(),b=town();b.tech[n]=3;for(const k2 of[a,b]){k2.cities[0].tiles[1].remaining=100;E.tick(k2,10)}assert(b.cities[0].tiles[1].remaining<a.cities[0].tiles[1].remaining);continue}
  assert.notStrictEqual(read(k),base,n+' changes nothing')}
{const k=town();k.tech={Armor:5,Weaponry:5};const s=[{side:'foe',type:'infantry'},{side:'you',type:'infantry',mult:2}];E.learned(k,s,false);assert(!s[0].mult&&!s[0].armor,'the enemy must not learn from your books');assert(Math.abs(s[1].mult-2.3)<1e-9)}
assert.deepStrictEqual(E.techCost(town(),'Drill'),{gold:40,iron:10});
console.log('learning: all 16 subjects do something');
