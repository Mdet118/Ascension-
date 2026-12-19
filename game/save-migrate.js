(function(Places){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const current=2;
  function migrate(save){
    if(!save||![1,current].includes(save.v)) throw Error('Unsupported save version');
    const d=JSON.parse(JSON.stringify(save));
    const {S,K}=d;
    if(!Array.isArray(S?.places)||S.places[0]?.kind!=='castle'||
       !S.places.every(p=>typeof p?.id==='string'&&Object.hasOwn(Places.KINDS,p.kind))||
       !Array.isArray(S.armies)||!K?.res||!Number.isFinite(d.savedAt)) throw Error('Malformed save');
    if(d.v===1){
      if(d.N!==undefined&&d.N!==128) throw Error('Unexpected legacy world');
      d.N=128;
      d.v=current;
      d.fog??=[0,128*128];
    }
    if(![128,192].includes(d.N)) throw Error('Unsupported world');
    S.cities??={};
    S.ruins??=[];
    S.coolUntil??=0;
    K.cityIds??=[];
    if(!Array.isArray(K.cityIds)||K.cityIds.some(id=>!Object.hasOwn(S.cities,id))) throw Error('Missing city');
    return d;
  }
  function forWorld(save,N){
    const d=migrate(save);
    if(d.N!==N) throw Error('Keep original save: different map size');
    return d;
  }
  const api={current,migrate,forWorld};
  if(typeof window!=='undefined') window.SaveMigrate=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./../slice/places'):window.Places);

