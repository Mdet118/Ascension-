(function(Lore,Dialogue,Quests,Descriptions,Names,Tips){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  function lint(text,limit=180,allowed=[]){
    const errors=[];
    if(/\b(TODO|FIXME|undefined|NaN|lorem ipsum)\b/i.test(text)) errors.push('banned');
    if(/ {2}/.test(text)) errors.push('spacing');
    if(text.length>limit) errors.push('length');
    if(/\b(colors?|honors?|armor|defense|rumors?|favor|traveling|center)\b/i.test(text)) errors.push('British spelling');
    if(/[{}]/.test(text.replace(/\{(\w+)\}/g,(m,k)=>allowed.includes(k)?'':m))) errors.push('placeholder');
    return errors;
  }
  function run(){
    const findings=[];
    function walk(x,path,limit,allowed){
      if(typeof x==='string'){
        for(const line of x.split('\n')) for(const issue of lint(line,limit,allowed))
          findings.push({path,issue,sample:line.slice(0,50)});
      }else if(x&&typeof x==='object')
        for(const [key,v] of Object.entries(x)) walk(v,path+'.'+key,limit,allowed);
    }
    const ids=new Set();
    for(const group of ['empires','places','lords','clans','freeClans','freeLeaders']){
      for(const x of Lore[group]){
        if(!x.id) findings.push({path:group,issue:'missing id'});
        ids.add(x.id);
      }
    }
    for(const q of Quests.chains){
      const refs=[...q.lords,...q.steps.flatMap(s=>[s.trigger.lord,s.trigger.place].filter(Boolean))];
      if(!q.id||q.steps.some(s=>!s.id)||refs.some(id=>!ids.has(id))) findings.push({path:q.id,issue:'missing id'});
    }
    walk(Lore,'lore',1600);
    walk(Dialogue,'dialogue',180,['name','place','clan','empire','enemy']);
    walk(Quests,'quests',240);
    walk(Descriptions,'descriptions',160);
    walk(Names.roots,'names',180);
    walk(Names.tails,'suffixes',32);
    walk(Tips.tips,'tips',100);
    return findings;
  }
  const api={lint,run};
  if(typeof window!=='undefined') window.ContentLint=api;
  if(typeof module!=='undefined') module.exports=api;
  if(typeof require!=='undefined'&&require.main===module) console.log(JSON.stringify(run()));
})(typeof module!=='undefined'?require('./../game/lore'):window.Lore, typeof module!=='undefined'?require('./../game/dialogue'):window.Dialogue, typeof module!=='undefined'?require('./../game/quests'):window.Quests, typeof module!=='undefined'?require('./../game/descriptions'):window.Descriptions, typeof module!=='undefined'?require('./../game/names'):window.Names, typeof module!=='undefined'?require('./../game/tips'):window.Tips);

