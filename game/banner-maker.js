(function(Lore){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const colours={blue:'#24538a',black:'#171923',green:'#215c43',red:'#aa2436',white:'#fff8e9',gold:'#d79920'};
  const shapes={
   crown:'M20 28L39 43 50 20 61 43 80 28 72 70H28Z',
   tower:'M26 20H38V30H45V20H55V30H62V20H74V70H26Z M44 70V50H56V70Z',
   anchor:'M46 20H54V38H68V45H54V66L72 55 80 49 77 65 50 80 23 65 20 49 28 55 46 66 46 45H32V38H46Z',
   star:'M50 16L58 38 82 40 63 54 70 78 50 64 30 78 37 54 18 40 42 38Z'
  };
  const divisions={plain:'',pale:'M50 4H95V80L50 106Z',bend:'M5 4H34L95 65V80L83 87 5 28Z'};
  const reserved=new Set([...Lore.empires,...Lore.clans,...Lore.freeClans].map(x=>x.banner.toLowerCase()));
  function valid({field,division,second,ink,charge}){
    if(!Object.hasOwn(colours,field)||!Object.hasOwn(colours,ink)||field===ink||
       !Object.hasOwn(divisions,division)||!Object.hasOwn(shapes,charge)) return false;
    if(division==='plain') return !second&&!reserved.has(ink+' '+charge+' on '+field);
    return Object.hasOwn(colours,second)&&![field,ink].includes(second);
  }
  function svg(config){
    if(!valid(config)) throw Error('Invalid or reserved arms');
    const {field,division,second,ink,charge}=config;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110"><title>'+charge+' on '+field+'</title>'+
      '<path d="M5 4H95V80L50 106 5 80Z" fill="'+colours[field]+'"/>'+
      (second?'<path d="'+divisions[division]+'" fill="'+colours[second]+'"/>':'')+
      '<path fill-rule="evenodd" stroke="#39291f" d="'+shapes[charge]+'" fill="'+colours[ink]+'"/></svg>';
  }
  const api={colours,shapes,divisions,valid,svg};
  if(typeof window!=='undefined') window.BannerMaker=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./lore'):window.Lore);

