// World: {reunited, empire, clans, lords, places, opinions, ruler, influence:{[lordId]:balance}}.
// resolve returns the order for the sim to apply. Only the council ledger and memories change here.
(function(Goals,Opinions){
  const kinds=['declare-war','make-peace','raid','trade-deal','tribute','grant-place','policy','elect-ruler'];
  const cost=10; // GUESS
  const members=w=>w.clans.filter(c=>c.empire===w.empire);
  function propose(world,proposer,kind,terms={}){
    if(!world.reunited||!kinds.includes(kind)) throw new Error('Invalid council or motion');
    const lord=world.lords.find(l=>l.id===proposer);
    if(!members(world).some(c=>c.id===lord?.clan)) throw new Error('Not a member');
    if(!(world.influence[proposer]>=cost)) throw new Error('Insufficient influence');
    world.influence[proposer]-=cost;
    return {...terms,tally:null,proposer,kind,empire:world.empire,resolved:false};
  }
  function preference(l,c,p,w){
    const {B,M,G,H,L,A}=l.personality;
    // GUESS: trait weights, self-interest, memory and goals.
    const lean={
      'declare-war':2*(B-3)+(3-M),'make-peace':2*(M-3)+(3-B),
      raid:2*(G-M)+(B-3),'trade-deal':G-2,tribute:G-H,
      'grant-place':p.recipient===c.id?5:2-A,policy:L-3,
      'elect-ruler':w.lords.some(x=>x.clan===c.id&&x.id===p.candidate)?5:2-A
    }[p.kind];
    const affinity=Opinions.opinion(w.opinions,l.id,p.proposer)/40;
    const goal=Goals.goalsFor(l.id).reduce((s,g)=>s+Goals.served(g,{kind:'vote',proposal:p},w)*g.priority,0);
    const interest=(c.interests?.[p.kind]??0)+(c.style==='Aggressive'&&['raid','declare-war'].includes(p.kind)?1:0);
    return {temperament:lean,goals:goal,relations:affinity,interest};
  }
  function tally(p,w,rng){
    if(!w.reunited||p.empire!==w.empire||p.resolved) throw new Error('Inactive proposal');
    if(p.tally) return p.tally;
    const votes=members(w).map(c=>{
      const voters=w.lords.filter(l=>l.clan===c.id);
      if(!voters.length) throw new Error('Clan has no voters');
      const scores={temperament:0,goals:0,relations:0,interest:0};
      const ballots=voters.map(l=>{
        const factors=preference(l,c,p,w);
        for(const k in factors) scores[k]+=factors[k];
        const value=Object.values(factors).reduce((s,x)=>s+x,0);
        return {lord:l.id,yes:value===0?rng()<0.5:value>0};
      });
      const balance=ballots.reduce((sum,b)=>sum+(b.yes?1:-1),0);
      const yes=balance===0?rng()<0.5:balance>0;
      const places=w.places.filter(x=>x.holder===c.id||x.holders?.includes(c.id)).length;
      const weight=1+places*3+Math.floor((c.troops||0)/100)+Math.floor((c.renown||0)/20); // GUESS
      const factor=Object.keys(scores).sort((a,b)=>Math.abs(scores[b])-Math.abs(scores[a]))[0];
      const reason=(yes?'For':'Against')+' — '+(balance===0?'split clan, drawing lots':factor)+' ('+ballots.filter(b=>b.yes).length+' of '+voters.length+' in favour)';
      return {clan:c.id,weight,yes,reason,ballots};
    });
    const sum=side=>votes.filter(v=>v.yes===side).reduce((s,v)=>s+v.weight,0);
    const yes=sum(true),no=sum(false);
    return p.tally={votes,yes,no,passed:yes>no,margin:Math.abs(yes-no)};
  }
  function resolve(p,w,rng,overruleBy=null){
    const result=p.tally??=tally(p,w,rng);
    if(p.resolved||!w.reunited||w.empire!==p.empire) throw new Error('Inactive proposal');
    let passed=result.passed;
    if(overruleBy!==null){
      if(overruleBy!==w.ruler||!(w.influence[overruleBy]>=result.margin)) throw new Error('Cannot overrule');
      w.influence[overruleBy]-=result.margin;
      passed=!passed;
      for(const vote of result.votes.filter(v=>v.yes!==passed))
        for(const b of vote.ballots) Opinions.event(w.opinions,b.lord,overruleBy,'insulted-in-council');
    }
    p.resolved=true;
    return {...result,passed,overruleBy};
  }
  const api={propose,tally,resolve,kinds,cost};
  if(typeof window!=='undefined') window.Council=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof module!=='undefined'?require('./goals'):window.Goals,typeof module!=='undefined'?require('./opinions'):window.Opinions);
