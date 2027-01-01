// The Store's things for your own Lord or Lady: hats, cloaks, what is worn on the shoulders and what is held in the hand.
// Looks only: nothing in here changes how strong anybody is. lord.js draws them, lord-looks.js (EXTRA) knows them, purse.js keeps what was bought (p.wear).
(function(root){
'use strict';
// id, [what it changes, to what], name, price in crowns (GUESS), one plain sentence
const W=(id,k,v,name,price,say,kind)=>({id,k,v,name,price,say,kind});
const ITEMS=[W('horns','hat','horns','Horned helmet',150,'Iron, with two big horns.'),W('wizard','hat','wizard','Wizard’s hat',150,'Tall, soft and a little crooked.'),W('hood','hat','hood','Ranger’s hood',120,'Soft cloth in the color of your cape.'),W('sunveil','hat','sunveil','Crown of the sun',200,'Golden rays over a long veil.'),W('cap','hat','cap','Feather cap',100,'Soft cloth and a proud feather.'),W('turban','hat','turban','Turban',120,'Wound from fine cloth, with a red stone.'),W('goggles','hat','goggles','Builder’s goggles',100,'For sparks, dust and flying stones.'),
W('leaf','cloak','leaf','Leaf cloak',200,'Two layers of cloth, cut like leaves.'),W('fur','extra','fur','Fur collar',150,'Thick and warm, for the far north.'),W('quiver','extra','quiver','Quiver',80,'Full of arrows, on your back.'),W('robe','dress','robe','Wizard’s robe',180,'Long cloth down to the boots.','lord'),
W('axe','weapon','axe','Great axe',150,'Held in both hands.'),W('hammer','weapon','hammer','War hammer',150,'Rests on the shoulder.'),W('staff','weapon','staff','Storm staff',150,'Old wood around a blue stone.'),W('sunrod','weapon','sunrod','Sun staff',200,'A golden sun on a long staff.')];
const SETS=[{id:'north',name:'The far north',items:['horns','fur','axe']},{id:'storm',name:'The storm',items:['wizard','robe','staff']},{id:'wood',name:'The deep wood',items:['hood','leaf','quiver']},{id:'sun',name:'The sun',items:['sunveil','sunrod']},{id:'forge',name:'The builder',items:['goggles','hammer']}];
const OFF=.2,of=id=>ITEMS.find(x=>x.id===id),setOf=id=>SETS.find(s=>s.id===id),has=(p,id)=>!!(p.wear||{})[id];
// what is still missing of a set, and what it costs together: a fifth less than one by one. A Lady wears her gown instead of the robe
const list=(s,kind)=>s.items.map(of).filter(x=>!x.kind||x.kind===kind),rest=(p,s,kind)=>list(s,kind).filter(x=>!has(p,x.id)),cost=(p,s,kind)=>{const r=rest(p,s,kind),sum=r.reduce((a,x)=>a+x.price,0);return r.length>1?Math.round(sum*(1-OFF)/10)*10:sum};
const wear=(L,items)=>{const o={...L};for(const x of items)o[x.k]=x.v;return o},wears=(L,items)=>items.every(x=>L[x.k]===x.v),PLAIN={hat:'none',cloak:'long',extra:'none',dress:'gown',weapon:'sword'},bare=(L,items)=>{const o={...L};for(const x of items)if(o[x.k]===x.v)o[x.k]=PLAIN[x.k];return o};
function pay(p,ids,c){if(!ids.length)return'You have it already';if(p.crowns<c)return'Not enough crowns';p.crowns-=c;p.wear={...p.wear};for(const id of ids)p.wear[id]=1;return''}
const buy=(p,id)=>{const x=of(id);return!x?'?':pay(p,has(p,id)?[]:[id],x.price)},buySet=(p,id,kind)=>{const s=setOf(id);return!s?'?':pay(p,rest(p,s,kind).map(x=>x.id),cost(p,s,kind))};
const api={ITEMS,SETS,OFF,of,setOf,has,list,rest,cost,wear,wears,bare,buy,buySet};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Wardrobe=api;
})(typeof window==='undefined'?globalThis:window);
