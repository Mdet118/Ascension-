// Incoming-attack warning: pure state derivation plus wiring checks. No browser needed.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {attackCompassPoint,attackAlertState}=require('../attack-alert.js');
let checks=0;
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++};
const deepFreeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);Object.values(o).forEach(deepFreeze)}return o};

// Compass: x grows east, y grows south.
for(const [dx,dy,name] of [[0,-1,'north'],[1,-1,'north-east'],[1,0,'east'],[1,1,'south-east'],[0,1,'south'],[-1,1,'south-west'],[-1,0,'west'],[-1,-1,'north-west']])
  eq(attackCompassPoint(dx,dy),name);
eq(attackCompassPoint(0,0),'');
eq(attackCompassPoint(2,-9),'north');

// City is 12 wide; hall at (6,6). Region world is 48 wide; capital at (24,24).
const city=12,hall=6*city+6,capital=24*48+24;
const geo=(over={})=>({hall,column:i=>i%city,row:i=>Math.floor(i/city),capital,worldWidth:48,visible:()=>true,...over});
const raidWorld=(b,raids=3)=>({tick:100,realm:{raids,battle:b}});

// No threat.
eq(attackAlertState(raidWorld(null),geo()),null);
eq(attackAlertState(null,geo()),null);
eq(attackAlertState({tick:1,realm:{}},null),null);

// Raid gathering outside the city to the east, then attacking.
let w=deepFreeze(raidWorld({at:6*city+11,round:1,musterUntil:2}));
let a=attackAlertState(w,geo());
eq([a.kind,a.phase,a.direction,a.shelter],['raid','forming','east',true]);
eq(a.target,{view:'city',tile:6*city+11});
eq(a.key,'raid:3:forming');
w=deepFreeze(raidWorld({at:6*city+11,round:3,musterUntil:2}));
a=attackAlertState(w,geo());
eq([a.phase,a.key,a.title],['attacking','raid:3:attacking','Raiders attacking!']);
// A different raid number is a new warning even in the same phase.
assert.notEqual(attackAlertState(raidWorld({at:11,round:3,musterUntil:2},4),geo()).key,a.key);checks++;
// Finished raids and raiders with no position do not mislead.
eq(attackAlertState(raidWorld({at:5,round:9,musterUntil:2,done:'Fallen'}),geo()),null);
eq(attackAlertState(raidWorld({at:-1,round:9,musterUntil:2}),geo()).target,null);

// Rival army marching on the capital from the north-east.
const from=20*48+30,siege=(m,land=0)=>deepFreeze({tick:100,realm:{raids:0},conquest:{land:{[capital]:land},marches:[m]}});
a=attackAlertState(siege({key:1,from,id:capital,eta:112,duration:12}),geo());
eq([a.kind,a.phase,a.direction,a.shelter],['siege','marching','north-east',false]);
eq(a.target,{view:'world',tile:from});
assert.match(a.detail,/north-east.*12h/);checks++;
// Arrival within 6 hours sends citizens home before the army is at the gates.
eq(attackAlertState(siege({key:1,from,id:capital,eta:106,duration:12}),geo()).shelter,true);
eq(attackAlertState(siege({key:1,from,id:capital,eta:107,duration:12}),geo()).shelter,false);
// At the gates (def 0 = player defends): city view at the hall, shelter, highest priority.
a=attackAlertState(siege({key:1,from,id:capital,eta:90,duration:12,def:0,round:1}),geo());
eq([a.phase,a.shelter,a.target,a.title],['assault',true,{view:'city',tile:hall},'Your capital is under siege!']);

// Fog of war: an unseen army stays unseen, but one at the gates is always known.
const fog=geo({visible:i=>i!==from});
eq(attackAlertState(siege({key:1,from,id:capital,eta:112,duration:12}),fog),null);
eq(attackAlertState(siege({key:1,from,id:capital,eta:90,duration:12,def:0}),fog).phase,'assault');

// Not threats to the capital: other targets, player marches, land the player does not hold.
eq(attackAlertState(siege({key:1,from,id:capital+1,eta:112,duration:12}),geo()),null);
eq(attackAlertState(siege({key:0,from,id:capital,eta:112,duration:12}),geo()),null);
eq(attackAlertState(siege({key:1,from,id:capital,eta:112,duration:12},1),geo()),null);

// Priority: a siege at the gates outranks a raid; a raid outranks a distant march.
const both=(m,b)=>deepFreeze({tick:100,realm:{raids:2,battle:b},conquest:{land:{[capital]:0},marches:[m]}});
const raid={at:6*city+11,round:3,musterUntil:2};
eq(attackAlertState(both({key:1,from,id:capital,eta:90,duration:12,def:0},raid),geo()).kind,'siege');
eq(attackAlertState(both({key:1,from,id:capital,eta:130,duration:12},raid),geo()).kind,'raid');

// Wiring in the real game: the module is loaded, styled and called from the refresh hub.
const html=fs.readFileSync('classic.html','utf8');
assert(html.includes('href="./attack-alert.css'));checks++;
assert(html.includes('src="./attack-alert.js'));checks++;
assert(/function stats\(\)\{[^\n]*updateAttackAlert\(\)/.test(html));checks++;
assert(/attackShelter\(\)\]\);/.test(html),'citizen render key must include the shelter flag');checks++;
assert(html.includes('shelterFigure('));checks++;
console.log(checks+' attack alert assertions passed');
