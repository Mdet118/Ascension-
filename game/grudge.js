// The rival remembers. Everything that happens between you and him goes into a small book: what it was, where, and when. Now and then he writes about it,
// and what you answer changes how he comes: mockery makes him reckless, courtesy cools him, gold buys time. Pure code: no screen, no clock of its own.
// GUESS: all numbers.
(function(root){
'use strict';
const HEAT={'beat-wall':12,'beat-field':14,'duel-won':22,'duel-lost':-12,'took-mine':-10,'took-his':16,retook:14,insult:18,freed:-22,ransomed:4,grew:6,crowned:8};
const WEIGHT={'duel-won':9,freed:9,'took-mine':8,'duel-lost':8,retook:7,'took-his':7,ransomed:7,insult:6,crowned:6,'beat-field':5,'beat-wall':4,grew:2};
const FURY=60,PEACE=3,WAIT=100,GAP=300,PRICE=200;
const open=()=>({heat:30,respect:0,book:[],told:0,last:-GAP,due:0});
const of=st=>st.grudge=st.grudge||open();
const clamp=v=>Math.max(0,Math.min(100,v));
function add(st,kind,time,place){if(!(kind in HEAT))throw new RangeError(kind);const g=of(st);g.heat=clamp(g.heat+HEAT[kind]);if(kind==='freed')g.respect++;
  g.book.push({kind,at:Math.round(time),place:place||null});if(g.book.length>12){g.book.shift();g.told=Math.max(0,g.told-1)}if(!g.due)g.due=Math.max(time+WAIT,g.last+GAP);return g}
const voiceOf=p=>p.C>=4?'sly':p.H>=4||p.M>=4?'fair':'hard';
// what he writes. {p}: the place, {n}: how often it has happened
const SAY={
 'duel-won':{sly:'You found the gap in my guard. I have practised that side every morning since.',fair:'You beat me blade to blade, before both armies. I will not pretend it was luck.',hard:'My arm still aches where you struck it. I count that as a debt.'},
 'duel-lost':{sly:'Your left foot tells me where you will strike. I say this only because you will not believe it.',fair:'You came out when I called. Few do. Let your cut heal before we meet again.',hard:'I have seen you on your knees. So have your men. Think of it tonight.'},
 'beat-field':{sly:'An expensive lesson, and I took notes. You advance too soon when you smell victory.',fair:'The field was yours. I buried my dead beside yours and heard no complaint from either.',hard:'You broke my line once. Lines are made again. Yours will not be.'},
 'beat-wall':{sly:'Your walls at {p} are thinnest where you think nobody looks. I looked.',fair:'{p} was well held. Give your archers a warm meal from me.',hard:'I left good men under the walls of {p}. I will take them back with the stones.'},
 'took-mine':{sly:'{p} is a pleasant town. You should have paid its guards.',fair:'I hold {p}. Your people there are fed, and nobody has been harmed.',hard:'I sleep in your bed at {p}. Come and wake me.'},
 retook:{sly:'So you wanted {p} back after all. Then I know now what you will bleed for.',fair:'You took {p} back within your right. I would have done the same.',hard:'Keep {p} warm for me. I left my boots there.'},
 'took-his':{sly:'You hold {p} now. Do count the wells before you drink.',fair:'{p} was ours. Treat its people well, and I will remember it when I come.',hard:'You put your flag on {p}. I will burn the flag and keep the pole for you.'},
 insult:{sly:'I read your insult twice. The spelling hurt me more.',fair:'Such words are beneath your house. I hope they were not your own.',hard:'Say it to my face. I am on my way so that you can.'},
 freed:{sly:'You had me in your tower and opened the door. I have not yet found the trick, and that troubles me.',fair:'You let me go when you owed me nothing. My children know your name now, and they say it kindly.',hard:'You should have kept me. I would have kept you.'},
 ransomed:{sly:'You sold me back to my own house. I hope you asked enough. They were very glad.',fair:'The ransom was fair and the bed was dry. I have nothing to complain of.',hard:'Every coin they paid for me I will take out of your walls.'},
 crowned:{sly:'A crown makes a large target. I send my best wishes to your guards.',fair:'So they chose you. I bow to the crown, though not yet to the head under it.',hard:'They gave you a crown. Good. Now it is worth coming for.'},
 grew:{sly:'You own more land than you can watch. I have begun to watch it for you.',fair:'Your lands grow and your people do not flee. I notice both.',hard:'The more you own, the more I can take.'}};
const again={sly:'That makes {n} times. I do keep count.',fair:'{n} times now. We should stop before there is nobody left to bury us.',hard:'{n} times. There will not be another.'};
const fill=(t,e,n)=>t.replaceAll('{p}',e.place||'your town').replaceAll('{n}',['zero','one','two','three','four','five','six'][n]||String(n)).replace(/^./,c=>c.toUpperCase());
// the letter that is due, or null: the thing that weighs most since he last wrote
function letter(st,p,time){const g=of(st);if(!g.due||time<g.due)return null;const fresh=g.book.slice(g.told);if(!fresh.length){g.due=0;return null}
  const e=fresh.reduce((a,b)=>WEIGHT[b.kind]>=WEIGHT[a.kind]?b:a),v=voiceOf(p),n=g.book.filter(x=>x.kind===e.kind).length,text=[fill(SAY[e.kind][v],e,n)];if(n>1&&WEIGHT[e.kind]>3)text.push(fill(again[v],e,n));
  const peace=g.respect>=PEACE&&g.heat<FURY&&!g.peace;return{kind:e.kind,voice:v,text,peace,mood:mood(g)}}
function sent(st,time){const g=of(st);g.told=g.book.length;g.last=time;g.due=0}
// your answer. Returns what it did; the caller pays and moves the date of his next visit
function answer(st,how){const g=of(st);if(how==='mock'){g.heat=clamp(g.heat+20);g.respect=Math.max(0,g.respect-1);return{sooner:240}}if(how==='civil'){g.heat=clamp(g.heat-12);g.respect++;return{}}if(how==='pay'){g.heat=clamp(g.heat-5);return{gold:PRICE,later:900}}if(how==='peace'){g.peace=true;g.heat=0;return{peace:true}}return{}}
const furious=st=>!!(st&&st.grudge&&st.grudge.heat>=FURY&&!st.grudge.peace);
const mood=g=>g.peace?'at peace with you':g.heat>=80?'thinks of nothing but you':g.heat>=FURY?'furious':g.heat>=35?'angry':g.heat>=15?'wary':'calm';
// how he comes: angrier means more men and two more tries, but he fights without sense (campaign.js makes him bold)
const raids=(st,max)=>st.grudge&&st.grudge.peace?0:max+(furious(st)?2:0);
const men=(st,n)=>Math.round(n*(1+(of(st).heat-30)/250));
const API={HEAT,WEIGHT,SAY,FURY,PEACE,PRICE,GAP,WAIT,of,add,letter,sent,answer,furious,mood,raids,men,voiceOf};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Grudge=API;
})(typeof globalThis!=='undefined'?globalThis:this);
