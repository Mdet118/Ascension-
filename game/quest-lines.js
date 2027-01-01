// Quest lines beside the main story: a tutorial that teaches the whole game one real action at a time, and side lines you can follow in any order.
// Pure code. A quest is done when the game shows it is done, never by pressing a button. GUESS: rewards.
(function(root){
'use strict';
const blds=(E,k,n)=>E.allBuildings(k).filter(b=>(!n||b.building===n)&&(n||!(b.remaining>0))),wins=k=>((k.renownLedger&&k.renownLedger.ids)||[]).length,held=S=>S.places.filter(p=>p.owner==='you'&&p.kind!=='camp').length;
// only houses in your own castle count: a town you take brings its own
const homes=x=>{const p=x.S.places&&x.S.places[0],c=p&&x.S.cities&&x.S.cities[p.id];return c?x.E.countIn(c,'House'):blds(x.E,x.K,'House').length};
const Q=(id,title,how,go,have,need,pay)=>({id,title,how,go,have,need:need||1,pay});
// the lessons come in small chapters, so you know what a step is good for
const PARTS={enter:'Your castle',post:'Your people',train:'Your army',tavern:'A second army',study:'Growing stronger',second:'Holding your land'};
const LINES=[
 {id:'learn',name:'Learn to rule',icon:'\u{1F393}',about:'Every part of the game, one step at a time.',quests:[
  Q('enter','Visit your home','Tap your castle on the map.','home',x=>x.flags.entered?1:0,1,{wood:100}),
  Q('collect','Collect a harvest','Three signs are waiting. Tap the round sign above the farm, the mill and the quarry.','home',x=>x.K.collected||0,3,{food:150}),
  Q('house','Build a House','Tap Build, then People. New families move in and pay tax.','build:House',x=>homes(x)-(x.K.homes0||0),1,{wood:100,gold:60}),
  Q('mine','Dig for iron','Build a Mine. Soldiers need iron.','build:Mine',x=>blds(x.E,x.K,'Mine').length,1,{iron:80}),
  Q('mill','Have two Lumbermills','In town: Build, then Resources. The gold spots beside a forest give more wood.','build:Lumbermill',x=>blds(x.E,x.K,'Lumbermill').length,2,{wood:150}),
  Q('move','Move a building','Tap a building, the three dots, then Move. It is free, so try a better spot.','home',x=>x.K.moved||0,1,{gold:50}),
  Q('keep2','Raise your keep to tier 2','Tap the keep in the middle of town. Other buildings can only grow as high as the keep.','hall',x=>x.E.keepTier(x.K),2,{gold:150}),
  Q('upgrade','Upgrade any other building','Tap a building with a green arrow.','home',x=>blds(x.E,x.K).filter(b=>b.building!=='Hall'&&(b.level||1)>1).length,1,{wood:200,stone:200}),
  Q('post','Give a relative a post','Tap the keep, then Family. Each one is good at something else.','family',x=>Object.keys(x.K.posts||{}).length,1,{gold:100}),
  Q('tax','Set your tax','Citizens, at the bottom in town. High tax brings gold and lowers the mood.','citizens',x=>x.K.taxSet?1:0,1,{gold:50}),
  Q('train','Train 10 soldiers','Tap the Barracks, or Army at the bottom.','barracks',x=>x.K.trained||0,10,{food:200,iron:40}),
  Q('fill','Put soldiers in your army','They wait in the keep. Bring your army home, open it and tap Quick Fill.','keep',x=>x.K.filled?1:0,1,{food:150}),
  Q('fight','Win a battle','Try a small village or a bandit band first. Enter the battle to give orders.','map',x=>wins(x.K),1,{gold:150}),
  Q('order','Use your lord\u2019s order in battle','The button with the crown, once per battle, for example Rally.','map',x=>x.K.powerUsed?1:0,1,{gold:100}),
  Q('scout','Send a scout','Tap your army, then Scout, then a far spot.','map',x=>x.K.scouted?1:0,1,{food:100}),
  Q('tavern','Build a Tavern','Commanders come here to be hired.','build:Tavern',x=>blds(x.E,x.K,'Tavern').length,1,{gold:250}),
  Q('hire','Hire a second commander','Tap the Tavern. A second commander can lead a second army.','tavern',x=>(x.K.commanders||[]).filter(c=>!c.captain).length,2,{gold:150}),
  Q('army2','Raise a second army','Bring your army home and share its soldiers, or train 20 new ones. Then one army guards and the other marches.','armies',x=>(x.S.armies||[]).filter(a=>a.owner==='you'&&!a.ally).length,2,{food:250,gold:100}),
  Q('study','Start research','Build an Academy and pick a subject.','academy',x=>Object.keys(x.K.tech||{}).length+(x.K.researching||[]).length,1,{gold:100,iron:40}),
  Q('envoy','Send an envoy','The white flag at the top. Friends trade with you and leave you alone.','realms',x=>x.K.envoys||0,1,{gold:60}),
  Q('second','Hold two places','Each place you hold makes room for one more army.','map',x=>held(x.S),2,{gold:200,wood:300,stone:300}),
  Q('garrison','Guard a town with an army','Tap your town twice and choose an army. It marches there and goes inside.','map',x=>(x.S.armies||[]).some(a=>a.owner==='you'&&a.in)?1:0,1,{gold:150})]},
 {id:'builder',name:'Master builder',icon:'\u{1F3D7}',about:'Grow a village into a city.',quests:[
  Q('b10','Own 30 finished buildings','Walls and towers do not count.','home',x=>blds(x.E,x.K).filter(b=>!['Wall','Gate','Watchtower','Platform'].includes(b.building)).length,30,{wood:300,stone:300}),
  Q('happy','Lift the mood to 90%','Wells, gardens and a lower tax.','citizens',x=>Math.round(x.E.morale(x.K)*100),90,{gold:200}),
  Q('sites','Have 5 buildings on good spots','Look for the gold spots when you place or move.','home',x=>blds(x.E,x.K).filter(b=>b.bonus>0).length,5,{gold:250}),
  Q('keep3','Raise your keep to tier 3','It turns to stone.','hall',x=>x.E.keepTier(x.K),3,{gold:400}),
  Q('t3','Have three tier 3 buildings','','home',x=>blds(x.E,x.K).filter(b=>(b.level||1)>=3).length,3,{iron:300,gold:300}),
  Q('walls','Build your own defences','Build, Defence. Two taps draw a wall. Towers, gates and platforms go where you like.','build:Wall',x=>x.K.defended||0,5,{stone:200}),
  Q('platform','Raise a platform','It carries a bolt or stone thrower into every defence.','build:Platform',x=>blds(x.E,x.K,'Platform').length,1,{iron:150})]},
 {id:'war',name:'Warlord',icon:'\u2694',about:'Make your name on the field.',quests:[
  Q('w3','Win 3 battles','','map',x=>wins(x.K),3,{gold:200}),
  Q('camp','Destroy a bandit camp','','map',x=>(x.S.ruins||[]).length,1,{gold:250}),
  Q('w10','Win 10 battles','','map',x=>wins(x.K),10,{gold:500,iron:200}),
  Q('army300','Command 300 soldiers','','barracks',x=>Math.floor(x.E.soldierCount(x.K)),300,{food:600}),
  Q('p5','Hold 5 places','','map',x=>held(x.S),5,{gold:800}),
  Q('burn','Burn an enemy\u2019s stores','At war, stand an army beside one of their places. The red button appears. Night is safer.','map',x=>x.K.burnt||0,1,{gold:250}),
  Q('engine','Build a siege engine','The Siege Workshop builds catapults and ballistas. Take them along from the army screen.','build:Workshop',x=>x.K.forged||0,1,{wood:200,iron:40})]},
 {id:'hold',name:'Hold your land',icon:'\u{1F6E1}',about:'Beasts, raiders, and what a rich realm builds.',quests:[
  Q('pack','Beat a pack of beasts','Wolves, bears and worse roam near their dens. March an army at them.','map',x=>x.K.packs||0,1,{food:200,gold:80}),
  Q('hurry','Order double shifts','Tap a building that is going up. Pay the material again and it is done sooner.','home',x=>x.K.hurried||0,1,{wood:250}),
  Q('raid1','Beat off raiders','They come by themselves. A red line tells you where. Stand an army there.','map',x=>(x.K.raids||{}).held||0,1,{gold:250,iron:80}),
  Q('back1','Answer a raid','After a raid, take any place of the realm that sent it.','map',x=>(x.K.raids||{}).paid||0,1,{gold:400}),
  Q('work1','Raise a great work','From keep tier 3 on: tap the keep, then Court.','hall',x=>Object.values((x.K.court||{}).works||{}).reduce((a,b)=>a+b,0),1,{gold:400}),
  Q('raid5','Beat off 5 raids','','map',x=>(x.K.raids||{}).held||0,5,{gold:900}),
  Q('work6','Raise 6 steps of great works','','hall',x=>Object.values((x.K.court||{}).works||{}).reduce((a,b)=>a+b,0),6,{gold:1500})]},
 {id:'explore',name:'Pathfinder',icon:'\u{1F9ED}',about:'See what the Long Winter left behind.',quests:[
  Q('r1','Search a ruin','Stop an army beside one.','map',x=>(x.S.sites||[]).filter(s=>s.searched).length,1,{gold:100}),
  Q('den','Clear a monster den','','map',x=>x.K.dens||0,1,{gold:200}),
  Q('node','Hold a resource site','Stop an army beside an iron deposit or harbor.','map',x=>(x.S.nodes||[]).filter(n=>n.owner==='you').length,1,{iron:200}),
  Q('r5','Search 5 ruins','','map',x=>(x.S.sites||[]).filter(s=>s.searched).length,5,{gold:400})]},
 {id:'wild',name:'Into the wild',icon:'\u{1F9FA}',about:'Fish, hunt, and see who you meet.',quests:[
  Q('fish','Catch a fish','March an army to a lake or a river. When it stands there, tap Throw the net.','water',x=>(x.K.wild||{}).fished||0,1,{food:100}),
  Q('hunt','Bring home a hunt','March an army into a forest. When it stands there, tap Fly your falcon.','woods',x=>(x.K.wild||{}).hunted||0,1,{gold:60}),
  Q('sell','Sell your catch','Stand an army beside a market, or use Economy in your castle.','economy',x=>(x.K.wild||{}).sold||0,1,{gold:60}),
  Q('meet','Stop for someone on the road','People wait beside the road while your army marches.','map',x=>(x.K.wild||{}).helped||0,1,{food:120}),
  Q('hut','Build a fishing hut','After three fish: stand an army by the water.','water',x=>((x.K.wild||{}).huts||[]).length,1,{wood:150}),
  Q('tower','Climb a lookout tower','They stand on high hills.','map',x=>((x.K.wild||{}).towers||[]).length,1,{gold:100}),
  Q('dig','Dig up a treasure','Travelers and merchants have old maps.','map',x=>(x.K.wild||{}).dug||0,1,{gold:150}),
  Q('book8','Find 8 kinds of fish and beasts','See the Book of the Wild under Economy.','economy',x=>Object.keys((x.K.wild||{}).book||{}).length,8,{gold:300}),
  Q('beast','Slay the great beast','It comes to your farms now and then. Reports tells you where.','map',x=>(x.K.wild||{}).slain||0,1,{gold:200})]},
 {id:'friends',name:'Silver tongue',icon:'\u{1F91D}',about:'Win without a fight.',quests:[
  Q('e3','Send 3 gifts','Tap Realms, then a lord.','realms',x=>x.K.envoys||0,3,{gold:150}),
  Q('pact','Sign a treaty','Tap Realms, then Trade, treaties and war.','realms',x=>x.S.kingdoms.kingdoms.some(k=>k.pact&&k.pact.status==='active')?1:0,1,{gold:200}),
  Q('ally','Make an ally','Seal an alliance with a lord at the Round Table.','realms',x=>x.S.kingdoms.kingdoms.filter(k=>!k.fallen&&(k.relation||0)>=60).length,1,{gold:400})]}];
// v 2: a lesson was added after 'hire'. Who had passed it stays where he was
{let p='';for(const q of LINES[0].quests)q.part=p=PARTS[q.id]||p}
const state=K=>{const s=K.quests=K.quests||{at:{},done:0,off:{},v:2};if(!s.v){s.v=2;const i=LINES[0].quests.findIndex(q=>q.id==='army2');if((s.at.learn||0)>=i)s.at.learn++}return s};
const line=id=>LINES.find(l=>l.id===id);
function current(K,l){return l.quests[state(K).at[l.id]||0]||null}
function progress(q,x){return Math.max(0,Math.min(q.need,Math.floor(q.have(x))))}
// one step: which lines have a quest that is now finished? The caller pays and calls claim.
const ready=(K,x)=>LINES.filter(l=>!state(K).off[l.id]).filter(l=>{const q=current(K,l);return q&&progress(q,x)>=q.need});
function claim(K,l){const q=current(K,l);if(!q)return null;for(const r in q.pay)K.res[r]=(K.res[r]||0)+q.pay[r];const s=state(K);s.at[l.id]=(s.at[l.id]||0)+1;s.done++;return q}
const API={LINES,state,line,current,progress,ready,claim};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.QuestLines=API;
})(typeof globalThis!=='undefined'?globalThis:this);
