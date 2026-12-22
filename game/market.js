(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const base={food:4,wood:6,stone:8,iron:15};
  const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
  function price(place,key,incoming=[]){
    if(!Object.hasOwn(base,key)) throw Error('Unknown commodity');
    const supply=(place.stock[key]||0)+incoming.filter(c=>c.to===place.id)
      .reduce((v,c)=>v+(c.cargo[key]||0),0);
    return base[key]*clamp(((place.demand[key]||0)+10)/(supply+10),0.5,3);
  }
  function route(a,b,key,count,{embargo=false,tariff=0,tax=0,freight=0}={}){
    if(embargo||a.id===b.id||!Number.isSafeInteger(count)||count<=0||
       !(a.stock[key]>=count)||![tariff,tax,freight,a.gold,b.gold].every(Number.isFinite)) return null;
    const stock={...a.stock},dest={...b.stock};
    let cost=0,revenue=0;
    for(let i=0;i<count;i++){
      stock[key]--;
      cost+=Math.ceil(price({...a,stock},key)*1.05);
      revenue+=Math.floor(price({...b,stock:dest},key)*0.95);
      dest[key]=(dest[key]||0)+1;
    }
    if(b.gold<revenue) return null;
    const fees=Math.ceil(cost*clamp(tariff,0,1)+revenue*clamp(tax,0,1)+Math.max(0,freight));
    return {cost,revenue,fees,profit:revenue-cost-fees,
      source:{...a,stock,gold:a.gold+cost},destination:{...b,stock:dest,gold:b.gold-revenue}};
  }
  const api={base,price,route};
  if(typeof window!=='undefined') window.Market=api;
  if(typeof module!=='undefined') module.exports=api;
})();

