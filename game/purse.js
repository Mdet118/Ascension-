// The purse and the Lord Hall: seals, crowns, nobles, gear, skills and looks, and what a pack may hold. Pure rules; chance and the day are handed in, and one key keeps it all.
// SEALS open packs and come only from playing. CROWNS buy what you can see. Neither can be bought with money: nothing in here knows about money (docs/redesign/research/currency.md).
(function(root){
'use strict';
const KEY='ascension-hall',RARE=['c','u','r','l'],RNAME={c:'Common',u:'Uncommon',r:'Rare',l:'Legendary'};
// ---- GUESS: every number in this file waits for the owner's feel
const ODDS={c:.60,u:.28,r:.10,l:.02},FIRST=30,PITY=60;               // a legendary by the 30th card of a kind, then by every 60th at the latest
const COPIES={c:[2,4,6,8],u:[2,3,4,6],r:[1,2,3,4],l:[1,1,2,2]},TOP=5; // more of the same card raise it to the next level
const PRICE={noble:{c:60,u:150,r:400,l:1000},gear:{c:40,u:100,r:250,l:600},skill:{c:40,u:100,r:250,l:600}},SPARE={c:1,u:2,r:4,l:10};   // crowns; seals for a card that cannot be raised any more
const PACK=10,CARDS=3,DAYMAX=40,GIFT=30;                             // seals for a pack, cards in it, crowns a day from playing, seals for a new player
const EARN={night:[1,1],boss:[2,3],battle:[3,4]},ONCE={honour:20,find:10,feat:20};       // [seals, crowns]
const BASE={c:0,u:.04,r:.08,l:.12},LEVEL=.03,MOST=.30;                // stronger by rarity and by level; gear adds at most this much health and damage
const ARMS={sword:'Sword',bow:'Longbow',light:'Holy light',hammer:'War hammer',spear:'Long spear',axes:'Flying axes',hounds:'War hounds',trail:'Burning steps',storm:'Storm call'};
// what a boon does, in the player's words. v: the value. Rules: waves/rules.js
const pc=v=>Math.round(v*100)+'%',SAY={hp:v=>'+'+pc(v)+' health',dmg:v=>'+'+pc(v)+' damage',sp:v=>'+'+pc(v)+' speed',regen:v=>'Heals '+(+v.toFixed(1))+' health a second',armor:v=>'Every hit hurts '+pc(v)+' less',area:v=>'Weapons reach '+pc(v)+' further',haste:v=>'Weapons work '+pc(v)+' faster',crit:v=>'+'+pc(v)+' chance to hit for more than double',pick:v=>'Gems come from '+pc(v)+' further away',xp:v=>'Gems are worth '+pc(v)+' more',cry:v=>'War cry is ready '+pc(v)+' sooner',roar:v=>'War cry hits '+pc(v)+' harder',arrow:v=>'Archers and engines hit '+pc(v)+' harder',wall:v=>'Walls, gates and towers are '+pc(v)+' stronger',keep:v=>'The keep is '+pc(v)+' stronger',mend:v=>'Walls mend during the fight',guards:v=>v+(v===1?' more guard fights':' more guards fight')+' for you',cards:v=>v+(v===1?' more time':' more times')+' to ask for other cards',dawn:v=>'Sunrise heals '+pc(v)+' more',burn:()=>'Blows set the dead alight',cold:()=>'Blows slow the dead',wind:v=>'Once a night, when nearly dead, heals '+pc(v)+' health',start:v=>'Begins with '+v+(v===1?' more power':' more powers'),
 unbeaten:()=>'Once a night, the blow that should kill him does not. He throws them all back',wolf:()=>'After a war cry he hits twice as hard for 6 seconds',sun:()=>'Her light sets the dead alight and holds them still',ember:()=>'Every zombie he slays bursts into flames and burns those beside it'};
// ---- 26 nobles from the lore. arm: the weapon a game begins with; q: qualities [name, boon, value]; look: waves/models.js
const N=(id,file,name,short,rar,arm,realm,say,q,look)=>({id,file,name,short,rar,arm,realm,say,q,look});
const NOBLES=[
 N('gareth','gareth-holm','Sir Gareth Holm','Gareth','c','sword','aldmere','A commoner knighted by King Edric. He would die for the boy he serves.',[['Sworn sword','armor',.08]],{s:'#eab488',h:'#4a3a30',beard:2,c:'#3d6fd0',m:'plate',head:'helm'}),
 N('bryony','bryony-fernhallow','Bryony Fernhallow','Bryony','c','bow','thornwood','Studies the grey cough, and is closer to a cure than anyone.',[['Herbs in her bag','regen',.6]],{s:'#eebb92',h:'#a8502c',c:'#6f9c42',m:'cloth',head:'hood',f:1}),
 N('agatha','agatha-pellam','Keeper Agatha Pellam','Agatha','c','light','saltreach','Keeps the great light burning, and sees every sail.',[['Keeper of the light','area',.08]],{s:'#f0d0b4',h:'#e4e2dc',c:'#2fa3b8',m:'robe',head:'cap',f:1}),
 N('hal','hal-odric','Hal Odric','Hal','c','hammer','aldmere','Loves a fight more than he loves winning one.',[['Brawler','dmg',.08]],{s:'#e9ab7c',h:'#d8692c',c:'#3d6fd0',m:'plate',head:'helm'}),
 N('cai','cai-ewyn','Cai Ewyn','Cai','c','hounds','highcairn','Leads the shepherd levies. Quick, loud and lucky.',[['Lucky','crit',.04]],{s:'#d0905c',h:'#2c221e',c:'#3f9a5c',m:'plate',head:'helm'}),
 N('bram','bram-tallow','Bram Tallow','Bram','c','hammer','emberfell','Never hurries, never fails.',[['Steady','hp',.12]],{s:'#f0c4a0',h:'#8a4a2c',c:'#d8503c',m:'plate',head:'horns'}),
 N('kesh','kesh-sedge','Kesh Sedge','Kesh','c','spear','fenmoor','Holds the walkways of Reedwall.',[['Holds the walkway','wall',.10]],{s:'#dc9c68',h:'#7a4a30',c:'#2f7a5c',m:'plate',head:'helm'}),
 N('davy','davy-marlowe','Davy Marlowe','Davy','c','axes','saltreach','First over the rail of every ship he boards.',[['Boarding party','sp',.07]],{s:'#f0c8a8',h:'#7a4630',c:'#2fa3b8',m:'plate',head:'helm'}),
 N('ingrid','ingrid-hrafn','Ingrid Hrafn','Ingrid','u','sword','vellmark','Holds the walls of Hrimhold and asks no questions.',[['Wall warden','wall',.10],['Asks no questions','armor',.06]],{s:'#8a5a3c',h:'#3a2a26',c:'#6f8398',m:'fur',head:'horns',f:1}),
 N('hobb','old-hobb','Old Hobb','Hobb','u','bow','thornwood','Seventy, and still the best shot in the glade.',[['Taught them all','arrow',.12],['Steady hand','crit',.05]],{s:'#9a6440',h:'#ece8e0',beard:2,c:'#5c8c3a',m:'cloth',head:'hood'}),
 N('kara','kara-vorne','Kara Vorne','Kara','u','sword','emberfell','Drills the Vorne infantry until they move as one.',[['They move as one','guards',1],['Drilled','haste',.07]],{s:'#f0c0a0',h:'#5c2e20',c:'#d8503c',m:'plate',head:'horns',f:1}),
 N('jalal','jalal-saffar','Jalal Saffar','Jalal','u','sword','kharaz','Raids over the border for sport.',[['Gone before dawn','sp',.08],['Rich raids','xp',.10]],{s:'#ecb48c',h:'#d8602c',c:'#e09a34',m:'cloth',head:'turban'}),
 N('gilly','gilly-lantern','Gilly Lantern','Gilly','u','light','fenmoor','Sees in fog as others see in daylight.',[['Sees in the fog','pick',.50],['Quick','sp',.07]],{s:'#d09468',h:'#4a3428',c:'#2f7a68',m:'cloth',head:'hood',f:1}),
 N('huda','huda','Sister Huda','Huda','u','light','kharaz','Runs the temple hospitals and turns nobody away.',[['Healing hands','regen',.9],['Morning prayer','dawn',.40]],{s:'#f0ccb0',h:'#c8c0b4',c:'#e09a34',m:'robe',head:'hood',f:1}),
 N('kael','kael-varn','Kael Varn','Kael','u','axes','aldmere','Good with an axe, bad with orders.',[['Good with an axe','dmg',.10],['Bad with orders','cry',.15]],{s:'#9a6040',h:'#3a2a24',c:'#3d6fd0',m:'plate',head:'helm'}),
 N('saga','saga-thorvald','Saga Thorvald','Saga','u','hounds','vellmark','Can track a fox over bare rock.',[['Tracker','pick',.40],['Leads the pack','haste',.08]],{s:'#b87848',h:'#e0b860',c:'#6f8398',m:'fur',head:'furhood',f:1}),
 N('freydis','freydis-eira','Freydis Eira','Freydis','r','spear','vellmark','Led the shield-maidens who held Bjornholm.',[['Shield-maidens','guards',2],['Everyone trusts her word','cry',.20],['Held Bjornholm','hp',.12]],{s:'#eab88c',h:'#c89850',c:'#6f8398',m:'fur',head:'furhood',f:1}),
 N('elin','elin-brannagh','Elin Brannagh','Elin','r','bow','highcairn','Best archer in the hills. Never misses and never forgives.',[['Never misses','crit',.08],['Never forgives','dmg',.08],['Fire on the wind','burn',1]],{s:'#f0c4a4',h:'#2c2226',c:'#3f9a5c',m:'cloth',head:'cap',f:1}),
 N('sora','sora-riven','Sora Riven','Sora','r','spear','kharaz','Her riders cross the plains in half the time of anyone else.',[['Swift','sp',.12],['Half the time','haste',.08],['Rides them down','roar',.40]],{s:'#e8b48c',h:'#6a3c24',c:'#e09a34',m:'cloth',head:'turban',f:1}),
 N('esk','esk-the-ashen','Esk the Ashen','Esk','r','trail','emberfell','Walked out of Cinderhall when nobody else did.',[['Survivor','armor',.12],['Speaks with the Cinder Kin','area',.12],['Ash follows him','burn',1]],{s:'#6a4230',h:'#4a2a20',beard:1,c:'#b83a2c',m:'plate',head:'horns'}),
 N('orm','orm-the-grey','Orm the Grey','Orm','r','storm','vellmark','Keeps the oaths and the old laws in his head. Everyone listens when he speaks.',[['Everyone listens','cry',.25],['Old knowledge','xp',.12],['Breath of the north','cold',1]],{s:'#f0c4a0',h:'#f0ece4',beard:2,c:'#5c7088',m:'fur',head:'furhood'}),
 N('wynn','wynn-tallow','Wynn Tallow','Wynn','r','hammer','emberfell','Builds towers and gates that hold against anything.',[['Builds to last','wall',.18],['Night work','mend',1],['Always a better plan','cards',1]],{s:'#e8b084',h:'#2c2224',c:'#d8503c',m:'plate',head:'horns',f:1}),
 N('aldous','aldous-wren','Sir Aldous Wren','Aldous','l','sword','aldmere','Sixty-four, slow, and never beaten in a duel.',[['Old armor','armor',.12],['One good blow','crit',.06],['Up before the sun','dawn',.40],['Never beaten','unbeaten',1]],{s:'#eab48c',h:'#f0ece4',beard:2,c:'#2f58c0',m:'plate',head:'helm',gold:1}),
 N('bjarki','bjarki-brannoc','Bjarki Brannoc','Bjarki','l','axes','vellmark','Huge, loud and unbeaten. He wants to be High Jarl by next winter.',[['Huge','hp',.15],['Loud','roar',.50],['Strong as a bear','dmg',.08],['The wolf wakes','wolf',1]],{s:'#dc9c6c',h:'#d8a848',beard:2,c:'#5c7088',m:'fur',head:'furhood',gold:1}),
 N('leyla','sultana-leyla-idrani','Sultana Leyla Idrani','Leyla','l','light','kharaz','Holds the Sun Palace and trusts no one.',[['Sun Palace','arrow',.12],['Patient revenge','xp',.10],['Royal healers','regen',.8],['The sun obeys her','sun',1]],{s:'#e4ac80',h:'#5a3020',c:'#e8a02c',m:'robe',head:'turban',gold:1,f:1}),
 N('aurel','aurel-pyreth','Prince Aurel Pyreth','Aurel','l','trail','emberfell','The would-be Ember King. Handsome, eloquent and very sure of himself.',[['Sure of himself','sp',.08],['Wide flames','area',.10],['Eloquent','haste',.07],['The Ember King','ember',1]],{s:'#f0c8a8',h:'#5a3424',c:'#d03c24',m:'plate',head:'horns',gold:1})];
// ---- gear: weapon, helmet, armor, charm. b: boons at the first level; the fifth level gives twice as much
const SLOTS=[['w','Weapon'],['h','Helmet'],['a','Armor'],['c','Charm']],G=(id,slot,rar,name,b,say)=>({id,slot,rar,name,b,say});
const GEAR=[
 G('w-old','w','c','Grandfather\u2019s blade',{dmg:.04},'Older than the war. Still sharp.'),G('w-ash','w','c','Ashwood grip',{haste:.03},'Sits well in a tired hand.'),
 G('w-steel','w','u','Forgehold steel',{dmg:.06},'Joren Kaldar\u2019s work. He sells it dear.'),G('w-swift','w','u','Swiftwind edge',{haste:.05},'So light that it sings.'),
 G('w-frost','w','r','Frostbite',{dmg:.07,cold:1},'Cold to the touch, even in summer.'),G('w-king','w','l','The King\u2019s Answer',{dmg:.11,burn:1},'King Edric carried it once. It remembers fire.'),
 G('h-pot','h','c','Dented helmet',{hp:.03,armor:.01},'The dents are part of the story.'),G('h-hood','h','c','Watchman\u2019s hood',{pick:.10},'Good eyes under a warm hood.'),
 G('h-horn','h','u','Ram-horn helmet',{hp:.04,roar:.08},'The dead hear you coming.'),G('h-hawk','h','u','Hawk helmet',{crit:.02,hp:.02},'With a feather from Hawkspire.'),
 G('h-crown','h','r','Moon circlet',{xp:.05,hp:.03},'Shines a little brighter each night.'),G('h-sun','h','l','Crown of dawn',{hp:.05,dawn:.12,cry:.08},'The first light of every morning rests on it.'),
 G('a-quilt','a','c','Quilted coat',{hp:.04},'Stuffed with wool and good wishes.'),G('a-leather','a','c','Leather jerkin',{armor:.02},'Smells of horses.'),
 G('a-chain','a','u','Chain shirt',{hp:.05,armor:.01},'Nine thousand rings.'),G('a-scale','a','u','Eel-scale coat',{armor:.03,sp:.01},'Fenmoor work. Blows slide off.'),
 G('a-plate','a','r','Knight\u2019s plate',{hp:.07,armor:.02},'Polished every evening.'),G('a-dragon','a','l','Dragonscale',{hp:.10,armor:.04},'Nobody asks the dragon.'),
 G('c-clover','c','c','Four-leaf clover',{crit:.01},'Found on a very good day.'),G('c-boots','c','c','Traveler\u2019s bell',{sp:.02},'It rings, and your feet follow.'),
 G('c-heart','c','u','Red amulet',{regen:.25},'Warm, like a small fire.'),G('c-ring','c','u','Archer\u2019s ring',{arrow:.05},'Every archer on the wall stands taller.'),
 G('c-stone','c','r','Mason\u2019s stone',{wall:.08,mend:1},'From the first wall of Kingsward.'),G('c-phoenix','c','l','Phoenix feather',{wind:.20,dmg:.03},'It is never quite cold.')];
// ---- skills: two for each noble
const S=(id,rar,name,b,ic)=>({id,rar,name,b,ic}),SKILLS=[
 S('feet','c','Quick feet',{sp:.04},'swift'),S('skin','c','Thick skin',{armor:.04},'armor'),S('sleep','c','Good sleeper',{dawn:.15},'feast'),S('nose','c','Nose for gems',{pick:.20},'magnet'),S('voice','c','Loud voice',{cry:.08},'cry'),
 S('eye','u','Keen eye',{crit:.03},'luck'),S('captain','u','Captain of archers',{arrow:.06},'bow'),S('mason','u','Master mason',{wall:.07},'mason'),S('reach','u','Long reach',{area:.05},'reach'),S('hands','u','Fast hands',{haste:.045},'haste'),
 S('wind','r','Second wind',{wind:.20},'regrow'),S('brand','r','Firebrand',{burn:1,dmg:.03},'trail'),S('frost','r','Frost oath',{cold:1,hp:.03},'storm'),S('guard','r','Sworn guards',{guards:1,armor:.02},'might'),
 S('kings','l','Blood of kings',{start:1,xp:.04},'banner'),S('stone','l','Heart of stone',{keep:.15,mend:1},'life')];
// ---- looks: they change nothing but the picture
const L=(id,kind,name,price,c)=>({id,kind,name,price,c}),LOOKS=[
 L('roof-blue','roof','Royal blue',0,['#3d4f9c','#b23a30']),L('roof-green','roof','Forest green',200,['#2f7a4c','#c08a2c']),L('roof-red','roof','Emberfell red',200,['#b2382a','#4a3a3a']),L('roof-violet','roof','Night violet',300,['#6a3f9e','#c9a24a']),L('roof-white','roof','Winter white',450,['#dfe8f0','#5a8ac0']),L('roof-gold','roof','Crown gold',800,['#e0a92c','#8a2f2a']),
 L('fire-red','fire','Real fire',0,['#ff6b14','#ffd980']),L('fire-green','fire','Witchfire',200,['#3cff5a','#d8ffa0']),L('fire-blue','fire','Dragonfire',300,['#2c9cff','#c8f0ff']),L('fire-violet','fire','Star fire',450,['#b04cff','#ffd0ff']),L('fire-gold','fire','Sunfire',800,['#ffc21a','#fffbe0']),
 L('cape-own','cape','Colors of the house',0,['']),L('cape-red','cape','Crimson cape',200,['#b2282a']),L('cape-green','cape','Forest cape',200,['#2f6b40']),L('cape-black','cape','Raven cape',300,['#26222e']),L('cape-white','cape','Swan cape',450,['#eef0f4']),L('cape-gold','cape','King\u2019s cape',800,['#e0a92c'])];
const by=L=>{const o={};for(const x of L)o[x.id]=x;return o},nobleOf=by(NOBLES),gearOf=by(GEAR),skillOf=by(SKILLS),lookOf=by(LOOKS),SET={noble:NOBLES,gear:GEAR,skill:SKILLS},OF={noble:nobleOf,gear:gearOf,skill:skillOf},BAG={noble:'nobles',gear:'gear',skill:'skills'};
// ---- the purse itself. Old or broken ones are read as far as they make sense
const whole=v=>Math.max(0,Math.floor(+v||0));
function fresh(){return{v:1,seals:0,crowns:0,nobles:{gareth:{l:1,n:0,w:{},s:[]}},gear:{},skills:{},looks:{},on:{noble:'gareth',roof:'roof-blue',fire:'fire-red',cape:'cape-own'},since:{noble:0,gear:0,skill:0},had:{noble:0,gear:0,skill:0},day:{d:'',crowns:0,free:0},paid:{},opened:0,met:0}}
function read(r){const p=fresh();if(!r||typeof r!=='object')return p;for(const k of['seals','crowns','opened','met'])p[k]=whole(r[k]);
 for(const k in SET){const B=BAG[k],o=r[B]&&typeof r[B]==='object'?r[B]:{};for(const id in o)if(OF[k][id]&&o[id])p[B][id]={l:Math.min(TOP,Math.max(1,whole(o[id].l))),n:whole(o[id].n)};p.since[k]=whole((r.since||{})[k]);p.had[k]=whole((r.had||{})[k])}
 for(const id in p.nobles){const o=(r.nobles||{})[id]||{},q=p.nobles[id];q.w={};q.s=[];for(const[s]of SLOTS){const g=(o.w||{})[s];if(g&&p.gear[g]&&gearOf[g].slot===s)q.w[s]=g}for(const s of Array.isArray(o.s)?o.s:[])if(p.skills[s]&&!q.s.includes(s)&&q.s.length<2)q.s.push(s)}
 for(const id in r.looks||{})if(lookOf[id])p.looks[id]=1;for(const k of['roof','fire','cape']){const x=lookOf[(r.on||{})[k]];if(x&&x.kind===k&&(!x.price||p.looks[x.id]))p.on[k]=x.id}if(p.nobles[(r.on||{}).noble])p.on.noble=r.on.noble;
 const d=r.day||{};p.day={d:String(d.d||''),crowns:whole(d.crowns),free:d.free?1:0};if(r.paid&&typeof r.paid==='object')for(const k in r.paid)if(r.paid[k])p.paid[k]=1;return p}
const today=(t=new Date())=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const turn=(p,d)=>{if(p.day.d!==d)p.day={d,crowns:0,free:0};return p};
// ---- earning. Gives [seals, crowns] that were really added
function earn(p,what,n,d){turn(p,d);const e=EARN[what];if(!e||!(n>0))return[0,0];const c=Math.min(e[1]*n,Math.max(0,DAYMAX-p.day.crowns));p.day.crowns+=c;p.crowns+=c;p.seals+=e[0]*n;return[e[0]*n,c]}
// accomplishments pay once each, also those from before there was a purse. L: [[kind, id], ...] of what is done
function claim(p,L){let n=0,c=0;for(const[k,id]of L){const q=k+':'+id;if(!ONCE[k]||p.paid[q])continue;p.paid[q]=1;n++;c+=ONCE[k]}p.crowns+=c;return{n,crowns:c}}
// Bryony and Agatha join in the first nights of Endless Waves; whoever played it before there was a hall keeps them. The first visit to the hall gives seals for three packs
const FRIENDS=[['bryony',2],['agatha',5]];
function friends(p,waves){const w=waves||{},g=[],old=!p.paid.met&&whole(w.games)>0;p.paid.met=1;for(const[id,n]of FRIENDS)if(!p.paid['met:'+id]&&(old||whole(w.far)>=n)){p.paid['met:'+id]=1;if(!p.nobles[id]){add(p,'noble',id);g.push(id)}}return g}
const gift=p=>{if(p.met)return false;p.met=1;p.seals+=GIFT;return true};
function add(p,kind,id){const x=OF[kind][id],B=p[BAG[kind]];if(!x)return null;const o=B[id];if(!o){B[id]=kind==='noble'?{l:1,n:0,w:{},s:[]}:{l:1,n:0};return{kind,id,rar:x.rar,fresh:1}}if(o.l>=TOP){p.seals+=SPARE[x.rar];return{kind,id,rar:x.rar,spare:SPARE[x.rar]}}o.n++;const r={kind,id,rar:x.rar,more:1,ready:0};if(o.n>=COPIES[x.rar][o.l-1])r.ready=1;return r}
const needs=(kind,id,o)=>o.l>=TOP?0:COPIES[OF[kind][id].rar][o.l-1];
function raise(p,kind,id){const o=p[BAG[kind]][id];if(!o||o.l>=TOP)return false;const n=needs(kind,id,o);if(o.n<n)return false;o.n-=n;o.l++;if(o.l>=TOP&&o.n){p.seals+=o.n*SPARE[OF[kind][id].rar];o.n=0}return true}
// ---- packs. One card of a kind; no legendary twice before you own them all
const left=(p,k)=>Math.max(1,(p.had[k]?PITY:FIRST)-p.since[k]);       // the legendary comes at the latest with this card
function draw(p,kind,rnd){p.since[kind]++;let r='c';if(p.since[kind]>=(p.had[kind]?PITY:FIRST))r='l';else{let x=rnd();for(const k of['l','r','u']){if(x<ODDS[k]){r=k;break}x-=ODDS[k]}}
 let pool=SET[kind].filter(x=>x.rar===r);if(r==='l'){p.since[kind]=0;p.had[kind]++;const n=pool.filter(x=>!p[BAG[kind]][x.id]);if(n.length)pool=n}return add(p,kind,pool[Math.min(pool.length-1,Math.floor(rnd()*pool.length))].id)}
const PACKS={daily:{name:'Daily pack',kinds:['noble','gear','skill'],cost:0,say:'One noble, one piece of gear and one skill. Free every day.'},noble:{name:'Noble pack',kinds:['noble','noble','noble'],cost:PACK,say:'Three nobles.'},gear:{name:'Gear pack',kinds:['gear','gear','gear'],cost:PACK,say:'Three pieces of gear.'},skill:{name:'Skill pack',kinds:['skill','skill','skill'],cost:PACK,say:'Three skills.'}};
const can=(p,k,d)=>k==='daily'?!(p.day.d===d&&p.day.free):p.seals>=PACKS[k].cost;
function open(p,k,rnd,d){const K=PACKS[k];if(!K||!can(p,k,d))return null;turn(p,d);if(k==='daily')p.day.free=1;else p.seals-=K.cost;p.opened++;return K.kinds.map(q=>draw(p,q,rnd)).sort((a,b)=>RARE.indexOf(a.rar)-RARE.indexOf(b.rar))}
// ---- the store: you see what you get
const priceOf=(kind,id)=>kind==='look'?(lookOf[id]||{}).price:PRICE[kind][OF[kind][id].rar];
function buy(p,kind,id){const c=priceOf(kind,id);if(c===undefined)return'?';if(kind==='look'?p.looks[id]||!c:p[BAG[kind]][id])return'You have it already';if(p.crowns<c)return'Not enough crowns';p.crowns-=c;if(kind==='look')p.looks[id]=1;else add(p,kind,id);return''}
// sets: a few things that belong together, a quarter cheaper. What you have already is not paid again
const SETS=[{id:'first',name:'First steps',say:'Everything a young noble needs.',items:[['gear','w-old'],['gear','h-pot'],['gear','a-quilt'],['skill','feet']]},{id:'hunt',name:'The hunter\u2019s set',say:'Saga, her hawk helmet and a little luck.',items:[['noble','saga'],['gear','h-hawk'],['gear','c-clover']]},{id:'build',name:'The builder\u2019s set',say:'Wynn and all that keeps a wall standing.',items:[['noble','wynn'],['gear','c-stone'],['skill','mason']]},{id:'shield',name:'The shield-maiden\u2019s set',say:'Freydis, and the guards who follow her.',items:[['noble','freydis'],['gear','h-horn'],['gear','a-chain'],['skill','guard']]},
 {id:'ember',name:'The Ember King\u2019s set',say:'Aurel, his sword and a castle in his colors.',items:[['noble','aurel'],['gear','w-king'],['look','roof-red']]},{id:'sun',name:'The set of the sun',say:'Leyla, her crown and golden arrows.',items:[['noble','leyla'],['gear','h-sun'],['look','fire-gold']]}];
const has=(p,k,id)=>k==='look'?!!p.looks[id]||!lookOf[id].price:!!p[BAG[k]][id],setOf=(p,s)=>{const L=s.items.filter(([k,id])=>!has(p,k,id)),full=L.reduce((n,[k,id])=>n+priceOf(k,id),0);return{left:L,full,price:L.length>1?Math.round(full*.075)*10:full}};
function buySet(p,id){const s=SETS.find(x=>x.id===id);if(!s)return'?';const o=setOf(p,s);if(!o.left.length)return'You have it already';if(p.crowns<o.price)return'Not enough crowns';p.crowns-=o.price;for(const[k,q]of o.left)if(k==='look')p.looks[q]=1;else add(p,k,q);return''}
function wear(p,id,slot,g){const o=p.nobles[id];if(!o)return false;if(!g){delete o.w[slot];return true}if(!p.gear[g]||gearOf[g].slot!==slot)return false;o.w[slot]=g;return true}
function learn(p,id,i,s){const o=p.nobles[id];if(!o)return false;if(!s){o.s.splice(i,1);return true}if(!p.skills[s])return false;const j=o.s.indexOf(s);if(j>=0&&j!==i)o.s.splice(j,1);if(o.s.length<2&&i>=o.s.length)o.s.push(s);else o.s[Math.min(i,o.s.length-1)]=s;return true}
function use(p,kind,id){if(kind==='noble'){if(!p.nobles[id])return false;p.on.noble=id;return true}const x=lookOf[id];if(!x||x.kind!==kind||x.price&&!p.looks[id])return false;p.on[kind]=id;return true}
// ---- what it all comes to
const FLAT={burn:1,cold:1,mend:1,guards:1,cards:1,start:1,unbeaten:1,wolf:1,sun:1,ember:1};
const atLevel=(b,l)=>{const o={};for(const k in b)o[k]=FLAT[k]?(k==='guards'||k==='start'?b[k]+(l>=4?1:0):b[k]):b[k]*(1+.25*(l-1));return o};
// gear alone is held to MOST health and MOST damage, whatever it is made of
function boonOf(p,id){const x=nobleOf[id],o=p.nobles[id]||{l:1,w:{},s:[]},B={hp:BASE[x.rar]+LEVEL*(o.l-1),dmg:BASE[x.rar]+LEVEL*(o.l-1)},put=(b,lim)=>{for(const k in b)B[k]=FLAT[k]&&k!=='guards'&&k!=='cards'&&k!=='start'?1:(B[k]||0)+(lim&&lim[k]!==undefined?Math.min(b[k],lim[k]):b[k])};
 const g={};for(const[s]of SLOTS){const w=o.w[s];if(!w||!p.gear[w])continue;const b=atLevel(gearOf[w].b,p.gear[w].l);for(const k in b)g[k]=FLAT[k]?b[k]:(g[k]||0)+b[k]}put(g,{hp:MOST,dmg:MOST});for(const s of o.s)if(p.skills[s])put(atLevel(skillOf[s].b,p.skills[s].l));for(const[,k,v]of x.q)put({[k]:v});for(const k in B)B[k]=Math.round(B[k]*1e4)/1e4;return B}
const say=(k,v)=>SAY[k]?SAY[k](v):'',tell=(b,l)=>{const o=atLevel(b,l);return Object.keys(o).map(k=>say(k,o[k]))};
// how a noble goes into a game: who he is, what he wears and what it does. fair: only the weapon counts
function champion(p,id,fair){const x=nobleOf[id]||nobleOf.gareth,o=p.nobles[x.id]||{w:{},s:[],l:1},c=lookOf[p.on.cape];return{id:x.id,arm:x.arm,boon:fair?null:boonOf(p,x.id),look:Object.assign({},x.look,{arm:x.arm,rar:x.rar},c&&c.c[0]?{cape:c.c[0]}:{},fair?{}:{w:o.w.w||'',he:o.w.h||'',ar:o.w.a||''})}}
// the campaign: your lord wears the gear of your chosen noble (siege/hero.js)
function lordGear(p){const o=p.nobles[p.on.noble];if(!o)return null;let hp=0,dmg=0;for(const[s]of SLOTS){const w=o.w[s];if(!w||!p.gear[w])continue;const b=atLevel(gearOf[w].b,p.gear[w].l);hp+=b.hp||0;dmg+=b.dmg||0}hp=Math.min(MOST,hp);dmg=Math.min(MOST,dmg);return hp||dmg?{hp,dmg}:null}
// ---- the store on this device
const ls=()=>{try{return root.localStorage}catch(e){return null}},load=()=>{let r=null;try{r=JSON.parse(ls().getItem(KEY))}catch(e){}return read(r)},save=p=>{try{ls().setItem(KEY,JSON.stringify(p));return true}catch(e){return false}};
// read, change, write in one go: the hub, the campaign and Endless Waves are pages of their own and share one purse
const change=f=>{const p=load(),r=f(p);save(p);return r};
const API={KEY,RARE,RNAME,ODDS,FIRST,PITY,COPIES,TOP,PRICE,SPARE,PACK,CARDS,DAYMAX,GIFT,EARN,ONCE,MOST,ARMS,NOBLES,GEAR,SKILLS,LOOKS,SLOTS,PACKS,nobleOf,gearOf,skillOf,lookOf,OF,SET,BAG,FRIENDS,fresh,read,today,earn,claim,friends,gift,add,needs,raise,left,draw,can,open,priceOf,buy,SETS,setOf,buySet,has,wear,learn,use,atLevel,boonOf,say,tell,champion,lordGear,load,save,change};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.Purse=API;
})(typeof window!=='undefined'?window:globalThis);
