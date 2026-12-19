(function(Goals,Opinions){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const rules={
    truce:[7,20,'attack raid','make-peace'],
    peace:[60,35,'attack raid declare-war','make-peace'],
    alliance:[90,50,'attack raid refuse-aid','alliance'],
    tribute:[30,25,'attack missed-payment','tribute'],
    'marriage-pact':[120,45,'attack repudiation','marry'],
    'trade-pact':[45,20,'attack embargo','trade-deal'],
    vassalage:[180,60,'revolt attack refuse-aid','alliance']
  };
  function propose(kind,from,to,day){
    if(!Object.hasOwn(rules,kind)||!Number.isInteger(day)||day<0) throw Error('Invalid terms');
    if(!from.id||!to.id||from.id===to.id||!from.clan||from.clan===to.clan||
      !(from.isHead||from.isRuler||kind==='truce'&&from.commander)) throw Error('No mandate');
    return {kind,from:from.id,to:to.id,status:'pending',day};
  }
  function score(p,opinions,world={},goals=Goals.goalsFor(p.to)){
    const action={kind:rules[p.kind][3],target:p.from};
    return Opinions.opinion(opinions,p.to,p.from)+
      goals.reduce((s,g)=>s+10*g.priority*Goals.served(g,action,world),0);
  }
  function step(p,day,event,actor){
    if(!Number.isInteger(day)||day<p.day) throw Error('Invalid day');
    if(p.status==='pending'&&actor===p.to){
      if(event==='accept') return {...p,status:'active',day,until:day+rules[p.kind][0]};
      if(event==='reject') return {...p,status:'rejected',day};
    }
    if(p.status!=='active') return p;
    if(day>=p.until) return {...p,status:'expired',day};
    if([p.from,p.to].includes(actor)&&rules[p.kind][2].split(' ').includes(event))
      return {...p,status:'broken',day,actor,opinionDelta:-rules[p.kind][1]};
    return {...p,day};
  }
  const api={rules,propose,score,step};
  if(typeof window!=='undefined') window.Treaties=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./goals'):window.Goals, typeof module!=='undefined'?require('./opinions'):window.Opinions);

