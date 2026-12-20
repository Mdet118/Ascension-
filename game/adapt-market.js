(function(Market,Economy){
  "use strict";
  function quote(K,hub,side,key,count,embargo=false){
    const cap=Economy.storage(K);
    if(embargo||hub?.kind!=='hub'||!Object.hasOwn(Market.base,key)||
      !['buy','sell'].includes(side)||!Number.isSafeInteger(count)||count<1||count>cap) return null;
    if(!Economy.allBuildings(K).some(t=>['Warehouse','Market'].includes(t.building)&&!(t.remaining>0))) return null;
    // GUESS hub inventory, demand, treasury and handling fee.
    const demand=Object.fromEntries(Object.keys(Market.base).map(k=>[k,100]));
    const book=K.marketBooks?.[hub.id]??{stock:demand,gold:2000};
    const stock={...book.stock},res={...K.res},sign=side==='buy'?1:-1;
    if(stock[key]<count*sign||stock[key]-count*sign>cap||
      res[key]+count*sign<0||res[key]+count*sign>cap) return null;
    let total=0;
    for(let i=0;i<count;i++){
      if(sign===1) stock[key]--;
      total+=Market.price({id:hub.id,stock,demand},key);
      if(sign===-1) stock[key]++;
    }
    const gross=sign===1?Math.ceil(total):Math.floor(total);
    const fee=Math.ceil(gross*0.05);
    res.gold-=sign*gross+fee;
    res[key]+=sign*count;
    const gold=book.gold+sign*gross;
    if(res.gold<0||gold<0) return null;
    return {gross,fee,patch:{res,marketBooks:{...K.marketBooks,[hub.id]:{stock,gold}}}};
  }
  const api={quote};
  if(typeof window!=="undefined") window.AdaptMarket=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./market"):window.Market, typeof module!=="undefined"?require("./economy"):window.Economy);
