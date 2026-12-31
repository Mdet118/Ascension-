// The champions: real people of Varethia (docs/lore), each with one way to fight. Data only; lord.js draws them.
// Every one can be earned by playing. A new one is different, never stronger.
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('./lord-looks.js'):root.MyLord,F=M.FIRST,lady={kind:'lady',jaw:'soft',nose:'small',beard:'none',dress:'armor'};
const CHAMPIONS=[
 {id:'ulric',lore:'ulric-varn',short:'Ulric',look:M.ULRIC},
 {id:'elin',lore:'elin-brannagh',short:'Elin',look:{...F,...lady,name:'Elin Brannagh',skin:'#fbd0ab',hair:'#3a2a24',hairs:'braid',eyes:'#4a8a4a',face:'calm',eyeShape:'narrow',lips:'#c4685a',hat:'hood',cloak:'leaf',cloth:'#2f7a45',cape:'#2c5a3a',armor:'#c98f6a',trim:'#e8ad35',leather:'#7a4426',crest:'star',weapon:'bow',wear:['quiver'],head:1.38,width:.92,legs:.9}},
 {id:'orm',lore:'orm-the-grey',short:'Orm',look:{...F,name:'Orm the Grey',skin:'#fbd0ab',hair:'#e8e2d6',hairs:'long',beard:'long',brow:'bushy',eyes:'#3a7ab8',nose:'long',face:'calm',hat:'wizard',cloth:'#5a7088',cape:'#3f5470',armor:'#8f97a8',trim:'#d8dee6',leather:'#5a4636',crest:'tower',weapon:'staff',robe:1,wear:[],head:1.42,width:.96,legs:.86}},
 {id:'leyla',lore:'sultana-leyla-idrani',short:'Leyla',look:{...F,...lady,name:'Sultana Leyla Idrani',skin:'#dd8a55',hair:'#3a2a24',hairs:'long',eyes:'#c07a1e',face:'proud',eyeShape:'narrow',lips:'#8a3040',jaw:'heart',hat:'sunveil',dress:'gown',cloth:'#d9822b',cape:'#b8342e',armor:'#f0cf8a',trim:'#e8ad35',leather:'#5a2a2a',crest:'sun',weapon:'sunrod',wear:[],head:1.4,width:1,legs:.9}},
 {id:'bjarki',lore:'bjarki-brannoc',short:'Bjarki',look:{...F,name:'Bjarki Brannoc',skin:'#f5a16b',hair:'#e3b04a',hairs:'long',beard:'braids',brow:'bushy',eyes:'#3a7ab8',nose:'broad',face:'joyful',hat:'horns',cloth:'#33505e',cape:'#4a3a30',armor:'#8f97a8',trim:'#c8784a',leather:'#5a3a26',crest:'wolf',weapon:'axe',wear:['fur'],fur:'#c9ae84',head:1.34,width:1.34,legs:.88}},
 {id:'wynn',lore:'wynn-tallow',short:'Wynn',look:{...F,...lady,name:'Wynn Tallow',skin:'#b86c3e',hair:'#b5562a',hairs:'bun',eyes:'#7a4622',face:'joyful',eyeShape:'big',nose:'round',lips:'#a85a3a',jaw:'full',hat:'goggles',cloth:'#b8482a',cape:'#33364a',cloak:'none',armor:'#c98f6a',trim:'#c8784a',leather:'#7a4426',crest:'tower',weapon:'hammer',wear:[],head:1.5,width:1.04,legs:.76}}];
if(typeof module!=='undefined'&&module.exports)module.exports=CHAMPIONS;else root.Champions=CHAMPIONS;
})(typeof window==='undefined'?globalThis:window);
