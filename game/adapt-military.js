(function(Veterancy,Gear,Spies,SiegeEngines){
  "use strict";
  function veterans(b,side='you'){
    const army=side==='you'?b.me:b.foe;
    if(!b.over||!army?.id) return null;
    const count=(team,start)=>b.squads.filter(q=>q.side===team)
      .reduce((v,q)=>v+Math.round(start?q.start:q.dead?0:q.count),0);
    const other=side==='you'?'foe':'you';
    const survivors=count(side,false),casualties=count(side,true)-survivors;
    const kills=Math.max(0,count(other,true)-count(other,false));
    const rows=Array.from({length:survivors},(_,i)=>({hp:1,xp:army.veteranXP||0,kills:i?0:kills}));
    const xp=Veterancy.award(rows,{victory:b.over.winner===side})[0]?.xp??0;
    return {army:army.id,survivors,casualties,kills,patch:{veteranXP:xp},stats:Veterancy.stats(xp)};
  }
  function equip(K,id,item){
    const cm=K.commanders.find(c=>c.id===id);
    if(!cm) return null;
    const gear=Gear.equip(cm.gear||{},item);
    return {commander:id,patch:{gear},bonuses:Gear.bonuses(gear)};
  }
  function strike(b,index,key,hp,counter){
    const target=b.blocks[index];
    if(!b.siege||!(target?.hp>0)||!['gate','wall','palisade'].includes(target.t)) return null;
    const hit=SiegeEngines.resolve(key,hp,counter);
    const damage=Math.min(target.hp,target.t==='gate'?hit.gate:hit.wall);
    return {index,damage,remaining:target.hp-damage,engineHP:hit.hp};
  }
  function spy(S,id,kind,skill,rng,topic){
    const p=S.places.find(x=>x.id===id);
    const realm=S.kingdoms.kingdoms.find(k=>k.id===p?.owner);
    if(!realm) return null;
    const target={type:'place',id,security:Math.ceil(p.garrison/40),gold:realm.gold,garrison:p.garrison};
    return {realm:realm.id,...Spies.send({target,skill,kind,topic},rng)};
  }
  const api={veterans,equip,strike,spy};
  if(typeof window!=="undefined") window.AdaptMilitary=api;
  if(typeof module!=="undefined") module.exports=api;
})(typeof module!=="undefined"?require("./veterancy"):window.Veterancy, typeof module!=="undefined"?require("./gear"):window.Gear, typeof module!=="undefined"?require("./spies"):window.Spies, typeof module!=="undefined"?require("./siege-engines"):window.SiegeEngines);
