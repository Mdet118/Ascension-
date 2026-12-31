// What a Lord or Lady can look like, the ready-made ones, and the one that the player saved on this device ('ascension-my-lord').
// Looks only: nothing in here changes how strong anybody is. lord.js draws what stands here.
(function(root){
'use strict';
const SKIN=['#fbd0ab','#f5a16b','#dd8a55','#b86c3e','#8a4c2b','#5f3420'],HAIR=['#8a8078','#e8e2d6','#e3b04a','#b5562a','#7a4a2a','#3a2a24','#1f2230'],LIPS=['#c4685a','#b8342e','#d8708a','#8a3040','#a85a3a'],DYE=['#2456b8','#b81f24','#2f7a45','#6a3a9c','#d9822b','#1f7f8c','#33364a','#efe3c8'];
// a section is [what it changes, its title, its choices, how it shows: c colour, t picture, s a set of several things, k coat of arms, none a slider, and where the picture looks]
const OUTFIT={royal:['Royal',{cloth:'#2456b8',cape:'#b81f24',armor:'#ffffff',trim:'#e8ad35',leather:'#7a4426'}],forest:['Forest',{cloth:'#2f7a45',cape:'#33364a',armor:'#c98f6a',trim:'#e8ad35',leather:'#7a4426'}],night:['Night',{cloth:'#33364a',cape:'#6a3a9c',armor:'#565064',trim:'#d8dee6',leather:'#3a2c28'}],sunset:['Sunset',{cloth:'#d9822b',cape:'#1f7f8c',armor:'#f0cf8a',trim:'#c8784a',leather:'#5a2a2a'}],snow:['Snow',{cloth:'#efe3c8',cape:'#2456b8',armor:'#8fb0d8',trim:'#d8dee6',leather:'#d8c8a8'}],iron:['Iron',{cloth:'#b81f24',cape:'#33364a',armor:'#8f97a8',trim:'#33303a',leather:'#3a2c28'}],plum:['Plum',{cloth:'#6a3a9c',cape:'#d9822b',armor:'#ffffff',trim:'#e8ad35',leather:'#5a2a2a'}],sea:['Sea',{cloth:'#1f7f8c',cape:'#efe3c8',armor:'#8fb0d8',trim:'#e8ad35',leather:'#a8703a'}]};
const BUILD={classic:['Classic',{head:1.42,width:1.06,legs:.8}],slim:['Slim',{head:1.34,width:.88,legs:.92}],tall:['Tall',{head:1.25,width:1,legs:1}],mighty:['Mighty',{head:1.28,width:1.24,legs:.86}],stout:['Stout',{head:1.55,width:1.22,legs:.64}],tiny:['Tiny',{head:1.74,width:1.02,legs:.62}]};
const TABS={Lords:[],
Face:[['skin','Skin',SKIN,'c'],['face','Expression',{friendly:'Friendly',calm:'Calm',proud:'Proud',joyful:'Joyful',fierce:'Fierce'},'t','face'],['nose','Nose',{strong:'Strong',round:'Round',small:'Small',long:'Long',broad:'Broad'},'t','side'],['jaw','Chin (seen without a beard)',{round:'Round',square:'Square',narrow:'Narrow'},'t','chin','lord'],['jaw','Face shape',{soft:'Soft',heart:'Heart',full:'Full'},'t','chin','lady'],['lips','Lips',LIPS,'c','','lady'],['eyeShape','Eye shape',{round:'Round',big:'Big',narrow:'Narrow'},'t','eyes'],['eyes','Eye color',['#7a4622','#3a7ab8','#4a8a4a','#7a8494','#c07a1e'],'c'],['brow','Eyebrows',{normal:'Normal',thin:'Thin',bushy:'Bushy'},'t','eyes']],
Hair:[['hairs','Hair',{swept:'Swept',long:'Long',knot:'Top knot',curls:'Curls',bald:'Bald'},'t','hair','lord'],['hairs','Hair',{long:'Long',bob:'Bob',bun:'Bun',braid:'Braid',tail:'Ponytail',lcurls:'Curls',swept:'Short'},'t','hair','lady'],['hair','Hair color',HAIR,'c'],['beard','Beard',{full:'Full',long:'Long',braids:'Braids',short:'Short',mustache:'Mustache',none:'None'},'t','beard','lord'],['hat','On the head',{none:'Nothing',circlet:'Circlet',crown:'Crown',helmet:'Helmet'},'t','hair']],
Outfit:[['dress','Clothes',{gown:'Gown',armor:'Armor'},'t','body','lady'],['outfit','Colors',OUTFIT,'s','chest'],['crest','Coat of arms',{wolf:'Wolf',star:'Star',sun:'Sun',tower:'Tower',tree:'Tree',crown:'Crown',none:'Plain'},'k'],['cloth','Coat and gown',DYE,'c'],['cape','Cape',DYE,'c'],['cloak','Wear a cape',{long:'Cape',none:'No cape'},'t','back'],['weapon','In hand',{sword:'Sword',none:'Nothing'},'t','body'],['armor','Metal',['#ffffff','#8f97a8','#f0cf8a','#c98f6a','#8fb0d8','#565064'],'c'],['trim','Trim',['#e8ad35','#d8dee6','#c8784a','#33303a'],'c'],['leather','Belt, boots and gloves',['#7a4426','#3a2c28','#a8703a','#5a2a2a','#d8c8a8'],'c']],
Body:[['build','Build',BUILD,'s','body'],['head','Head size',[1.15,1.75]],['width','Shoulders',[.86,1.26]],['legs','Legs',[.62,1]]]};
// what the Store sells (wardrobe.js); it can be worn, but the dice never give it away
const EXTRA={hat:{cap:1,turban:1,horns:1,wizard:1,hood:1,sunveil:1,goggles:1},cloak:{leaf:1},weapon:{axe:1,hammer:1,staff:1,sunrod:1}};
const FIRST={name:'My Lord',kind:'lord',lips:'#c4685a',dress:'gown',skin:SKIN[1],face:'friendly',eyes:'#7a4622',nose:'strong',jaw:'round',eyeShape:'round',brow:'normal',hairs:'swept',beard:'full',hair:HAIR[0],hat:'none',armor:'#ffffff',trim:'#e8ad35',leather:'#7a4426',under:'#5a5058',cloth:DYE[0],crest:'wolf',cloak:'long',cape:DYE[1],extra:'none',head:1.42,width:1.06,legs:.8,weapon:'sword'};
const lordOf=(o,fit,body)=>({...FIRST,...OUTFIT[fit][1],...BUILD[body][1],...o});
const LADY={kind:'lady',jaw:'soft',nose:'small',brow:'normal',hairs:'long',beard:'none',face:'friendly',crest:'star'},ladyOf=(o,fit,body)=>lordOf({...LADY,...o},fit,body);
const HERS=[ladyOf({hair:HAIR[3],hat:'crown',eyes:'#4a8a4a'},'royal','classic'),
ladyOf({skin:SKIN[4],hair:HAIR[5],hairs:'lcurls',hat:'circlet',face:'proud',lips:'#8a3040',crest:'sun',nose:'round',jaw:'full'},'sunset','classic'),
ladyOf({skin:SKIN[0],hair:HAIR[2],hairs:'braid',eyes:'#3a7ab8',crest:'tree',dress:'armor',cloak:'long',jaw:'heart',face:'joyful'},'forest','slim'),
ladyOf({skin:SKIN[2],hair:HAIR[6],hairs:'tail',face:'calm',eyeShape:'narrow',crest:'tower',dress:'armor',lips:'#b8342e'},'iron','tall'),
ladyOf({skin:SKIN[1],hair:HAIR[1],hairs:'bun',face:'calm',eyes:'#7a8494',crest:'crown',jaw:'full',hat:'circlet'},'night','classic'),
ladyOf({skin:SKIN[0],hair:HAIR[4],hairs:'bob',eyeShape:'big',face:'joyful',lips:'#d8708a',cloak:'none',jaw:'heart'},'plum','tiny'),
ladyOf({skin:SKIN[5],hair:HAIR[6],hairs:'bun',face:'friendly',eyeShape:'big',crest:'star',lips:'#a85a3a',nose:'broad'},'sea','tall'),
ladyOf({skin:SKIN[3],hair:HAIR[5],hairs:'swept',face:'fierce',brow:'bushy',crest:'wolf',dress:'armor',eyes:'#c07a1e',jaw:'soft'},'snow','mighty')];
const MADE=[lordOf({hairs:'long',beard:'full',hair:HAIR[0],hat:'crown'},'royal','classic'),
lordOf({skin:SKIN[4],hair:HAIR[5],hairs:'curls',beard:'short',face:'proud',nose:'broad',crest:'sun',hat:'circlet'},'sunset','mighty'),
lordOf({hair:HAIR[3],hairs:'knot',beard:'braids',face:'joyful',nose:'round',brow:'bushy',crest:'tree',eyes:'#4a8a4a'},'forest','stout'),
lordOf({skin:SKIN[0],hair:HAIR[2],hairs:'long',beard:'none',jaw:'narrow',nose:'small',eyeShape:'big',eyes:'#3a7ab8',brow:'thin',crest:'star'},'snow','slim'),
lordOf({skin:SKIN[2],hair:HAIR[6],hairs:'swept',beard:'mustache',jaw:'square',face:'proud',nose:'long',crest:'tower',eyeShape:'narrow'},'iron','tall'),
lordOf({skin:SKIN[3],hair:HAIR[5],hairs:'bald',beard:'long',face:'calm',nose:'broad',brow:'bushy',crest:'crown',eyes:'#c07a1e'},'plum','classic'),
lordOf({skin:SKIN[0],hair:HAIR[1],hairs:'swept',beard:'long',face:'fierce',nose:'strong',brow:'bushy',eyes:'#7a8494',crest:'wolf',hat:'helmet'},'night','mighty'),
lordOf({skin:SKIN[5],hair:HAIR[6],hairs:'curls',beard:'none',jaw:'square',face:'friendly',nose:'round',eyeShape:'big',crest:'star'},'sea','tiny')];
const any=a=>a[Math.random()*a.length|0],keys=o=>Object.keys(o);
// a random Lord still goes well together: his clothes are one outfit, and his body one of the builds
const secs=(n,kind)=>TABS[n].filter(q=>!q[5]||q[5]===kind);
const chance=kind=>{const o={...(kind==='lady'?LADY:{}),dress:Math.random()<.6?'gown':'armor'};for(const n of['Face','Hair'])for(const[k,,c,m]of secs(n,kind))o[k]=m==='c'?any(c):any(keys(c));if(Math.random()<.6)o.hat='none';o.crest=any(keys(TABS.Outfit.find(q=>q[0]==='crest')[2]));o.cloak=Math.random()<.85?'long':'none';return lordOf(o,any(keys(OUTFIT)),any(keys(BUILD)))};
// a saved Lord may come from an older version: whatever it does not know gets the usual look
function read(s){if(!s||typeof s!=='object')return null;const L={...FIRST};for(const k in FIRST)if(typeof s[k]===typeof FIRST[k])L[k]=s[k];if(L.kind!=='lady')L.kind='lord';for(const n in TABS)for(const[k,,o,c]of secs(n,L.kind)){if(c==='s')continue;if(c==='c'?!o.includes(L[k]):Array.isArray(o)?!(L[k]>=o[0]&&L[k]<=o[1]):!Object.hasOwn(o,L[k])&&!(EXTRA[k]&&Object.hasOwn(EXTRA[k],L[k])))L[k]=L.kind==='lady'&&k in LADY?LADY[k]:FIRST[k]}if(!['none','fur','quiver'].includes(L.extra))L.extra='none';if(L.kind==='lord'&&L.dress!=='robe')L.dress='gown';L.name=String(L.name).replace(/[<>&"]/g,'').trim().slice(0,22)||(L.kind==='lady'?'My Lady':'My Lord');return L}
const KEY='ascension-my-lord',FACE=KEY+'-face',ls=k=>{try{return root.localStorage.getItem(k)}catch(e){return null}};
const load=()=>{try{return read(JSON.parse(ls(KEY)))}catch(e){return null}},face=()=>{const f=ls(FACE)||'';return/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(f)?f:''};
function save(L,pic){try{root.localStorage.setItem(KEY,JSON.stringify(L));if(pic)root.localStorage.setItem(FACE,pic);return true}catch(e){return false}}
// Lord Ulric Varn, the first champion: everybody has him
const ULRIC=lordOf({name:'Lord Ulric Varn',hairs:'swept',beard:'full',hair:HAIR[0],crest:'wolf'},'royal','classic');
const api={TABS,OUTFIT,BUILD,FIRST,MADE,HERS,ULRIC,SKIN,HAIR,secs,chance,read,load,save,face,KEY};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MyLord=api;
})(typeof window==='undefined'?globalThis:window);
