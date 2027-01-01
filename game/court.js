// Life at court: seasons, laws, feasts, hired swords, monuments, captured lords, called allies, rank perks, and forty decisions that land on your table.
// Pure rules: no screen, no clock of its own. Everything that changes income or happiness goes through mods(), which the economy reads as k.mods. GUESS: all numbers.
(function(root){
'use strict';
const YEAR=3600,SEASONS=[{id:'spring',name:'Spring',icon:'\u{1F331}',food:1,march:1,say:'The snow is gone. Fields are sown.'},{id:'summer',name:'Summer',icon:'\u2600',food:1.15,march:1.05,say:'Dry roads: armies march faster.'},{id:'autumn',name:'Autumn',icon:'\u{1F342}',food:1.4,march:1,say:'Harvest time: farms give much more food.'},{id:'winter',name:'Winter',icon:'\u2744',food:.6,march:.85,say:'Little grows and snow slows every march. Live from your stores.'}];
const season=t=>SEASONS[Math.floor(((t%YEAR)+YEAR)%YEAR/(YEAR/4))],seasonAt=t=>((t%YEAR)+YEAR)%YEAR/YEAR;
// ---- laws: three questions, two answers each, both with a price
const LAWS=[
 {id:'bread',title:'Who feeds the poor?',a:{id:'dole',name:'Free bread',text:'Mood +8%, food \u221220%',mods:{happy:.08,food:.8}},b:{id:'quota',name:'Grain quota',text:'Food +20%, mood \u22126%',mods:{happy:-.06,food:1.2}}},
 {id:'arms',title:'Who fights for you?',a:{id:'levy',name:'Village levy',text:'Training +35%, gold \u221210%',mods:{train:1.35,gold:.9}},b:{id:'guild',name:'Craft before war',text:'Building +25%, training \u221220%',mods:{build:1.25,train:.8}}},
 {id:'roads',title:'Who may use the roads?',a:{id:'open',name:'Open roads',text:'Gold +20%, mood \u22124%',mods:{gold:1.2,happy:-.04}},b:{id:'guarded',name:'Guarded roads',text:'Wood, stone and iron +15%, gold \u221210%',mods:{wood:1.15,stone:1.15,iron:1.15,gold:.9}}}];
const LAW_COST=150,LAW_WAIT=600,FEAST={gold:250,food:200,happy:.14,span:720,wait:720},MONUMENT=[2000,6000,15000],SWORDS={men:60,gold:300,more:120,wait:300};
const PERKS={Baron:{text:'Training +10%',mods:{train:1.1}},Count:{text:'One more army',armies:1},Duke:{text:'Envoys bring 50% more goodwill',envoy:1.5},King:{text:'Tax +20%',mods:{gold:1.2}}},RANKS=[[60,'Baron'],[180,'Count'],[400,'Duke'],[800,'King']];
const court=k=>k.court=k.court||{laws:{},lawAt:{},monument:0,swords:0,used:{},waiting:[]};
const perks=points=>RANKS.filter(r=>points>=r[0]).map(r=>Object.assign({rank:r[1]},PERKS[r[1]]));
function mods(k,t,points){const c=court(k),m={food:1,wood:1,stone:1,iron:1,gold:1,train:1,build:1,march:1,happy:0},add=o=>{for(const x in o||{})if(x==='happy')m.happy+=o[x];else m[x]*=o[x]};
  m.food*=season(t).food;for(const L of LAWS){const v=c.laws[L.id];add(v===L.a.id?L.a.mods:v===L.b.id?L.b.mods:null)}
  const u=1+.03*c.monument;for(const x of['food','wood','stone','iron','gold'])m[x]*=u;m.happy+=.02*c.monument;for(const p of perks(points||0))add(p.mods);
  for(const w of WORKS){const n=(c.works||{})[w.id]||0;if(n)for(const x in w.mods)if(x==='happy')m.happy+=w.mods[x]*n;else m[x]*=1+w.mods[x]*n}return m}
const extraArmies=points=>perks(points||0).reduce((n,p)=>n+(p.armies||0),0),envoyBonus=points=>perks(points||0).reduce((n,p)=>p.envoy||n,1);
const wait=(k,key,t)=>Math.max(0,(court(k).used[key]??-1e9)-t);
function setLaw(k,id,choice,t){const c=court(k),L=LAWS.find(l=>l.id===id);if(!L||![L.a.id,L.b.id].includes(choice))return'No such law';if(c.laws[id]===choice)return'That is the law already';const first=!c.laws[id];if(!first&&(c.lawAt[id]??-1e9)+LAW_WAIT>t)return'People need time to get used to a new law';if(!first&&k.res.gold<LAW_COST)return'Changing a law costs '+LAW_COST+' gold';if(!first)k.res.gold-=LAW_COST;c.laws[id]=choice;c.lawAt[id]=t;return null}
function mood(k,amount,span){k.moraleMods=k.moraleMods||[];k.moraleMods.push({amount,until:k.t+span,span})}
function feast(k,t){if(wait(k,'feast',t))return'The cooks need a rest';if(k.res.gold<FEAST.gold||k.res.food<FEAST.food)return'A feast costs '+FEAST.gold+' gold and '+FEAST.food+' food';k.res.gold-=FEAST.gold;k.res.food-=FEAST.food;mood(k,FEAST.happy,FEAST.span);court(k).used.feast=t+FEAST.wait;return null}
const swordsCost=k=>SWORDS.gold+SWORDS.more*court(k).swords;
function hireSwords(k,t){if(wait(k,'swords',t))return'No company is free right now';const g=swordsCost(k);if(k.res.gold<g)return'They want '+g+' gold';k.res.gold-=g;const c=court(k);c.swords++;c.used.swords=t+SWORDS.wait;k.reserve=k.reserve||{infantry:0,archers:0,cavalry:0};k.reserve.infantry+=40;k.reserve.archers+=20;return null}
// great works: what a rich realm does with full stores. One at a time, paid in material, six steps each; every step costs more. They need no builders. GUESS: prices and sizes
const WORKS=[{id:'roads',icon:'\u{1F9ED}',name:'King\u2019s roads',text:'your armies march 4% faster',mods:{march:.04}},{id:'aqueduct',icon:'\u{1F30A}',name:'Aqueduct',text:'food +6%, mood +1%',mods:{food:.06,happy:.01}},
 {id:'minster',icon:'\u{1F56F}',name:'Minster',text:'mood +3%',mods:{happy:.03}},{id:'harbor',icon:'\u2696',name:'Trade hall',text:'gold +8%',mods:{gold:.08}},
 {id:'arsenal',icon:'\u2694',name:'Great arsenal',text:'training 8% faster',mods:{train:.08}},{id:'lodge',icon:'\u{1F528}',name:'Masons\u2019 lodge',text:'building 6% faster',mods:{build:.06}}];
const WORK={keep:3,steps:6,time:600,base:{wood:9000,stone:9000,iron:4500,food:7000},grow:1.6};
const workStep=(k,id)=>(court(k).works||{})[id]||0,workCost=(k,id)=>{const o={},g=Math.pow(WORK.grow,workStep(k,id));for(const r in WORK.base)o[r]=Math.round(WORK.base[r]*g/100)*100;return o};
function startWork(k,id,t,keep){const c=court(k),w=WORKS.find(w=>w.id===id);if(!w)return'No such work';if(keep<WORK.keep)return'Your keep must reach tier '+WORK.keep+' first';if(c.raising)return'Your masons are busy with another great work';if(workStep(k,id)>=WORK.steps)return'It is finished';const o=workCost(k,id);for(const r in o)if(!(k.res[r]>=o[r]))return'You need '+o[r]+' '+r;for(const r in o)k.res[r]-=o[r];c.raising={id,until:t+WORK.time};return null}
// returns the work that has just been finished, or null
function workTick(k,t){const c=court(k),w=c.raising;if(!w||t<w.until)return null;c.raising=null;c.works=c.works||{};c.works[w.id]=Math.min(WORK.steps,(c.works[w.id]||0)+1);return WORKS.find(x=>x.id===w.id)||null}
function monument(k){const c=court(k),g=MONUMENT[c.monument];if(!g)return'It is finished';if(k.res.gold<g)return'The next stage costs '+g+' gold';k.res.gold-=g;c.monument++;return null}
// ---- captured lords
const CATCH=.35,roll=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const caught=(broken,r)=>r<(broken?.7:CATCH);
const ransom=p=>150+20*(((p.personality||{}).G||1)+((p.personality||{}).H||1))+(p.isHead?250:0);
// will he change sides? Loyal and honourable people rarely do; those you spared before, and the ambitious, may.
const swayChance=p=>{const q=p.personality||{};return Math.max(.05,Math.min(.85,.75-.13*(q.L||1)-.05*(q.H||1)+.06*(q.A||0)))};
function captive(k,p,kid,t){k.captives=k.captives||[];if(k.captives.some(c=>c.id===p.id))return null;const c={id:p.id,name:p.name,clan:p.clan,isHead:!!p.isHead,personality:p.personality,kid,at:t};k.captives.push(c);return c}
const release=(k,id)=>{const c=(k.captives||[]).find(c=>c.id===id);k.captives=(k.captives||[]).filter(c=>c.id!==id);return c||null};
// ---- the table: forty decisions. c: [label, effects, what happens]. chance: the first list happens with that chance, else the second.
// effects: food wood stone iron gold (grow with your keep), happy (percent, fades), men (soldiers in the keep), kin (goodwill of your empire), renown, later (another decision that follows)
const D=(id,title,text,a,b,o)=>Object.assign({id,title,text,options:[a,b]},o),O=(label,fx,say,risk)=>Object.assign({label,fx,say},risk);
const TABLE=[
 D('bard','A singer at the gate','He offers a song about your victories. He wants a bed and a purse.',O('Pay him well',{gold:-40,renown:4},'By spring the song is known three valleys away.'),O('Give him soup',{happy:3},'He sings for his supper, and the kitchen loves him.')),
 D('fire','Fire in the lower street','Two roofs are burning and the wind is rising.',O('Pull down the houses beside it',{wood:-60},'The gap stops the fire. The timber is lost.'),O('Form a bucket line',{},'',{chance:.6,fx:{happy:6},say:'They beat it together. Nobody will forget tonight.',bad:{wood:-140,happy:-6},badSay:'The wind wins. Half the street is gone.'})),
 D('fever','Fever in the houses','The healers want an empty hall and clean linen.',O('Give them the warehouse',{food:-80,gold:-40},'Forty sick, three graves. It could have been a hundred.'),O('Close the gates',{happy:-8,later:'fever2'},'No one in, no one out.')),
 D('fever2','The closed gate','A merchant offers to smuggle medicine in, for a price.',O('Pay him',{gold:-90,happy:6},'He keeps his word. The fever breaks in a week.'),O('Hang him from the gate',{happy:-4,renown:2},'The rule holds. So does the fever, a while longer.'),{chained:true}),
 D('flood','The river is over its banks','You can save the grain or the bridge, not both.',O('Save the grain',{stone:-80},'The bridge goes downstream in pieces.'),O('Save the bridge',{food:-140},'The barns stand knee-deep in water.'),{season:'spring'}),
 D('drought','No rain for a month','The wells are low.',O('Buy water by the cart',{gold:-70},'Expensive, but the fields live.'),O('Ration it',{happy:-6,food:-50},'People queue from before dawn.'),{season:'summer'}),
 D('harvest','More grain than barns','The harvest is the best in ten years.',O('Store every sack',{food:260},'The rafters creak.'),O('Hold a harvest dance',{food:90,happy:9},'They dance until the candles die.'),{season:'autumn'}),
 D('wolves','Wolves at the sheepfolds','Hunger has driven them down from the hills.',O('Send hunters',{men:-3,food:60},'Three men hurt, a dozen pelts, meat for a week.'),O('Bring the flocks inside',{food:-60,happy:-2},'The streets smell of sheep until spring.'),{season:'winter'}),
 D('firewood','The woodpiles are gone','Old people are burning their chairs.',O('Open your own stores',{wood:-120,happy:8},'Smoke rises from every chimney again.'),O('Let them cut the park',{happy:-3,wood:40},'The oaks your grandfather planted are gone.'),{season:'winter'}),
 D('deserter','A deserter comes home','He ran from the enemy, and from you. His mother is at the door.',O('Pardon him',{men:1,happy:4},'He is first on the wall every morning now.'),O('Make an example',{happy:-6,renown:3},'Nobody runs again this year.')),
 D('miller','Short weight','The miller has been selling light sacks for years.',O('Fine him',{gold:90},'He pays, and hates you quietly.'),O('Give his mill to the workers',{happy:7,food:-30},'Bread is honest again, and late.')),
 D('dowry','A wedding in the family','A cousin wants to marry a cooper\u2019s daughter. The family is outraged.',O('Bless the match',{happy:7,kin:-3},'Half the town claims to be related to you now.'),O('Forbid it',{kin:4,happy:-4},'The cousin does not come down to dinner.')),
 D('relic','Bones in a box','A pilgrim swears they belonged to a saint.',O('Buy them',{gold:-60,happy:6},'Pilgrims come. So do their purses.'),O('Ask for proof',{},'',{chance:.5,fx:{gold:50},say:'He runs. He leaves the silver box behind.',bad:{happy:-5},badSay:'He curses the gate, and the people heard it.'})),
 D('gambler','Your captain\u2019s debts','He owes a month\u2019s pay to dangerous people.',O('Pay for him',{gold:-80,men:4},'He brings old comrades with him, out of shame.'),O('Let him sell his horse',{men:-2},'Two of his friends leave with the horse.')),
 D('spy','A stranger counts your towers','The guards found drawings in his boot.',O('Feed him false numbers',{renown:3},'Somewhere a rival plans for walls you do not have.'),O('Sell him back',{gold:110,kin:-2},'He goes home with a very good map.')),
 D('orphans','Children from the war','Thirty of them came with a carter who could not leave them behind.',O('Take them in',{food:-90,happy:8,later:'orphans2'},'The keep is louder than it has ever been.'),O('Send them to the temple',{gold:-30},'The carter looks at you for a long time.')),
 D('orphans2','The carter\u2019s children','The oldest ask to serve. They have nowhere else they want to be.',O('Train them',{men:12},'They drill badly and with all their hearts.'),O('Find them a trade',{gold:60,happy:5},'Bakers, smiths, one very good thief-catcher.'),{chained:true}),
 D('mineshaft','A crack in the deep shaft','The foreman wants to close it. The vein is rich.',O('Close it',{iron:-40,happy:4},'It falls in two nights later. Nobody is inside.'),O('One more week',{},'',{chance:.55,fx:{iron:140},say:'They bring up more iron than in the whole last season.',bad:{iron:20,happy:-10,men:-4},badSay:'The names are read out in the square.'})),
 D('tollman','Toll on the old bridge','A lord you have never met is charging your farmers to cross.',O('Pay him off',{gold:-60},'The bridge is quiet.'),O('Send riders',{men:-2,renown:4},'He crosses the river faster than any farmer.')),
 D('tax','The tax roll is wrong','Someone has been leaving names off it. For money.',O('Collect it all now',{gold:180,happy:-8},'Every door is knocked on, some of them twice.'),O('Forgive the past',{happy:7},'You are cheered in the market. Your steward weeps.')),
 D('horse','A horse nobody can ride','A trader leaves it as payment for a debt.',O('Keep it',{},'',{chance:.4,fx:{renown:6},say:'It lets you up on the ninth day. People talk of nothing else.',bad:{happy:2,men:-1},badSay:'It throws your marshal into the well. The town laughs for a week.'}),O('Sell it',{gold:70},'The buyer has not come back to complain yet.')),
 D('guild','The masons want a wall of their own','Around their guildhall, out of your stone.',O('Give them the stone',{stone:-100,happy:3,later:'guild2'},'They work through the night, grinning.'),O('Refuse',{happy:-3},'Everything you build this month is slightly crooked.')),
 D('guild2','The masons remember','They offer a week of work for nothing.',O('Repair the walls',{stone:180,happy:2},'You have never seen joints so tight.'),O('Build for the poor',{happy:10},'A row of small, dry, warm houses.'),{chained:true}),
 D('map','Half a treasure map','A dying soldier presses it into your hand.',O('Follow it',{men:-2},'',{chance:.45,fx:{gold:260,men:-1},say:'A chest, a skeleton, and a very bad smell.',bad:{men:-3},badSay:'An empty hole, and someone else\u2019s spade.'}),O('Send it to his family',{happy:4,renown:2},'They hang it over the hearth.')),
 D('priest','A preacher in the square','He says the crown is cursed, and every ruler with it.',O('Debate him',{},'',{chance:.6,fx:{renown:5,happy:4},say:'You ask him one question. He has no answer.',bad:{happy:-6},badSay:'He is better at this than you are.'}),O('Pay him to preach elsewhere',{gold:-50},'He is very moving in the next valley.')),
 D('salt','A shipload of salt','Cheap, and no one asks why.',O('Buy it',{},'',{chance:.65,fx:{food:180,gold:-60},say:'The meat will keep until spring.',bad:{gold:-120},badSay:'Its owners arrive, armed and polite.'}),O('Leave it',{},'The ship is gone by morning.')),
 D('twins','Two heirs, one farm','Both swear the father promised it to them.',O('Divide it',{happy:-2},'Two poor farms, two angry men.'),O('Give it to the one who worked it',{food:70,happy:3},'The other joins your army.',null)),
 D('bell','The great bell has cracked','It has rung for every birth and every war.',O('Cast it again',{iron:-60,happy:7},'It sounds deeper now. People stop to listen.'),O('Melt it for spearheads',{iron:90,happy:-7},'The square is very quiet.')),
 D('letter','A letter meant for someone else','It names a man at your table who sells news of you.',O('Confront him',{renown:2,men:-2},'He is gone before the soup is cold.'),O('Use him',{gold:80,kin:3},'You choose what he sells from now on.')),
 D('refugees','Sixty at the gate','Their village burned. It is not your village.',O('Let them in',{food:-120,happy:3,men:8},'They ask for tools before they ask for bread.'),O('Give them bread and a direction',{food:-40},'You watch them until the road bends.')),
 D('duel','Two knights and one insult','They want your leave to settle it with swords.',O('Allow it',{happy:4,men:-1},'It is short, and everyone saw it.'),O('Make them dig a well together',{happy:2,renown:2},'By the second day they are friends. By the third they strike water.')),
 D('tournament','A tournament','The young want one. The treasurer wants to sit down.',O('Hold it',{gold:-120,happy:8,renown:5},'Broken lances, a broken nose, three betrothals.'),O('Next year',{happy:-3},'It is always next year.'),{season:'summer'}),
 D('ice','The river has frozen','Strong enough for carts, says the ferryman. Probably.',O('Send the traders across',{},'',{chance:.65,fx:{gold:150},say:'The first winter market anyone can remember.',bad:{gold:-60,happy:-4},badSay:'One cart was too heavy. It was the last one.'}),O('Forbid it',{},'The children skate on it anyway.'),{season:'winter'}),
 D('seed','The seed grain','Hungry people are eyeing next year\u2019s sowing.',O('Guard it',{happy:-5,food:60},'You eat thin soup with everyone else.'),O('Share it out',{happy:7,food:-110},'Next year is next year.'),{season:'spring'}),
 D('oldlord','An old enemy asks for shelter','He burned your father\u2019s barns. He is eighty now.',O('Take him in',{happy:2,kin:4,renown:2},'He tells the children which of the stories are true.'),O('Give him a horse and an hour',{renown:1},'He thanks you for the horse.')),
 D('bees','The abbey\u2019s bees','The monks will share the honey for a strip of your meadow.',O('Agree',{food:80,happy:4},'Mead by midsummer.'),O('The meadow is for horses',{men:2},'The horses are stung anyway.'),{season:'summer'}),
 D('comet','A new star with a tail','Every window is open. Every face is up.',O('Call it a good sign',{happy:7},'You say it loudly enough that it becomes one.'),O('Pay a scholar to explain it',{gold:-40,renown:4},'He writes your name in the book.')),
 D('coin','False coins','Someone near you is stamping your face on lead.',O('Hunt him down',{gold:-30,renown:3},'He lived two streets away. He was very good.'),O('Call in all coin and stamp it again',{gold:-90,happy:5},'People bite the new ones, and smile.')),
 D('veterans','The old soldiers','They fought for you when you had nothing. They have nothing now.',O('Give them land',{food:60,happy:5,gold:-60},'Straight furrows. They plough in formation.'),O('Give them a post on the wall',{men:10,food:-30},'They sleep in their boots, by choice.')),
 D('mirror','A gift from a rival','A mirror as tall as a man. No letter.',O('Hang it in the hall',{renown:3},'You look tired. So will he, when he hears you kept it.'),O('Sell it and send thanks',{gold:120},'The note is short and very polite.')),
 D('lantern','Lights on the marsh','Three nights running. The fishermen will not go out.',O('Go and look',{},'',{chance:.55,fx:{gold:100,renown:2},say:'Smugglers. They leave in a hurry and without their cargo.',bad:{men:-2,happy:-3},badSay:'Nothing there. Two men do not come back.'}),O('Wait for them to stop',{food:-40},'They stop. Nobody says why.'),{season:'autumn'}),
];
const fits=(e,k,t)=>!e.chained&&(!e.season||e.season===season(t).id);
// the next decision: one that is due as a consequence first, else a fitting one not seen for the longest time
function draw(k,t,r){const c=court(k),due=c.waiting.find(w=>w.at<=t);if(due){c.waiting=c.waiting.filter(w=>w!==due);return TABLE.find(e=>e.id===due.id)||null}
  c.seen=c.seen||{};const L=TABLE.filter(e=>fits(e,k,t)),low=Math.min(...L.map(e=>c.seen[e.id]||0)),P=L.filter(e=>(c.seen[e.id]||0)===low);const e=P[Math.floor(r*P.length)]||P[0];if(e)c.seen[e.id]=(c.seen[e.id]||0)+1;return e||null}
const RES=['food','wood','stone','iron','gold'];
// can he afford this choice? (a cost you cannot pay is not a choice)
const scale=tier=>1+.6*((tier||1)-1);
const block=(k,o,tier)=>{const f=scale(tier);for(const x of RES)if(o.fx[x]<0&&k.res[x]<-o.fx[x]*f)return'Not enough '+x;return null};
// apply a choice. host: {tier, r (0..1), addRenown(n), addKin(n)}. Returns {say, gain:[[name, amount]]}
function choose(k,e,i,t,host){const o=e.options[i],risky=o.chance!=null,win=!risky||host.r<o.chance,fx=Object.assign({},o.fx,risky?(win?o.fx2||o.win||{}:o.bad):{}),f=scale(host.tier),gain=[];if(risky&&win&&o.good)Object.assign(fx,o.good);
  for(const x of RES)if(fx[x]){const v=Math.round(fx[x]*f),got=Math.max(-k.res[x],v);k.res[x]+=got;gain.push([x,Math.round(got)])}
  if(fx.happy){mood(k,fx.happy/100,600);gain.push(['mood',fx.happy])}if(fx.men){k.reserve=k.reserve||{infantry:0,archers:0,cavalry:0};const v=fx.men>0?Math.round(fx.men*f):Math.max(-k.reserve.infantry,fx.men);k.reserve.infantry+=v;if(v)gain.push(['soldiers',v])}
  if(fx.renown&&host.addRenown){host.addRenown(fx.renown);gain.push(['renown',fx.renown])}if(fx.kin&&host.addKin){host.addKin(fx.kin);gain.push(['goodwill of your empire',fx.kin])}
  if(fx.later)court(k).waiting.push({id:fx.later,at:t+420});return{say:risky?(win?o.goodSay||o.say:o.badSay):o.say,gain}}
// a risky option is written {chance, fx, say, bad, badSay}: fx and say are the good outcome
for(const e of TABLE)for(const o of e.options)if(o.chance!=null){o.good=o.fx;o.fx={};o.goodSay=o.say}
const API={WORKS,WORK,workStep,workCost,startWork,workTick,YEAR,SEASONS,season,seasonAt,LAWS,LAW_COST,FEAST,MONUMENT,SWORDS,PERKS,RANKS,court,perks,mods,extraArmies,envoyBonus,wait,setLaw,feast,swordsCost,hireSwords,monument,caught,ransom,swayChance,captive,release,roll,TABLE,draw,block,choose,scale};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Court=API;
})(typeof globalThis!=='undefined'?globalThis:this);
