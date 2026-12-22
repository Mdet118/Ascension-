(function(Goals,Opinions){
  'use strict';
  // GUESS: balance values and tuning weights are provisional.
  const choices={
    war:['attack','defend','keep-alliance','defect'],
    'peace-offer':['make-peace','tribute','fight'],
    'council-vote':['support','oppose'],
    'raid-chance':['raid','pass']
  };
  function decide(lord,s,rng){
    if(!Object.hasOwn(choices,s.kind)) throw Error('Unknown situation');
    const {H=3,B=3,G=3,L=3,M=3,A=3,C=3}=lord.personality;
    const trust=s.opinions?Opinions.opinion(s.opinions,lord.id,s.target)/20:0;
    const goals=s.goals??Goals.goalsFor(lord.id);
    const values={
      attack:[B+A-M-3-trust,'Boldness and ambition favour attack'],
      fight:[B-M-trust,'Resolve to fight on'],
      defend:[C-3,'Caution favours defence'],
      'keep-alliance':[2*(L-3)+H-3+trust,'Loyalty and trust in the ally'],
      defect:[A-L-trust,'Ambition weighed against loyalty'],
      'make-peace':[2*(M-3)+trust,'Mercy towards the other side'],
      tribute:[2*(G-3)-trust,'Value of demanding payment'],
      raid:[2*(G-3)+B-M-trust,'Loot weighed against mercy'],
      pass:[H-3,'Honour in restraint']
    };
    const policy=values[s.proposal?.kind]?.[0]??0;
    values.support=[policy+(s.proposerTrust??0),'Support for the proposal'];
    values.oppose=[-values.support[0],'Objections to the proposal'];
    const ranked=choices[s.kind].filter(k=>s.allied? !['attack','fight'].includes(k):!['keep-alliance','defect'].includes(k)).map(kind=>{
      const action=s.kind==='council-vote'?{kind:'vote',proposal:s.proposal,support:kind==='support'}:{kind,place:s.place,target:s.target};
      const bonus=goals.reduce((v,g)=>v+g.priority*Goals.served(g,action,s.world),0);
      const [base,reason]=values[kind];
      return {kind,score:base+bonus,reason:reason+(bonus?' · serves a personal goal':'')};
    }).sort((a,b)=>b.score-a.score);
    if(rng) for(let i=1,start=0;i<ranked.length;i++){
      if(ranked[i].score!==ranked[start].score){start=i;continue}
      const j=start+Math.floor(rng()*(i-start+1));
      [ranked[i],ranked[j]]=[ranked[j],ranked[i]];
    }
    return ranked;
  }
  const api={decide};
  if(typeof window!=='undefined') window.LordDecide=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./goals'):window.Goals, typeof module!=='undefined'?require('./opinions'):window.Opinions);

