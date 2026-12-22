// What your clan is good at, what each place you hold is for, and what the other clans of your empire ask of you. Pure rules. GUESS: all numbers.
(function(root){
'use strict';
const T=(text,m)=>({text,m});
const GOOD={Infantry:T('Foot soldiers hit 10% harder',{unit:{infantry:1.1}}),Archers:T('Archers hit 10% harder',{unit:{archers:1.1}}),Cavalry:T('Riders hit 12% harder',{unit:{cavalry:1.12}}),Marches:T('Trained on the road: training +12%',{train:1.12}),Building:T('Building +15%',{build:1.15}),Walls:T('Stone +15%',{stone:1.15}),Trade:T('Gold +12%',{gold:1.12}),Food:T('Food +15%',{food:1.15}),Morale:T('Happiness +6%',{happy:.06}),Scouting:T('Wood +12%, training +5%',{wood:1.12,train:1.05}),Recruiting:T('Training +15%',{train:1.15}),Influence:T('Happiness +3%, gold +6%',{happy:.03,gold:1.06}),Siege:T('Building +8%, iron +8%',{build:1.08,iron:1.08}),'Iron and stone':T('Iron and stone +15%',{iron:1.15,stone:1.15}),Raiding:T('All soldiers hit 4% harder',{unit:{infantry:1.04,archers:1.04,cavalry:1.04}}),Diplomacy:T('Gold +6%, happiness +3%',{gold:1.06,happy:.03}),Healing:T('Happiness +5%, food +5%',{happy:.05,food:1.05})};
const BAD={Marches:T('Training \u22125%',{train:.95}),Diplomacy:T('Gold \u22125%',{gold:.95}),Morale:T('Happiness \u22123%',{happy:-.03}),Building:T('Building \u22127%',{build:.93}),Infantry:T('Foot soldiers hit 4% softer',{unit:{infantry:.96}}),Cavalry:T('Riders hit 5% softer',{unit:{cavalry:.95}}),Walls:T('Stone \u22128%',{stone:.92}),Trade:T('Gold \u22126%',{gold:.94}),Influence:T('Happiness \u22123%',{happy:-.03}),Siege:T('Building \u22125%',{build:.95}),Food:T('Food \u22127%',{food:.93}),Scouting:T('Wood \u22126%',{wood:.94}),'Iron and stone':T('Iron and stone \u22128%',{iron:.92,stone:.92}),Raiding:T('All soldiers hit 2% softer',{unit:{infantry:.98,archers:.98,cavalry:.98}})};
const add=(m,o)=>{for(const x in o||{})if(x==='happy')m.happy=(m.happy||0)+o[x];else if(x==='unit'){m.unit=m.unit||{};for(const u in o.unit)m.unit[u]=(m.unit[u]||1)*o.unit[u]}else m[x]=(m[x]==null?1:m[x])*o[x];return m};
const traits=clan=>clan?{good:GOOD[clan.strength]||null,bad:BAD[clan.flaw]||null}:{good:null,bad:null};
// ---- what a place is for: its land decides
const WORK={forest:['wood','Woodcutters','\u{1FAB5}'],swamp:['wood','Charcoal burners','\u{1FAB5}'],plains:['food','Farm village','\u{1F33E}'],river:['food','Mill village','\u{1F33E}'],coast:['gold','Fishing harbour','\u{1FA99}'],desert:['gold','Caravan stop','\u{1FA99}'],hills:['stone','Quarry village','\u{1FAA8}'],badlands:['stone','Quarry village','\u{1FAA8}'],mountain:['iron','Mine town','\u26CF'],snow:['iron','Mine town','\u26CF'],tundra:['iron','Mine town','\u26CF']},SIZE={village:110,town:220,hub:260};
function work(p,biome){if(p.kind==='fort'||p.kind==='castle')return p.kind==='fort'?{fort:true,name:'Border fort',icon:'\u{1F6E1}',train:.06}:null;const w=WORK[biome],n=SIZE[p.kind];if(p.kind==='hub')return{res:'gold',n,name:'Trade hub',icon:'\u{1FA99}'};return w&&n?{res:w[0],n,name:w[1].replace('village',p.kind==='town'?'town':'village'),icon:w[2]}:null}
// put clan and land into the numbers the economy reads. places: the ones you hold, home left out
function apply(mods,clan,places,biomeOf){const t=traits(clan);add(mods,t.good&&t.good.m);add(mods,t.bad&&t.bad.m);const plus={},forts=places.filter(p=>p.kind==='fort').length;for(const p of places){const w=work(p,biomeOf(p));if(w&&w.res&&!(p.unrest>0))plus[w.res]=(plus[w.res]||0)+w.n}mods.plus=plus;if(forts)mods.train=(mods.train||1)*(1+Math.min(.3,.06*forts));return mods}
// ---- the clans of your own empire ask for things: help is remembered, and paid back
const ASK={first:1200,every:1100,owe:2},FAVOURS=[
 {id:'grain',title:'Empty barns',text:'Our barns burned the week before the harvest. Two hundred children will not see the spring without bread.',cost:{food:180},yes:'Send grain',no:'We have none to spare'},
 {id:'men',title:'Raiders in our valley',text:'They come at dusk and leave before we can form a line. Lend me forty men for a month.',men:40,yes:'Send 40 men',no:'I need them here'},
 {id:'gold',title:'A debt of honour',text:'My father signed for it, and the men who hold the paper are not patient.',cost:{gold:140},yes:'Pay it',no:'Your father, your debt'},
 {id:'timber',title:'The bridge is out',text:'Our market is on the other side of it.',cost:{wood:160},yes:'Send timber',no:'Build a raft'},
 {id:'word',title:'A quarrel over a mill',text:'Two of my cousins claim it. They will both accept your word, whatever it is. One of them will hate you.',yes:'Judge it yourself',no:'Stay out of it',word:true}];
const favours=(k,t)=>k.favours=k.favours||{next:(t||0)+ASK.first,owed:{},n:0};
function nextFavour(k,t,clans,r){const f=favours(k,t);if(t<f.next||!clans.length)return null;f.next=t+ASK.every;const c=clans[Math.floor(r*clans.length)%clans.length],q=FAVOURS[f.n++%FAVOURS.length];return{clan:c,ask:q}}
const cannot=(k,q)=>{for(const r in q.cost||{})if(k.res[r]<q.cost[r])return'not enough '+r;if(q.men&&((k.reserve||{}).infantry||0)<q.men)return'not enough foot soldiers in the keep';return null};
// a clan you helped twice sends men when you are attacked. Gives how much goodwill changes
function reply(k,clanId,q,yes){const f=favours(k);if(!yes)return{kin:-2};for(const r in q.cost||{})k.res[r]-=q.cost[r];if(q.men)k.reserve.infantry-=q.men;f.owed[clanId]=(f.owed[clanId]||0)+1;return{kin:6,ready:f.owed[clanId]>=ASK.owe}}
const callIn=k=>{const f=favours(k),id=Object.keys(f.owed).find(c=>f.owed[c]>=ASK.owe);if(!id)return null;f.owed[id]-=ASK.owe;return id};
const API={GOOD,BAD,traits,WORK,work,apply,FAVOURS,ASK,favours,nextFavour,cannot,reply,callIn};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Lands=API;
})(typeof globalThis!=='undefined'?globalThis:this);
