// The champions: real people of Varethia (docs/lore), each with one way to fight. Data only; lord.js draws them.
// Every one can be earned by playing. A new one is different, never stronger.
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('./lord-looks.js'):root.MyLord,F=M.FIRST,lady={kind:'lady',jaw:'soft',nose:'small',beard:'none',dress:'armor'};
const CHAMPIONS=[
 {id:'ulric',lore:'ulric-varn',short:'Ulric',arm:'sword',boon:{hp:.18,armor:.15,dmg:.08},ult:'cry',realm:'Aldmere',weapon:'Sword',story:'He lost his castle and his eldest son to raiders. He has sworn to take both back.',way:'He stands in front and takes the blows.',
  look:M.ULRIC},
 {id:'elin',lore:'elin-brannagh',short:'Elin',arm:'bow',boon:{crit:.08,dmg:.08},ult:'rain',realm:'Highcairn',weapon:'Bow',story:'The best archer in the hills. She never misses and never forgives.',way:'She shoots from far away. Keep her out of the crowd.',how:['far',5,'Reach night 5 in Endless Waves'],
  look:{...F,...lady,name:'Elin Brannagh',skin:'#fbd0ab',hair:'#3a2a24',hairs:'braid',eyes:'#4a8a4a',face:'calm',eyeShape:'narrow',lips:'#c4685a',hat:'hood',cloak:'leaf',cloth:'#2f7a45',cape:'#2c5a3a',armor:'#c98f6a',trim:'#e8ad35',leather:'#7a4426',crest:'star',weapon:'bow',wear:['quiver'],head:1.38,width:.92,legs:.9}},
 {id:'orm',lore:'orm-the-grey',short:'Orm',arm:'storm',boon:{hp:-.1},ult:'frost',realm:'Vellmark',weapon:'Storm staff',story:'He keeps the old laws in his head. When he speaks, everyone listens.',way:'His staff calls lightning on the dead. He is old, so keep him behind his men.',how:['kills',3000,'Slay 3,000 zombies in all your games'],
  look:{...F,name:'Orm the Grey',skin:'#fbd0ab',hair:'#e8e2d6',hairs:'long',beard:'long',brow:'bushy',eyes:'#3a7ab8',nose:'long',face:'calm',hat:'wizard',cloth:'#5a7088',cape:'#3f5470',armor:'#8f97a8',trim:'#d8dee6',leather:'#5a4636',crest:'tower',weapon:'staff',robe:1,wear:[],head:1.42,width:.96,legs:.86}},
 {id:'leyla',lore:'sultana-leyla-idrani',short:'Leyla',arm:'light',boon:{regen:.3},ult:'bless',realm:'Kharaz',weapon:'Sun staff',story:'Somebody poisoned her husband, the Sultan. She holds his palace and trusts no one.',way:'Her light burns all the dead around her, and her wounds close by themselves.',how:['far',12,'Reach night 12 in Endless Waves'],
  look:{...F,...lady,name:'Sultana Leyla Idrani',skin:'#dd8a55',hair:'#3a2a24',hairs:'long',eyes:'#c07a1e',face:'proud',eyeShape:'narrow',lips:'#8a3040',jaw:'heart',hat:'sunveil',dress:'gown',cloth:'#d9822b',cape:'#b8342e',armor:'#f0cf8a',trim:'#e8ad35',leather:'#5a2a2a',crest:'sun',weapon:'sunrod',wear:[],head:1.4,width:1,legs:.9}},
 {id:'bjarki',lore:'bjarki-brannoc',short:'Bjarki',arm:'axes',boon:{hp:.12,dmg:.05},ult:'quake',realm:'Vellmark',weapon:'Great axe',story:'Huge, loud and never beaten in a duel. He wants to be High Jarl by next winter.',way:'Axes fly around him, so he walks right into the crowd.',how:['all',3,'Slay three different bosses'],
  look:{...F,name:'Bjarki Brannoc',skin:'#f5a16b',hair:'#e3b04a',hairs:'long',beard:'braids',brow:'bushy',eyes:'#3a7ab8',nose:'broad',face:'joyful',hat:'horns',cloth:'#33505e',cape:'#4a3a30',armor:'#8f97a8',trim:'#c8784a',leather:'#5a3a26',crest:'wolf',weapon:'axe',wear:['fur'],fur:'#c9ae84',head:1.34,width:1.34,legs:.88}},
 {id:'wynn',lore:'wynn-tallow',short:'Wynn',arm:'hammer',boon:{mend:1},ult:'rally',realm:'Emberfell',weapon:'War hammer',story:'She builds towers and gates that hold against anything.',way:'Her hammer shakes the ground, and her walls are mended in the night.',how:['own',6,'Reach night 6 in a castle you drew yourself'],
  look:{...F,...lady,name:'Wynn Tallow',skin:'#b86c3e',hair:'#b5562a',hairs:'bun',eyes:'#7a4622',face:'joyful',eyeShape:'big',nose:'round',lips:'#a85a3a',jaw:'full',hat:'goggles',cloth:'#b8482a',cape:'#33364a',cloak:'none',armor:'#c98f6a',trim:'#c8784a',leather:'#7a4426',crest:'tower',weapon:'hammer',wear:[],head:1.5,width:1.04,legs:.76}}];
// arm, boon, ult: what Endless Waves needs (purse.js, waves/rules.js). how: [what is counted, how many, in words]. GUESS: every number here
const PRICE=500,KINGS=['giant','bones','plague','rider','witch','dragon'],num=v=>Math.max(0,Math.floor(+v||0)),count=(s,k)=>k==='all'?KINGS.filter(q=>num((s||{})[q])).length:num((s||{})[k]);
// sum: what all games on this device came to (waves/board.js). Whoever had one of them as a noble in the Lord Hall keeps him
const at=(c,sum)=>c.how?Math.min(c.how[1],count(sum,c.how[0])):0,got=(c,purse,sum)=>!c.how||!!((purse.champs||{})[c.id]||(purse.nobles||{})[c.id])||at(c,sum)>=c.how[1];
// weighed with the robots of tests/waves.cjs (2026-12-31): a skilled one reaches night 15 to 17 with each of them
const tell=(P,b)=>Object.keys(b||{}).map(k=>b[k]<0?P.say(k,-b[k]).replace(/^\+(\S+) /,'$1 less '):P.say(k,b[k])).filter(Boolean);
Object.assign(CHAMPIONS,{PRICE,tell,at,got,of:id=>CHAMPIONS.find(c=>c.id===id),buy(c,purse,sum){if(got(c,purse,sum))return'You have this champion already';if(purse.crowns<PRICE)return'Not enough crowns';purse.crowns-=PRICE;purse.champs=Object.assign({},purse.champs,{[c.id]:1});return''}});
if(typeof module!=='undefined'&&module.exports)module.exports=CHAMPIONS;else root.Champions=CHAMPIONS;
})(typeof window==='undefined'?globalThis:window);
