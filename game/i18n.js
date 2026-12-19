(function(){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const english={
   'map.move':'Move to {place}',
   'army.size':{one:'{count} soldier',other:'{count} soldiers'},
   'menu.resume':'Continue'
  };
  function fields(text){
    if(typeof text!=='string'||/[{}]/.test(text.replace(/\{\w+\}/g,''))) throw Error('Malformed template');
    return [...new Set([...text.matchAll(/\{(\w+)\}/g)].map(m=>m[1]))].sort();
  }
  function load(locale='en',tables={},source=english){
    const local=Object.hasOwn(tables,locale)?tables[locale]:{};
    const rules=new Intl.PluralRules(locale);
    for(const [key,value] of Object.entries(local)){
      if(!Object.hasOwn(source,key)||typeof value!==typeof source[key]) throw Error('Unknown key or form');
      const expected=fields(source[key].other??source[key]);
      if(typeof value==='object'&&!value.other) throw Error('Missing other form');
      for(const line of typeof value==='string'?[value]:Object.values(value))
        if(fields(line).join()!==expected.join()) throw Error('Placeholder mismatch');
    }
    return (key,args={})=>{
      if(!Object.hasOwn(source,key)) throw Error('Unknown key');
      const translated=Object.hasOwn(local,key);
      const value=translated?local[key]:source[key];
      const line=typeof value==='string'?value:value[(translated?rules:new Intl.PluralRules('en')).select(args.count)]??value.other;
      return line.replace(/\{(\w+)\}/g,(_,field)=>{
        if(!Object.hasOwn(args,field)) throw Error('Missing parameter');
        return String(args[field]);
      });
    };
  }
  const api={english,fields,load};
  if(typeof window!=='undefined') window.I18n=api;
  if(typeof module!=='undefined') module.exports=api;
})();

